"use client";

import { useEffect, useRef, useState } from "react";
import {
  Mic,
  MonitorUp,
  MessageSquare,
  Eraser,
  PhoneOff,
  Sparkles,
  Maximize2,
  Globe,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------
   Animated preview of the live-call screen, used in the hero and the
   "anywhere" section. Deliberately a facsimile, not the real component: it has
   no audio, no network and no state beyond a script, so the landing page stays
   a static render that can't break when the live pipeline changes.
   --------------------------------------------------------------------------- */

type Beat = {
  speaker: "them" | "me";
  text: string;
};

const TRANSCRIPT: Beat[] = [
  { speaker: "them", text: "Thanks for making the time today." },
  { speaker: "me", text: "Happy to be here." },
  {
    speaker: "them",
    text: "Walk me through how you'd design a rate limiter for an API gateway handling 50k requests per second.",
  },
];

const ANSWER = `**Approach — sliding-window counters in Redis.**

1. **Key per client + window** — \`rl:{clientId}:{epochSecond}\`, incremented with \`INCR\` and given a TTL on creation. One round trip, no read-modify-write race.

2. **Sliding window** — sum the current second and a weighted slice of the previous one. Smooths the burst you get at a fixed-window boundary without storing every timestamp.

3. **At 50k rps** — don't hit Redis on every request. Each gateway node keeps a local token bucket and reconciles asynchronously, so Redis carries reconciliation traffic instead of request traffic.

4. **Trade-off** — local buckets mean the global limit is approximate under uneven load balancing. If the limit is contractual, shard by client so one node owns one client's counter.`;

const QUESTION_LABEL = "System Design";

export function AppPreview({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const [visibleTurns, setVisibleTurns] = useState(0);
  const [typed, setTyped] = useState(0);
  const [seconds, setSeconds] = useState(252);
  const scrollerRef = useRef<HTMLDivElement>(null);

  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Reveal the transcript, then stream the answer. One timeline, restarted on
  // completion so the hero keeps moving while someone reads the page.
  useEffect(() => {
    if (reduced) {
      setVisibleTurns(TRANSCRIPT.length);
      setTyped(ANSWER.length);
      return;
    }

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const run = () => {
      setVisibleTurns(0);
      setTyped(0);

      TRANSCRIPT.forEach((_, i) => {
        timers.push(
          setTimeout(() => !cancelled && setVisibleTurns(i + 1), 700 + i * 1100),
        );
      });

      const answerStart = 700 + TRANSCRIPT.length * 1100 + 500;
      timers.push(
        setTimeout(() => {
          if (cancelled) return;
          const id = setInterval(() => {
            setTyped((t) => {
              // ~4 chars a tick reads like generation without taking 30s.
              if (t >= ANSWER.length) {
                clearInterval(id);
                timers.push(setTimeout(() => !cancelled && run(), 6000));
                return t;
              }
              return t + 4;
            });
          }, 16);
          timers.push(id as unknown as ReturnType<typeof setTimeout>);
        }, answerStart),
      );
    };

    run();
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      timers.forEach((t) => clearInterval(t as unknown as number));
    };
  }, [reduced]);

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Keep the newest generated text in view.
  useEffect(() => {
    const el = scrollerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [typed]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  const streaming = typed < ANSWER.length;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-landing-dark-line bg-dark-card shadow-2xl shadow-zinc-900/25",
        className,
      )}
      aria-hidden="true"
    >
      {/* window chrome */}
      <div className="flex items-center gap-3 border-b border-landing-dark-line px-4 py-3">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="truncate text-[13px] font-medium text-zinc-300">
            Senior Backend Engineer · NVIDIA
          </span>
          <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-red-500/12 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-red-400 uppercase sm:inline-flex">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-live-ping rounded-full bg-red-500" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-500" />
            </span>
            Live
          </span>
        </div>
        <span className="font-mono text-[11px] text-zinc-500">
          {mm}:{ss}
        </span>
      </div>

      <div className={cn("grid gap-0 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]")}>
        {/* transcript */}
        <div
          className={cn(
            "border-landing-dark-line p-4 md:border-r",
            compact ? "max-h-52" : "max-h-[336px]",
            "overflow-hidden",
          )}
        >
          <div className="mb-3 flex items-center gap-2">
            <Mic className="h-3.5 w-3.5 text-zinc-500" />
            <span className="font-mono text-[10px] tracking-[0.16em] text-zinc-500 uppercase">
              Transcript
            </span>
            <span className="ml-auto font-mono text-[10px] text-brand-400">124ms</span>
          </div>

          <div className="space-y-3">
            {TRANSCRIPT.slice(0, visibleTurns).map((t, i) => (
              <div key={i} className="animate-rise">
                <div className="mb-1 flex items-center gap-2">
                  <span
                    className={cn(
                      "font-mono text-[10px] tracking-wide uppercase",
                      t.speaker === "them" ? "text-brand-400" : "text-zinc-500",
                    )}
                  >
                    {t.speaker === "them" ? "Interviewer" : "You"}
                  </span>
                </div>
                <p
                  className={cn(
                    "text-[13px] leading-relaxed",
                    t.speaker === "them" ? "text-zinc-200" : "text-zinc-400",
                  )}
                >
                  {t.text}
                </p>
              </div>
            ))}
            {visibleTurns < TRANSCRIPT.length ? (
              <div className="flex gap-1 pt-1">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-600"
                    style={{ animationDelay: `${i * 160}ms` }}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {/* answer */}
        <div
          ref={scrollerRef}
          className={cn(
            "overflow-hidden bg-landing-dark/40 p-4",
            compact ? "max-h-52" : "max-h-[336px]",
          )}
        >
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-brand-400" />
            <span className="font-mono text-[10px] tracking-[0.16em] text-zinc-500 uppercase">
              Answer
            </span>
            <span className="rounded-full border border-brand-800 bg-brand-900/40 px-2 py-0.5 text-[10px] font-medium text-brand-300">
              {QUESTION_LABEL}
            </span>
          </div>

          <div className="space-y-2 text-[13px] leading-relaxed text-zinc-200">
            {renderPreviewMarkdown(ANSWER.slice(0, typed))}
            {streaming && typed > 0 ? (
              <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-blink bg-brand-400 align-middle" />
            ) : null}
          </div>
        </div>
      </div>

      {/* control bar */}
      <div className="flex items-center gap-1.5 border-t border-landing-dark-line px-3 py-2.5">
        <PreviewControl icon={Sparkles} label="Answer" primary />
        <PreviewControl icon={MonitorUp} label="Screenshot" />
        <PreviewControl icon={MessageSquare} label="Chat" />
        <PreviewControl icon={Eraser} label="Clear" />
        <div className="ml-auto flex items-center gap-1.5">
          <span className="hidden items-center gap-1.5 rounded-lg border border-landing-dark-line px-2 py-1.5 text-[11px] text-zinc-400 sm:inline-flex">
            <Globe className="h-3 w-3" />
            EN
          </span>
          <span className="hidden items-center gap-1.5 rounded-lg border border-brand-800 bg-brand-900/30 px-2 py-1.5 text-[11px] font-medium text-brand-300 sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-400" />
            Auto
          </span>
          <span className="rounded-lg p-1.5 text-zinc-500">
            <Maximize2 className="h-3.5 w-3.5" />
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-red-500/15 px-2 py-1.5 text-[11px] font-medium text-red-400">
            <PhoneOff className="h-3 w-3" />
            End
          </span>
        </div>
      </div>
    </div>
  );
}

function PreviewControl({
  icon: Icon,
  label,
  primary = false,
}: {
  icon: typeof Sparkles;
  label: string;
  primary?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium",
        primary
          ? "bg-brand-500 text-white"
          : "border border-landing-dark-line text-zinc-400",
      )}
    >
      <Icon className="h-3 w-3" />
      <span className="hidden sm:inline">{label}</span>
    </span>
  );
}

/**
 * Minimal markdown for the preview only — bold, inline code, numbered items.
 * The real answer pane uses the shared renderer in lib/markdown.
 */
function renderPreviewMarkdown(src: string) {
  return src.split("\n\n").map((para, i) => {
    const html = para
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/\*\*(.+?)\*\*/g, '<strong class="text-white">$1</strong>')
      .replace(
        /`(.+?)`/g,
        '<code class="rounded bg-white/8 px-1 py-0.5 font-mono text-[11px] text-brand-300">$1</code>',
      );
    return (
      <p
        key={i}
        className={cn(/^\d\./.test(para) && "pl-1")}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  });
}
