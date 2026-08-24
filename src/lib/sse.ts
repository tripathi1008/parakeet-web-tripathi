/* ---------------------------------------------------------------------------
   Reading Server-Sent Events from a POST.

   EventSource only does GET, and every stream here carries a body — the
   question, the screenshot, the recent transcript. So the client reads the
   response stream itself, which is about twenty lines of framing.
   --------------------------------------------------------------------------- */

export type SseFrame = { event: string; data: string };

/**
 * Yields one frame per `event:`/`data:` pair. A chunk can split a frame
 * anywhere, including mid-word inside the JSON, so anything after the last
 * blank line is held back until the next chunk arrives.
 */
export async function* readSse(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<SseFrame> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      let boundary = buffer.indexOf("\n\n");
      while (boundary !== -1) {
        const frame = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        const parsed = parseFrame(frame);
        if (parsed) yield parsed;
        boundary = buffer.indexOf("\n\n");
      }
    }

    // A server that closes without a trailing blank line still owes us its
    // last frame.
    const tail = parseFrame(buffer);
    if (tail) yield tail;
  } finally {
    reader.releaseLock();
  }
}

function parseFrame(raw: string): SseFrame | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let event = "message";
  const data: string[] = [];

  for (const line of trimmed.split("\n")) {
    if (line.startsWith(":")) continue; // comment / keep-alive
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
  }

  if (data.length === 0) return null;
  return { event, data: data.join("\n") };
}

/** `readSse` plus JSON parsing, skipping frames whose payload is malformed. */
export async function* readSseJson<T = unknown>(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<{ event: string; data: T }> {
  for await (const frame of readSse(body)) {
    try {
      yield { event: frame.event, data: JSON.parse(frame.data) as T };
    } catch {
      /* a half-written frame is not worth aborting the stream over */
    }
  }
}
