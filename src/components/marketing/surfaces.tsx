import { Card, Container, SectionHeading } from "@/components/ui";
import { Icon } from "./icon";
import { SURFACES } from "@/lib/content";

export function Surfaces() {
  return (
    <section className="border-t border-landing-line py-20 sm:py-28 dark:border-border">
      <Container>
        <SectionHeading
          eyebrow="Anywhere"
          title="Your advantage, anywhere."
          subtitle="One session, as many screens as you like. The laptop takes the call; the phone can take the answers."
        />

        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {SURFACES.map((s) => (
            <Card key={s.title} hover className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                  <Icon name={s.icon} className="h-5 w-5" />
                </span>
                <span className="rounded-full border border-landing-line bg-landing-sunken px-2 py-0.5 font-mono text-[10px] tracking-wide text-landing-ink-muted uppercase dark:border-border dark:bg-secondary">
                  {s.tag}
                </span>
              </div>
              <h3 className="mb-2 text-[17px] font-semibold">{s.title}</h3>
              <p className="text-[14px] leading-relaxed text-landing-ink-muted">
                {s.body}
              </p>
            </Card>
          ))}
        </div>
      </Container>
    </section>
  );
}
