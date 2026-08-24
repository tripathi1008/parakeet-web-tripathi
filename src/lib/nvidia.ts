import "server-only";

/* ---------------------------------------------------------------------------
   NVIDIA NIM client (build.nvidia.com).

   The endpoint is OpenAI-compatible, so this is a thin fetch wrapper rather
   than the openai SDK — it keeps the dependency list short and lets us pass
   `chat_template_kwargs`, which is Nemotron-specific and not in the SDK types.
   --------------------------------------------------------------------------- */

const BASE_URL =
  process.env.NVIDIA_BASE_URL?.replace(/\/+$/, "") ??
  "https://integrate.api.nvidia.com/v1";

export const MODELS = {
  /** ~1s first token. Used for every live answer. */
  fast: process.env.NVIDIA_MODEL_FAST ?? "nvidia/nemotron-3.5-lightning-30b-a3b",
  /** ~10s. Used for post-call notes, where depth beats latency. */
  deep: process.env.NVIDIA_MODEL_DEEP ?? "nvidia/nemotron-3-ultra-550b-a55b",
  embed: process.env.NVIDIA_MODEL_EMBED ?? "nvidia/nemotron-3-embed-1b",
} as const;

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content:
    | string
    | Array<
        | { type: "text"; text: string }
        | { type: "image_url"; image_url: { url: string } }
      >;
};

export class NvidiaError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body?: string,
  ) {
    super(message);
    this.name = "NvidiaError";
  }
}

function apiKey(): string {
  const key = process.env.NVIDIA_API_KEY;
  if (!key) {
    throw new NvidiaError(
      "NVIDIA_API_KEY is not set — add it to .env.local (see .env.example)",
      500,
    );
  }
  return key;
}

export function hasNvidiaKey(): boolean {
  return Boolean(process.env.NVIDIA_API_KEY);
}

type ChatOptions = {
  messages: ChatMessage[];
  model?: string;
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  /**
   * Nemotron emits a reasoning trace by default, which would both slow the
   * first visible token and leak deliberation into the answer pane. Answers
   * always disable it; notes leave it on.
   */
  thinking?: boolean;
  signal?: AbortSignal;
};

function body(opts: ChatOptions, stream: boolean) {
  return JSON.stringify({
    model: opts.model ?? MODELS.fast,
    messages: opts.messages,
    temperature: opts.temperature ?? 0.3,
    top_p: opts.topP ?? 0.9,
    max_tokens: opts.maxTokens ?? 900,
    stream,
    chat_template_kwargs: { thinking: opts.thinking ?? false },
  });
}

async function post(path: string, payload: string, signal?: AbortSignal) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      "Content-Type": "application/json",
      Accept: path.includes("embed") ? "application/json" : "text/event-stream",
    },
    body: payload,
    signal,
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new NvidiaError(
      `NVIDIA API returned ${res.status}`,
      res.status,
      text.slice(0, 600),
    );
  }
  return res;
}

/** Whole completion at once. For notes, titles, mock questions. */
export async function chat(opts: ChatOptions): Promise<string> {
  const res = await post("/chat/completions", body(opts, false), opts.signal);
  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return json.choices?.[0]?.message?.content?.trim() ?? "";
}

/**
 * Token deltas as they arrive. The live answer pane depends on this — the
 * perceived latency of the product is time-to-first-delta, not total time.
 */
export async function* chatStream(
  opts: ChatOptions,
): AsyncGenerator<string, void, unknown> {
  const res = await post("/chat/completions", body(opts, true), opts.signal);
  if (!res.body) return;

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      // SSE frames are newline-delimited; a chunk can split one mid-way, so
      // the trailing partial line stays in the buffer.
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;

        const data = trimmed.slice(5).trim();
        if (!data || data === "[DONE]") continue;

        try {
          const parsed = JSON.parse(data) as {
            choices?: { delta?: { content?: string } }[];
          };
          const delta = parsed.choices?.[0]?.delta?.content;
          if (delta) yield delta;
        } catch {
          // A malformed frame is not worth killing a live answer over.
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/** Embeddings for CV / document retrieval. `passage` to index, `query` to search. */
export async function embed(
  input: string[],
  inputType: "passage" | "query" = "passage",
): Promise<number[][]> {
  if (input.length === 0) return [];

  const res = await post(
    "/embeddings",
    JSON.stringify({
      model: MODELS.embed,
      input,
      input_type: inputType,
      encoding_format: "float",
      truncate: "END",
    }),
  );

  const json = (await res.json()) as {
    data?: { index: number; embedding: number[] }[];
  };

  const out: number[][] = new Array(input.length).fill(null);
  for (const row of json.data ?? []) out[row.index] = row.embedding;
  return out.map((v) => v ?? []);
}
