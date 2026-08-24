"use client";

import * as React from "react";
import { Button, Spinner, Select } from "@/components/ui";
import { cn, formatOffset } from "@/lib/utils";
import type { LiveTurn, Speaker, SourceStatus } from "./types";
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from "@/lib/translate-client";

/**
 * The running transcript.
 *
 * Auto-scrolls, but stops the moment the user scrolls up — reading back three
 * questions while the feed yanks you to the bottom every two seconds is worse
 * than no auto-scroll at all.
 */
export function TranscriptFeed({
  turns,
  partials,
  status,
  onRetry,
  saveTranscript,
  mode,
  audioLevels,
  sessionId,
}: {
  turns: LiveTurn[];
  partials: Record<Speaker, string>;
  status: Record<Speaker, SourceStatus>;
  onRetry: (speaker: Speaker) => void;
  saveTranscript: boolean;
  mode?: "interview" | "regular" | "mock";
  audioLevels?: Record<Speaker, number>;
  sessionId: string;
}) {
  const scroller = React.useRef<HTMLDivElement | null>(null);
  const [pinned, setPinned] = React.useState(true);
  const [translateLang, setTranslateLang] = React.useState<SupportedLanguage | null>(null);
  const [translating, setTranslating] = React.useState(false);
  const [translatedTurns, setTranslatedTurns] = React.useState<Map<string, string>>(new Map());

  React.useEffect(() => {
    if (!pinned) return;
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [pinned, turns, partials]);

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    setPinned(atBottom);
  };

  const translateTurn = async (turn: LiveTurn) => {
    if (!translateLang || !turn.text.trim()) return;
    
    const cacheKey = `${turn.key}-${translateLang}`;
    if (translatedTurns.has(cacheKey)) return;

    setTranslating(true);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/translate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: turn.text,
          targetLang: translateLang,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setTranslatedTurns((prev) => new Map(prev).set(cacheKey, data.translated));
      }
    } catch {
      // Silently fail
    } finally {
      setTranslating(false);
    }
  };

  const empty = turns.length === 0 && !partials.them && !partials.me;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-landing-line px-4 py-2.5 dark:border-border">
        <h2 className="text-[13px] font-semibold text-foreground">Transcript</h2>
        <div className="ml-auto flex items-center gap-3">
          {audioLevels && (
            <>
              <AudioLevelMeter
                label="Them"
                level={audioLevels.them ?? 0}
                active={status.them === "listening"}
                color="brand"
              />
              <AudioLevelMeter
                label="Me"
                level={audioLevels.me ?? 0}
                active={status.me === "listening"}
                color="muted"
              />
            </>
          )}
          {mode !== "mock" ? (
            <SourcePill
              label="Them"
              state={status.them}
              onRetry={() => onRetry("them")}
            />
          ) : null}
          <SourcePill label="Me" state={status.me} onRetry={() => onRetry("me")} />
          
          {/* Translation selector */}
          <Select
            value={translateLang ?? ""}
            onChange={(e) => setTranslateLang(e.target.value as SupportedLanguage | null)}
            className="h-8 w-auto py-0 text-[12px] max-w-[140px]"
            aria-label="Translate 'Them' transcript to"
          >
            <option value="">No translation</option>
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </Select>
          {translating && <Spinner className="h-3.5 w-3.5" />}
        </div>
      </div>

      <div
        ref={scroller}
        onScroll={onScroll}
        className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-3"
      >
        {empty ? (
          <p className="py-6 text-center text-[13px] text-muted-foreground">
            Nothing heard yet. Speech shows up here as it is recognised.
          </p>
        ) : null}

        {turns.map((turn) => (
          <Line
            key={turn.key}
            speaker={turn.speaker}
            text={turn.text}
            offsetMs={turn.offsetMs}
            translation={translateLang && turn.speaker === "them" 
              ? translatedTurns.get(`${turn.key}-${translateLang}`)
              : undefined}
          />
        ))}

        {(["them", "me"] as const).map((speaker) =>
          partials[speaker] ? (
            <Line
              key={`partial-${speaker}`}
              speaker={speaker}
              text={partials[speaker]}
              partial
            />
          ) : null,
        )}
      </div>

      {!pinned ? (
        <button
          type="button"
          onClick={() => setPinned(true)}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-landing-line bg-landing-raised px-3 py-1 text-[12px] font-medium shadow-sm dark:border-border dark:bg-card"
        >
          Jump to latest
        </button>
      ) : null}

      {!saveTranscript ? (
        <p className="border-t border-landing-line px-4 py-2 text-[11.5px] text-muted-foreground dark:border-border">
          Save transcript is off — these lines are shown live and never written to
          your account.
        </p>
      ) : null}
    </div>
  );
}

