import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { MobileMirror } from "@/components/live/mobile-mirror";

export const metadata: Metadata = {
  title: "Session mirror",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ id: string }> };

/**
 * The phone view. Same account, second device: sign-in is still required, so a
 * shared link is useless to anyone else.
 */
export default async function MobileMirrorPage({ params }: Props) {
  const { id } = await params;
  const user = await requireUser();

  const session = await db.callSession.findFirst({
    where: { id, userId: user.id },
    select: { id: true, title: true },
  });

  if (!session) notFound();

  return <MobileMirror sessionId={session.id} title={session.title} />;
}
