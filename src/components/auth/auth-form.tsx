"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { Button, Field, Input, Spinner } from "@/components/ui";
import { signInAction, signUpAction, type AuthState } from "@/app/auth/actions";

function Submit({ label }: { label: string }) {
  // Sibling of the inputs rather than the form itself, so useFormStatus sees
  // the pending state of the enclosing <form>.
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending ? (
        <>
          <Spinner /> Working…
        </>
      ) : (
        label
      )}
    </Button>
  );
}

export function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const isSignUp = mode === "signup";
  const [state, action] = useActionState<AuthState, FormData>(
    isSignUp ? signUpAction : signInAction,
    {},
  );

  const fieldError = (name: string) => state.fieldErrors?.[name];

  return (
    <div className="rounded-2xl border border-landing-line bg-landing-raised p-6 shadow-sm sm:p-8 dark:border-border dark:bg-card">
      <div className="mb-6">
        <h1 className="text-2xl">
          {isSignUp ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-1.5 text-sm text-landing-ink-muted dark:text-muted-foreground">
          {isSignUp
            ? "One free credit is added on signup — enough for a full practice run."
            : "Sign in to reach your sessions, CVs and documents."}
        </p>
      </div>

      <form action={action} className="space-y-4" noValidate>
        {isSignUp ? (
          <Field label="Name" htmlFor="name" error={fieldError("name")}>
            <Input
              id="name"
              name="name"
              autoComplete="name"
              placeholder="Alex Rivera"
              aria-invalid={Boolean(fieldError("name"))}
              required
            />
          </Field>
        ) : null}

        <Field label="Email" htmlFor="email" error={fieldError("email")}>
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@company.com"
            aria-invalid={Boolean(fieldError("email"))}
            required
          />
        </Field>

        <Field
          label="Password"
          htmlFor="password"
          error={fieldError("password")}
          hint={isSignUp ? "At least 8 characters." : undefined}
        >
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            placeholder="••••••••"
            aria-invalid={Boolean(fieldError("password"))}
            required
          />
        </Field>

        {state.error ? (
          <p
            role="alert"
            className="rounded-xl border border-error/25 bg-error/8 px-3 py-2 text-[13px] text-error"
          >
            {state.error}
          </p>
        ) : null}

        <Submit label={isSignUp ? "Create account" : "Sign in"} />
      </form>

      <p className="mt-6 text-center text-[13px] text-landing-ink-muted dark:text-muted-foreground">
        {isSignUp ? "Already have an account? " : "New to ParakeetAI? "}
        <Link
          href={isSignUp ? "/auth/signin" : "/auth/signup"}
          className="font-medium text-brand-600 underline-offset-2 hover:underline dark:text-brand-400"
        >
          {isSignUp ? "Sign in" : "Create one"}
        </Link>
      </p>
    </div>
  );
}
