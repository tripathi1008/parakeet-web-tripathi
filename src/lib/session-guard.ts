import "server-only";

import { NextResponse } from "next/server";
import { db } from "./db";
import { getSessionUser } from "./auth";

/** Full session record the live-call routes need. */
export type GuardedSession = Awaited<ReturnType<typeof loadSession>>;

async function loadSession(id: string, userId: string) {
  return db.callSession.findFirst({
    where: { id, userId },
    select: {
      id: true,
      userId: true,
      title: true,
      mode: true,
      state: true,
      role: true,
      company: true,
      instructions: true,
      language: true,
      autoAnswer: true,
      answerModel: true,
      answerStyle: true,
      resumeId: true,
      saveTranscript: true,
      startedAt: true,
      endedAt: true,
      durationSec: true,
      creditsUsed: true,
      notes: true,
    },
  });
}

type Guarded =
  | { ok: true; session: NonNullable<GuardedSession>; userId: string }
  | { ok: false; response: NextResponse };

/**
 * Every live-call route starts here. Route handlers cannot redirect usefully —
 * a fetch would follow it and the caller would try to parse a sign-in page —
 * so this returns a status instead.
 */
export async function guardSession(id: string): Promise<Guarded> {
  const user = await getSessionUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Not signed in" }, { status: 401 }),
    };
  }

  const session = await loadSession(id, user.id);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Session not found" }, { status: 404 }),
    };
  }

  return { ok: true, session, userId: user.id };
}

/** SSE response with the headers proxies need to not buffer the stream. */
export function sseResponse(stream: ReadableStream<Uint8Array>): Response {
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

export function sseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}
