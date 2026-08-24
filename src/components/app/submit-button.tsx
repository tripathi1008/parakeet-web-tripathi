"use client";

import { useFormStatus } from "react-dom";
import { Button, Spinner } from "@/components/ui";

/**
 * Submit button that knows whether its form is in flight.
 *
 * A sibling of the inputs rather than the form element itself — useFormStatus
 * only reports on the form above the component that calls it.
 */
export function SubmitButton({
  children,
  pendingLabel,
  variant,
  size,
  className,
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant={variant}
      size={size}
      className={className}
      disabled={pending}
    >
      {pending ? (
        <>
          <Spinner /> {pendingLabel ?? "Saving…"}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
