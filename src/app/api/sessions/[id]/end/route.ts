import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { guardSession } from "@/lib/session-guard";
import { settleSession } from "@/lib/credits";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

/** Ends the call and settles the final charge. Idempotent. */
export async function POST(_req: Request, { params }: Params) {
  const { id } = await params;
  const guard = await guardSession(id);
  if (!guard.ok) return guard.response;

  if (guard.session.state === "ended") {
    return NextResponse.json({
      state: "ended",
      durationSec: guard.session.durationSec,
      creditsUsed: guard.session.creditsUsed,
    });
  }

  const endedAt = new Date();
  const result = await settleSession(id, { endedAt });

  await db.callSession.update({
    where: { id },
    data: { state: "ended", endedAt },
  });

  return NextResponse.json({ state: "ended", ...result });
}
