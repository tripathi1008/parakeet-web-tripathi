import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { guardSession } from "@/lib/session-guard";
import { settleSession } from "@/lib/credits";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

/**
 * Called about once a minute by the live page. Two jobs: keep billing in step
 * with elapsed time, and tell the page when the balance has run out so it can
 * stop spending on answers.
 */
export async function POST(_req: Request, { params }: Params) {
  const { id } = await params;
  const guard = await guardSession(id);
  if (!guard.ok) return guard.response;

  if (guard.session.state !== "live") {
    return NextResponse.json({ state: guard.session.state, exhausted: false });
  }

  const result = await settleSession(id);

  // Out of credits ends the call rather than letting it run unbilled.
  if (result.exhausted) {
    const endedAt = new Date();
    await db.callSession.update({
      where: { id },
      data: { state: "ended", endedAt },
    });
    return NextResponse.json({ ...result, state: "ended" });
  }

  return NextResponse.json({ ...result, state: "live" });
}
