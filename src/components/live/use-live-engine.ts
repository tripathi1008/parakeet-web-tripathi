"use client";

/* ---------------------------------------------------------------------------
   The live call, as one hook.

   Everything with a lifetime longer than a render lives here: two audio
   captures, two speech streams, the question detector, the answer stream, the
   billing heartbeat and the transcript write queue. The components below it are
   presentational — they read this state and call these actions.

   Two rules shape the code:

   1. Nothing may block the transcript. A failed classify, a failed save, a
      dead answer stream: all of them degrade to a message and leave the words
      still arriving on screen.
   2. Values read inside async callbacks are held in refs. A five-minute call
      makes hundreds of these calls and a stale closure would silently answer
      in the wrong language, or bill against a session that already ended.
   --------------------------------------------------------------------------- */

import * as React from "react";
import {
  detectQuestion,
  isUncertain,
  type Detection,
  type QuestionKind,
} from "@/lib/questions";
import { readSseJson } from "@/lib/sse";
import { secondsRemaining } from "@/lib/billing";
import {
  resetSidecarProbe,
  startTranscription,
  type Speaker,
  type SttHandle,
} from "@/lib/stt";

/* --- types ----------------------------------------------------------------- */

export type {
  AnswerCard,
  ChatTurn,
  LiveTurn,
  Phase,
  SourceStatus,
} from "./types";

import type {
  AnswerCard,
  ChatTurn,
  LiveTurn,
  Phase,
  SourceStatus,
} from "./types";

export type LiveConfig = {
  sessionId: string;
  mode: "interview" | "regular" | "mock";
  language: string;
  autoAnswer: boolean;
  answerModel: "fast" | "deep";
  sttProvider: "auto" | "sidecar" | "browser";
  sidecarUrl?: string;
  /** Set when the session was already live — a reload rejoins rather than restarts. */
  startedAt: string | null;
  state: "ready" | "live" | "ended";
  secondsAllowed: number;
  templates: { id: string; name: string; content: string; category: string }[];
};

/** Batched transcript writes: one request per line would fight the answer stream. */
const FLUSH_MS = 4000;
const HEARTBEAT_MS = 45_000;
/** Older lines stay in the database; keeping them all in memory buys nothing. */
const MAX_TURNS_IN_MEMORY = 500;
const RECENT_TURNS_FOR_CONTEXT = 8;

/* --- hook ------------------------------------------------------------------ */

