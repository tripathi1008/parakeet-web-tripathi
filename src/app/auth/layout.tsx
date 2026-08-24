import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/marketing/logo";
import { getSessionUser } from "@/lib/auth";
import { STATS } from "@/lib/content";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Already signed in — nothing on these pages applies.
  if (await getSessionUser()) redirect("/dashboard");

  return (
    <div className="min-h-dvh bg-landing-bg dark:bg-background">
      <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 py-6 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between">
          <Logo />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] text-landing-ink-muted transition-colors hover:text-foreground dark:text-muted-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to home
          </Link>
        </header>

        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[26rem]">{children}</div>
        </main>

        <footer className="text-center text-xs text-landing-ink-muted dark:text-muted-foreground">
          Trusted by {STATS.users} candidates ·{" "}
          <Link href="/privacy-policy" className="underline-offset-2 hover:underline">
            Privacy
          </Link>{" "}
          ·{" "}
          <Link
            href="/terms-and-conditions"
            className="underline-offset-2 hover:underline"
          >
            Terms
          </Link>
        </footer>
      </div>
    </div>
  );
}
