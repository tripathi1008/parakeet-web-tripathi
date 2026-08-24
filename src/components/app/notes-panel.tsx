"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button, Spinner } from "@/components/ui";
import { Markdown } from "@/lib/markdown";

/**
 * AI Notes for a finished call.
 *
 * The generate button lives on the client because the request takes ten to
 * thirty seconds on the deep model — long enough that a server action's
 * pending state would leave the page looking hung.
 */
export function NotesPanel({
  sessionId,
  initialNotes,
  canGenerate,
  reason,
}: {
  sessionId: string;
  initialNotes: string | null;
  canGenerate: boolean;
  reason: string;
}) {
  const router = useRouter();
  const [notes, setNotes] = React.useState(initialNotes);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const generate = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/notes`, { method: "POST" });
      const data = (await res.json()) as { notes?: string; error?: string };
      if (!res.ok || !data.notes) {
        setError(data.error ?? "Could not generate notes.");
        return;
      }
      setNotes(data.notes);
      // The route may also have renamed the session from its placeholder title.
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate notes.");
    } finally {
      setBusy(false);
    }
  };

  if (!canGenerate && !notes) {
    return (
      <p className="rounded-2xl border border-landing-line bg-landing-sunken px-4 py-6 text-center text-[13.5px] text-muted-foreground dark:border-border dark:bg-secondary/40">
        {reason}
      </p>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button onClick={generate} disabled={busy} size="sm">
          {busy ? (
            <>
              <Spinner /> Writing notes…
            </>
          ) : notes ? (
            "Regenerate"
          ) : (
            "Generate AI Notes"
          )}
        </Button>
        {busy ? (
          <span className="text-[12.5px] text-muted-foreground">
            The deep model reasons over the whole transcript — this takes a moment.
          </span>
        ) : null}
      </div>

      {error ? (
        <p className="mb-4 rounded-xl border border-error/40 bg-error/5 px-3.5 py-2.5 text-[13px] text-error">
          {error}
        </p>
      ) : null}

      {notes ? (
        <div className="rounded-2xl border border-landing-line bg-landing-raised px-4 py-4 sm:px-5 dark:border-border dark:bg-card">
          <Markdown text={notes} />
        </div>
      ) : !busy ? (
        <p className="rounded-2xl border border-dashed border-landing-line px-4 py-8 text-center text-[13.5px] text-muted-foreground dark:border-border">
          No notes yet. Generating them gives you a summary, every question you were
          asked, how you answered, and what to follow up on.
        </p>
      ) : null}
    </div>
  );
}
