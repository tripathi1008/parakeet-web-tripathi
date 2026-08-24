"use client";

import * as React from "react";
import { Badge, Spinner } from "@/components/ui";
import { Markdown } from "@/lib/markdown";
import { kindLabel } from "@/lib/questions";
import { cn, formatDuration, formatOffset } from "@/lib/utils";

/* ---------------------------------------------------------------------------
   Second screen.

   Read-only by design: the phone shows what the laptop is doing and nothing
   else. Polled rather than socketed — a second of staleness is invisible on a
   mirror, and there is no connection state to nurse through a phone locking
   itself.
   --------------------------------------------------------------------------- */

type Turn = { id: string; speaker: "them" | "me"; text: string; offsetMs: number };

type Question = {
  id: string;
  text: string;
  kind: string;
  answer: string | null;
  offsetMs: number;
  latencyMs: number | null;
  answeredAt: string | null;
};

type Snapshot = {
  state: string;
  title: string;
  mode: string;
  startedAt: string | null;
  durationSec: number;
  saveTranscript: boolean;
  turns: Turn[];
  questions: Question[];
};

const POLL_MS = 1500;
/** Backed off to this once the call has ended — nothing else will change. */
const IDLE_POLL_MS = 15_000;

export function MobileMirror({
  sessionId,
  title,
}: {
  sessionId: string;
  title: string;
}) {
  const [snapshot, setSnapshot] = React.useState<Snapshot | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [tab, setTab] = React.useState<"answers" | "transcript">("answers");
  const [elapsed, setElapsed] = React.useState(0);

  const turns = React.useRef<Map<string, Turn>>(new Map());
  const cursor = React.useRef(0);
  const stopped = React.useRef(false);

  React.useEffect(() => {
    let timer: number | undefined;

    const poll = async () => {
      try {
        const res = await fetch(
          `/api/sessions/${sessionId}/live?since=${cursor.current}`,
          { cache: "no-store" },
        );
        if (!res.ok) {
          setError(
            res.status === 401
              ? "Sign in on this device to mirror the call."
              : "Could not reach the session.",
          );
          return;
        }
        const data = (await res.json()) as Snapshot;

        // Turns arrive as a window from the cursor, so they are merged by id
        // rather than replaced — a re-sent row must not duplicate.
        for (const turn of data.turns) {
          turns.current.set(turn.id, turn);
          cursor.current = Math.max(cursor.current, turn.offsetMs + 1);
        }

        setError(null);
        setSnapshot({
          ...data,
          turns: [...turns.current.values()].sort((a, b) => a.offsetMs - b.offsetMs),
        });
        stopped.current = data.state === "ended";
      } catch {
        setError("Connection lost. Retrying…");
      } finally {
        timer = window.setTimeout(poll, stopped.current ? IDLE_POLL_MS : POLL_MS);
      }
    };

    void poll();
    return () => window.clearTimeout(timer);
  }, [sessionId]);

  React.useEffect(() => {
    const startedAt = snapshot?.startedAt;
    if (!startedAt || snapshot?.state !== "live") return;
    const base = new Date(startedAt).getTime();
    const tick = () => setElapsed(Math.floor((Date.now() - base) / 1000));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [snapshot?.startedAt, snapshot?.state]);

  const live = snapshot?.state === "live";
  const questions = snapshot ? [...snapshot.questions].reverse() : [];

  return (
    <div className="flex min-h-dvh flex-col bg-landing-surface dark:bg-background">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-landing-line bg-landing-raised px-4 py-3 dark:border-border dark:bg-card">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-foreground">
            {snapshot?.title ?? title}
          </p>
          <p className="text-[11.5px] text-muted-foreground">Mirror · read only</p>
        </div>
        {live ? (
          <Badge tone="live">
            <span className="h-1.5 w-1.5 animate-live-ping rounded-full bg-red-500" />
            {formatDuration(elapsed)}
          </Badge>
        ) : (
          <Badge tone="muted">{snapshot?.state ?? "loading"}</Badge>
        )}
      </header>

      {error ? (
        <p className="border-b border-error/40 bg-error/10 px-4 py-2 text-[12.5px] text-error">
          {error}
        </p>
      ) : null}

      <nav className="flex gap-1 border-b border-landing-line bg-landing-raised px-3 dark:border-border dark:bg-card">
        {(
          [
            ["answers", "Answers"],
            ["transcript", "Transcript"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              "-mb-px border-b-2 px-3 py-2.5 text-[13.5px] font-medium transition-colors",
              tab === key
                ? "border-brand-500 text-foreground"
                : "border-transparent text-muted-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </nav>

      <main className="flex-1 px-4 py-4">
        {!snapshot ? (
          <div className="flex justify-center py-10">
            <Spinner className="h-5 w-5 text-brand-600" />
          </div>
        ) : tab === "answers" ? (
          questions.length === 0 ? (
            <p className="py-10 text-center text-[13.5px] text-muted-foreground">
              Answers appear here as questions are detected on the laptop.
            </p>
          ) : (
            <div className="space-y-3">
              {questions.map((q) => (
                <article
                  key={q.id}
                  className="rounded-2xl border border-landing-line bg-landing-raised px-4 py-3.5 dark:border-border dark:bg-card"
                >
                  <p className="text-[14.5px] leading-snug font-semibold text-foreground">
                    {q.text}
                  </p>
                  <p className="mt-1 mb-2.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="font-mono">{formatOffset(q.offsetMs)}</span>
                    <span aria-hidden>·</span>
                    <span>{kindLabel(q.kind)}</span>
                  </p>
                  {q.answer ? (
                    <Markdown text={q.answer} streaming={!q.answeredAt} />
                  ) : (
                    <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
                      <Spinner className="h-3.5 w-3.5" /> Answering…
                    </p>
                  )}
                </article>
              ))}
            </div>
          )
        ) : snapshot.turns.length === 0 ? (
          <p className="py-10 text-center text-[13.5px] text-muted-foreground">
            {snapshot.saveTranscript
              ? "Nothing transcribed yet."
              : "Save transcript is off for this session, so the mirror has no lines to show."}
          </p>
        ) : (
          <div className="space-y-2.5">
            {snapshot.turns.map((turn) => (
              <div key={turn.id}>
                <span
                  className={cn(
                    "text-[10.5px] font-semibold tracking-wide uppercase",
                    turn.speaker === "them"
                      ? "text-brand-700 dark:text-brand-400"
                      : "text-muted-foreground",
                  )}
                >
                  {turn.speaker === "them" ? "Them" : "Me"}
                </span>
                <p className="text-[13.5px] leading-relaxed text-foreground/90">
                  {turn.text}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
