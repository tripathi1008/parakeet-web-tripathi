import { Container } from "@/components/ui";
import { PLATFORMS } from "@/lib/content";

/**
 * Infinite logo marquee. The list is rendered twice and the track translated
 * -50%, which is what makes the loop seamless — a single copy would snap back
 * visibly at the wrap.
 */
export function Platforms() {
  return (
    <section className="border-y border-landing-line bg-landing-sunken py-8 dark:border-border dark:bg-card/30">
      <Container>
        <p className="mb-6 text-center font-mono text-[11px] tracking-[0.18em] text-landing-ink-muted uppercase">
          Works on the calls you already take
        </p>
      </Container>

      <div
        className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
        aria-label="Supported platforms"
      >
        <div className="flex w-max animate-marquee items-center gap-10 pr-10 hover:[animation-play-state:paused]">
          {[...PLATFORMS, ...PLATFORMS].map((name, i) => (
            <span
              key={`${name}-${i}`}
              className="text-[15px] font-medium whitespace-nowrap text-landing-ink-muted/80 transition-colors hover:text-foreground"
            >
              {name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
