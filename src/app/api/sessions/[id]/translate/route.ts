import { NextResponse } from "next/server";
import { z } from "zod";
import { guardSession } from "@/lib/session-guard";
import { canSpend } from "@/lib/credits";
import { translateText, SUPPORTED_LANGUAGES, type SupportedLanguage } from "@/lib/translate";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

const bodySchema = z.object({
  text: z.string().trim().min(1).max(5000),
  targetLang: z.enum(SUPPORTED_LANGUAGES.map((l) => l.code) as [string, ...string[]]),
  sourceLang: z.enum(SUPPORTED_LANGUAGES.map((l) => l.code) as [string, ...string[]]).optional(),
});

export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const guard = await guardSession(id);
  if (!guard.ok) return guard.response;

  const { userId } = guard;

  if (!(await canSpend(userId))) {
    return NextResponse.json(
      { error: "You are out of credits.", code: "no_credits" },
      { status: 402 }
    );
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const { text, targetLang, sourceLang } = parsed.data;

  try {
    const translated = await translateText(text, targetLang as SupportedLanguage, sourceLang as SupportedLanguage);
    return NextResponse.json({ translated, targetLang, sourceLang: sourceLang || "auto" });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Translation failed" },
      { status: 500 }
    );
  }
}