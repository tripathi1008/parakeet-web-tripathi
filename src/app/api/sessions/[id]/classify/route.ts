import { NextResponse } from "next/server";
import { z } from "zod";
import { guardSession } from "@/lib/session-guard";
import { chat, MODELS } from "@/lib/nvidia";
import { QUESTION_CLASSIFIER_PROMPT } from "@/lib/prompts";
import { classifyKind } from "@/lib/questions";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

const bodySchema = z.object({
  text: z.string().trim().min(1).max(1200),
});

/**
 * Second opinion on a transcript line the client-side heuristic could not
 * call. Kept to a handful of output tokens: this sits between the interviewer
 * finishing their sentence and the answer starting to stream.
 */
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const guard = await guardSession(id);
  if (!guard.ok) return guard.response;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const { text } = parsed.data;

  try {
    const raw = await chat({
      model: MODELS.fast,
      temperature: 0,
      maxTokens: 24,
      thinking: false,
      messages: [
        { role: "system", content: QUESTION_CLASSIFIER_PROMPT },
        { role: "user", content: text },
      ],
    });

    const match = /\{[\s\S]*\}/.exec(raw);
    const verdict = match
      ? (JSON.parse(match[0]) as { q?: boolean; kind?: string })
      : null;

    return NextResponse.json({
      isQuestion: Boolean(verdict?.q),
      kind: verdict?.kind ?? classifyKind(text),
    });
  } catch {
    // A classifier outage must not silence the whole feature — assume the
    // borderline line was a question and let the user dismiss the card.
    return NextResponse.json({ isQuestion: true, kind: classifyKind(text) });
  }
}
