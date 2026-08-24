import { Card, Container, SectionHeading } from "@/components/ui";
import { Icon } from "./icon";
import { FEATURES } from "@/lib/content";
import { cn } from "@/lib/utils";

export function Features() {
  return (
    <section id="features" className="py-20 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow="Features"
          title="Everything you need, mid-conversation."
          subtitle="Not a note-taker you read afterwards. A second pair of ears that answers while the question is still hanging in the air."
        />

        {/* Bento: most cards take one column, a couple take two on desktop. */}
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <Card
              key={f.title}
              hover
              className={cn(
                "group flex flex-col p-6",
                f.span === "wide" && "lg:col-span-2",
              )}
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700 transition-colors group-hover:bg-brand-500 group-hover:text-white dark:bg-brand-900/40 dark:text-brand-300">
                  <Icon name={f.icon} className="h-5 w-5" />
                </span>
                {f.tag ? (
                  <span className="rounded-full border border-landing-line bg-landing-sunken px-2 py-0.5 font-mono text-[10px] tracking-wide text-landing-ink-muted uppercase dark:border-border dark:bg-secondary">
                    {f.tag}
                  </span>
                ) : null}
              </div>

              <h3 className="mb-2 text-[17px] font-semibold">{f.title}</h3>
              <p className="text-[14px] leading-relaxed text-landing-ink-muted">
                {f.body}
              </p>
            </Card>
          ))}
        </div>
      </Container>
    </section>
  );
}
