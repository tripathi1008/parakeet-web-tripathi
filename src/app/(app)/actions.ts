"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { grantCredits, settleSession } from "@/lib/credits";
import { createSessionSchema } from "@/lib/validators";

/* All of these re-check ownership. A server action is a public endpoint, so
   the id arriving in a FormData is untrusted input like any other. */

async function ownedSession(id: string) {
  const user = await requireUser();
  const session = await db.callSession.findFirst({
    where: { id, userId: user.id },
    select: { id: true, state: true },
  });
  if (!session) throw new Error("Session not found");
  return { user, session };
}

export async function createSessionAction(formData: FormData): Promise<void> {
  const user = await requireUser();

  const parsed = createSessionSchema.safeParse({
    title: formData.get("title") ?? "",
    mode: formData.get("mode") ?? "interview",
    role: formData.get("role") ?? "",
    company: formData.get("company") ?? "",
    instructions: formData.get("instructions") ?? "",
    language: formData.get("language") ?? "en-US",
    resumeId: formData.get("resumeId") ?? "",
    answerModel: formData.get("answerModel") ?? "fast",
    answerStyle: formData.get("answerStyle") ?? "balanced",
    autoAnswer: formData.get("autoAnswer") === "on",
    saveTranscript: formData.get("saveTranscript") !== null,
  });

  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid input");
  const input = parsed.data;

  // An unnamed session gets a placeholder now and a real title generated from
  // the transcript once the call has something to go on.
  const fallbackTitle =
    input.mode === "mock"
      ? "Mock interview"
      : input.mode === "regular"
        ? "Meeting"
        : input.role
          ? `${input.role}${input.company ? ` · ${input.company}` : ""}`
          : "Interview session";

  const resumeId = input.resumeId
    ? ((
        await db.document.findFirst({
          where: { id: input.resumeId, userId: user.id },
          select: { id: true },
        })
      )?.id ?? null)
    : null;

  const session = await db.callSession.create({
    data: {
      userId: user.id,
      title: input.title || fallbackTitle,
      mode: input.mode,
      role: input.role,
      company: input.company,
      instructions: input.instructions,
      language: input.language,
      resumeId,
      answerModel: input.answerModel,
      answerStyle: input.answerStyle,
      autoAnswer: input.autoAnswer,
      saveTranscript: input.saveTranscript,
    },
    select: { id: true },
  });

  // Remember the choices for the next session.
  await db.user.update({
    where: { id: user.id },
    data: {
      language: input.language,
      answerModel: input.answerModel,
      answerStyle: input.answerStyle,
      autoAnswer: input.autoAnswer,
    },
  });

  revalidatePath("/dashboard");
  redirect(`/live/${session.id}`);
}

export async function deleteSessionAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const { user } = await ownedSession(id);
  // Cascades to turns, questions and chat messages via the schema.
  await db.callSession.delete({ where: { id } });
  await db.creditEntry.updateMany({
    where: { sessionId: id, userId: user.id },
    data: { sessionId: null },
  });
  revalidatePath("/dashboard");
}

export async function renameSessionAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim().slice(0, 120);
  await ownedSession(id);
  if (title) await db.callSession.update({ where: { id }, data: { title } });
  revalidatePath("/dashboard");
  revalidatePath(`/sessions/${id}`);
}

export async function toggleSaveTranscriptAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  await ownedSession(id);
  const current = await db.callSession.findUniqueOrThrow({
    where: { id },
    select: { saveTranscript: true },
  });
  const next = !current.saveTranscript;

  await db.callSession.update({
    where: { id },
    data: { saveTranscript: next },
  });

  // Turning it off is a deletion request, not just a preference — honour it
  // for what has already been recorded.
  if (!next) await db.transcriptTurn.deleteMany({ where: { sessionId: id } });

  revalidatePath("/dashboard");
  revalidatePath(`/sessions/${id}`);
}

