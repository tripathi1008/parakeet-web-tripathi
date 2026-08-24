import { NextResponse } from "next/server";
import { z } from "zod";
import { guardSession } from "@/lib/session-guard";
import { submitFeedback, type FeedbackRating } from "@/lib/feedback";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

const bodySchema = z.object({
  answerId: z.string(),
  rating: z.enum(["helpful", "partially", "not_helpful", "incorrect"]),
  comment: z.string().max(1000).optional(),
  questionText: z.string(),
  answerText: z.string(),
  questionKind: z.string(),
  modelUsed: z.string(),
});

export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const guard = await guardSession(id);
  if (!guard.ok) return guard.response;

  const { userId } = guard;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const data = {
    ...parsed.data,
    sessionId: id,
    userId,
  };

  try {
    await submitFeedback(data);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to submit feedback" },
      { status: 500 }
    );
  }
}