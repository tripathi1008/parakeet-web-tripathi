import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { guardSession } from "@/lib/session-guard";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

const bodySchema = z.object({
  turns: z
    .array(
      z.object({
        speaker: z.enum(["them", "me"]),
        text: z.string().trim().min(1).max(4000),
        offsetMs: z.number().int().min(0).max(24 * 60 * 60 * 1000),
        confidence: z.number().min(0).max(1).default(0),
        provider: z.string().max(24).default(""),
      }),
    )
    .min(1)
    .max(50),
});

/**
 * Persists finalised transcript lines. The live page batches these — one
 * request per line would mean a database write every couple of seconds on the
 * same connection the answer stream is using.
 */
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const guard = await guardSession(id);
  if (!guard.ok) return guard.response;

  // "Save transcript" off means exactly that: accept the request so the live
  // UI keeps working, but write nothing.
  if (!guard.session.saveTranscript) {
    return NextResponse.json({ saved: 0, skipped: true });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 },
    );
  }

  const result = await db.transcriptTurn.createMany({
    data: parsed.data.turns.map((turn) => ({
      sessionId: id,
      speaker: turn.speaker,
      text: turn.text,
      offsetMs: turn.offsetMs,
      confidence: turn.confidence,
      provider: turn.provider,
      isFinal: true,
    })),
  });

  return NextResponse.json({ saved: result.count });
}
