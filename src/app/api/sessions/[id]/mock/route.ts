import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { guardSession } from "@/lib/session-guard";
import { canSpend } from "@/lib/credits";
import { MODELS, chat } from "@/lib/nvidia";
import { mockSystemPrompt } from "@/lib/prompts";
import { fullResumeText } from "@/lib/rag";

export const runtime = "nodejs";
export const maxDuration = 60;

type Params = { params: Promise<{ id: string }> };

/**
 * Next question from the AI interviewer in mock mode.
 *
 * Not streamed: the question is one or two sentences and the browser speaks it
 * aloud, so there is nothing to show until the whole line exists.
 */
export async function POST(_req: Request, { params }: Params) {
  const { id } = await params;
  const guard = await guardSession(id);
  if (!guard.ok) return guard.response;

  const { session, userId } = guard;

  if (session.mode !== "mock") {
    return NextResponse.json(
      { error: "This is not a mock session" },
      { status: 400 },
    );
  }
  if (!(await canSpend(userId))) {
    return NextResponse.json(
      { error: "You are out of credits.", code: "no_credits" },
      { status: 402 },
    );
  }

  const turns = await db.transcriptTurn.findMany({
    where: { sessionId: id },
    orderBy: { offsetMs: "asc" },
    take: 60,
    select: { speaker: true, text: true },
  });

  const context = session.resumeId ? await fullResumeText(session.resumeId, 4000) : "";

  const question = await chat({
    model: MODELS.fast,
    temperature: 0.75,
    maxTokens: 160,
    thinking: false,
    messages: [
      {
        role: "system",
        content: mockSystemPrompt({
          role: session.role,
          company: session.company,
          instructions: session.instructions,
          context,
        }),
      },
      ...turns.map((turn) => ({
        // "them" is the interviewer, which in a mock session is the model itself.
        role: turn.speaker === "them" ? ("assistant" as const) : ("user" as const),
        content: turn.text,
      })),
      ...(turns.length === 0
        ? [{ role: "user" as const, content: "(the candidate has joined the call)" }]
        : []),
    ],
  });

  const text = question.replace(/^["“]|["”]$/g, "").trim();
  if (!text) {
    return NextResponse.json(
      { error: "The interviewer had nothing to ask — try again." },
      { status: 502 },
    );
  }

  const offsetMs = session.startedAt ? Date.now() - session.startedAt.getTime() : 0;

  if (session.saveTranscript) {
    await db.transcriptTurn.create({
      data: {
        sessionId: id,
        speaker: "them",
        text,
        offsetMs,
        confidence: 1,
        provider: "mock-interviewer",
      },
    });
  }

  return NextResponse.json({ text, offsetMs });
}
