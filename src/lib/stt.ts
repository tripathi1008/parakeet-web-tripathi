/* ---------------------------------------------------------------------------
   Speech to text.

   NVIDIA's hosted catalog at integrate.api.nvidia.com exposes no ASR model
   over REST — its speech models ship as self-hosted Riva NIM containers. So
   transcription is deliberately behind an interface with three
   implementations, and the NVIDIA key is spent on answers instead:

     sidecar  A local faster-whisper server (npm run sidecar). Handles both
              audio sources and is the only option that can transcribe the
              *other* participant, because it takes an arbitrary MediaStream.
     browser  The built-in Web Speech API. Zero setup, but it listens to the
              system's default input device rather than a MediaStream, so it
              can only ever hear the user's own microphone.
     mock     Scripted transcript for developing the UI with no audio at all.

   That difference is why "auto" is not simply a preference order: the
   interviewer's audio needs the sidecar, and the caller has to know when it
   is not there.
   --------------------------------------------------------------------------- */

export type Speaker = "them" | "me";

export type SttEvent =
  | { type: "partial"; text: string }
  | { type: "final"; text: string; confidence: number }
  | { type: "status"; state: "connecting" | "listening" | "stopped" }
  | { type: "error"; message: string; fatal: boolean };

export type SttProviderName = "sidecar" | "browser" | "mock";

export type SttHandle = {
  provider: SttProviderName;
  stop: () => void;
};

export type StartOptions = {
  stream: MediaStream;
  speaker: Speaker;
  language: string;
  /** Base HTTP URL of the sidecar, e.g. http://127.0.0.1:8756 */
  sidecarUrl?: string;
  onEvent: (event: SttEvent) => void;
};

const SAMPLE_RATE = 16000;

/* --- sidecar --------------------------------------------------------------- */

function toWebSocketUrl(base: string, params: Record<string, string>): string {
  const url = new URL("/ws", base);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  return url.toString();
}

/** True when a sidecar is reachable. Cached for the life of the page. */
let sidecarProbe: Promise<boolean> | null = null;

export function probeSidecar(baseUrl: string | undefined): Promise<boolean> {
  if (!baseUrl) return Promise.resolve(false);
  if (sidecarProbe) return sidecarProbe;

  sidecarProbe = (async () => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1500);
      const res = await fetch(new URL("/health", baseUrl).toString(), {
        signal: controller.signal,
        cache: "no-store",
      });
      clearTimeout(timer);
      return res.ok;
    } catch {
      return false;
    }
  })();

  return sidecarProbe;
}

/** Forget the cached probe, e.g. after the user starts the sidecar. */
export function resetSidecarProbe(): void {
  sidecarProbe = null;
}

async function startSidecar(opts: StartOptions): Promise<SttHandle> {
  const { stream, speaker, language, sidecarUrl, onEvent } = opts;
  if (!sidecarUrl) throw new Error("No sidecar URL configured");

  onEvent({ type: "status", state: "connecting" });

  const socket = new WebSocket(
    toWebSocketUrl(sidecarUrl, {
      lang: language.split("-")[0],
      speaker,
      rate: String(SAMPLE_RATE),
    }),
  );
  socket.binaryType = "arraybuffer";

  // Constructing the context at 16kHz makes the browser resample for us.
  const context = new AudioContext({ sampleRate: SAMPLE_RATE });
  let closed = false;

  const teardown = () => {
    if (closed) return;
    closed = true;
    try {
      if (socket.readyState === WebSocket.OPEN) socket.send('{"type":"eof"}');
      socket.close();
    } catch {
      /* already gone */
    }
    void context.close().catch(() => {});
    onEvent({ type: "status", state: "stopped" });
  };

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("Sidecar did not accept the connection")),
      4000,
    );
    socket.onopen = () => {
      clearTimeout(timer);
      resolve();
    };
    socket.onerror = () => {
      clearTimeout(timer);
      reject(new Error("Could not reach the transcription sidecar"));
    };
  });

  socket.onmessage = (event) => {
    if (typeof event.data !== "string") return;
    try {
      const message = JSON.parse(event.data) as {
        type: string;
        text?: string;
        confidence?: number;
        message?: string;
      };
      if (message.type === "partial" && message.text) {
        onEvent({ type: "partial", text: message.text });
      } else if (message.type === "final" && message.text) {
        onEvent({
          type: "final",
          text: message.text,
          confidence: message.confidence ?? 0,
        });
      } else if (message.type === "error") {
        onEvent({
          type: "error",
          message: message.message ?? "Transcription error",
          fatal: false,
        });
      }
    } catch {
      /* ignore malformed frame */
    }
  };

  socket.onclose = () => {
    if (!closed) {
      onEvent({
        type: "error",
        message: "Transcription sidecar disconnected",
        fatal: true,
      });
      teardown();
    }
  };

  await context.audioWorklet.addModule("/stt-worklet.js");

  const source = context.createMediaStreamSource(stream);
  const worklet = new AudioWorkletNode(context, "pcm-worklet");

  worklet.port.onmessage = (event) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(event.data as ArrayBuffer);
  };

  source.connect(worklet);
  // A worklet with no downstream connection is not pulled in some Chromium
  // versions. Routing through a silent gain node keeps the graph running
  // without playing the captured audio back into the call.
  const mute = context.createGain();
  mute.gain.value = 0;
  worklet.connect(mute).connect(context.destination);

  // The user ending the share from Chrome's own bar must stop us too.
  stream.getAudioTracks().forEach((track) => {
    track.addEventListener("ended", teardown);
  });

  onEvent({ type: "status", state: "listening" });
  return { provider: "sidecar", stop: teardown };
}

