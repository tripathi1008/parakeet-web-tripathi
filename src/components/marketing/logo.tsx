import { cn } from "@/lib/utils";

/**
 * Parakeet mark — a stylised bird head in profile inside a rounded tile.
 * Drawn as paths rather than shipped as a PNG so it stays crisp at favicon
 * size and inherits the brand ramp from CSS.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("h-8 w-8", className)}
    >
      <rect width="32" height="32" rx="9" fill="url(#pk-tile)" />
      {/* head + body */}
      <path
        d="M21.6 9.9c-1.1-1.4-2.9-2.3-4.9-2.3-3.6 0-6.5 2.9-6.5 6.5 0 1.4.4 2.6 1.2 3.7l-2.7 5.4a.9.9 0 0 0 1.2 1.2l4.4-2.2c.7.2 1.5.3 2.3.3 4.2 0 7.6-3 7.6-6.8 0-1.4-.5-2.7-1.3-3.8l2.5-1.6a.7.7 0 0 0-.2-1.3l-3.6-.9Z"
        fill="white"
        fillOpacity="0.95"
      />
      {/* eye */}
      <circle cx="17.4" cy="12.6" r="1.5" fill="#0b2b18" />
      {/* beak */}
      <path d="M10.4 13.2 6.9 14.9l3.6 1.9a7.6 7.6 0 0 1-.1-3.6Z" fill="#fde047" />
    </svg>
  );
}

export function Logo({
  className,
  onDark = false,
  showWord = true,
}: {
  className?: string;
  onDark?: boolean;
  showWord?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark className="h-8 w-8 shrink-0" />
      {showWord ? (
        <span
          className={cn(
            "font-display text-[17px] font-semibold tracking-[-0.02em]",
            onDark ? "text-white" : "text-landing-ink dark:text-foreground",
          )}
        >
          Parakeet<span className="text-brand-600 dark:text-brand-400">AI</span>
        </span>
      ) : null}
      <svg width="0" height="0" aria-hidden="true">
        <defs>
          <linearGradient id="pk-tile" x1="0" y1="0" x2="32" y2="32">
            <stop stopColor="#85e833" />
            <stop offset="1" stopColor="#479b0b" />
          </linearGradient>
        </defs>
      </svg>
    </span>
  );
}
