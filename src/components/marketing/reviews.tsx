import { Star, Quote } from "lucide-react";
import { Card, Container, SectionHeading } from "@/components/ui";
import { REVIEWS, STATS } from "@/lib/content";
import { initialsOf } from "@/lib/utils";

export function Reviews() {
  return (
    <section id="reviews" className="py-20 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow="Reviews"
          title="People trust and love ParakeetAI."
          subtitle={`Rated ${STATS.rating} out of 5 across ${STATS.reviewCount} reviews.`}
        />

        {/* Masonry via CSS columns: the quotes vary a lot in length and a grid
            would leave ragged gaps under the short ones. */}
        <div className="mt-14 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4">
          {REVIEWS.map((r) => (
            <Card key={r.name} hover className="break-inside-avoid p-6">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={
                        i < r.rating
                          ? "h-3.5 w-3.5 fill-amber-400 text-amber-400"
                          : "h-3.5 w-3.5 text-landing-underline"
                      }
                    />
                  ))}
                </div>
                <Quote className="h-4 w-4 text-landing-underline" />
              </div>

              <p className="text-[14px] leading-relaxed text-foreground/90">
                {r.quote}
              </p>

              <div className="mt-5 flex items-center gap-3 border-t border-landing-line-soft pt-4 dark:border-border">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-[12px] font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                  {initialsOf(r.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{r.name}</p>
                  <p className="truncate text-[12px] text-landing-ink-muted">
                    {r.role} · {r.date}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </Container>
    </section>
  );
}