/** Ends a session from the dashboard, e.g. one left live in a closed tab. */
export async function endSessionAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  await ownedSession(id);
  const endedAt = new Date();
  await settleSession(id, { endedAt });
  await db.callSession.update({
    where: { id },
    data: { state: "ended", endedAt },
  });
  revalidatePath("/dashboard");
  revalidatePath(`/sessions/${id}`);
}

export async function updatePrefsAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);

  await db.user.update({
    where: { id: user.id },
    data: {
      name: name || null,
      language: String(formData.get("language") ?? "en-US").slice(0, 16),
      answerModel: formData.get("answerModel") === "deep" ? "deep" : "fast",
      answerStyle: ["concise", "balanced", "detailed"].includes(
        String(formData.get("answerStyle")),
      )
        ? String(formData.get("answerStyle"))
        : "balanced",
      sttProvider: ["auto", "sidecar", "browser"].includes(
        String(formData.get("sttProvider")),
      )
        ? String(formData.get("sttProvider"))
        : "auto",
      autoAnswer: formData.get("autoAnswer") === "on",
    },
  });

  revalidatePath("/dashboard/settings");
}

export async function setDefaultResumeAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");

  const doc = await db.document.findFirst({
    where: { id, userId: user.id, kind: "resume" },
    select: { id: true },
  });
  if (!doc) throw new Error("CV not found");

  await db.$transaction([
    db.document.updateMany({
      where: { userId: user.id, kind: "resume" },
      data: { isDefault: false },
    }),
    db.document.update({ where: { id }, data: { isDefault: true } }),
  ]);

  revalidatePath("/dashboard/cvs");
}

export async function deleteDocumentAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");

  const doc = await db.document.findFirst({
    where: { id, userId: user.id },
    select: { id: true, kind: true },
  });
  if (!doc) throw new Error("Document not found");

  // Sessions that referenced this CV keep working; they just lose the context.
  await db.callSession.updateMany({
    where: { resumeId: id },
    data: { resumeId: null },
  });
  await db.document.delete({ where: { id } });

  revalidatePath(doc.kind === "resume" ? "/dashboard/cvs" : "/dashboard/documents");
}

/* ---------------------------------------------------------------------------
   Credits.

   There is no payment provider wired into this build, so this grants the
   credits a pack would have bought and records it in the ledger with a note
   saying so. Swapping it for a real checkout means replacing this one function
   with a webhook handler that calls grantCredits with the same arguments —
   everything downstream already reads the balance and the ledger.
   --------------------------------------------------------------------------- */

const CREDIT_PACK_AMOUNTS: Record<string, number> = {
  starter: 5,
  standard: 20,
  pro: 60,
};

/** Plans are sold as unmetered, so they land as a large credit grant. */
const PLAN_GRANTS: Record<string, { credits: number; days: number }> = {
  weekly: { credits: 60, days: 7 },
  monthly: { credits: 300, days: 30 },
  yearly: { credits: 3600, days: 365 },
};

export async function topUpAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const pack = String(formData.get("pack") ?? "");
  const amount = CREDIT_PACK_AMOUNTS[pack];
  if (!amount) throw new Error("Unknown credit pack");

  await grantCredits(
    user.id,
    amount,
    "topup",
    `${pack} pack — granted locally, no payment was taken`,
  );

  revalidatePath("/dashboard/upgrade");
  revalidatePath("/dashboard");
}

export async function choosePlanAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const plan = String(formData.get("plan") ?? "");
  const grant = PLAN_GRANTS[plan];
  if (!grant) throw new Error("Unknown plan");

  const expires = new Date(Date.now() + grant.days * 24 * 60 * 60 * 1000);

  await db.user.update({
    where: { id: user.id },
    data: { plan, planExpiresAt: expires },
  });
  await grantCredits(
    user.id,
    grant.credits,
    "plan_grant",
    `${plan} plan — granted locally, no payment was taken`,
  );

  revalidatePath("/dashboard/upgrade");
  revalidatePath("/dashboard");
}
