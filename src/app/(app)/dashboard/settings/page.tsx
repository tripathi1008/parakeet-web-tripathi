import type { Metadata } from "next";
import Link from "next/link";
import { Card, Field, Input, Select, Switch } from "@/components/ui";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { SubmitButton } from "@/components/app/submit-button";
import { updatePrefsAction } from "@/app/(app)/actions";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { LANGUAGES } from "@/lib/validators";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();

  const profile = await db.user.findUnique({
    where: { id: user.id },
    select: {
      email: true,
      name: true,
      language: true,
      autoAnswer: true,
      answerModel: true,
      answerStyle: true,
      sttProvider: true,
      plan: true,
      createdAt: true,
    },
  });

  if (!profile) throw new Error("Signed-in user has no profile row");

  return (
    <>
      <PageHeader
        title="Settings"
        description="These become the defaults for every new session. You can still change them mid-call."
      />

      <PageBody>
        <form action={updatePrefsAction} className="max-w-2xl space-y-5">
          <Card className="p-5">
            <h2 className="mb-4 text-[15px] font-semibold text-foreground">Account</h2>

            <div className="space-y-4">
              <Field label="Name" hint="Used in the sidebar and nothing else.">
                <Input
                  name="name"
                  defaultValue={profile.name ?? ""}
                  placeholder="Your name"
                  maxLength={80}
                />
              </Field>

              <Field
                label="Email"
                hint="Changing an email is not supported yet — it is the account key."
              >
                <Input value={profile.email} disabled readOnly />
              </Field>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-1 text-[15px] font-semibold text-foreground">Answers</h2>
            <p className="mb-4 text-[13px] text-muted-foreground">
              Speed against depth. The fast model returns a first word in about a
              second; the deep model reasons more and takes ten or more.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Model">
                <Select name="answerModel" defaultValue={profile.answerModel}>
                  <option value="fast">Fast — for live calls</option>
                  <option value="deep">Deep — slower, more thorough</option>
                </Select>
              </Field>

              <Field label="Length">
                <Select name="answerStyle" defaultValue={profile.answerStyle}>
                  <option value="concise">Concise — bullet prompts</option>
                  <option value="balanced">Balanced</option>
                  <option value="detailed">Detailed — full reasoning</option>
                </Select>
              </Field>

              <Field
                label="Spoken language"
                hint="Sets both what is transcribed and what answers come back in."
                className="sm:col-span-2"
              >
                <Select name="language" defaultValue={profile.language}>
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="mt-4 border-t border-border pt-4">
              <Switch
                name="autoAnswer"
                defaultChecked={profile.autoAnswer}
                label="Answer automatically"
                description="Start an answer as soon as a question is detected, without pressing anything."
              />
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-1 text-[15px] font-semibold text-foreground">
              Transcription
            </h2>
            <p className="mb-4 text-[13px] text-muted-foreground">
              Hearing the other participant needs the local sidecar — a browser can
              only transcribe your own microphone. Start it with{" "}
              <code className="rounded bg-secondary px-1 py-0.5 font-mono text-[12px]">
                npm run sidecar
              </code>
              .
            </p>

            <Field
              label="Engine"
              hint="Auto uses the sidecar when it is running and falls back to the browser for your microphone."
            >
              <Select name="sttProvider" defaultValue={profile.sttProvider}>
                <option value="auto">Auto</option>
                <option value="sidecar">Sidecar only (Whisper)</option>
                <option value="browser">Browser only (microphone)</option>
              </Select>
            </Field>
          </Card>

          <div className="flex flex-wrap items-center gap-3">
            <SubmitButton>Save settings</SubmitButton>
            <p className="text-[12.5px] text-muted-foreground">
              Plan: <span className="font-medium text-foreground">{profile.plan}</span> ·{" "}
              <Link href="/dashboard/upgrade" className="underline hover:text-foreground">
                Manage credits
              </Link>
            </p>
          </div>
        </form>
      </PageBody>
    </>
  );
}
