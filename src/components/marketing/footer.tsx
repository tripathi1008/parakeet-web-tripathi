import Link from "next/link";
import { Container } from "@/components/ui";
import { Logo } from "./logo";
import { FOOTER_LINKS } from "@/lib/content";

export function Footer() {
  return (
    <footer className="border-t border-landing-line bg-landing-sunken dark:border-border dark:bg-card/30">
      <Container className="py-14">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-landing-ink-muted">
              Real-time transcription and grounded AI answers for the conversations
              where being quick matters.
            </p>
            <p className="mt-6 font-mono text-[11px] text-landing-ink-muted">
              support@parakeet-ai.local
            </p>
          </div>

          {FOOTER_LINKS.map((group) => (
            <div key={group.title}>
              <p className="mb-3 text-[13px] font-semibold">{group.title}</p>
              <ul className="space-y-2">
                {group.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="text-[13px] text-landing-ink-muted transition-colors hover:text-foreground"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-landing-line-soft pt-6 sm:flex-row dark:border-border">
          <p className="text-[12px] text-landing-ink-muted">
            © {new Date().getFullYear()} ParakeetAI clone. Built for local use.
          </p>
          <p className="max-w-md text-center text-[12px] text-landing-ink-muted sm:text-right">
            For conversations where AI assistance is permitted. Check the rules of
            any assessment before using it.
          </p>
        </div>
      </Container>
    </footer>
  );
}
