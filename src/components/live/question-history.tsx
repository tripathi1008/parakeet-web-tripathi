"use client";

import * as React from "react";
import { ChevronRight, X, CheckCircle2, Clock, ExternalLink } from "lucide-react";
import { cn, formatOffset, formatDuration } from "@/lib/utils";
import { kindLabel, type QuestionKind } from "@/lib/questions";
import { Badge, Button } from "@/components/ui";

type QuestionHistoryProps = {
  questions: Array<{
    id: string;
    question: string;
    kind: QuestionKind;
    offsetMs: number;
    answer?: string;
    answeredAt?: string;
    latencyMs?: number | null;
    model?: "fast" | "deep" | null;
    trigger: "auto" | "manual" | "screenshot";
  }>;
  onJumpTo: (offsetMs: number) => void;
  onDismiss?: () => void;
};

export function QuestionHistory({
  questions,
  onJumpTo,
  onDismiss,
}: QuestionHistoryProps) {
  if (questions.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-8 text-center">
        <p className="text-[13.5px] text-muted-foreground">
          No questions detected yet. They'll appear here as the call progresses.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-landing-line px-4 py-2.5 dark:border-border">
        <h2 className="text-[13px] font-semibold text-foreground">
          Questions ({questions.length})
        </h2>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="rounded-lg p-1 text-muted-foreground hover:bg-hover"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 p-3">
        {questions
          .slice()
          .reverse()
          .map((q, idx) => (
            <QuestionCard
              key={q.id}
              question={q}
              index={questions.length - idx}
              onJump={() => onJumpTo(q.offsetMs)}
            />
          ))}
      </div>
    </div>
  );
}

function QuestionCard({
  question,
  index,
  onJump,
}: {
  question: {
    id: string;
    question: string;
    kind: QuestionKind;
    offsetMs: number;
    answer?: string;
    answeredAt?: string;
    latencyMs?: number | null;
    model?: "fast" | "deep" | null;
    trigger: "auto" | "manual" | "screenshot";
  };
  index: number;
  onJump: () => void;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const hasAnswer = question.answer && question.answer.trim().length > 0;

  return (
    <div className="rounded-xl border border-landing-line bg-landing-sunken/60 dark:border-border dark:bg-secondary/40">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-2 px-3 py-2.5 text-left"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-brand-100 text-[11px] font-semibold text-brand-800 dark:bg-brand-900/50 dark:text-brand-300">
          {index}
        </span>
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-foreground">
          {question.question}
        </span>
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="font-mono">{formatOffset(question.offsetMs)}</span>
          <Badge tone="brand" className="py-0 px-1.5">
            {kindLabel(question.kind)}
          </Badge>
          {question.trigger !== "auto" && (
            <Badge tone="amber" className="py-0 px-1.5">
              {question.trigger === "screenshot" ? "📷" : "✎"}
            </Badge>
          )}
          {hasAnswer && (
            <Badge tone="brand" className="py-0 px-1.5">
              <CheckCircle2 className="h-3 w-3 mr-1" /> Answered
            </Badge>
          )}
        </div>
        <ChevronRight
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
            expanded && "rotate-90",
          )}
        />
      </button>

      {expanded && (
        <div className="border-t border-landing-line px-3 py-3 dark:border-border">
          <div className="flex items-center gap-2 mb-2 text-[11px] text-muted-foreground">
            <span className="font-mono">{formatOffset(question.offsetMs)}</span>
            <span aria-hidden>·</span>
            <Badge tone="brand" className="py-0">
              {kindLabel(question.kind)}
            </Badge>
            {question.latencyMs !== null && question.latencyMs !== undefined && (
              <>
                <span aria-hidden>·</span>
                <span className="font-mono">{question.latencyMs}ms</span>
              </>
            )}
            {question.model && (
              <>
                <span aria-hidden>·</span>
                <span>{question.model} model</span>
              </>
            )}
            {question.trigger !== "auto" && (
              <>
                <span aria-hidden>·</span>
                <span>
                  {question.trigger === "screenshot" ? "from screenshot" : "manual"}
                </span>
              </>
            )}
          </div>

          {question.answer ? (
            <div className="prose prose-sm max-w-none text-[13px]">
              {question.answer.split("\n").map((line, i) => (
                <p key={i} className="whitespace-pre-wrap">{line}</p>
              ))}
            </div>
          ) : (
            <button
              onClick={onJump}
              className="w-full mt-2 py-2 rounded-lg border border-brand-300 bg-brand-50 text-brand-700 text-[13px] font-medium hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-900/30 dark:text-brand-300"
            >
              Jump to this moment in transcript
            </button>
          )}

          <div className="mt-3 flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onJump} className="gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              Jump to timestamp
            </Button>
            {question.answer && (
              <Button variant="ghost" size="sm" className="gap-1.5">
                <ExternalLink className="h-3.5 w-3.5" />
                Copy answer
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}