import "server-only";

import { db } from "./db";
import { creditsForDuration } from "./billing";

/* ---------------------------------------------------------------------------
   Credit accounting against the database.

   The arithmetic itself lives in lib/billing.ts because the client needs it
   too. What is here is the part that must not run in a browser: reading the
   balance, writing the ledger, and settling a live session.

   Charging happens incrementally from the live page's heartbeat rather than
   once at the end. If it only settled on End Session, a closed laptop or a
   crashed tab would be a free call of unbounded length.
   --------------------------------------------------------------------------- */

export { creditsForDuration, secondsRemaining } from "./billing";


export type ChargeResult = {
  /** Total credits charged to this session so far. */
  creditsUsed: number;
  /** Balance after the charge. */
  balance: number;
  /** Elapsed seconds recorded on the session. */
  durationSec: number;
  /** True when the balance cannot cover any further blocks. */
  exhausted: boolean;
};

/**
 * Brings a live session's charge up to date with its elapsed time.
 * Idempotent: it charges the difference between what the duration now costs
 * and what has already been billed, so repeated heartbeats are safe.
 */
export async function settleSession(
  sessionId: string,
  opts: { endedAt?: Date } = {},
): Promise<ChargeResult> {
  return db.$transaction(async (tx) => {
    const session = await tx.callSession.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        userId: true,
        startedAt: true,
        endedAt: true,
        creditsUsed: true,
        durationSec: true,
      },
    });

    if (!session) {
      return { creditsUsed: 0, balance: 0, durationSec: 0, exhausted: true };
    }

    const user = await tx.user.findUniqueOrThrow({
      where: { id: session.userId },
      select: { credits: true },
    });

    // A session that never started costs nothing.
    if (!session.startedAt) {
      return {
        creditsUsed: session.creditsUsed,
        balance: user.credits,
        durationSec: session.durationSec,
        exhausted: user.credits <= 0,
      };
    }

    const until = opts.endedAt ?? session.endedAt ?? new Date();
    const elapsed = Math.max(
      session.durationSec,
      Math.floor((until.getTime() - session.startedAt.getTime()) / 1000),
    );

    const owed = creditsForDuration(elapsed);
    const delta = Math.max(0, round2(owed - session.creditsUsed));

    if (delta === 0) {
      await tx.callSession.update({
        where: { id: sessionId },
        data: { durationSec: elapsed },
      });
      return {
        creditsUsed: session.creditsUsed,
        balance: user.credits,
        durationSec: elapsed,
        exhausted: user.credits <= 0,
      };
    }

    // Never push a balance below zero: bill what is there and stop.
    const charge = Math.min(delta, Math.max(0, user.credits));
    const balance = round2(user.credits - charge);
    const creditsUsed = round2(session.creditsUsed + charge);

    await tx.callSession.update({
      where: { id: sessionId },
      data: { durationSec: elapsed, creditsUsed },
    });
    await tx.user.update({
      where: { id: session.userId },
      data: { credits: balance },
    });

    if (charge > 0) {
      await tx.creditEntry.create({
        data: {
          userId: session.userId,
          amount: -charge,
          reason: "call_usage",
          sessionId,
          note: `${Math.round(elapsed / 60)} min`,
        },
      });
    }

    return { creditsUsed, balance, durationSec: elapsed, exhausted: balance <= 0 };
  });
}

export async function grantCredits(
  userId: string,
  amount: number,
  reason: "topup" | "plan_grant" | "refund" | "signup_grant",
  note?: string,
): Promise<number> {
  const [user] = await db.$transaction([
    db.user.update({
      where: { id: userId },
      data: { credits: { increment: amount } },
      select: { credits: true },
    }),
    db.creditEntry.create({
      data: { userId, amount, reason, note },
    }),
  ]);
  return user.credits;
}

export async function getBalance(userId: string): Promise<number> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { credits: true },
  });
  return user?.credits ?? 0;
}

/** Guard for the answer endpoints — an empty balance must not buy inference. */
export async function canSpend(userId: string): Promise<boolean> {
  return (await getBalance(userId)) > 0;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
