import "server-only";

import { createRequire } from "node:module";

/* ---------------------------------------------------------------------------
   Text extraction for uploaded CVs and documents.
   --------------------------------------------------------------------------- */

const require_ = createRequire(import.meta.url);

export type Extracted = { text: string; warning?: string };

export const ACCEPTED_MIME = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "text/plain",
  "text/markdown",
  "text/csv",
] as const;

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}

export async function extractText(
  buffer: Buffer,
  mimeType: string,
  fileName: string,
): Promise<Extracted> {
  const ext = extensionOf(fileName);

  if (mimeType === "application/pdf" || ext === "pdf") {
    // The package entry point runs a self-test against a bundled fixture when
    // it thinks it was loaded directly, which throws ENOENT under a bundler.
    // Requiring the implementation file skips that.
    const pdfParse = require_("pdf-parse/lib/pdf-parse.js") as (
      data: Buffer,
    ) => Promise<{ text: string; numpages: number }>;

    const result = await pdfParse(buffer);
    const text = normalize(result.text);
    return {
      text,
      warning:
        text.length < 120
          ? "Almost no text came out of this PDF. If it is a scan or an exported image, run it through OCR first."
          : undefined,
    };
  }

  if (
    mimeType.includes("wordprocessingml") ||
    ext === "docx" ||
    mimeType === "application/msword" ||
    ext === "doc"
  ) {
    const mammoth = (await import("mammoth")).default;
    const result = await mammoth.extractRawText({ buffer });
    return {
      text: normalize(result.value),
      // .doc is not the same format as .docx; mammoth only handles the latter.
      warning:
        ext === "doc"
          ? "Legacy .doc files often extract poorly. Re-save as .docx or PDF if the text below looks wrong."
          : undefined,
    };
  }

  if (mimeType.startsWith("text/") || ["txt", "md", "markdown", "csv"].includes(ext)) {
    return { text: normalize(buffer.toString("utf8")) };
  }

  throw new Error(
    `Unsupported file type: ${mimeType || ext || "unknown"}. Upload a PDF, DOCX, TXT or MD.`,
  );
}

/**
 * PDF extraction leaves ragged whitespace and hyphenated line breaks, both of
 * which hurt retrieval and read badly if quoted back into an answer.
 */
function normalize(input: string): string {
  return input
    .replace(/\r\n/g, "\n")
    .replace(/ /g, " ")
    .replace(/([a-z])-\n([a-z])/g, "$1$2")
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
