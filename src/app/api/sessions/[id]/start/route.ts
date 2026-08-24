import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { guardSession } from "@/lib/session-guard";
import { getBalance } from "@/lib/credits";
import { secondsRemaining } from "@/lib/billing";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

/** Marks a session live and stamps startedAt, which is what billing counts from. */
export async function POST(_req: Request, { params }: Params) {
  const { id } = await params;
  const guard = await guardSession(id);
  if (!guard.ok) return guard.response;

  const { session, userId } = guard;

  if (session.state === "ended") {
    return NextResponse.json(
      { error: "This session has already ended. Start a new one." },
      { status: 409 },
    );
  }

  const balance = await getBalance(userId);
  if (balance <= 0) {
    return NextResponse.json(
      { error: "You are out of credits.", code: "no_credits" },
      { status: 402 },
    );
  }

  // Rejoining a live session must not restart the clock.
  const startedAt = session.startedAt ?? new Date();

  await db.callSession.update({
    where: { id },
    data: { state: "live", startedAt },
  });

  return NextResponse.json({
    startedAt: startedAt.toISOString(),
    balance,
    secondsAllowed: secondsRemaining(balance),
  });
}