/* --- browser (Web Speech API) --------------------------------------------- */

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult:
    | ((event: {
        resultIndex: number;
        results: ArrayLike<
          ArrayLike<{ transcript: string; confidence: number }> & {
            isFinal: boolean;
          }
        >;
      }) => void)
    | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

export function browserSttAvailable(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(
    (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: unknown })
        .webkitSpeechRecognition,
  );
}

function startBrowser(opts: StartOptions): SttHandle {
  const Ctor = ((window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike })
    .SpeechRecognition ??
    (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
      .webkitSpeechRecognition)!;

  const recognition = new Ctor();
  recognition.lang = opts.language;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let stopped = false;

  recognition.onresult = (event) => {
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const best = result[0];
      if (!best?.transcript) continue;
      if (result.isFinal) {
        opts.onEvent({
          type: "final",
          text: best.transcript.trim(),
          confidence: best.confidence ?? 0,
        });
      } else {
        opts.onEvent({ type: "partial", text: best.transcript.trim() });
      }
    }
  };

  recognition.onerror = (event) => {
    // "no-speech" and "aborted" are routine during a quiet stretch.
    if (event.error === "no-speech" || event.error === "aborted") return;
    opts.onEvent({
      type: "error",
      message:
        event.error === "not-allowed"
          ? "Microphone access was denied"
          : event.error === "network"
            ? "Browser speech recognition lost its network connection"
            : `Speech recognition error: ${event.error}`,
      fatal: event.error === "not-allowed" || event.error === "service-not-allowed",
    });
  };

  // Chrome ends the session on its own every minute or so; restart until the
  // caller actually stops.
  recognition.onend = () => {
    if (stopped) {
      opts.onEvent({ type: "status", state: "stopped" });
      return;
    }
    try {
      recognition.start();
    } catch {
      stopped = true;
      opts.onEvent({ type: "status", state: "stopped" });
    }
  };

  recognition.start();
  opts.onEvent({ type: "status", state: "listening" });

  return {
    provider: "browser",
    stop: () => {
      stopped = true;
      try {
        recognition.stop();
      } catch {
        /* already stopped */
      }
    },
  };
}

/* --- mock ----------------------------------------------------------------- */

const MOCK_SCRIPT: Record<Speaker, string[]> = {
  them: [
    "Alright, thanks for joining. Can you start by telling me a bit about yourself?",
    "Nice. So walk me through a project you're proud of.",
    "How would you design a rate limiter for a public API?",
    "What happens if one of those Redis nodes goes down mid-request?",
    "Last one — tell me about a time you disagreed with your tech lead.",
  ],
  me: [
    "Sure, happy to. I've been working on frontend infrastructure for about six years.",
    "Yeah, so the biggest one was a migration off a legacy build system.",
    "I'd start with the requirements — what limit, per what key, and how strict.",
  ],
};

function startMock(opts: StartOptions): SttHandle {
  const lines = MOCK_SCRIPT[opts.speaker];
  let index = 0;
  const timers: number[] = [];

  const speak = () => {
    if (index >= lines.length) return;
    const line = lines[index++];
    const words = line.split(" ");

    // Emit partials word by word so the UI sees the same shape as real audio.
    words.forEach((_, i) => {
      timers.push(
        window.setTimeout(
          () => opts.onEvent({ type: "partial", text: words.slice(0, i + 1).join(" ") }),
          i * 110,
        ),
      );
    });

    timers.push(
      window.setTimeout(
        () => {
          opts.onEvent({ type: "final", text: line, confidence: 0.95 });
          timers.push(window.setTimeout(speak, opts.speaker === "them" ? 9000 : 6000));
        },
        words.length * 110 + 200,
      ),
    );
  };

  timers.push(window.setTimeout(speak, opts.speaker === "them" ? 1200 : 5000));
  opts.onEvent({ type: "status", state: "listening" });

  return {
    provider: "mock",
    stop: () => {
      timers.forEach((t) => window.clearTimeout(t));
      opts.onEvent({ type: "status", state: "stopped" });
    },
  };
}

/* --- entry point ---------------------------------------------------------- */

export type ResolveOptions = StartOptions & {
  /** "auto" picks the best provider that can actually hear this source. */
  preferred: SttProviderName | "auto";
};

export async function startTranscription(
  opts: ResolveOptions,
): Promise<SttHandle> {
  const { preferred, ...rest } = opts;

  if (preferred === "mock") return startMock(rest);

  if (preferred === "browser") {
    if (!browserSttAvailable()) {
      throw new Error(
        "This browser has no built-in speech recognition. Use Chrome or Edge, or run the transcription sidecar.",
      );
    }
    if (rest.speaker === "them") {
      throw new Error(
        "Browser speech recognition can only hear your microphone, not the shared tab. Start the sidecar to transcribe the other participant.",
      );
    }
    return startBrowser(rest);
  }

  if (preferred === "sidecar") return startSidecar(rest);

  // auto
  if (await probeSidecar(rest.sidecarUrl)) {
    try {
      return await startSidecar(rest);
    } catch (err) {
      // Fall through to the browser only for the mic; for tab audio there is
      // nothing to fall back to and the caller must be told.
      if (rest.speaker === "them") throw err;
    }
  }

  if (rest.speaker === "them") {
    throw new Error(
      "Transcribing the other participant needs the local sidecar. Run `npm run sidecar` and press Retry.",
    );
  }

  if (!browserSttAvailable()) {
    throw new Error(
      "No transcription available: the sidecar is not running and this browser has no speech recognition.",
    );
  }

  return startBrowser(rest);
}