export function useLiveEngine(config: LiveConfig) {
  const { sessionId } = config;

  const [phase, setPhase] = React.useState<Phase>(
    config.state === "live" ? "live" : config.state === "ended" ? "ended" : "idle",
  );
  const [elapsedSec, setElapsedSec] = React.useState(0);
  const [turns, setTurns] = React.useState<LiveTurn[]>([]);
  const [partials, setPartials] = React.useState<Record<Speaker, string>>({
    them: "",
    me: "",
  });
  const [answers, setAnswers] = React.useState<AnswerCard[]>([]);
  const [chat, setChat] = React.useState<ChatTurn[]>([]);
  const [status, setStatus] = React.useState<Record<Speaker, SourceStatus>>({
    them: "off",
    me: "off",
  });
  const [notice, setNotice] = React.useState<string | null>(null);
  const [fatal, setFatal] = React.useState<string | null>(null);
  // Allowance is a pair, not a number: the heartbeat reports what is left *as
  // of now*, and the countdown has to know which "now" that was or it
  // subtracts the elapsed call twice.
  const [allowance, setAllowance] = React.useState(() => ({
    seconds: config.secondsAllowed,
    // Rejoining a call that is already running: the balance the server just
    // quoted is current as of this many seconds in, not as of zero.
    atElapsed: config.startedAt
      ? Math.max(0, Math.floor((Date.now() - new Date(config.startedAt).getTime()) / 1000))
      : 0,
  }));
  const [thinking, setThinking] = React.useState(false);
  const [mockSpeaking, setMockSpeaking] = React.useState(false);
  const [audioLevels, setAudioLevels] = React.useState<Record<Speaker, number>>({
    them: 0,
    me: 0,
  });
  const [pushToTalk, setPushToTalk] = React.useState(false);
  const [pushToTalkActive, setPushToTalkActive] = React.useState(false);

  // Live-editable settings. Mirrored into a ref because the async callbacks
  // below outlive the render that created them.
  const [autoAnswer, setAutoAnswer] = React.useState(config.autoAnswer);
  const [language, setLanguage] = React.useState(config.language);
  const [answerModel, setAnswerModel] = React.useState(config.answerModel);
  const [sttProvider, setSttProvider] = React.useState(config.sttProvider ?? "auto");

  const settings = React.useRef({ autoAnswer, language, answerModel, sttProvider });
  settings.current = { autoAnswer, language, answerModel, sttProvider };

  const phaseRef = React.useRef(phase);
  phaseRef.current = phase;

  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsedSec;

  const startedAtRef = React.useRef<number | null>(
    config.startedAt ? new Date(config.startedAt).getTime() : null,
  );

  const handles = React.useRef<Partial<Record<Speaker, SttHandle>>>({});
  const streams = React.useRef<Partial<Record<Speaker, MediaStream>>>({});
  const videoEl = React.useRef<HTMLVideoElement | null>(null);
  const pending = React.useRef<LiveTurn[]>([]);
  const answerAbort = React.useRef<AbortController | null>(null);
  const chatAbort = React.useRef<AbortController | null>(null);
  const turnsRef = React.useRef<LiveTurn[]>([]);
  const keySeq = React.useRef(0);
  const nextKey = () => `k${++keySeq.current}`;

  const offsetNow = React.useCallback(
    () => (startedAtRef.current ? Math.max(0, Date.now() - startedAtRef.current) : 0),
    [],
  );

  /* --- transcript ---------------------------------------------------------- */

  const flush = React.useCallback(async () => {
    if (pending.current.length === 0) return;
    const batch = pending.current.splice(0, 50);
    try {
      await fetch(`/api/sessions/${sessionId}/turns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          turns: batch.map(({ speaker, text, offsetMs, confidence, provider }) => ({
            speaker,
            text,
            offsetMs,
            confidence,
            provider,
          })),
        }),
        keepalive: true,
      });
    } catch {
      // Losing a save is survivable; losing the words on screen is not, so the
      // batch is dropped rather than retried into an ever-growing queue.
    }
  }, [sessionId]);

  const pushTurn = React.useCallback(
    (turn: Omit<LiveTurn, "key">) => {
      const entry: LiveTurn = { ...turn, key: nextKey() };
      pending.current.push(entry);
      setTurns((prev) => {
        const next = [...prev, entry];
        return next.length > MAX_TURNS_IN_MEMORY
          ? next.slice(next.length - MAX_TURNS_IN_MEMORY)
          : next;
      });
      return entry;
    },
    [],
  );

  const recentTranscript = React.useCallback(() => {
    return turnsRef.current
      .slice(-RECENT_TURNS_FOR_CONTEXT)
      .map((t) => `${t.speaker === "them" ? "Them" : "Me"}: ${t.text}`)
      .join("\n");
  }, []);

  React.useEffect(() => {
    turnsRef.current = turns;
  }, [turns]);

  /* --- answers ------------------------------------------------------------- */

  const patchCard = React.useCallback(
    (key: string, patch: Partial<AnswerCard>) => {
      setAnswers((prev) =>
        prev.map((card) => (card.key === key ? { ...card, ...patch } : card)),
      );
    },
    [],
  );

  const requestAnswer = React.useCallback(
    async (input: {
      text: string;
      kind: QuestionKind;
      trigger: "auto" | "manual" | "screenshot";
      confidence?: number;
      screenshot?: string;
    }) => {
      // A new question means the old answer is already stale on screen — the
      // interviewer has moved on, and finishing it would only cost tokens.
      answerAbort.current?.abort();
      const controller = new AbortController();
      answerAbort.current = controller;

      const key = nextKey();
      const offsetMs = offsetNow();

      setAnswers((prev) => [
        {
          key,
          questionId: null,
          question: input.text,
          kind: input.kind,
          trigger: input.trigger,
          text: "",
          streaming: true,
          latencyMs: null,
          model: null,
          usedContext: false,
          error: null,
          offsetMs,
          hasScreenshot: Boolean(input.screenshot),
        },
        ...prev,
      ]);

      let streamed = "";

      try {
        const res = await fetch(`/api/sessions/${sessionId}/answer`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            text: input.text,
            kind: input.kind,
            trigger: input.trigger,
            offsetMs,
            confidence: input.confidence ?? 1,
            recentTranscript: recentTranscript(),
            screenshot: input.screenshot,
            model: settings.current.answerModel,
          }),
        });

        if (!res.ok || !res.body) {
          const detail = (await res.json().catch(() => null)) as
            | { error?: string; code?: string }
            | null;
          if (detail?.code === "no_credits") setFatal(OUT_OF_CREDITS);
          patchCard(key, {
            streaming: false,
            error: detail?.error ?? `The answer request failed (${res.status}).`,
          });
          return;
        }

        for await (const frame of readSseJson<Record<string, unknown>>(res.body)) {
          switch (frame.event) {
            case "meta":
              patchCard(key, {
                questionId: String(frame.data.questionId ?? ""),
                model: frame.data.model === "deep" ? "deep" : "fast",
                usedContext: Boolean(frame.data.usedContext),
              });
              break;
            case "first":
              patchCard(key, { latencyMs: Number(frame.data.latencyMs ?? 0) });
              break;
            case "delta":
              streamed += String(frame.data.text ?? "");
              patchCard(key, { text: streamed });
              break;
            case "done":
              patchCard(key, { streaming: false });
              break;
            case "error":
              patchCard(key, {
                streaming: false,
                error: String(frame.data.message ?? "The answer stream failed."),
              });
              break;
          }
        }
        patchCard(key, { streaming: false });
      } catch (err) {
        if (controller.signal.aborted) {
          // Superseded or cleared: keep whatever arrived, drop the caret.
          patchCard(key, { streaming: false });
          return;
        }
        patchCard(key, {
          streaming: false,
          error: err instanceof Error ? err.message : "The answer stream failed.",
        });
      } finally {
        if (answerAbort.current === controller) answerAbort.current = null;
      }
    },
    [offsetNow, patchCard, recentTranscript, sessionId],
  );

  /* --- detection ----------------------------------------------------------- */

  const consider = React.useCallback(
    async (text: string) => {
      if (phaseRef.current !== "live") return;

      let detection: Detection = detectQuestion(text);

      // The heuristic abstains in the middle band, where the difference between
      // "so tell me about yourself" and "so I was at Google for three years"
      // needs more than punctuation.
      if (isUncertain(detection)) {
        setThinking(true);
        try {
          const res = await fetch(`/api/sessions/${sessionId}/classify`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text }),
          });
          if (res.ok) {
            const verdict = (await res.json()) as { isQuestion: boolean; kind: string };
            detection = {
              isQuestion: verdict.isQuestion,
              confidence: verdict.isQuestion ? 0.8 : 0.1,
              kind: (verdict.kind as QuestionKind) ?? detection.kind,
            };
          }
        } catch {
          /* keep the heuristic's guess */
        } finally {
          setThinking(false);
        }
      }

      if (!detection.isQuestion) return;
      if (!settings.current.autoAnswer) return;

      await requestAnswer({
        text,
        kind: detection.kind,
        trigger: "auto",
        confidence: detection.confidence,
      });
    },
    [requestAnswer, sessionId],
  );

  /* --- capture ------------------------------------------------------------- */

  const attachStt = React.useCallback(
    async (speaker: Speaker, stream: MediaStream) => {
      handles.current[speaker]?.stop();
      setStatus((prev) => ({ ...prev, [speaker]: "connecting" }));

      // Set up audio level monitoring
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateLevel = () => {
        analyser.getByteFrequencyData(dataArray);
        // Calculate average level (0-1)
        const sum = dataArray.reduce((a, b) => a + b, 0);
        const avg = sum / dataArray.length / 255;
        setAudioLevels((prev) => ({ ...prev, [speaker]: avg }));
      };
      const levelInterval = setInterval(updateLevel, 100);

      const handle = await startTranscription({
        stream,
        speaker,
        language: settings.current.language,
        sidecarUrl: config.sidecarUrl,
        preferred: settings.current.sttProvider,
        onEvent: (event) => {
          switch (event.type) {
            case "status":
              setStatus((prev) => ({
                ...prev,
                [speaker]:
                  event.state === "listening"
                    ? "listening"
                    : event.state === "connecting"
                      ? "connecting"
                      : "off",
              }));
              break;
            case "partial":
              setPartials((prev) => ({ ...prev, [speaker]: event.text }));
              break;
            case "final": {
              setPartials((prev) => ({ ...prev, [speaker]: "" }));
              const text = event.text.trim();
              if (!text) return;
              pushTurn({
                speaker,
                text,
                offsetMs: offsetNow(),
                confidence: event.confidence,
                provider: handles.current[speaker]?.provider ?? "",
              });
              if (speaker === "them") void consider(text);
              break;
            }
            case "error":
              if (event.fatal) {
                setStatus((prev) => ({ ...prev, [speaker]: "error" }));
              }
              setNotice(event.message);
              break;
          }
        },
      });

      handles.current[speaker] = handle;

      // Cleanup on stream end
      stream.getAudioTracks().forEach((track) => {
        track.addEventListener("ended", () => {
          clearInterval(levelInterval);
          audioContext.close().catch(() => {});
          setAudioLevels((prev) => ({ ...prev, [speaker]: 0 }));
        });
      });

      return handle;
    },
    [config.sidecarUrl, consider, offsetNow, pushTurn],
  );

  const connectThem = React.useCallback(async () => {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      // Video is kept so the Screenshot button has a frame to grab; audio is
      // the reason we are here.
      video: { frameRate: 5 },
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    if (stream.getAudioTracks().length === 0) {
      stream.getTracks().forEach((t) => t.stop());
      throw new Error(
        'No audio came with that share. Pick the "Chrome Tab" option and tick "Also share tab audio".',
      );
    }

    streams.current.them = stream;

    // The user can stop sharing from Chrome's own bar; the UI has to notice.
    stream.getVideoTracks()[0]?.addEventListener("ended", () => {
      handles.current.them?.stop();
      handles.current.them = undefined;
      streams.current.them = undefined;
      videoEl.current = null;
      setStatus((prev) => ({ ...prev, them: "off" }));
      setNotice("Screen sharing stopped, so the other participant is no longer heard.");
    });

    const video = document.createElement("video");
    video.srcObject = stream;
    video.muted = true;
    await video.play().catch(() => {});
    videoEl.current = video;

    await attachStt("them", stream);
  }, [attachStt]);

  const connectMe = React.useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    streams.current.me = stream;

    if (pushToTalk) {
      // In push-to-talk mode, start with audio disabled
      stream.getAudioTracks().forEach((track) => { track.enabled = false; });
    }

    await attachStt("me", stream);
  }, [attachStt, pushToTalk]);

  const retrySource = React.useCallback(
    async (speaker: Speaker) => {
      setNotice(null);
      // The usual reason for a retry is "I just started the sidecar".
      resetSidecarProbe();
      try {
        const stream = streams.current[speaker];
        if (stream) await attachStt(speaker, stream);
        else if (speaker === "them") await connectThem();
        else await connectMe();
      } catch (err) {
        setStatus((prev) => ({ ...prev, [speaker]: "error" }));
        setNotice(err instanceof Error ? err.message : "Could not reconnect.");
      }
    },
    [attachStt, connectMe, connectThem],
  );

  /* --- mock interviewer ---------------------------------------------------- */

  const speak = React.useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = settings.current.language;
    utterance.rate = 1.02;
    setMockSpeaking(true);
    utterance.onend = () => setMockSpeaking(false);
    utterance.onerror = () => setMockSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }, []);

  const askMock = React.useCallback(async () => {
    if (phaseRef.current !== "live") return;
    setThinking(true);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/mock`, { method: "POST" });
      const data = (await res.json()) as { text?: string; error?: string; code?: string };
      if (!res.ok || !data.text) {
        if (data.code === "no_credits") setFatal(OUT_OF_CREDITS);
        setNotice(data.error ?? "The interviewer could not think of a question.");
        return;
      }
      pushTurn({
        speaker: "them",
        text: data.text,
        offsetMs: offsetNow(),
        confidence: 1,
        provider: "mock-interviewer",
      });
      speak(data.text);
      void consider(data.text);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "The interviewer request failed.");
    } finally {
      setThinking(false);
    }
  }, [consider, offsetNow, pushTurn, sessionId, speak]);

  /* --- lifecycle ----------------------------------------------------------- */

  const teardownCapture = React.useCallback(() => {
    for (const speaker of ["them", "me"] as const) {
      handles.current[speaker]?.stop();
      handles.current[speaker] = undefined;
      streams.current[speaker]?.getTracks().forEach((t) => t.stop());
      streams.current[speaker] = undefined;
    }
    videoEl.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const start = React.useCallback(async () => {
    if (phaseRef.current === "live" || phaseRef.current === "starting") return;
    setFatal(null);
    setNotice(null);
    setPhase("starting");

    try {
      // Capture first, API second: getDisplayMedia needs the click that is
      // still fresh, and an awaited fetch can outlive that activation.
      if (config.mode !== "mock") {
        await connectThem();
      }
      try {
        await connectMe();
      } catch {
        // A missing microphone is not fatal — the interviewer is the side that
        // matters, and a candidate can still read the answers.
        setNotice("Microphone unavailable, so only the other participant is transcribed.");
      }

      const res = await fetch(`/api/sessions/${sessionId}/start`, { method: "POST" });
      const data = (await res.json()) as {
        startedAt?: string;
        secondsAllowed?: number;
        error?: string;
        code?: string;
      };

      if (!res.ok) {
        teardownCapture();
        setPhase("idle");
        setFatal(data.error ?? "Could not start the session.");
        return;
      }

      startedAtRef.current = data.startedAt
        ? new Date(data.startedAt).getTime()
        : Date.now();
      if (typeof data.secondsAllowed === "number") {
        setAllowance({ seconds: data.secondsAllowed, atElapsed: elapsedRef.current });
      }
      setPhase("live");

      if (config.mode === "mock") void askMock();
    } catch (err) {
      teardownCapture();
      setPhase("idle");
      setFatal(
        err instanceof Error
          ? err.name === "NotAllowedError"
            ? "Screen sharing was blocked. Press Start and choose the meeting tab, with tab audio ticked."
            : err.message
          : "Could not start capture.",
      );
    }
  }, [askMock, config.mode, connectMe, connectThem, sessionId, teardownCapture]);

  const end = React.useCallback(async () => {
    answerAbort.current?.abort();
    chatAbort.current?.abort();
    teardownCapture();
    setPhase("ended");
    await flush();
    try {
      await fetch(`/api/sessions/${sessionId}/end`, { method: "POST", keepalive: true });
    } catch {
      /* the heartbeat's last settle already recorded most of the time */
    }
  }, [flush, sessionId, teardownCapture]);

  /* --- screenshot ---------------------------------------------------------- */

  const captureFrame = React.useCallback((): string | null => {
    const video = videoEl.current;
    if (!video || !video.videoWidth) return null;

    // Downscaled: a 4K frame is several megabytes of base64 for no extra
    // legibility once the model has it.
    const maxWidth = 1600;
    const scale = Math.min(1, maxWidth / video.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.72);
  }, []);

  const answerScreenshot = React.useCallback(async () => {
    const shot = captureFrame();
    if (!shot) {
      setNotice(
        "There is no shared screen to capture. Press Start and share the tab with the problem on it.",
      );
      return;
    }
    const lastFromThem = [...turnsRef.current]
      .reverse()
      .find((t) => t.speaker === "them");

    await requestAnswer({
      text:
        lastFromThem?.text ??
        "Read the problem shown on the screen and solve it.",
      kind: "coding",
      trigger: "screenshot",
      screenshot: shot,
    });
  }, [captureFrame, requestAnswer]);

  const answerLast = React.useCallback(async () => {
    const lastFromThem = [...turnsRef.current]
      .reverse()
      .find((t) => t.speaker === "them");
    if (!lastFromThem) {
      setNotice("Nothing has been transcribed yet.");
      return;
    }
    const detection = detectQuestion(lastFromThem.text);
    await requestAnswer({
      text: lastFromThem.text,
      kind: detection.kind,
      trigger: "manual",
    });
  }, [requestAnswer]);

  const answerText = React.useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      await requestAnswer({
        text: trimmed,
        kind: detectQuestion(trimmed).kind,
        trigger: "manual",
      });
    },
    [requestAnswer],
  );

  const clearAnswers = React.useCallback(() => {
    answerAbort.current?.abort();
    setAnswers([]);
  }, []);

  /* --- ask AI -------------------------------------------------------------- */

  const sendChat = React.useCallback(
    async (message: string) => {
      const trimmed = message.trim();
      if (!trimmed) return;

      chatAbort.current?.abort();
      const controller = new AbortController();
      chatAbort.current = controller;

      const replyKey = nextKey();
      setChat((prev) => [
        ...prev,
        { key: nextKey(), role: "user", content: trimmed, streaming: false },
        { key: replyKey, role: "assistant", content: "", streaming: true },
      ]);

      const patch = (content: string, streaming: boolean) =>
        setChat((prev) =>
          prev.map((t) => (t.key === replyKey ? { ...t, content, streaming } : t)),
        );

      let reply = "";
      try {
        const res = await fetch(`/api/sessions/${sessionId}/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({ message: trimmed, recentTranscript: recentTranscript() }),
        });

        if (!res.ok || !res.body) {
          const detail = (await res.json().catch(() => null)) as
            | { error?: string; code?: string }
            | null;
          if (detail?.code === "no_credits") setFatal(OUT_OF_CREDITS);
          patch(detail?.error ?? "That request failed.", false);
          return;
        }

        for await (const frame of readSseJson<Record<string, unknown>>(res.body)) {
          if (frame.event === "delta") {
            reply += String(frame.data.text ?? "");
            patch(reply, true);
          } else if (frame.event === "error") {
            patch(reply || String(frame.data.message ?? "Chat failed."), false);
            return;
          }
        }
        patch(reply, false);
      } catch (err) {
        if (controller.signal.aborted) {
          patch(reply, false);
          return;
        }
        patch(err instanceof Error ? err.message : "Chat failed.", false);
      }
    },
    [recentTranscript, sessionId],
  );

  /* --- timers -------------------------------------------------------------- */

  // Elapsed time is derived from startedAt rather than counted up, so a tab
  // that was throttled in the background still shows the truth.
  React.useEffect(() => {
    if (phase !== "live") return;
    const tick = () => {
      if (startedAtRef.current) {
        setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  React.useEffect(() => {
    if (phase !== "live") return;
    const id = window.setInterval(() => void flush(), FLUSH_MS);
    return () => window.clearInterval(id);
  }, [flush, phase]);

  React.useEffect(() => {
    if (phase !== "live") return;

    const beat = async () => {
      try {
        const res = await fetch(`/api/sessions/${sessionId}/heartbeat`, {
          method: "POST",
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          state?: string;
          exhausted?: boolean;
          balance?: number;
        };
        if (typeof data.balance === "number") {
          setAllowance({
            seconds: secondsRemaining(data.balance),
            atElapsed: elapsedRef.current,
          });
        }
        if (data.state === "ended" || data.exhausted) {
          teardownCapture();
          answerAbort.current?.abort();
          setPhase("ended");
          setFatal(
            "Your credits ran out, so the call ended. Top up to start another one.",
          );
        }
      } catch {
        /* a missed beat is settled by the next one */
      }
    };

    const id = window.setInterval(() => void beat(), HEARTBEAT_MS);
    return () => window.clearInterval(id);
  }, [phase, sessionId, teardownCapture]);

  // A closed tab still owes the server the last few lines and an end marker.
  React.useEffect(() => {
    const onLeave = () => {
      if (phaseRef.current !== "live") return;
      void flush();
      navigator.sendBeacon?.(`/api/sessions/${sessionId}/heartbeat`);
    };
    window.addEventListener("pagehide", onLeave);
    return () => window.removeEventListener("pagehide", onLeave);
  }, [flush, sessionId]);

  React.useEffect(() => teardownCapture, [teardownCapture]);

  /* --- language changes mid-call ------------------------------------------- */

  const changeLanguage = React.useCallback(
    async (next: string) => {
      setLanguage(next);
      settings.current = { ...settings.current, language: next };
      if (phaseRef.current !== "live") return;
      for (const speaker of ["them", "me"] as const) {
        const stream = streams.current[speaker];
        if (stream) await attachStt(speaker, stream).catch(() => {});
      }
    },
    [attachStt],
  );

  /* --- push-to-talk ------------------------------------------------------------ */

  const togglePushToTalk = React.useCallback(() => {
    setPushToTalk((prev) => {
      const next = !prev;
      // Toggle microphone track
      const stream = streams.current.me;
      if (stream) {
        stream.getAudioTracks().forEach((track) => {
          track.enabled = !next; // Disable when push-to-talk is ON
        });
      }
      return next;
    });
  }, []);

  const setPushToTalkActiveState = React.useCallback((active: boolean) => {
    if (!pushToTalk) return;
    setPushToTalkActive(active);
    const stream = streams.current.me;
    if (stream) {
      stream.getAudioTracks().forEach((track) => {
        track.enabled = active;
      });
    }
  }, [pushToTalk]);

  const secondsLeft = Math.max(0, allowance.seconds - (elapsedSec - allowance.atElapsed));

  return {
    phase,
    elapsedSec,
    secondsLeft,
    turns,
    partials,
    answers,
    chat,
    status,
    notice,
    fatal,
    thinking,
    mockSpeaking,
    autoAnswer,
    language,
    answerModel,
    sttProvider,
    pushToTalk,
    pushToTalkActive,
    audioLevels,
    setAutoAnswer,
    setAnswerModel,
    setSttProvider,
    setPushToTalk,
    togglePushToTalk,
    setPushToTalkActiveState,
    changeLanguage,
    dismissNotice: () => setNotice(null),
    start,
    end,
    retrySource,
    answerLast,
    answerText,
    answerScreenshot,
    clearAnswers,
    sendChat,
    askMock,
    canScreenshot: config.mode !== "mock",
  };
}

export type LiveEngine = ReturnType<typeof useLiveEngine>;

const OUT_OF_CREDITS =
  "You are out of credits. Top up to keep answering — the transcript keeps running.";


