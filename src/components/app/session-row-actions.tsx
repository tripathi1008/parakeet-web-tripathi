"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import {
  Check,
  Ellipsis,
  ExternalLink,
  PencilLine,
  Radio,
  Square,
  Trash2,
} from "lucide-react";
import { Input, Spinner } from "@/components/ui";
import {
  deleteSessionAction,
  endSessionAction,
  renameSessionAction,
} from "@/app/(app)/actions";
import { cn } from "@/lib/utils";

/** Menu item that submits a server action, with its own pending state. */
function ActionItem({
  children,
  danger,
  icon: Icon,
}: {
  children: React.ReactNode;
  danger?: boolean;
  icon: typeof Trash2;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] transition-colors disabled:opacity-60",
        danger
          ? "text-error hover:bg-error/10"
          : "text-foreground hover:bg-hover",
      )}
    >
      {pending ? <Spinner className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
      {children}
    </button>
  );
}

export function SessionRowActions({
  id,
  title,
  state,
}: {
  id: string;
  title: string;
  state: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [renaming, setRenaming] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const root = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Reset the sub-states each time the menu closes so it never reopens
  // half-way through a rename.
  React.useEffect(() => {
    if (!open) {
      setRenaming(false);
      setConfirming(false);
    }
  }, [open]);

  return (
    <div ref={root} className="relative flex justify-end">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Actions for ${title}`}
        className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-hover hover:text-foreground"
      >
        <Ellipsis className="h-4 w-4" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute top-full right-0 z-20 mt-1 w-56 overflow-hidden rounded-xl border border-border bg-card py-1 shadow-xl"
        >
          {renaming ? (
            <form
              action={renameSessionAction}
              onSubmit={() => setOpen(false)}
              className="p-2"
            >
              <input type="hidden" name="id" value={id} />
              <Input
                name="title"
                defaultValue={title}
                autoFocus
                maxLength={120}
                aria-label="Session name"
                className="h-8 text-[13px]"
              />
              <div className="mt-2 flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setRenaming(false)}
                  className="rounded-lg px-2 py-1 text-[12.5px] text-muted-foreground hover:bg-hover"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-brand-500 px-2 py-1 text-[12.5px] font-medium text-white hover:bg-brand-600"
                >
                  <Check className="h-3 w-3" /> Save
                </button>
              </div>
            </form>
          ) : (
            <>
              <a
                href={state === "ended" ? `/sessions/${id}` : `/live/${id}`}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-foreground transition-colors hover:bg-hover"
              >
                {state === "ended" ? (
                  <>
                    <ExternalLink className="h-3.5 w-3.5" /> Open session
                  </>
                ) : (
                  <>
                    <Radio className="h-3.5 w-3.5" />
                    {state === "live" ? "Rejoin call" : "Start call"}
                  </>
                )}
              </a>

              <button
                type="button"
                onClick={() => setRenaming(true)}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-foreground transition-colors hover:bg-hover"
              >
                <PencilLine className="h-3.5 w-3.5" /> Rename
              </button>

              {state === "live" ? (
                <form action={endSessionAction} onSubmit={() => setOpen(false)}>
                  <input type="hidden" name="id" value={id} />
                  <ActionItem icon={Square}>End session</ActionItem>
                </form>
              ) : null}

              <div className="my-1 border-t border-border" />

              {confirming ? (
                <form action={deleteSessionAction} onSubmit={() => setOpen(false)}>
                  <input type="hidden" name="id" value={id} />
                  <p className="px-3 pt-1 pb-2 text-[12px] leading-snug text-muted-foreground">
                    Deletes the transcript, questions and notes. This cannot be
                    undone.
                  </p>
                  <ActionItem icon={Trash2} danger>
                    Yes, delete permanently
                  </ActionItem>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirming(true)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-error transition-colors hover:bg-error/10"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              )}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
