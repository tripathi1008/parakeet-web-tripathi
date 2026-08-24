"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { toggleSaveTranscriptAction } from "@/app/(app)/actions";
import { cn } from "@/lib/utils";

function Toggle({ checked }: { checked: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      role="switch"
      aria-checked={checked}
      aria-label="Save transcript"
      disabled={pending}
      className={cn(
        "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
        checked ? "bg-brand-500" : "bg-border",
        pending && "opacity-60",
      )}
    >
      <span
        className={cn(
          "inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform",
          checked ? "translate-x-[1.15rem]" : "translate-x-0.5",
        )}
      />
    </button>
  );
}

/**
 * Submits on click rather than on change: a checkbox inside a server-action
 * form would need JS to submit anyway, and a button keeps the optimistic
 * state and the pending state in the same place.
 */
export function SaveTranscriptToggle({
  id,
  checked,
}: {
  id: string;
  checked: boolean;
}) {
  return (
    <form action={toggleSaveTranscriptAction} className="flex">
      <input type="hidden" name="id" value={id} />
      <Toggle checked={checked} />
    </form>
  );
}
