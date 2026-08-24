import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getBalance } from "@/lib/credits";
import { secondsRemaining } from "@/lib/billing";
import { LiveView } from "@/components/live/live-view";

export const metadata: Metadata = {
  title: "Live session",
  // Nothing here should ever be indexed or previewed.
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ id: string }> };

/**
 * The live call.
 *
 * Deliberately outside the (app) route group: no sidebar, no chrome, full
 * viewport height. During a call the answer is the only thing on screen that
 * matters.
 */
export default async function LiveSessionPage({ params }: Props) {
  const { id } = await params;
  const user = await requireUser();

  const [session, templates] = await Promise.all([
    db.callSession.findFirst({
      where: { id, userId: user.id },
      select: {
        id: true,
        title: true,
        mode: true,
        state: true,
        role: true,
        company: true,
        language: true,
        autoAnswer: true,
        answerModel: true,
        saveTranscript: true,
        startedAt: true,
        resumeId: true,
      },
    }),
    db.answerTemplate.findMany({
      where: { userId: user.id },
      orderBy: [{ category: "asc" }, { name: "asc" }],
      select: { id: true, name: true, content: true, category: true },
    }),
  ]);

  if (!session) notFound();

  const balance = await getBalance(user.id);

  return (
    <LiveView
      sessionId={session.id}
      title={session.title}
      role={session.role}
      company={session.company}
      mode={session.mode as "interview" | "regular" | "mock"}
      state={session.state as "ready" | "live" | "ended"}
      language={session.language}
      autoAnswer={session.autoAnswer}
      answerModel={session.answerModel === "deep" ? "deep" : "fast"}
      sttProvider={(user.sttProvider as "auto" | "sidecar" | "browser") ?? "auto"}
      saveTranscript={session.saveTranscript}
      startedAt={session.startedAt?.toISOString() ?? null}
      secondsAllowed={secondsRemaining(balance)}
      hasResume={Boolean(session.resumeId)}
      sidecarUrl={process.env.STT_SIDECAR_URL}
      templates={templates}
    />
  );
}
