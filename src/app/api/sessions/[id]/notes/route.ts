import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { guardSession } from "@/lib/session-guard";
import { MODELS, chat } from "@/lib/nvidia";
import { NOTES_SYSTEM_PROMPT, TITLE_PROMPT } from "@/lib/prompts";
import { formatOffset } from "@/lib/utils";

export const runtime = "nodejs";
/** The deep model takes ~10s, and a long transcript takes longer. */
export const maxDuration = 300;

type Params = { params: Promise<{ id: string }> };

/**
 * Post-call AI Notes. Runs on the deep model with reasoning left on — nobody
 * is waiting on a token here, and the quality difference is the point.
 */
export async function POST(_req: Request, { params }: Params) {
  const { id } = await params;
  const guard = await guardSession(id);
  if (!guard.ok) return guard.response;

  const { session } = guard;

  const [turns, questions] = await Promise.all([
    db.transcriptTurn.findMany({
      where: { sessionId: id },
      orderBy: { offsetMs: "asc" },
      select: { speaker: true, text: true, offsetMs: true },
    }),
    db.detectedQuestion.findMany({
      where: { sessionId: id },
      orderBy: { offsetMs: "asc" },
      select: { text: true, kind: true },
    }),
  ]);

  if (turns.length === 0) {
    return NextResponse.json(
      {
        error: session.saveTranscript
          ? "There is no transcript to write notes from."
          : "Save transcript was off for this session, so there is nothing to write notes from.",
      },
      { status: 400 },
    );
  }

  const transcript = turns
    .map(
      (turn) =>
        `[${formatOffset(turn.offsetMs)}] ${
          turn.speaker === "them" ? "Interviewer" : "Me"
        }: ${turn.text}`,
    )
    .join("\n");

  const questionList = questions.length
    ? `\n\nQuestions the detector picked up:\n${questions
        .map((q) => `- (${q.kind}) ${q.text}`)
        .join("\n")}`
    : "";

  const header = [
    session.role ? `Role: ${session.role}` : null,
    session.company ? `Company: ${session.company}` : null,
    `Mode: ${session.mode}`,
    session.instructions ? `The candidate's own notes: ${session.instructions}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const notes = await chat({
      model: MODELS.deep,
      temperature: 0.35,
      maxTokens: 2200,
      // Left on deliberately: this is the one call where deliberation buys
      // something and no one is watching the clock.
      thinking: true,
      messages: [
        { role: "system", content: NOTES_SYSTEM_PROMPT },
        {
          role: "user",
          content: `${header}\n\nTranscript:\n${transcript.slice(0, 60000)}${questionList}`,
        },
      ],
    });

    if (!notes.trim()) {
      return NextResponse.json(
        { error: "The model returned empty notes. Try again." },
        { status: 502 },
      );
    }

    // Rename a session still carrying its placeholder title, now that there is
    // a transcript to name it from.
    const isPlaceholder = ["Interview session", "Meeting", "Mock interview"].includes(
      session.title,
    );
    let title = session.title;
    if (isPlaceholder) {
      title =
        (
          await chat({
            model: MODELS.fast,
            temperature: 0.4,
            maxTokens: 24,
            thinking: false,
            messages: [
              { role: "system", content: TITLE_PROMPT },
              { role: "user", content: transcript.slice(0, 4000) },
            ],
          }).catch(() => "")
        )
          .replace(/["'.]/g, "")
          .trim()
          .slice(0, 60) || session.title;
    }

    await db.callSession.update({
      where: { id },
      data: { notes, title },
    });

    return NextResponse.json({ notes, title });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not generate notes. Try again.",
      },
      { status: 502 },
    );
  }
}
