import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { guardSession } from "@/lib/session-guard";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

/**
 * Snapshot of a running call, polled by the phone view at /mobile/[id].
 *
 * Polling rather than a socket: the second screen is a read-only mirror, a
 * second of staleness is invisible, and this keeps the whole feature to one
 * route handler with no connection state to manage.
 */
export async function GET(req: Request, { params }: Params) {
  const { id } = await params;
  const guard = await guardSession(id);
  if (!guard.ok) return guard.response;

  const { session } = guard;
  const since = Number(new URL(req.url).searchParams.get("since") ?? 0);
  const cursor = Number.isFinite(since) ? Math.max(0, since) : 0;

  const [turns, questions] = await Promise.all([
    db.transcriptTurn.findMany({
      where: { sessionId: id, offsetMs: { gte: cursor } },
      orderBy: { offsetMs: "asc" },
      take: 200,
      select: { id: true, speaker: true, text: true, offsetMs: true },
    }),
    // The whole question list every time: an answer streams in after its row
    // is created, so already-seen rows keep changing.
    db.detectedQuestion.findMany({
      where: { sessionId: id },
      orderBy: { offsetMs: "desc" },
      take: 12,
      select: {
        id: true,
        text: true,
        kind: true,
        answer: true,
        offsetMs: true,
        latencyMs: true,
        answeredAt: true,
      },
    }),
  ]);

  return NextResponse.json(
    {
      state: session.state,
      title: session.title,
      mode: session.mode,
      startedAt: session.startedAt,
      durationSec: session.durationSec,
      saveTranscript: session.saveTranscript,
      turns,
      questions: questions.reverse(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
