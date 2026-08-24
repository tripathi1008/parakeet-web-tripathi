/* ---------------------------------------------------------------------------
   Billing arithmetic.

   Pure and client-safe: the sidebar, the live timer and the server-side
   ledger all need the same numbers, and a copy that drifts would show a user
   one figure and charge them another. lib/credits.ts owns the database side
   and imports from here.
   --------------------------------------------------------------------------- */

export const BLOCK_SECONDS = 30 * 60;
export const CREDITS_PER_BLOCK = 0.5;

/** Calls shorter than this are free — usually a misclick, not a session. */
export const FREE_GRACE_SECONDS = 60;

/** Cost of a call, billed per started 30-minute block. */
export function creditsForDuration(durationSec: number): number {
  if (durationSec <= FREE_GRACE_SECONDS) return 0;
  return Math.ceil(durationSec / BLOCK_SECONDS) * CREDITS_PER_BLOCK;
}

/** Seconds of call a balance can still pay for. */
export function secondsRemaining(credits: number): number {
  return Math.max(0, Math.floor((credits / CREDITS_PER_BLOCK) * BLOCK_SECONDS));
}

/** "2h 30m" / "45m" — for the credits card and the low-balance warning. */
export function secondsRemainingLabel(credits: number): string {
  const total = secondsRemaining(credits);
  const hours = Math.floor(total / 3600);
  const minutes = Math.round((total % 3600) / 60);
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}
