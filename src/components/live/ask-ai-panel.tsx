"use client";

import * as React from "react";
import { Button, Spinner } from "@/components/ui";
import { Markdown } from "@/lib/markdown";
import { cn } from "@/lib/utils";
import type { ChatTurn } from "./types";

/** Free-form questions to the model, with the live transcript as context. */
export function AskAiPanel({
  chat,
  disabled,
  onSend,
}: {
  chat: ChatTurn[];
  disabled: boolean;
  onSend: (message: string) => void;
}) {
  const [draft, setDraft] = React.useState("");
  const scroller = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || disabled) return;
    onSend(text);
    setDraft("");
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={scroller}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3"
      >
        {chat.length === 0 ? (
          <div className="space-y-2 py-4">
            <p className="text-[13px] text-muted-foreground">
              Ask anything — it sees the transcript so far and your CV.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSend(s)}
                  className="rounded-full border border-landing-line bg-landing-sunken px-2.5 py-1 text-[12px] text-foreground/80 transition-colors hover:border-brand-300 hover:text-foreground disabled:opacity-50 dark:border-border dark:bg-secondary"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {chat.map((turn) =>
          turn.role === "user" ? (
            <div key={turn.key} className="flex justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-br-md bg-brand-500 px-3 py-2 text-[13.5px] text-white">
                {turn.content}
              </p>
            </div>
          ) : (
            <div
              key={turn.key}
              className={cn(
                "rounded-2xl rounded-bl-md border border-landing-line bg-landing-sunken/70 px-3 py-2",
                "dark:border-border dark:bg-secondary/50",
              )}
            >
              {turn.content ? (
                <Markdown text={turn.content} streaming={turn.streaming} />
              ) : (
                <Spinner className="text-brand-600" />
              )}
            </div>
          ),
        )}
      </div>

      <form
        onSubmit={submit}
        className="flex items-end gap-2 border-t border-landing-line p-3 dark:border-border"
      >
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            // Enter sends; the answer is usually one line and reaching for a
            // button mid-call costs more than the occasional early send.
            if (e.key === "Enter" && !e.shiftKey) submit(e);
          }}
          rows={1}
          placeholder="Ask the model something…"
          disabled={disabled}
          className="max-h-28 min-h-10 flex-1 resize-y rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25 focus:outline-none disabled:opacity-60"
        />
        <Button type="submit" size="sm" disabled={disabled || !draft.trim()}>
          Send
        </Button>
      </form>
    </div>
  );
}

const SUGGESTIONS = [
  "Summarise what they asked so far",
  "What should I ask them at the end?",
  "Give me a STAR story for teamwork",
];
