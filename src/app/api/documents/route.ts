import { NextResponse } from "next/server";
import { requireUserApi } from "@/lib/auth";
import { db } from "@/lib/db";
import { indexDocument } from "@/lib/rag";
import { MAX_UPLOAD_BYTES, extractText } from "@/lib/extract";

export const runtime = "nodejs";
/** Extraction plus embedding of a long CV can outlast the default budget. */
export const maxDuration = 120;

export async function POST(req: Request) {
  const user = await requireUserApi();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Expected a file upload" }, { status: 400 });
  }

  const file = form.get("file");
  const kind = form.get("kind") === "resume" ? "resume" : "document";

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "No file received" }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: `That file is over the ${MAX_UPLOAD_BYTES / 1024 / 1024}MB limit` },
      { status: 413 },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  let text = "";
  let warning: string | undefined;
  try {
    const extracted = await extractText(buffer, file.type, file.name);
    text = extracted.text;
    warning = extracted.warning;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not read that file" },
      { status: 415 },
    );
  }

  const isFirstResume =
    kind === "resume" &&
    (await db.document.count({ where: { userId: user.id, kind: "resume" } })) === 0;

  const doc = await db.document.create({
    data: {
      userId: user.id,
      kind,
      name: file.name.slice(0, 200),
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      text,
      status: "pending",
      // The first CV becomes the default so a new user does not have to pick one.
      isDefault: isFirstResume,
    },
    select: { id: true, name: true },
  });

  // Inline rather than queued: the user is watching the row, and a background
  // worker would be a whole service to add for a job that takes ~2 seconds.
  await indexDocument(doc.id);

  const final = await db.document.findUniqueOrThrow({
    where: { id: doc.id },
    select: { id: true, name: true, status: true, error: true },
  });

  return NextResponse.json({ ...final, warning });
}
