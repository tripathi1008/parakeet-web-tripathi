import { ArrowRight } from "lucide-react";
import { Button, Container } from "@/components/ui";

export function Cta() {
  return (
    <section className="py-20 sm:py-28">
      <Container>
        <div className="relative overflow-hidden rounded-3xl p-[1.5px]">
          {/* rotating conic ring, the panel sits on top of it */}
          <div
            className="absolute inset-[-100%] animate-spin-slow bg-cta-ring"
            aria-hidden="true"
          />
          <div className="relative overflow-hidden rounded-[calc(1.5rem-1px)] bg-landing-dark px-6 py-16 text-center sm:px-12">
            <div
              className="pointer-events-none absolute inset-0 bg-dot-grid opacity-[0.07]"
              aria-hidden="true"
            />
            <div className="relative">
              <h2 className="mx-auto max-w-2xl text-[clamp(1.75rem,4.5vw,3rem)] leading-[1.08] text-white">
                Ready to answer every question?
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-zinc-400">
                Your first hour is free. Create a session, share the call, and see
                what it feels like to never be caught blank.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button href="/auth/signup" size="lg" className="w-full sm:w-auto">
                  Start free session
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  href="/auth/signin"
                  variant="onDark"
                  size="lg"
                  className="w-full sm:w-auto"
                >
                  Sign in
                </Button>
              </div>
              <p className="mt-4 text-[12px] text-zinc-500">
                No card required · 1 credit on signup · cancel any time
              </p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
