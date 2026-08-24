import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { guardSession, sseEvent, sseResponse } from "@/lib/session-guard";
import { canSpend } from "@/lib/credits";
import { MODELS, NvidiaError, chatStream } from "@/lib/nvidia";
import { answerSystemPrompt, answerUserPrompt } from "@/lib/prompts";
import { retrieveContext } from "@/lib/rag";
import type { AnswerStyle } from "@/lib/prompts";

export const runtime = "nodejs";
export const maxDuration = 120;

type Params = { params: Promise<{ id: string }> };

const bodySchema = z.object({
  text: z.string().trim().min(1).max(3000),
  kind: z
    .enum(["behavioral", "technical", "coding", "system_design", "followup", "general"])
    .default("general"),
  trigger: z.enum(["auto", "manual", "screenshot"]).default("auto"),
  offsetMs: z.number().int().min(0).default(0),
  confidence: z.number().min(0).max(1).default(0),
  /** Last few turns, oldest first, already formatted by the client. */
  recentTranscript: z.string().max(6000).optional(),
  /** data: URL of a screen capture, for coding problems shown on screen. */
  screenshot: z.string().max(8_000_000).optional(),
  /** Overrides the session default for this one answer. */
  model: z.enum(["fast", "deep"]).optional(),
});

export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const guard = await guardSession(id);
  if (!guard.ok) return guard.response;

  const { session, userId } = guard;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 },
    );
  }
  const input = parsed.data;

  if (!(await canSpend(userId))) {
    return NextResponse.json(
      { error: "You are out of credits.", code: "no_credits" },
      { status: 402 },
    );
  }

  // Recorded before the answer so a failed stream still leaves a trace of what
  // was asked — the transcript is the user's record of the call.
  const question = await db.detectedQuestion.create({
    data: {
      sessionId: id,
      text: input.text,
      kind: input.kind,
      confidence: input.confidence,
      offsetMs: input.offsetMs,
      trigger: input.trigger,
    },
    select: { id: true },
  });

  const modelKey = input.model ?? (session.answerModel === "deep" ? "deep" : "fast");
  const model = modelKey === "deep" ? MODELS.deep : MODELS.fast;

  const context = await retrieveContext({
    userId,
    query: input.text,
    resumeId: session.resumeId,
  }).catch(() => "");

  const messages = [
    {
      role: "system" as const,
      content: answerSystemPrompt({
        mode: session.mode as "interview" | "regular" | "mock",
        kind: input.kind,
        style: (session.answerStyle ?? "balanced") as AnswerStyle,
        role: session.role,
        company: session.company,
        instructions: session.instructions,
        language: session.language,
        context,
      }),
    },
    answerUserPrompt({
      question: input.text,
      recentTranscript: input.recentTranscript,
      screenshot: input.screenshot,
    }),
  ];

  const startedAt = Date.now();
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(sseEvent(event, data)));
      };

      send("meta", {
        questionId: question.id,
        model: modelKey,
        usedContext: context.length > 0,
      });

      let answer = "";
      let firstTokenMs: number | null = null;

      try {
        for await (const delta of chatStream({
          messages,
          model,
          // A screenshot needs a longer budget: it usually carries a coding
          // problem, and a truncated solution is worse than none.
          maxTokens: input.screenshot ? 1400 : modelKey === "deep" ? 1200 : 800,
          temperature: input.kind === "coding" ? 0.15 : 0.3,
          thinking: false,
          signal: req.signal,
        })) {
          if (firstTokenMs === null) {
            firstTokenMs = Date.now() - startedAt;
            send("first", { latencyMs: firstTokenMs });
          }
          answer += delta;
          send("delta", { text: delta });
        }

        const latencyMs = firstTokenMs ?? Date.now() - startedAt;

        await db.detectedQuestion.update({
          where: { id: question.id },
          data: {
            answer,
            answerModel: modelKey,
            latencyMs,
            answeredAt: new Date(),
          },
        });

        send("done", { latencyMs, chars: answer.length });
      } catch (err) {
        // An aborted request is the user pressing Clear or asking something
        // else — keep whatever streamed, and say nothing.
        const aborted =
          req.signal.aborted ||
          (err instanceof Error && err.name === "AbortError");

        if (answer) {
          await db.detectedQuestion
            .update({
              where: { id: question.id },
              data: {
                answer,
                answerModel: modelKey,
                latencyMs: firstTokenMs,
                answeredAt: new Date(),
              },
            })
            .catch(() => {});
        }

        if (!aborted) {
          send("error", {
            message:
              err instanceof NvidiaError
                ? err.status === 429
                  ? "NVIDIA rate limit hit. Wait a moment and press Answer again."
                  : `The model returned ${err.status}. Press Answer to retry.`
                : err instanceof Error
                  ? err.message
                  : "The answer stream failed.",
          });
        }
      } finally {
        try {
          controller.close();
        } catch {
          /* already closed by the client disconnecting */
        }
      }
    },
  });

  return sseResponse(stream);
}
