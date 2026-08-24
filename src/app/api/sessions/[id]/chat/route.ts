import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { guardSession, sseEvent, sseResponse } from "@/lib/session-guard";
import { canSpend } from "@/lib/credits";
import { MODELS, chatStream } from "@/lib/nvidia";
import { chatSystemPrompt } from "@/lib/prompts";
import { retrieveContext } from "@/lib/rag";

export const runtime = "nodejs";
export const maxDuration = 120;

type Params = { params: Promise<{ id: string }> };

const bodySchema = z.object({
  message: z.string().trim().min(1).max(4000),
  recentTranscript: z.string().max(8000).optional(),
});

/** The "Ask AI" tab: free-form chat, with the call's transcript as context. */
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const guard = await guardSession(id);
  if (!guard.ok) return guard.response;

  const { session, userId } = guard;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (!(await canSpend(userId))) {
    return NextResponse.json(
      { error: "You are out of credits.", code: "no_credits" },
      { status: 402 },
    );
  }

  const { message, recentTranscript } = parsed.data;

  await db.chatMessage.create({
    data: { sessionId: id, role: "user", content: message },
  });

  const [history, context] = await Promise.all([
    db.chatMessage.findMany({
      where: { sessionId: id },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: { role: true, content: true },
    }),
    retrieveContext({
      userId,
      query: message,
      resumeId: session.resumeId,
      limit: 4,
    }).catch(() => ""),
  ]);

  const messages = [
    { role: "system" as const, content: chatSystemPrompt({ context }) },
    ...(recentTranscript?.trim()
      ? [
          {
            role: "system" as const,
            content: `Live transcript so far:\n${recentTranscript.trim()}`,
          },
        ]
      : []),
    ...history
      .reverse()
      .map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
  ];

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, data: unknown) =>
        controller.enqueue(encoder.encode(sseEvent(event, data)));

      let reply = "";
      try {
        for await (const delta of chatStream({
          messages,
          model: MODELS.fast,
          maxTokens: 700,
          thinking: false,
          signal: req.signal,
        })) {
          reply += delta;
          send("delta", { text: delta });
        }

        if (reply.trim()) {
          await db.chatMessage.create({
            data: { sessionId: id, role: "assistant", content: reply },
          });
        }
        send("done", {});
      } catch (err) {
        if (!req.signal.aborted) {
          send("error", {
            message: err instanceof Error ? err.message : "Chat failed",
          });
        }
      } finally {
        try {
          controller.close();
        } catch {
          /* client gone */
        }
      }
    },
  });

  return sseResponse(stream);
}
