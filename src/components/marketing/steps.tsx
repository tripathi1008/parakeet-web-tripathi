import { Container, SectionHeading } from "@/components/ui";
import { STEPS } from "@/lib/content";

export function Steps() {
  return (
    <section id="how-it-works" className="bg-landing-sunken py-20 sm:py-28 dark:bg-card/30">
      <Container>
        <SectionHeading
          eyebrow="How it works"
          title="Before, during, and after the call."
          subtitle="Five steps, and only the first two happen before you dial in."
        />

        <ol className="mt-14 space-y-3">
          {STEPS.map((s) => (
            <li
              key={s.n}
              className="group grid grid-cols-[auto_1fr] items-start gap-5 rounded-2xl border border-landing-line bg-landing-raised p-6 transition-colors hover:border-brand-300 sm:gap-7 dark:border-border dark:bg-card dark:hover:border-brand-800"
            >
              <span className="font-mono text-2xl font-medium text-landing-underline transition-colors group-hover:text-brand-500 sm:text-3xl">
                {s.n}
              </span>
              <div className="min-w-0">
                <h3 className="mb-1.5 text-[17px] font-semibold">{s.title}</h3>
                <p className="text-[14px] leading-relaxed text-landing-ink-muted">
                  {s.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
