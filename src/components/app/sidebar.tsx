"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  FileText,
  LifeBuoy,
  LogOut,
  Menu,
  Plus,
  Settings,
  Sparkles,
  Radio,
  UserRound,
  X,
} from "lucide-react";
import { Logo } from "@/components/marketing/logo";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { Button } from "@/components/ui";
import { signOutAction } from "@/app/auth/actions";
import { cn, formatCredits, initialsOf } from "@/lib/utils";
import { secondsRemainingLabel } from "@/lib/billing";

type NavItem = {
  href: string;
  label: string;
  icon: typeof Radio;
  /** Also highlight for nested routes, e.g. /sessions/abc under Call Sessions. */
  match?: (pathname: string) => boolean;
  external?: boolean;
};

const MAIN: NavItem[] = [
  {
    href: "/dashboard",
    label: "Call Sessions",
    icon: Radio,
    match: (p) => p === "/dashboard" || p.startsWith("/sessions"),
  },
  { href: "/dashboard/cvs", label: "CVs & Resumes", icon: UserRound },
  { href: "/dashboard/documents", label: "Documents", icon: FileText },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

const SECONDARY: NavItem[] = [
  { href: "/tutorials", label: "Tutorials", icon: BookOpen },
  { href: "/support", label: "Support", icon: LifeBuoy },
];

export function Sidebar({
  user,
  credits,
}: {
  user: { name: string | null; email: string };
  credits: number;
}) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  // Any navigation closes the mobile drawer.
  React.useEffect(() => setOpen(false), [pathname]);

  React.useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (item: NavItem) =>
    item.match ? item.match(pathname) : pathname === item.href;

  const navLink = (item: NavItem) => {
    const active = isActive(item);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] font-medium transition-colors",
          active
            ? "bg-brand-50 text-brand-800 dark:bg-brand-900/30 dark:text-brand-200"
            : "text-muted-foreground hover:bg-hover hover:text-foreground",
        )}
      >
        <item.icon
          className={cn("h-4 w-4 shrink-0", active && "text-brand-600 dark:text-brand-400")}
        />
        {item.label}
      </Link>
    );
  };

  const panel = (
    <div className="flex h-full flex-col gap-1 p-3">
      <div className="flex items-center justify-between px-1 py-2">
        <Link href="/dashboard" aria-label="ParakeetAI dashboard">
          <Logo />
        </Link>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg p-1.5 text-muted-foreground hover:bg-hover md:hidden"
          aria-label="Close menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <Button href="/dashboard?new=1" size="md" className="mt-1 mb-3 w-full">
        <Plus className="h-4 w-4" />
        New session
      </Button>

      <nav className="space-y-0.5">{MAIN.map(navLink)}</nav>

      <div className="my-3 border-t border-border" />

      <nav className="space-y-0.5">{SECONDARY.map(navLink)}</nav>

      <div className="flex-1" />

      {/* Credits */}
      <Link
        href="/dashboard/upgrade"
        className="mb-2 block rounded-xl border border-border bg-muted/50 p-3 transition-colors hover:border-brand-300 hover:bg-brand-50/50 dark:hover:border-brand-800 dark:hover:bg-brand-900/20"
      >
        <div className="flex items-baseline justify-between">
          <span className="text-[12px] font-medium tracking-wide text-muted-foreground uppercase">
            Credits
          </span>
          <span className="font-display text-base font-semibold text-foreground">
            {formatCredits(credits)}
          </span>
        </div>
        <p className="mt-0.5 text-[12px] text-muted-foreground">
          {credits > 0
            ? `About ${secondsRemainingLabel(credits)} of call time`
            : "Out of credits — top up to keep going"}
        </p>
        <span className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-brand-700 dark:text-brand-400">
          <Sparkles className="h-3.5 w-3.5" />
          Upgrade
        </span>
      </Link>

      {/* User */}
      <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[12px] font-semibold text-brand-800 dark:bg-brand-900/50 dark:text-brand-200">
          {initialsOf(user.name || user.email)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium text-foreground">
            {user.name || "Account"}
          </span>
          <span className="block truncate text-[11.5px] text-muted-foreground">
            {user.email}
          </span>
        </span>
        <form action={signOutAction}>
          <button
            type="submit"
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-hover hover:text-error"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </form>
      </div>

      <div className="px-2 pb-1">
        <ThemeToggle className="w-full justify-center" />
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/85 px-4 py-2.5 backdrop-blur md:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg p-1.5 text-foreground hover:bg-hover"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Logo />
        <Button href="/dashboard?new=1" size="sm" variant="outline">
          <Plus className="h-3.5 w-3.5" />
          New
        </Button>
      </div>

      {/* Desktop rail */}
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 border-r border-border bg-card md:block">
        {panel}
      </aside>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />
          <div className="absolute inset-y-0 left-0 w-[270px] animate-rise border-r border-border bg-card shadow-2xl">
            {panel}
          </div>
        </div>
      ) : null}
    </>
  );
}
