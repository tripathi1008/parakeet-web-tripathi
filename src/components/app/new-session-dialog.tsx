"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import {
  Briefcase,
  Dumbbell,
  Radio,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  Field,
  Input,
  Select,
  Spinner,
  Switch,
  Textarea,
} from "@/components/ui";
import { createSessionAction } from "@/app/(app)/actions";
import { LANGUAGES } from "@/lib/validators";
import { cn } from "@/lib/utils";

type ResumeOption = { id: string; name: string; isDefault: boolean };

const MODES = [
  {
    value: "interview",
    label: "Interview",
    icon: Briefcase,
    hint: "Live answers to an interviewer's questions",
  },
  {
    value: "regular",
    label: "Meeting",
    icon: Users,
    hint: "Sales calls, standups, client calls",
  },
  {
    value: "mock",
    label: "Mock interview",
    icon: Dumbbell,
    hint: "The AI interviews you and grades it after",
  },
] as const;

function StartButton({ mode }: { mode: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="min-w-40">
      {pending ? (
        <>
          <Spinner /> Starting…
        </>
      ) : (
        <>
          <Radio className="h-4 w-4" />
          {mode === "mock" ? "Start mock interview" : "Start session"}
        </>
      )}
    </Button>
  );
}

export function NewSessionDialog({
  resumes,
  defaults,
}: {
  resumes: ResumeOption[];
  defaults: {
    language: string;
    answerModel: string;
    answerStyle: string;
    autoAnswer: boolean;
  };
}) {
  const router = useRouter();
  const [mode, setMode] = React.useState<string>("interview");
  const dialogRef = React.useRef<HTMLDivElement>(null);

  const close = React.useCallback(() => {
    router.replace("/dashboard", { scroll: false });
  }, [router]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    // Focus the panel so Escape and Tab land inside the dialog immediately.
    dialogRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [close]);

  const defaultResume =
    resumes.find((r) => r.isDefault)?.id ?? resumes[0]?.id ?? "";

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Close"
        onClick={close}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
      />

      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-session-title"
        className="relative my-auto w-full max-w-2xl animate-rise rounded-2xl border border-border bg-card shadow-2xl outline-none"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-5">
          <div>
            <h2 id="new-session-title" className="text-xl">
              New session
            </h2>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Everything here is optional except the mode — but the more context you
              give, the more specific the answers.
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            className="-mt-1 rounded-lg p-1.5 text-muted-foreground hover:bg-hover hover:text-foreground"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form action={createSessionAction}>
          <input type="hidden" name="mode" value={mode} />

          <div className="max-h-[min(70vh,42rem)] space-y-5 overflow-y-auto px-6 py-5">
            {/* Mode */}
            <fieldset>
              <legend className="mb-2 text-[13px] font-medium text-foreground">
                Mode
              </legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {MODES.map((option) => {
                  const active = mode === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setMode(option.value)}
                      aria-pressed={active}
                      className={cn(
                        "rounded-xl border p-3 text-left transition-all",
                        active
                          ? "border-brand-500 bg-brand-50/70 ring-2 ring-brand-500/20 dark:bg-brand-900/25"
                          : "border-border hover:border-brand-300 hover:bg-hover",
                      )}
                    >
                      <option.icon
                        className={cn(
                          "mb-1.5 h-4 w-4",
                          active ? "text-brand-600 dark:text-brand-400" : "text-muted-foreground",
                        )}
                      />
                      <span className="block text-[13.5px] font-medium text-foreground">
                        {option.label}
                      </span>
                      <span className="mt-0.5 block text-[12px] leading-snug text-muted-foreground">
                        {option.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <Field label="Session name" htmlFor="title" hint="Left blank, we name it from the call.">
              <Input
                id="title"
                name="title"
                placeholder={
                  mode === "mock" ? "Mock — Backend Engineer" : "Senior Frontend · Vercel"
                }
                maxLength={120}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Role" htmlFor="role">
                <Input id="role" name="role" placeholder="Senior Frontend Engineer" />
              </Field>
              <Field label="Company" htmlFor="company">
                <Input id="company" name="company" placeholder="Vercel" />
              </Field>
            </div>

            <Field
              label="Context and instructions"
              htmlFor="instructions"
              hint="Job description, the tech stack, how you want answers phrased. This is sent with every answer."
            >
              <Textarea
                id="instructions"
                name="instructions"
                rows={4}
                maxLength={4000}
                placeholder={
                  "Paste the job description here.\n\nKeep answers under 60 words. I work in TypeScript and Go. Do not claim experience with Kubernetes."
                }
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Spoken language" htmlFor="language">
                <Select id="language" name="language" defaultValue={defaults.language}>
                  {LANGUAGES.map((language) => (
                    <option key={language.code} value={language.code}>
                      {language.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label="CV to answer from"
                htmlFor="resumeId"
                hint={
                  resumes.length === 0
                    ? "No CVs uploaded yet — you can add one later."
                    : undefined
                }
              >
                <Select
                  id="resumeId"
                  name="resumeId"
                  defaultValue={defaultResume}
                  disabled={resumes.length === 0}
                >
                  <option value="">None</option>
                  {resumes.map((resume) => (
                    <option key={resume.id} value={resume.id}>
                      {resume.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Answer length" htmlFor="answerStyle">
                <Select
                  id="answerStyle"
                  name="answerStyle"
                  defaultValue={defaults.answerStyle}
                >
                  <option value="concise">Concise — a few sentences</option>
                  <option value="balanced">Balanced — answer plus detail</option>
                  <option value="detailed">Detailed — full structure</option>
                </Select>
              </Field>

              <Field
                label="Model"
                htmlFor="answerModel"
                hint="Fast is the one to use in a live call."
              >
                <Select
                  id="answerModel"
                  name="answerModel"
                  defaultValue={defaults.answerModel}
                >
                  <option value="fast">Fast — ~1s to first word</option>
                  <option value="deep">Deep — slower, more thorough</option>
                </Select>
              </Field>
            </div>

            <div className="space-y-3 rounded-xl border border-border bg-muted/40 p-3.5">
              <Switch
                name="autoAnswer"
                defaultChecked={defaults.autoAnswer}
                label="Auto answer"
                description="Answer every detected question without being asked. Turn off to answer only when you press the button."
              />
              <Switch
                name="saveTranscript"
                defaultChecked
                label="Save transcript"
                description="Keep the transcript after the call so you can review it and generate notes. Off means nothing is written down."
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-border px-6 py-4">
            <p className="text-[12px] text-muted-foreground">
              Billed at 0.5 credit per 30 minutes.
            </p>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" onClick={close}>
                Cancel
              </Button>
              <StartButton mode={mode} />
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