function Line({
  speaker,
  text,
  offsetMs,
  partial = false,
  translation,
}: {
  speaker: Speaker;
  text: string;
  offsetMs?: number;
  partial?: boolean;
  translation?: string;
}) {
  const them = speaker === "them";
  return (
    <div className={cn("flex gap-2.5", partial && "opacity-60")}>
      <span
        className={cn(
          "mt-1 h-1.5 w-1.5 shrink-0 rounded-full",
          them ? "bg-brand-500" : "bg-muted-foreground",
        )}
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span
            className={cn(
              "text-[11px] font-semibold tracking-wide uppercase",
              them ? "text-brand-700 dark:text-brand-400" : "text-muted-foreground",
            )}
          >
            {them ? "Them" : "Me"}
          </span>
          {offsetMs !== undefined ? (
            <span className="font-mono text-[10.5px] text-muted-foreground">
              {formatOffset(offsetMs)}
            </span>
          ) : null}
        </div>
        <p className="text-[13.5px] leading-relaxed text-foreground/90">
          {text}
          {partial ? <span className="animate-blink">▍</span> : null}
        </p>
        {translation && (
          <p className="mt-1 text-[12.5px] leading-relaxed text-brand-700 dark:text-brand-300 italic">
            {translation}
          </p>
        )}
      </div>
    </div>
  );
}

function SourcePill({
  label,
  state,
  onRetry,
}: {
  label: string;
  state: SourceStatus;
  onRetry: () => void;
}) {
  const tone =
    state === "listening"
      ? "border-brand-300 bg-brand-100 text-brand-800 dark:border-brand-800 dark:bg-brand-900/40 dark:text-brand-300"
      : state === "error"
        ? "border-error/40 bg-error/10 text-error"
        : "border-landing-line bg-landing-sunken text-muted-foreground dark:border-border dark:bg-secondary";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium",
        tone,
      )}
    >
      {state === "connecting" ? (
        <Spinner className="h-3 w-3" />
      ) : (
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            state === "listening"
              ? "animate-live-ping bg-brand-600"
              : state === "error"
                ? "bg-error"
                : "bg-muted-foreground/50",
          )}
          aria-hidden
        />
      )}
      {label}
      {state === "error" ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={onRetry}
          className="-mr-1 h-auto px-1 py-0 text-[11px]"
        >
          Retry
        </Button>
      ) : null}
    </span>
  );
}

function AudioLevelMeter({
  label,
  level,
  active,
  color,
}: {
  label: string;
  level: number; // 0-1
  active: boolean;
  color: "brand" | "muted";
}) {
  const colors = {
    brand: "bg-brand-500",
    muted: "bg-muted-foreground",
  };

  return (
    <div className="flex items-center gap-1.5" title={`${label} audio level`}>
      <span className="text-[10px] font-medium text-muted-foreground uppercase w-10 text-right">
        {label}
      </span>
      <div className="relative h-4 w-24 rounded bg-muted overflow-hidden">
        <div
          className={cn(
            "h-full rounded transition-all duration-75 ease-out",
            colors[color],
            active ? "" : "opacity-40",
          )}
          style={{ width: `${Math.min(100, level * 100)}%` }}
        />
        {active && (
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
        )}
      </div>
    </div>
  );
}
