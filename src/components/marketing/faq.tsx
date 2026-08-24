"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Container, SectionHeading } from "@/components/ui";
import { FAQ } from "@/lib/content";
import { cn } from "@/lib/utils";

export function Faq() {
  const [category, setCategory] = useState(FAQ[0].name);
  // Which question is expanded, keyed per category so switching tabs doesn't
  // leave a stale index pointing at a shorter list.
  const [open, setOpen] = useState<string | null>(null);

  const active = FAQ.find((c) => c.name === category) ?? FAQ[0];

  return (
    <section id="faq" className="bg-landing-sunken py-20 sm:py-28 dark:bg-card/30">
      <Container>
        <SectionHeading
          eyebrow="FAQ"
          title="Frequently asked questions."
          subtitle="And the answers, including the one about whether this is undetectable."
        />

        <div className="mt-10 flex flex-wrap justify-center gap-2">
          {FAQ.map((c) => (
            <button
              key={c.name}
              onClick={() => {
                setCategory(c.name);
                setOpen(null);
              }}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-all",
                category === c.name
                  ? "border-brand-500 bg-brand-500 text-white"
                  : "border-landing-line bg-landing-raised text-landing-ink-muted hover:text-foreground dark:border-border dark:bg-card",
              )}
            >
              {c.name}
              <span className="ml-1.5 opacity-60">{c.items.length}</span>
            </button>
          ))}
        </div>

        <div className="mx-auto mt-8 max-w-3xl space-y-2">
          {active.items.map((item) => {
            const key = `${active.name}:${item.q}`;
            const isOpen = open === key;
            return (
              <div
                key={key}
                className="overflow-hidden rounded-xl border border-landing-line bg-landing-raised dark:border-border dark:bg-card"
              >
                <button
                  onClick={() => setOpen(isOpen ? null : key)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-hover"
                >
                  <span className="text-[14px] font-medium">{item.q}</span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-landing-ink-muted transition-transform duration-200",
                      isOpen && "rotate-180",
                    )}
                  />
                </button>
                {/* grid-rows trick animates height without measuring the content */}
                <div
                  className={cn(
                    "grid transition-all duration-200",
                    isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0",
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="px-5 pb-4 text-[14px] leading-relaxed text-landing-ink-muted">
                      {item.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
