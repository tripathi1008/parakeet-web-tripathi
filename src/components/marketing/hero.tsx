import { ArrowRight, Play, Star } from "lucide-react";
import { Button, Container } from "@/components/ui";
import { AppPreview } from "./app-preview";
import { HERO, STATS } from "@/lib/content";

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden">
      {/* dotted backdrop, faded out before it reaches the content */}
      <div
        className="pointer-events-none absolute inset-0 bg-dot-grid opacity-60 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,black,transparent)] dark:opacity-15"
        aria-hidden="true"
      />

      <Container className="relative pt-14 pb-16 sm:pt-20 lg:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-landing-line bg-landing-raised py-1 pr-3 pl-1 text-[13px] shadow-sm dark:border-border dark:bg-card">
            <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[11px] font-semibold text-white">
              New
            </span>
            <span className="text-landing-ink-muted">{HERO.badge}</span>
          </div>

          <h1 className="text-[clamp(2.25rem,6.2vw,4.25rem)] leading-[1.04] font-semibold">
            {HERO.titleLead}{" "}
            <span className="underline-sketch relative z-0 whitespace-nowrap">
              {HERO.titleAccent}
            </span>{" "}
            <span className="block sm:inline">{HERO.titleTail}</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-[15px] leading-relaxed text-landing-ink-muted sm:text-lg">
            {HERO.subtitle}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button href="/auth/signup" size="lg" className="w-full sm:w-auto">
              {HERO.primaryCta}
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              href="#how-it-works"
              variant="outline"
              size="lg"
              className="w-full sm:w-auto"
            >
              <Play className="h-3.5 w-3.5" />
              {HERO.secondaryCta}
            </Button>
          </div>

          <p className="mt-4 text-[13px] text-landing-ink-muted">{HERO.note}</p>

          {/* social proof */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex -space-x-2">
                {["#a6f363", "#85e833", "#65ce14", "#479b0b"].map((c, i) => (
                  <span
                    key={i}
                    className="h-7 w-7 rounded-full ring-2 ring-landing-surface dark:ring-background"
                    style={{ background: c }}
                  />
                ))}
              </div>
              <span className="text-[13px] text-landing-ink-muted">
                <strong className="font-semibold text-foreground">{STATS.users}</strong>{" "}
                users
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                  />
                ))}
              </div>
              <span className="text-[13px] text-landing-ink-muted">
                <strong className="font-semibold text-foreground">
                  {STATS.rating}
                </strong>{" "}
                from {STATS.reviewCount} reviews
              </span>
            </div>

            <div className="flex items-center gap-2 text-[13px] text-landing-ink-muted">
              <span className="font-mono text-brand-600 dark:text-brand-400">
                {STATS.latencyMs}ms
              </span>
              transcription latency
            </div>
          </div>
        </div>

        <div className="relative mx-auto mt-14 max-w-5xl">
          {/* glow behind the app window */}
          <div
            className="pointer-events-none absolute -inset-x-8 -top-8 bottom-8 rounded-[2rem] bg-brand-300/20 blur-3xl dark:bg-brand-600/10"
            aria-hidden="true"
          />
          <AppPreview className="relative" />
        </div>
      </Container>
    </section>
  );
}
