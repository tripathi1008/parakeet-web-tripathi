"use client";

import { useState } from "react";
import { Check, Infinity as InfinityIcon } from "lucide-react";
import { Button, Container, SectionHeading } from "@/components/ui";
import { CREDIT_PACKS, SUBSCRIPTION_PLANS, type Plan } from "@/lib/content";
import { cn } from "@/lib/utils";

export function Pricing() {
  const [mode, setMode] = useState<"subscription" | "credits">("subscription");
  const plans: Plan[] = mode === "subscription" ? SUBSCRIPTION_PLANS : CREDIT_PACKS;

  return (
    <section id="pricing" className="py-20 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow="Pricing"
          title="Transparent pricing options."
          subtitle="Unlimited time on a subscription, or credits that never expire. Every account starts with an hour free."
        />

        {/* segmented toggle */}
        <div className="mt-8 flex justify-center">
          <div
            role="tablist"
            aria-label="Billing mode"
            className="inline-flex items-center gap-1 rounded-full border border-landing-line bg-landing-sunken p-1 dark:border-border dark:bg-card"
          >
            {(["subscription", "credits"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-[13px] font-medium capitalize transition-all",
                  mode === m
                    ? "bg-landing-raised text-foreground shadow-sm dark:bg-secondary"
                    : "text-landing-ink-muted hover:text-foreground",
                )}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid items-start gap-4 lg:grid-cols-3">
          {plans.map((p) => (
            <div
              key={p.id}
              className={cn(
                "relative flex flex-col rounded-2xl border p-6 transition-all",
                p.featured
                  ? "border-brand-300 bg-plan-card-featured shadow-lg shadow-brand-600/10 lg:-my-2 lg:py-8 dark:border-brand-800 dark:bg-card"
                  : "border-landing-line bg-plan-card hover:border-landing-underline dark:border-border dark:bg-card",
              )}
            >
              {p.badge ? (
                <span
                  className={cn(
                    "absolute -top-3 left-6 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                    p.featured
                      ? "bg-brand-500 text-white"
                      : "bg-promo-surface-strong text-promo-text",
                  )}
                >
                  {p.badge}
                </span>
              ) : null}

              <h3 className="text-[15px] font-semibold">{p.name}</h3>

              <div className="mt-3 flex items-baseline gap-1">
                <span className="font-display text-4xl font-semibold tracking-tight">
                  {p.price}
                </span>
                <span className="text-[13px] text-landing-ink-muted">{p.period}</span>
              </div>

              {p.note ? (
                <p className="mt-2 text-[12px] text-landing-ink-muted">{p.note}</p>
              ) : null}

              <Button
                href="/auth/signup"
                variant={p.featured ? "primary" : "outline"}
                className="mt-6 w-full"
              >
                {p.cta}
              </Button>

              <ul className="mt-6 space-y-2.5 border-t border-landing-line-soft pt-6 dark:border-border">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
                    <span className="text-[13px] leading-relaxed text-foreground/85">
                      {f}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12px] text-landing-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <InfinityIcon className="h-3.5 w-3.5" />
            {mode === "subscription"
              ? "Unlimited call time on every plan"
              : "Credits never expire"}
          </span>
          <span>0.5 credit per 30 minutes</span>
          <span>Cancel any time</span>
          <span>14-day refund</span>
        </div>
      </Container>
    </section>
  );
}
