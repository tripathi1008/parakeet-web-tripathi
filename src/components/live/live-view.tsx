"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, Button, Select, Spinner, Switch } from "@/components/ui";
import { LANGUAGES } from "@/lib/validators";
import { cn, formatDuration } from "@/lib/utils";
import { AnswerStack } from "./answer-stack";
import { AskAiPanel } from "./ask-ai-panel";
import { TranscriptFeed } from "./transcript-feed";
import { TemplateSelector } from "./template-selector";
import { QuestionHistory } from "./question-history";
import { useLiveEngine, type LiveConfig } from "./use-live-engine";
import {
  Keyboard,
  Monitor,
  Camera,
  Mic,
  X,
  HelpCircle,
  AlertTriangle,
  Volume2,
  VolumeX,
} from "lucide-react";

type Props = LiveConfig & {
  title: string;
  role: string;
  company: string;
  saveTranscript: boolean;
  hasResume: boolean;
};

/** Below this the countdown turns amber and the top-up link appears. */
const LOW_SECONDS = 5 * 60;
/** Warning thresholds for credit time */
const WARNING_THRESHOLDS = [
  { seconds: 10 * 60, label: "10 min left", tone: "warn" as const },
  { seconds: 5 * 60, label: "5 min left", tone: "warn" as const },
  { seconds: 2 * 60, label: "2 min left", tone: "error" as const },
  { seconds: 60, label: "1 min left!", tone: "error" as const },
];

