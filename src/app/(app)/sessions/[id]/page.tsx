import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Radio } from "lucide-react";
import { Badge, Button, EmptyState } from "@/components/ui";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { NotesPanel } from "@/components/app/notes-panel";
import { Markdown } from "@/lib/markdown";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { kindLabel } from "@/lib/questions";
import { cn, formatCredits, formatDate, formatDuration, formatOffset } from "@/lib/utils";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
};

const TABS = [
  { key: "notes", label: "AI Notes" },
  { key: "questions", label: "Questions" },
  { key: "transcript", label: "Transcript" },
  { key: "details", label: "Details" },
] as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const user = await requireUser();
  const session = await db.callSession.findFirst({
    where: { id, userId: user.id },
    select: { title: true },
  });
  return { title: session?.title ?? "Session" };
}

export default async function SessionDetailPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { tab: rawTab } = await searchParams;
  const tab = TABS.some((t) => t.key === rawTab) ? rawTab! : "notes";

  const user = await requireUser();

  const session = await db.callSession.findFirst({
    where: { id, userId: user.id },
    select: {
      id: true,
      title: true,
      mode: true,
      state: true,
      role: true,
      company: true,
      instructions: true,
      language: true,
      answerModel: true,
      answerStyle: true,
      saveTranscript: true,
      startedAt: true,
      endedAt: true,
      durationSec: true,
      creditsUsed: true,
      notes: true,
      createdAt: true,
      resumeId: true,
    },
  });

  if (!session) notFound();

  // Only what the chosen tab needs: a two-hour transcript is thousands of rows.
  const [questions, turns, counts, resume] = await Promise.all([
    tab === "questions" || tab === "notes"
      ? db.detectedQuestion.findMany({
          where: { sessionId: id },
          orderBy: { offsetMs: "asc" },
          select: {
            id: true,
            text: true,
            kind: true,
            answer: true,
            offsetMs: true,
            latencyMs: true,
            answerModel: true,
            trigger: true,
          },
        })
      : Promise.resolve([]),
    tab === "transcript"
      ? db.transcriptTurn.findMany({
          where: { sessionId: id },
          orderBy: { offsetMs: "asc" },
          select: { id: true, speaker: true, text: true, offsetMs: true },
        })
      : Promise.resolve([]),
    Promise.all([
      db.detectedQuestion.count({ where: { sessionId: id } }),
      db.transcriptTurn.count({ where: { sessionId: id } }),
    ]),
    session.resumeId
      ? db.document.findFirst({
          where: { id: session.resumeId, userId: user.id },
          select: { name: true },
        })
      : Promise.resolve(null),
  ]);

  const [questionCount, turnCount] = counts;
  const live = session.state === "live";

  return (
    <>
      <PageHeader
        title={session.title}
        description={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{MODE_LABEL[session.mode as keyof typeof MODE_LABEL] ?? session.mode}</span>
            {session.startedAt ? (
              <>
                <span aria-hidden>·</span>
                <span>{formatDate(session.startedAt)}</span>
              </>
            ) : null}
            {session.durationSec ? (
              <>
                <span aria-hidden>·</span>
                <span>{formatDuration(session.durationSec)}</span>
              </>
            ) : null}
            <span aria-hidden>·</span>
            <span>{formatCredits(session.creditsUsed)} credits</span>
          </span>
        }
        actions={
          <>
            {live ? (
              <Button href={`/live/${session.id}`} size="sm">
                <Radio className="h-4 w-4" /> Rejoin
              </Button>
            ) : session.state === "ready" ? (
              <Button href={`/live/${session.id}`} size="sm">
                Start
              </Button>
            ) : null}
            <Button
              href={`/api/sessions/${session.id}/export?format=md`}
              variant="outline"
              size="sm"
            >
              <Download className="h-4 w-4" /> Export
            </Button>
          </>
        }
      />

      <nav className="flex gap-1 overflow-x-auto border-b border-border px-5 sm:px-8">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/sessions/${session.id}?tab=${t.key}`}
            scroll={false}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-3 py-2.5 text-[13.5px] font-medium transition-colors",
              tab === t.key
                ? "border-brand-500 text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
            {t.key === "questions" && questionCount ? (
              <span className="ml-1.5 text-[12px] text-muted-foreground">
                {questionCount}
              </span>
            ) : null}
          </Link>
        ))}
      </nav>

      <PageBody>
        {tab === "notes" ? (
          <div className="max-w-3xl">
            <NotesPanel
              sessionId={session.id}
              initialNotes={session.notes}
              canGenerate={turnCount > 0}
              reason={
                session.saveTranscript
                  ? "Nothing was transcribed in this call, so there is nothing to write notes from."
                  : "Save transcript was off for this session, so there is no record to write notes from."
              }
            />
          </div>
        ) : null}

        {tab === "questions" ? (
          questions.length === 0 ? (
            <EmptyState
              title="No questions were detected"
              description="Questions the other side asked show up here with the answer that was generated."
            />
          ) : (
            <ol className="max-w-3xl space-y-3">
              {questions.map((q, index) => (
                <li
                  key={q.id}
                  className="rounded-2xl border border-landing-line bg-landing-raised px-4 py-4 dark:border-border dark:bg-card"
                >
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className="text-[12px] font-semibold text-muted-foreground">
                      {index + 1}.
                    </span>
                    <p className="min-w-0 flex-1 text-[14.5px] font-semibold text-foreground">
                      {q.text}
                    </p>
                  </div>
                  <div className="mt-1.5 mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 pl-5 text-[11.5px] text-muted-foreground">
                    <span className="font-mono">{formatOffset(q.offsetMs)}</span>
                    <span aria-hidden>·</span>
                    <span>{kindLabel(q.kind)}</span>
                    {q.trigger !== "auto" ? (
                      <>
                        <span aria-hidden>·</span>
                        <span>{q.trigger}</span>
                      </>
                    ) : null}
                    {q.answerModel ? (
                      <>
                        <span aria-hidden>·</span>
                        <span>{q.answerModel} model</span>
                      </>
                    ) : null}
                    {q.latencyMs ? (
                      <>
                        <span aria-hidden>·</span>
                        <span>{q.latencyMs}ms</span>
                      </>
                    ) : null}
                  </div>
                  <div className="pl-5">
                    {q.answer?.trim() ? (
                      <Markdown text={q.answer} />
                    ) : (
                      <p className="text-[13px] text-muted-foreground italic">
                        No answer was generated for this one.
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )
        ) : null}

        {tab === "transcript" ? (
          turns.length === 0 ? (
            <EmptyState
              title="No transcript"
              description={
                session.saveTranscript
                  ? "Nothing was recognised during this call."
                  : "Save transcript was off, so nothing was written to your account."
              }
            />
          ) : (
            <div className="max-w-3xl space-y-3">
              {turns.map((turn) => (
                <div key={turn.id} className="flex gap-3">
                  <span className="w-11 shrink-0 pt-0.5 font-mono text-[11px] text-muted-foreground">
                    {formatOffset(turn.offsetMs)}
                  </span>
                  <div className="min-w-0">
                    <span
                      className={cn(
                        "text-[11px] font-semibold tracking-wide uppercase",
                        turn.speaker === "them"
                          ? "text-brand-700 dark:text-brand-400"
                          : "text-muted-foreground",
                      )}
                    >
                      {turn.speaker === "them" ? "Them" : "Me"}
                    </span>
                    <p className="text-[14px] leading-relaxed text-foreground/90">
                      {turn.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : null}

        {tab === "details" ? (
          <dl className="max-w-2xl divide-y divide-border rounded-2xl border border-landing-line bg-landing-raised px-4 dark:border-border dark:bg-card">
            <Row label="Mode">
              {MODE_LABEL[session.mode as keyof typeof MODE_LABEL] ?? session.mode}
            </Row>
            <Row label="State">
              <Badge tone={live ? "live" : session.state === "ready" ? "brand" : "muted"}>
                {session.state}
              </Badge>
            </Row>
            {session.role ? <Row label="Role">{session.role}</Row> : null}
            {session.company ? <Row label="Company">{session.company}</Row> : null}
            <Row label="Language">{session.language}</Row>
            <Row label="Answer model">{session.answerModel}</Row>
            <Row label="Answer style">{session.answerStyle}</Row>
            <Row label="CV used">{resume?.name ?? "None"}</Row>
            <Row label="Save transcript">{session.saveTranscript ? "On" : "Off"}</Row>
            <Row label="Created">{formatDate(session.createdAt)}</Row>
            {session.startedAt ? (
              <Row label="Started">{formatDate(session.startedAt)}</Row>
            ) : null}
            {session.endedAt ? (
              <Row label="Ended">{formatDate(session.endedAt)}</Row>
            ) : null}
            <Row label="Duration">{formatDuration(session.durationSec)}</Row>
            <Row label="Credits used">{formatCredits(session.creditsUsed)}</Row>
            <Row label="Lines transcribed">{turnCount}</Row>
            <Row label="Questions detected">{questionCount}</Row>
            {session.instructions ? (
              <Row label="Context given">
                <span className="whitespace-pre-wrap">{session.instructions}</span>
              </Row>
            ) : null}
            <Row label="Export">
              <span className="flex gap-3">
                <a
                  href={`/api/sessions/${session.id}/export?format=md`}
                  className="underline hover:text-foreground"
                >
                  Markdown
                </a>
                <a
                  href={`/api/sessions/${session.id}/export?format=json`}
                  className="underline hover:text-foreground"
                >
                  JSON
                </a>
              </span>
            </Row>
          </dl>
        ) : null}
      </PageBody>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-3 sm:flex-row sm:gap-4">
      <dt className="w-40 shrink-0 text-[13px] text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-[13.5px] text-foreground">{children}</dd>
    </div>
  );
}

const MODE_LABEL = {
  interview: "Interview",
  regular: "Meeting",
  mock: "Mock interview",
} as const;
