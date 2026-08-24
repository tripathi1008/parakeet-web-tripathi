import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------
   Button

   Renders as <a> when `href` is given and <button> otherwise, so a CTA can
   navigate without wrapping every instance in a Link and fighting nested-anchor
   hydration warnings.
   --------------------------------------------------------------------------- */

type Variant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "dark"
  | "danger"
  | "onDark";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-brand-500 text-white shadow-sm hover:bg-brand-600 active:bg-brand-600 " +
    "shadow-brand-600/20 hover:shadow-md",
  secondary:
    "bg-secondary text-secondary-foreground hover:bg-secondary/70 border border-border",
  outline:
    "border border-landing-line bg-landing-raised text-foreground hover:bg-landing-hover " +
    "dark:bg-transparent dark:border-border dark:hover:bg-hover",
  ghost: "text-foreground hover:bg-hover",
  dark: "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200",
  danger: "bg-error text-white hover:bg-error/90",
  onDark: "bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/20 backdrop-blur",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-xl",
  lg: "h-12 px-6 text-[15px] gap-2 rounded-xl",
  icon: "h-9 w-9 rounded-lg",
};

const base =
  "inline-flex items-center justify-center font-medium whitespace-nowrap " +
  "transition-all duration-150 select-none " +
  "disabled:pointer-events-none disabled:opacity-50 " +
  "active:translate-y-px";

type ButtonProps = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children?: React.ReactNode;
} & (
  | ({ href: string; target?: string } & Omit<
      React.ComponentPropsWithoutRef<typeof Link>,
      "href" | "className"
    >)
  | ({ href?: undefined } & React.ButtonHTMLAttributes<HTMLButtonElement>)
);

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(base, variants[variant], sizes[size], className);

  if (props.href !== undefined) {
    const { href, ...rest } = props as { href: string };
    return (
      <Link href={href} className={classes} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <button
      className={classes}
      {...(props as React.ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      {children}
    </button>
  );
}

/* --------------------------------------------------------------------------- */

export function Badge({
  children,
  className,
  tone = "neutral",
}: {
  children: React.ReactNode;
  className?: string;
  tone?: "neutral" | "brand" | "live" | "amber" | "muted" | "danger";
}) {
  const tones = {
    neutral:
      "bg-landing-raised text-foreground border-landing-line dark:bg-secondary dark:border-border",
    brand: "bg-brand-100 text-brand-800 border-brand-200 dark:bg-brand-900/40 dark:text-brand-300 dark:border-brand-800",
    live: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900",
    amber:
      "bg-promo-surface text-promo-text border-promo-line dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-900",
    muted: "bg-muted text-muted-foreground border-transparent",
    danger: "bg-red-500 text-white border-transparent",
  } as const;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Small caps label that sits above a section heading. */
export function Eyebrow({
  children,
  className,
  onDark = false,
}: {
  children: React.ReactNode;
  className?: string;
  onDark?: boolean;
}) {
  return (
    <p
      className={cn(
        "mb-3 font-mono text-[11px] font-medium tracking-[0.18em] uppercase",
        onDark ? "text-brand-300" : "text-brand-600",
        className,
      )}
    >
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  onDark = false,
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  align?: "center" | "left";
  onDark?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" ? "mx-auto text-center" : "text-left",
        className,
      )}
    >
      {eyebrow ? <Eyebrow onDark={onDark}>{eyebrow}</Eyebrow> : null}
      <h2
        className={cn(
          "text-[clamp(1.75rem,4vw,2.75rem)] leading-[1.1]",
          onDark ? "text-white" : "text-landing-ink dark:text-foreground",
        )}
      >
        {title}
      </h2>
      {subtitle ? (
        <p
          className={cn(
            "mt-4 text-[15px] leading-relaxed md:text-base",
            onDark ? "text-zinc-400" : "text-landing-ink-muted",
          )}
        >
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

/** Consistent page gutter + max width for every landing section. */
export function Container({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-6xl px-5 sm:px-6 lg:px-8", className)}>
      {children}
    </div>
  );
}

export function Card({
  children,
  className,
  hover = false,
  id,
}: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  /** Set when the card is a jump target for an in-page anchor. */
  id?: string;
}) {
  return (
    <div
      id={id}
      className={cn(
        "rounded-2xl border border-landing-line bg-landing-raised",
        "dark:border-border dark:bg-card",
        hover &&
          "transition-all duration-200 hover:-translate-y-0.5 hover:border-landing-underline hover:shadow-lg hover:shadow-zinc-200/50 dark:hover:shadow-black/40",
        className,
      )}
    >
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Form primitives
   --------------------------------------------------------------------------- */

const fieldBase =
  "w-full rounded-xl border border-border bg-background px-3.5 text-sm text-foreground " +
  "placeholder:text-muted-foreground transition-colors " +
  "focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25 " +
  "disabled:cursor-not-allowed disabled:opacity-60 " +
  "aria-[invalid=true]:border-error aria-[invalid=true]:ring-error/20";

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldBase, "h-10", className)} {...props} />;
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(fieldBase, "min-h-24 resize-y py-2.5 leading-relaxed", className)}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(fieldBase, "h-10 cursor-pointer appearance-none pr-9", className)}
      style={{
        // Chevron drawn inline so the control needs no wrapper element.
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%2371717a' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E\")",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "right 0.75rem center",
      }}
      {...props}
    >
      {children}
    </select>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label?: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? (
        <label
          htmlFor={htmlFor}
          className="block text-[13px] font-medium text-foreground"
        >
          {label}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="text-[12.5px] text-error">{error}</p>
      ) : hint ? (
        <p className="text-[12.5px] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

/** Checkbox styled as a toggle. Uses a real input so forms and labels just work. */
export function Switch({
  className,
  label,
  description,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label?: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 select-none",
        props.disabled && "cursor-not-allowed opacity-60",
        className,
      )}
    >
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" className="peer sr-only" {...props} />
        <span
          className="h-5 w-9 rounded-full bg-border transition-colors
                     peer-checked:bg-brand-500
                     peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500/40 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background"
        />
        <span
          className="pointer-events-none absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow-sm
                     transition-transform peer-checked:translate-x-4"
        />
      </span>
      {label || description ? (
        <span className="min-w-0">
          {label ? (
            <span className="block text-[13px] font-medium text-foreground">
              {label}
            </span>
          ) : null}
          {description ? (
            <span className="block text-[12.5px] leading-snug text-muted-foreground">
              {description}
            </span>
          ) : null}
        </span>
      ) : null}
    </label>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("h-4 w-4 animate-spin", className)}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="3"
        fill="none"
        opacity="0.25"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Empty-state block used by the sessions, CVs and documents tables. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-6 py-16 text-center",
        className,
      )}
    >
      {icon ? (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-muted text-muted-foreground">
          {icon}
        </div>
      ) : null}
      <p className="font-display text-base font-medium text-foreground">{title}</p>
      {description ? (
        <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/** Handwritten annotation, used sparingly beside headings like the real site. */
export function Scribble({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "font-hand text-brand-600 text-xl leading-none dark:text-brand-400",
        className,
      )}
    >
      {children}
    </span>
  );
}
