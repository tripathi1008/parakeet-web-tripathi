"use client";

import * as React from "react";
import { Badge, Button, Spinner } from "@/components/ui";
import { Markdown } from "@/lib/markdown";
import { kindLabel } from "@/lib/questions";
import { cn, formatOffset } from "@/lib/utils";
import type { AnswerCard } from "./use-live-engine";
import { ThumbsUp, ThumbsDown, Flag, MessageSquare } from "lucide-react";

/**
 * The answers, newest first.
 *
 * The newest card is the only one that matters mid-call, so it renders open and
 * full width while the ones behind it collapse to a line the user can reopen
 * afterwards. Nothing scrolls away on its own: an answer being read aloud must
 * not move under the reader's eye.
 */
export function AnswerStack({
  answers,
  thinking,
  onClear,
}: {
  answers: AnswerCard[];
  thinking: boolean;
  onClear: () => void;
}) {
  const [current, ...history] = answers;

  if (!current) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-landing-line bg-landing-sunken dark:border-border dark:bg-secondary">
          {thinking ? (
            <Spinner className="text-brand-600" />
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-muted-foreground" fill="none">
              <path
                d="M12 3a9 9 0 0 1 9 9 9 9 0 0 1-9 9 8.96 8.96 0 0 1-4.2-1.03L3 21l1.05-4.72A8.96 8.96 0 0 1 3 12a9 9 0 0 1 9-9Z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
        <p className="max-w-xs text-[13.5px] text-muted-foreground">
          {thinking
            ? "Working out whether that was a question…"
            : "Answers appear here the moment a question is heard. Or press Answer to force one."}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto">
      <AnswerBody card={current} onClear={onClear} />

      {history.length > 0 ? (
        <div className="border-t border-landing-line px-4 py-3 dark:border-border">
          <p className="mb-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Earlier ({history.length})
          </p>
          <div className="space-y-1.5">
            {history.map((card) => (
              <HistoryRow key={card.key} card={card} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function AnswerBody({ card, onClear }: { card: AnswerCard; onClear: () => void }) {
  const [showFeedback, setShowFeedback] = React.useState<"helpful" | "partially" | "not_helpful" | "incorrect" | null>(null);

  const handleFeedback = async (rating: "helpful" | "partially" | "not_helpful" | "incorrect") => {
    setShowFeedback(rating);
    try {
      await fetch(`/api/sessions/${(window as any).__SESSION_ID__}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answerId: card.key,
          rating,
          questionText: card.question,
          answerText: card.text || "",
          questionKind: card.kind,
          modelUsed: card.model || "fast",
        }),
      });
    } catch {
      // Silently fail
    }
  };

  return (
    <div className="px-4 py-4 sm:px-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[15px] leading-snug font-semibold text-foreground">
            {card.question}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-muted-foreground">
            <span className="font-mono">{formatOffset(card.offsetMs)}</span>
            <span aria-hidden>·</span>
            <span>{kindLabel(card.kind)}</span>
            {card.trigger !== "auto" ? (
              <>
                <span aria-hidden>·</span>
                <span>{card.trigger === "screenshot" ? "from screenshot" : "manual"}</span>
              </>
            ) : null}
            {card.latencyMs !== null ? (
              <>
                <span aria-hidden>·</span>
                <span>{card.latencyMs}ms</span>
              </>
            ) : null}
            {card.model ? (
              <>
                <span aria-hidden>·</span>
                <span>{card.model} model</span>
              </>
            ) : null}
            {card.usedContext ? (
              <Badge tone="brand" className="py-0">
                CV context
              </Badge>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm" onClick={onClear} className="shrink-0">
            Clear
          </Button>
          
          {!card.streaming && card.text && !showFeedback && (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleFeedback("helpful")}
                title="Helpful"
                className="p-1.5"
              >
                <ThumbsUp className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleFeedback("partially")}
                title="Partially helpful"
                className="p-1.5"
              >
                <MessageSquare className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleFeedback("not_helpful")}
                title="Not helpful"
                className="p-1.5"
              >
                <ThumbsDown className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleFeedback("incorrect")}
                title="Incorrect"
                className="p-1.5"
              >
                <Flag className="h-4 w-4" />
              </Button>
            </div>
          )}

          {showFeedback && (
            <Badge tone="brand" className="py-0.5 px-2 text-[11px]">
              Thanks for your feedback!
            </Badge>
          )}
        </div>
      </div>

      {card.error ? (
        <p className="rounded-xl border border-error/40 bg-error/5 px-3.5 py-2.5 text-[13px] text-error">
          {card.error}
        </p>
      ) : null}

      {card.text ? (
        <Markdown text={card.text} streaming={card.streaming} />
      ) : card.streaming ? (
        <div className="flex items-center gap-2 py-2 text-[13.5px] text-muted-foreground">
          <Spinner className="text-brand-600" />
          Thinking…
        </div>
      ) : null}
    </div>
  );
}

function HistoryRow({ card }: { card: AnswerCard }) {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="rounded-xl border border-landing-line bg-landing-sunken/60 dark:border-border dark:bg-secondary/40">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left"
      >
        <span className="font-mono text-[11px] text-muted-foreground">
          {formatOffset(card.offsetMs)}
        </span>
        <span className="min-w-0 flex-1 truncate text-[13px] text-foreground/85">
          {card.question}
        </span>
        <svg
          viewBox="0 0 24 24"
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
          fill="none"
        >
          <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </button>
      {open ? (
        <div className="border-t border-landing-line px-3 py-2.5 dark:border-border">
          {card.text ? (
            <Markdown text={card.text} />
          ) : (
            <p className="text-[13px] text-muted-foreground">
              {card.error ?? "No answer was generated."}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}

