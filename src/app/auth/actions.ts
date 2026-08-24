"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  createSessionCookie,
  destroySessionCookie,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { signInSchema, signUpSchema } from "@/lib/validators";

export type AuthState = { error?: string; fieldErrors?: Record<string, string> };

/** Credits granted on signup. Enough for one ~60 minute call. */
const SIGNUP_GRANT = 1;

function flatten(issues: { path: (string | number)[]; message: string }[]) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

export async function signUpAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = signUpSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { fieldErrors: flatten(parsed.error.issues) };
  }

  const { name, email, password } = parsed.data;

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return {
      fieldErrors: { email: "An account with that email already exists" },
    };
  }

  const user = await db.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      credits: SIGNUP_GRANT,
      ledger: {
        create: {
          amount: SIGNUP_GRANT,
          reason: "signup_grant",
          note: "Welcome credit",
        },
      },
    },
  });

  await createSessionCookie(user.id);
  redirect("/dashboard");
}

export async function signInAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { fieldErrors: flatten(parsed.error.issues) };
  }

  const { email, password } = parsed.data;
  const user = await db.user.findUnique({ where: { email } });

  // One message for both cases — a distinct "no such account" reply would let
  // anyone enumerate which emails are registered.
  const rejection: AuthState = { error: "Incorrect email or password" };

  if (!user?.passwordHash) return rejection;
  if (!(await verifyPassword(password, user.passwordHash))) return rejection;

  await createSessionCookie(user.id);
  redirect("/dashboard");
}

export async function signOutAction(): Promise<void> {
  await destroySessionCookie();
  redirect("/");
}
