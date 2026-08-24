import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Radio } from "lucide-react";
import { Button, EmptyState } from "@/components/ui";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { SessionsTable, type SessionRow } from "@/components/app/sessions-table";
import { NewSessionDialog } from "@/components/app/new-session-dialog";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Call Sessions" };

const FILTERS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "ended", label: "Ended" },
] as const;

type Search = { new?: string; filter?: string };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const user = await requireUser();
  const { new: showNew, filter: rawFilter } = await searchParams;
  const filter = FILTERS.some((f) => f.key === rawFilter) ? rawFilter! : "all";

  const stateWhere =
    filter === "active"
      ? { state: { in: ["ready", "live"] } }
      : filter === "ended"
        ? { state: "ended" }
        : {};

  const [sessions, counts, profile] = await Promise.all([
    db.callSession.findMany({
      where: { userId: user.id, ...stateWhere },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        title: true,
        mode: true,
        state: true,
        role: true,
        company: true,
        durationSec: true,
        creditsUsed: true,
        saveTranscript: true,
        createdAt: true,
        _count: { select: { questions: true } },
      },
    }),
    db.callSession.groupBy({
      by: ["state"],
      where: { userId: user.id },
      _count: { _all: true },
    }),
    db.user.findUniqueOrThrow({
      where: { id: user.id },
      select: {
        language: true,
        answerModel: true,
        answerStyle: true,
        autoAnswer: true,
      },
    }),
  ]);

  const total = counts.reduce((sum, row) => sum + row._count._all, 0);
  const countFor = (key: string) => {
    if (key === "all") return total;
    if (key === "ended")
      return counts.find((c) => c.state === "ended")?._count._all ?? 0;
    return counts
      .filter((c) => c.state !== "ended")
      .reduce((sum, row) => sum + row._count._all, 0);
  };

  // Only queried when the dialog is actually open.
  const resumes = showNew
    ? await db.document.findMany({
        where: { userId: user.id, kind: "resume", status: "ready" },
        orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
        select: { id: true, name: true, isDefault: true },
      })
    : [];

  return (
    <>
      <PageHeader
        title="Call Sessions"
        description="Every interview and meeting you have run, with its transcript, questions and notes."
        actions={
          <Button href="/dashboard?new=1">
            <Plus className="h-4 w-4" />
            New session
          </Button>
        }
      />

      <PageBody className="space-y-4">
        <div className="flex items-center gap-1 rounded-xl border border-border bg-muted/50 p-1 w-fit">
          {FILTERS.map((option) => {
            const active = option.key === filter;
            return (
              <Link
                key={option.key}
                href={option.key === "all" ? "/dashboard" : `/dashboard?filter=${option.key}`}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors",
                  active
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {option.label}
                <span
                  className={cn(
                    "ml-1.5 font-mono text-[11.5px]",
                    active ? "text-brand-600 dark:text-brand-400" : "text-muted-foreground/70",
                  )}
                >
                  {countFor(option.key)}
                </span>
              </Link>
            );
          })}
        </div>

        {sessions.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card">
            <EmptyState
              icon={<Radio className="h-5 w-5" />}
              title={total === 0 ? "No sessions yet" : "Nothing matches this filter"}
              description={
                total === 0
                  ? "Start a session, share the tab your call is on, and answers appear as questions get asked."
                  : "Try a different filter to see the rest of your sessions."
              }
              action={
                total === 0 ? (
                  <Button href="/dashboard?new=1">
                    <Plus className="h-4 w-4" />
                    New session
                  </Button>
                ) : (
                  <Button href="/dashboard" variant="outline">
                    Show all
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <SessionsTable sessions={sessions as SessionRow[]} />
        )}
      </PageBody>

      {showNew ? <NewSessionDialog resumes={resumes} defaults={profile} /> : null}
    </>
  );
}
