"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X, ArrowRight, Sparkles } from "lucide-react";
import { Button, Container } from "@/components/ui";
import { Logo } from "./logo";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "Reviews", href: "#reviews" },
  { label: "Privacy", href: "#privacy" },
  { label: "Pricing", href: "#pricing" },
];

/** Yellow strip above the nav. Dismissal is remembered for the browser session. */
function PromoBanner() {
  const [open, setOpen] = useState(true);

  useEffect(() => {
    setOpen(sessionStorage.getItem("pk-promo-dismissed") !== "1");
  }, []);

  if (!open) return null;

  return (
    <div className="relative bg-linear-to-b from-promo-surface-strong to-[#fbd733] text-promo-text">
      <Container className="flex h-9 items-center justify-center gap-2 text-center">
        <Sparkles className="h-3.5 w-3.5 shrink-0" />
        <p className="text-[13px] font-medium">
          Yearly plan — save 67%.{" "}
          <Link href="#pricing" className="underline underline-offset-2">
            See pricing
          </Link>
        </p>
      </Container>
      <button
        type="button"
        aria-label="Dismiss announcement"
        onClick={() => {
          sessionStorage.setItem("pk-promo-dismissed", "1");
          setOpen(false);
        }}
        className="absolute top-1/2 right-4 -translate-y-1/2 rounded p-1 hover:bg-black/10"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // A fixed-position mobile sheet over a scrollable body traps the user in a
  // scroll they can't see, so lock the page while it's open.
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-50">
      <PromoBanner />
      <div
        className={cn(
          "border-b transition-all duration-200",
          scrolled
            ? "border-landing-line bg-landing-surface/85 backdrop-blur-xl dark:border-border dark:bg-background/85"
            : "border-transparent bg-landing-surface dark:bg-background",
        )}
      >
        <Container className="flex h-16 items-center justify-between gap-4">
          <Link href="/#top" aria-label="ParakeetAI home">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-landing-ink-muted transition-colors hover:bg-hover hover:text-foreground"
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <Button href="/auth/signin" variant="ghost" size="sm">
              Sign in
            </Button>
            <Button href="/auth/signup" size="sm">
              Get started
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className="rounded-lg p-2 hover:bg-hover md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </Container>
      </div>

      {menuOpen ? (
        <div className="fixed inset-x-0 top-[100px] bottom-0 z-40 bg-landing-surface px-5 pt-4 md:hidden dark:bg-background">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-4 py-3.5 text-base font-medium hover:bg-hover"
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-landing-line pt-4 dark:border-border">
            <Button href="/auth/signin" variant="outline" size="lg">
              Sign in
            </Button>
            <Button href="/auth/signup" size="lg">
              Get started free
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
