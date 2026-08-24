import { Check, Info } from "lucide-react";
import { Container, SectionHeading } from "@/components/ui";
import { Icon } from "./icon";
import { PRIVACY } from "@/lib/content";

export function Privacy() {
  return (
    <section
      id="privacy"
      className="relative overflow-hidden bg-landing-dark py-20 sm:py-28"
    >
      {/* faint brand wash from the top edge */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-linear-to-b from-brand-600/10 to-transparent"
        aria-hidden="true"
      />

      <Container className="relative">
        <SectionHeading
          onDark
          eyebrow={PRIVACY.eyebrow}
          title={PRIVACY.title}
          subtitle={PRIVACY.subtitle}
        />

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PRIVACY.cards.map((c) => (
            <div
              key={c.title}
              className="rounded-2xl border border-landing-dark-line bg-dark-card p-6 transition-colors hover:border-brand-800"
            >
              <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/12 text-brand-400">
                <Icon name={c.icon} className="h-5 w-5" />
              </span>
              <h3 className="mb-2 text-[17px] font-semibold text-white">{c.title}</h3>
              <p className="text-[14px] leading-relaxed text-zinc-400">{c.body}</p>
            </div>
          ))}
        </div>

        {/* what they see / what you see */}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-landing-dark-line bg-dark-card p-6">
            <p className="mb-3 font-mono text-[10px] tracking-[0.18em] text-zinc-500 uppercase">
              {PRIVACY.compare.theirsTitle}
            </p>
            <p className="text-[14px] leading-relaxed text-zinc-400">
              {PRIVACY.compare.theirsBody}
            </p>
            <div className="mt-4 space-y-2 rounded-xl border border-landing-dark-line bg-landing-dark p-4">
              {["Shared tab", "Your slides", "The document"].map((l) => (
                <div key={l} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-zinc-700" />
                  <span className="text-[13px] text-zinc-500">{l}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-brand-800/60 bg-dark-card p-6 ring-1 ring-brand-500/10">
            <p className="mb-3 font-mono text-[10px] tracking-[0.18em] text-brand-400 uppercase">
              {PRIVACY.compare.yoursTitle}
            </p>
            <p className="text-[14px] leading-relaxed text-zinc-400">
              {PRIVACY.compare.yoursBody}
            </p>
            <div className="mt-4 space-y-2 rounded-xl border border-brand-900/60 bg-brand-900/15 p-4">
              {["Live transcript", "Detected question", "Streaming answer"].map(
                (l) => (
                  <div key={l} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-brand-400" />
                    <span className="text-[13px] text-zinc-300">{l}</span>
                  </div>
                ),
              )}
            </div>
          </div>
        </div>

        {/* acceptable-use note */}
        <div className="mx-auto mt-8 flex max-w-3xl items-start gap-3 rounded-xl border border-landing-dark-line bg-landing-dark-raised/60 p-4">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
          <p className="text-[13px] leading-relaxed text-zinc-500">
            {PRIVACY.disclosure}
          </p>
        </div>
      </Container>
    </section>
  );
}
