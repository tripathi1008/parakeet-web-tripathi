import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui";

/* ---------------------------------------------------------------------------
   Shared shell for the policy and help pages.

   Deliberately plain: these are read, not scanned, and every ounce of design
   here is a distraction from a sentence someone is trying to check.
   --------------------------------------------------------------------------- */

export function legalMetadata(title: string, description: string): Metadata {
  return { title, description };
}

export function LegalPage({
  title,
  updated,
  intro,
  children,
  draft = true,
}: {
  title: string;
  updated: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
  /** Policy pages ship as templates; the banner says so rather than implying otherwise. */
  draft?: boolean;
}) {
  return (
    <Container className="py-14 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <p className="text-[12.5px] font-medium tracking-wider text-brand-700 uppercase dark:text-brand-400">
          Legal
        </p>
        <h1 className="mt-2 font-display text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-[13.5px] text-muted-foreground">
          Last updated {updated}
        </p>

        {draft ? (
          <p className="mt-6 rounded-xl border border-promo-line bg-promo-surface px-4 py-3 text-[13px] text-promo-text dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            This is a template written for a self-hosted build, not reviewed legal
            advice. Have a lawyer read it before you put it in front of paying
            customers.
          </p>
        ) : null}

        {intro ? (
          <div className="mt-6 text-[15px] leading-relaxed text-foreground/85">
            {intro}
          </div>
        ) : null}

        <div className="mt-8 space-y-8">{children}</div>

        <p className="mt-12 border-t border-landing-line pt-6 text-[13.5px] text-muted-foreground dark:border-border">
          Questions about any of this?{" "}
          <Link href="/support" className="underline hover:text-foreground">
            Get in touch
          </Link>
          .
        </p>
      </div>
    </Container>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="font-display text-xl font-semibold text-foreground">{title}</h2>
      <div className="mt-3 space-y-3 text-[14.5px] leading-relaxed text-foreground/85">
        {children}
      </div>
    </section>
  );
}

export function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li key={index} className="flex gap-2.5">
          <span
            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500"
            aria-hidden
          />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}
