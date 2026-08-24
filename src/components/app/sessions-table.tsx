import Link from "next/link";
import { Briefcase, Dumbbell, Radio, Users } from "lucide-react";
import { Badge } from "@/components/ui";
import { SessionRowActions } from "@/components/app/session-row-actions";
import { SaveTranscriptToggle } from "@/components/app/save-transcript-toggle";
import { cn, formatCredits, formatDuration, formatRelative } from "@/lib/utils";

export type SessionRow = {
  id: string;
  title: string;
  mode: string;
  state: string;
  role: string;
  company: string;
  durationSec: number;
  creditsUsed: number;
  saveTranscript: boolean;
  createdAt: Date;
  _count: { questions: number };
};

const MODE_META: Record<string, { label: string; icon: typeof Radio }> = {
  interview: { label: "Interview", icon: Briefcase },
  regular: { label: "Meeting", icon: Users },
  mock: { label: "Mock", icon: Dumbbell },
};

function ModeCell({ mode }: { mode: string }) {
  const meta = MODE_META[mode] ?? MODE_META.interview;
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
      <meta.icon className="h-3.5 w-3.5" />
      {meta.label}
    </span>
  );
}

function StateCell({ state }: { state: string }) {
  if (state === "live") {
    return (
      <Badge tone="live">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inset-0 animate-live-ping rounded-full bg-red-500" />
          <span className="relative h-1.5 w-1.5 rounded-full bg-red-500" />
        </span>
        Live
      </Badge>
    );
  }
  if (state === "ended") return <Badge tone="muted">Ended</Badge>;
  return <Badge tone="brand">Ready</Badge>;
}

export function SessionsTable({ sessions }: { sessions: SessionRow[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      {/* Desktop table */}
      <table className="hidden w-full border-collapse text-left md:table">
        <thead>
          <tr className="border-b border-border bg-muted/40">
            {[
              "Session",
              "Mode",
              "Duration",
              "Credits used",
              "Created",
              "Save transcript",
              "State",
              "",
            ].map((heading, i) => (
              <th
                key={heading || i}
                scope="col"
                className={cn(
                  "px-4 py-2.5 text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase",
                  i > 0 && "whitespace-nowrap",
                )}
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sessions.map((session) => (
            <tr
              key={session.id}
              className="border-b border-border/70 transition-colors last:border-0 hover:bg-hover/60"
            >
              <td className="max-w-[22rem] px-4 py-3">
                <Link
                  href={session.state === "ended" ? `/sessions/${session.id}` : `/live/${session.id}`}
                  className="block truncate text-[14px] font-medium text-foreground hover:text-brand-700 dark:hover:text-brand-400"
                >
                  {session.title}
                </Link>
                <span className="mt-0.5 block truncate text-[12px] text-muted-foreground">
                  {[session.role, session.company].filter(Boolean).join(" · ") ||
                    (session._count.questions > 0
                      ? `${session._count.questions} question${session._count.questions === 1 ? "" : "s"}`
                      : "No context set")}
                </span>
              </td>
              <td className="px-4 py-3">
                <ModeCell mode={session.mode} />
              </td>
              <td className="px-4 py-3 font-mono text-[13px] whitespace-nowrap text-muted-foreground">
                {session.durationSec > 0 ? formatDuration(session.durationSec) : "—"}
              </td>
              <td className="px-4 py-3 font-mono text-[13px] whitespace-nowrap text-muted-foreground">
                {session.creditsUsed > 0 ? formatCredits(session.creditsUsed) : "—"}
              </td>
              <td className="px-4 py-3 text-[13px] whitespace-nowrap text-muted-foreground">
                {formatRelative(session.createdAt)}
              </td>
              <td className="px-4 py-3">
                <SaveTranscriptToggle id={session.id} checked={session.saveTranscript} />
              </td>
              <td className="px-4 py-3">
                <StateCell state={session.state} />
              </td>
              <td className="px-2 py-3">
                <SessionRowActions
                  id={session.id}
                  title={session.title}
                  state={session.state}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Mobile cards — a 8-column table is unreadable at 375px */}
      <ul className="divide-y divide-border md:hidden">
        {sessions.map((session) => (
          <li key={session.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <Link
                href={session.state === "ended" ? `/sessions/${session.id}` : `/live/${session.id}`}
                className="min-w-0 flex-1"
              >
                <span className="block truncate text-[14.5px] font-medium text-foreground">
                  {session.title}
                </span>
                <span className="mt-0.5 block truncate text-[12px] text-muted-foreground">
                  {[session.role, session.company].filter(Boolean).join(" · ") || "No context set"}
                </span>
              </Link>
              <SessionRowActions
                id={session.id}
                title={session.title}
                state={session.state}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12.5px] text-muted-foreground">
              <StateCell state={session.state} />
              <ModeCell mode={session.mode} />
              <span className="font-mono">
                {session.durationSec > 0 ? formatDuration(session.durationSec) : "0s"}
              </span>
              <span className="font-mono">{formatCredits(session.creditsUsed)} cr</span>
              <span>{formatRelative(session.createdAt)}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