export function LiveView(props: Props) {
  const router = useRouter();
  const engine = useLiveEngine(props);
  const [tab, setTab] = React.useState<"transcript" | "chat" | "questions">("transcript");
  const [ended, setEnded] = React.useState(false);
const [creditWarning, setCreditWarning] = React.useState<{label: string, tone: "warn" | "error"} | null>(null);

  const endCall = async () => {
    await engine.end();
    setEnded(true);
  };

const live = engine.phase === "live";
  const low = live && engine.secondsLeft <= LOW_SECONDS;

  // Credit time warnings - use ref to avoid infinite re-renders
  const warningShownRef = React.useRef<Set<number>>(new Set());

  React.useEffect(() => {
    if (!live) {
      setCreditWarning(null);
      warningShownRef.current.clear();
      return;
    }

    const currentThreshold = WARNING_THRESHOLDS.find(t => engine.secondsLeft <= t.seconds);
    if (currentThreshold) {
      setCreditWarning({ label: currentThreshold.label, tone: currentThreshold.tone });
      if (!warningShownRef.current.has(currentThreshold.seconds)) {
        warningShownRef.current.add(currentThreshold.seconds);
        // Could play a sound here
      }
    } else {
      setCreditWarning(null);
    }
  }, [live, engine.secondsLeft]);

  // Keyboard shortcuts
  const [showShortcuts, setShowShortcuts] = React.useState(false);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in inputs
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case "a":
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            void engine.answerLast();
          }
          break;
        case "s":
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            void engine.answerScreenshot();
          }
          break;
        case "c":
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            void engine.clearAnswers();
          }
          break;
        case " ":
          if (!e.ctrlKey && !e.metaKey && engine.phase === "live") {
            e.preventDefault();
            if (engine.pushToTalk) {
              void engine.setPushToTalkActiveState(true);
            } else {
              void engine.sendChat(" ");
            }
          }
          break;
        case "?":
          if (e.shiftKey) {
            e.preventDefault();
            setShowShortcuts(true);
          }
          break;
        case "escape":
          setShowShortcuts(false);
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === " " && engine.pushToTalk && engine.pushToTalkActive) {
        e.preventDefault();
        void engine.setPushToTalkActiveState(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [engine]);

  const SHORTCUTS = [
    { key: "A", desc: "Answer last question" },
    { key: "S", desc: "Screenshot → solve" },
    { key: "C", desc: "Clear all answers" },
    { key: "Space", desc: "Push-to-talk (hold)" },
    { key: "Shift + ?", desc: "Show this help" },
    { key: "Esc", desc: "Close dialogs" },
  ] as const;

  return (
    <div className="flex h-dvh flex-col bg-landing-surface dark:bg-background">
      {/* --- top bar --------------------------------------------------------- */}
      <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-landing-line bg-landing-raised px-4 py-2.5 dark:border-border dark:bg-card">
        <Link
          href="/dashboard"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-hover hover:text-foreground"
          aria-label="Back to dashboard"
        >
          <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none">
            <path
              d="m15 18-6-6 6-6"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </Link>

        <div className="min-w-0">
          <h1 className="truncate text-[14.5px] font-semibold text-foreground">
            {props.title}
          </h1>
          <p className="truncate text-[12px] text-muted-foreground">
            {[props.role, props.company].filter(Boolean).join(" · ") ||
              MODE_LABEL[props.mode]}
          </p>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {live ? (
            <Badge tone="live">
              <span className="h-1.5 w-1.5 animate-live-ping rounded-full bg-red-500" />
              Live
            </Badge>
          ) : (
            <Badge tone="muted">{engine.phase === "ended" ? "Ended" : "Ready"}</Badge>
          )}

          <span className="font-mono text-[13px] tabular-nums text-foreground">
            {formatDuration(engine.elapsedSec)}
          </span>

          {live ? (
            <span
              className={cn(
                "font-mono text-[12px] tabular-nums",
                low ? "text-promo-text dark:text-amber-300" : "text-muted-foreground",
              )}
              title="Credit time left"
            >
              {formatDuration(engine.secondsLeft)} left
            </span>
          ) : null}

          <button
            onClick={() => setShowShortcuts(true)}
            className="hidden rounded-lg border border-landing-line px-2.5 py-1 text-[12px] font-medium text-foreground/80 transition-colors hover:bg-hover sm:inline-flex dark:border-border"
            title="Keyboard shortcuts (Shift+?)"
          >
            <HelpCircle className="h-4 w-4 mr-1" /> Shortcuts
          </button>

          <Link
            href={`/mobile/${props.sessionId}`}
            target="_blank"
            className="hidden rounded-lg border border-landing-line px-2.5 py-1 text-[12px] font-medium text-foreground/80 transition-colors hover:bg-hover sm:inline-block dark:border-border"
            title="Open the read-only view on your phone"
          >
            Phone view
          </Link>

          {live ? (
            <Button variant="danger" size="sm" onClick={endCall}>
              End
            </Button>
          ) : engine.phase === "ended" ? (
            <Button size="sm" href={`/sessions/${props.sessionId}`}>
              View summary
            </Button>
          ) : null}
        </div>
      </header>

      {/* --- banners --------------------------------------------------------- */}
      {engine.fatal ? (
        <Banner tone="error">
          {engine.fatal}
          <Link href="/dashboard/upgrade" className="ml-1 font-semibold underline">
            Top up
          </Link>
        </Banner>
      ) : null}

      {creditWarning ? (
        <Banner tone={creditWarning.tone}>
          ⏱ Credit time: {creditWarning.label}
          <Link href="/dashboard/upgrade" className="ml-1 font-semibold underline">
            Top up now
          </Link>
        </Banner>
      ) : null}

      {low && !engine.fatal ? (
        <Banner tone="warn">
          Under {Math.ceil(engine.secondsLeft / 60)} minutes of credit left. The call
          ends automatically when it runs out.
          <Link href="/dashboard/upgrade" className="ml-1 font-semibold underline">
            Top up
          </Link>
        </Banner>
      ) : null}

      {engine.notice ? (
        <Banner tone="info" onDismiss={engine.dismissNotice}>
          {engine.notice}
        </Banner>
      ) : null}

      {/* --- body ------------------------------------------------------------ */}
      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        <main className="flex min-h-0 flex-1 flex-col border-landing-line lg:border-r dark:border-border">
          <AnswerStack
            answers={engine.answers}
            thinking={engine.thinking}
            onClear={engine.clearAnswers}
          />
          <ControlBar engine={engine} mode={props.mode} templates={props.templates ?? []} />
        </main>

        <aside className="flex min-h-0 shrink-0 flex-col border-t border-landing-line bg-landing-raised lg:h-auto lg:w-[380px] lg:border-t-0 dark:border-border dark:bg-card">
          <div className="flex shrink-0 gap-1 border-b border-landing-line px-3 pt-2 dark:border-border">
            {(
              [
                ["transcript", "Transcript"],
                ["questions", "Questions"],
                ["chat", "Ask AI"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={cn(
                  "-mb-px rounded-t-lg border-b-2 px-3 py-2 text-[13px] font-medium transition-colors",
                  tab === key
                    ? "border-brand-500 text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex min-h-0 flex-1 flex-col">
            {tab === "transcript" ? (
              <TranscriptFeed
                turns={engine.turns}
                partials={engine.partials}
                status={engine.status}
                onRetry={engine.retrySource}
                saveTranscript={props.saveTranscript}
                mode={props.mode}
                audioLevels={engine.audioLevels}
                sessionId={props.sessionId}
              />
            ) : tab === "questions" ? (
              <QuestionHistory
                questions={engine.answers.map((a) => ({
                  id: a.key,
                  question: a.question,
                  kind: a.kind,
                  offsetMs: a.offsetMs,
                  answer: a.text,
                  answeredAt: a.streaming ? undefined : new Date().toISOString(),
                  latencyMs: a.latencyMs,
                  model: a.model,
                  trigger: a.trigger,
                }))}
                onJumpTo={(offsetMs) => {
                  setTab("transcript");
                }}
              />
            ) : (
              <AskAiPanel
                chat={engine.chat}
                disabled={engine.phase === "idle"}
                onSend={engine.sendChat}
              />
            )}
          </div>
        </aside>

        {/* --- pre-call and post-call covers --------------------------------- */}
        {engine.phase === "idle" || engine.phase === "starting" ? (
          <StartCover
            mode={props.mode}
            hasResume={props.hasResume}
            starting={engine.phase === "starting"}
            onStart={engine.start}
          />
        ) : null}

        {ended || engine.phase === "ended" ? (
          <EndCover
            sessionId={props.sessionId}
            onBack={() => router.push(`/sessions/${props.sessionId}`)}
          />
        ) : null}

        {/* --- shortcuts help dialog ------------------------------------------- */}
        {showShortcuts ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Keyboard Shortcuts</h2>
                <button
                  onClick={() => setShowShortcuts(false)}
                  className="rounded-lg p-1 text-muted-foreground hover:bg-hover"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <dl className="space-y-3 text-[13.5px]">
                {SHORTCUTS.map(({ key, desc }) => (
                  <div key={key} className="flex items-center gap-3">
                    <kbd className="flex h-8 min-w-[60px] items-center justify-center rounded border border-border bg-muted px-2 font-mono text-[12px]">
                      {key}
                    </kbd>
                    <dd className="text-foreground/85">{desc}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-[12px] text-muted-foreground">
                Press <kbd className="px-1.5 py-0.5 rounded border border-border bg-muted font-mono text-[11px]">Esc</kbd> or click outside to close
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* --- control bar ----------------------------------------------------------- */

function ControlBar({
  engine,
  mode,
  templates = [],
}: {
  engine: ReturnType<typeof useLiveEngine>;
  mode: "interview" | "regular" | "mock";
  templates: { id: string; name: string; content: string; category: string }[];
}) {
  const [manual, setManual] = React.useState("");
  const live = engine.phase === "live";

  const askManual = (event: React.FormEvent) => {
    event.preventDefault();
    const text = manual.trim();
    if (!text) return;
    void engine.answerText(text);
    setManual("");
  };

  return (
    <div className="shrink-0 border-t border-landing-line bg-landing-raised px-3 py-2.5 dark:border-border dark:bg-card">
      <form onSubmit={askManual} className="flex items-center gap-2">
        <input
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          placeholder="Type a question to answer…"
          disabled={!live}
          className="h-9 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-[13.5px] text-foreground placeholder:text-muted-foreground focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25 focus:outline-none disabled:opacity-60"
        />
        <Button type="submit" size="sm" disabled={!live || !manual.trim()}>
          Ask
        </Button>
      </form>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={!live}
          onClick={() => void engine.answerLast()}
        >
          Answer last
        </Button>

        {engine.canScreenshot ? (
          <Button
            variant="secondary"
            size="sm"
            disabled={!live}
            onClick={() => void engine.answerScreenshot()}
            title="Send the shared screen to the model — for coding problems"
          >
            Screenshot
          </Button>
        ) : null}

        {mode === "mock" ? (
          <Button
            variant="secondary"
            size="sm"
            disabled={!live || engine.thinking}
            onClick={() => void engine.askMock()}
          >
            {engine.mockSpeaking ? (
              <>
                <Spinner className="h-3.5 w-3.5" /> Speaking
              </>
            ) : (
              "Next question"
            )}
          </Button>
        ) : null}

        <TemplateSelector
          templates={templates}
          onApply={(content) => void engine.answerText(content)}
        />

        {/* Push-to-talk toggle */}
        {engine.pushToTalk !== undefined && (
          <Button
            variant={engine.pushToTalk ? "primary" : "secondary"}
            size="sm"
            disabled={!live}
            onClick={() => void engine.togglePushToTalk()}
            className="gap-1.5"
            title={engine.pushToTalk ? "Push-to-talk ON (hold Space to talk)" : "Enable push-to-talk mode"}
          >
            <Mic className="h-3.5 w-3.5" />
            {engine.pushToTalkActive ? (
              <>
                <span className="animate-pulse h-1.5 w-1.5 rounded-full bg-white/50" />
                Push-to-talk
              </>
            ) : engine.pushToTalk ? (
              "Push-to-talk"
            ) : (
              "Enable PTT"
            )}
          </Button>
        )}

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Switch
            checked={engine.autoAnswer}
            onChange={(e) => engine.setAutoAnswer(e.target.checked)}
            label="Auto answer"
            className="items-center"
          />

          <Select
            aria-label="Answer model"
            value={engine.answerModel}
            onChange={(e) =>
              engine.setAnswerModel(e.target.value === "deep" ? "deep" : "fast")
            }
            className="h-9 w-auto py-0 text-[12.5px]"
          >
            <option value="fast">Fast model</option>
            <option value="deep">Deep model</option>
          </Select>

<Select
            aria-label="Transcription engine"
            value={engine.sttProvider}
            onChange={(e) => engine.setSttProvider(e.target.value as "auto" | "sidecar" | "browser")}
            className="h-9 w-auto py-0 text-[12.5px]"
            title="Sidecar = both sides | Browser = your mic only"
          >
            <option value="auto">Auto (sidecar → browser)</option>
            <option value="sidecar">Sidecar (both sides)</option>
            <option value="browser">Browser (mic only)</option>
          </Select>

          <Select
            aria-label="Spoken language"
            value={engine.language}
            onChange={(e) => void engine.changeLanguage(e.target.value)}
            className="h-9 w-auto py-0 text-[12.5px]"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </Select>
        </div>
      </div>
    </div>
  );
}

/* --- covers ---------------------------------------------------------------- */

function StartCover({
  mode,
  hasResume,
  starting,
  onStart,
}: {
  mode: "interview" | "regular" | "mock";
  hasResume: boolean;
  starting: boolean;
  onStart: () => void;
}) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-landing-surface/85 px-5 backdrop-blur-sm dark:bg-background/85">
      <div className="w-full max-w-md rounded-2xl border border-landing-line bg-landing-raised p-6 shadow-xl dark:border-border dark:bg-card">
        <h2 className="font-display text-xl font-semibold text-foreground">
          {mode === "mock" ? "Start the mock interview" : "Start listening"}
        </h2>

        <ol className="mt-4 space-y-2.5 text-[13.5px] text-foreground/85">
          {(mode === "mock" ? MOCK_STEPS : LIVE_STEPS).map((step, i) => (
            <li key={step} className="flex gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[11px] font-semibold text-brand-800 dark:bg-brand-900/50 dark:text-brand-300">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        {!hasResume ? (
          <p className="mt-4 rounded-xl border border-promo-line bg-promo-surface px-3 py-2 text-[12.5px] text-promo-text dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            No CV is attached, so answers will be generic.{" "}
            <Link href="/dashboard/cvs" className="font-semibold underline">
              Upload one
            </Link>{" "}
            to have them use your own experience.
          </p>
        ) : null}

        <Button
          className="mt-5 w-full"
          onClick={onStart}
          disabled={starting}
          size="lg"
        >
          {starting ? (
            <>
              <Spinner /> Connecting…
            </>
          ) : mode === "mock" ? (
            "Begin"
          ) : (
            "Share tab and start"
          )}
        </Button>

        <p className="mt-3 text-center text-[11.5px] leading-relaxed text-muted-foreground">
          Billed at 0.5 credit per 30 minutes. Calls under a minute are free.
        </p>
      </div>
    </div>
  );
}

function EndCover({
  sessionId,
  onBack,
}: {
  sessionId: string;
  onBack: () => void;
}) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-landing-surface/90 px-5 backdrop-blur-sm dark:bg-background/90">
      <div className="w-full max-w-sm rounded-2xl border border-landing-line bg-landing-raised p-6 text-center shadow-xl dark:border-border dark:bg-card">
        <h2 className="font-display text-xl font-semibold text-foreground">
          Call ended
        </h2>
        <p className="mt-2 text-[13.5px] text-muted-foreground">
          The transcript is saved. Generate AI Notes to get a summary, the
          questions you were asked, and what to follow up on.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <Button onClick={onBack}>Open summary</Button>
          <Button variant="ghost" href="/dashboard">
            Back to sessions
          </Button>
        </div>
        <div className="mt-4 space-y-2">
          <p className="text-[12px] font-medium text-foreground">Export options:</p>
          <div className="flex flex-col gap-1.5">
            <a
              href={`/api/sessions/${sessionId}/export?format=md`}
              className="text-[12.5px] text-brand-600 hover:underline"
            >
              📄 Markdown (.md)
            </a>
            <a
              href={`/api/sessions/${sessionId}/export?format=json`}
              className="text-[12.5px] text-brand-600 hover:underline"
            >
              📋 JSON (.json)
            </a>
            <a
              href={`/api/sessions/${sessionId}/export?format=pdf`}
              className="text-[12.5px] text-brand-600 hover:underline"
            >
              📑 PDF (HTML for printing)
            </a>
            <a
              href={`/api/sessions/${sessionId}/export?format=docx&annotations=true`}
              className="text-[12.5px] text-brand-600 hover:underline"
            >
              📝 DOCX with annotations
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

/* --- bits ------------------------------------------------------------------ */

function Banner({
  tone,
  children,
  onDismiss,
}: {
  tone: "error" | "warn" | "info";
  children: React.ReactNode;
  onDismiss?: () => void;
}) {
  const tones = {
    error: "border-error/40 bg-error/10 text-error",
    warn: "border-promo-line bg-promo-surface text-promo-text dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200",
    info: "border-landing-line bg-landing-sunken text-foreground/85 dark:border-border dark:bg-secondary",
  } as const;

  return (
    <div
      className={cn(
        "flex shrink-0 items-start gap-2 border-b px-4 py-2 text-[12.5px]",
        tones[tone],
      )}
      role="status"
    >
      <p className="flex-1">{children}</p>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 opacity-60 hover:opacity-100"
          aria-label="Dismiss"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
            <path
              d="M6 6l12 12M18 6L6 18"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </button>
      ) : null}
    </div>
  );
}

const MODE_LABEL = {
  interview: "Interview",
  regular: "Meeting",
  mock: "Mock interview",
} as const;

const LIVE_STEPS = [
  "Press the button below — the browser asks what to share.",
  'Pick the Chrome Tab holding your call and tick "Also share tab audio".',
  "Your microphone is captured separately, so both sides get transcribed.",
];

const MOCK_STEPS = [
  "The AI interviewer asks the first question and reads it aloud.",
  "Answer out loud — your microphone is transcribed.",
  'Press "Next question" whenever you are ready to move on.',
];

