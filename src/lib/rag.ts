import "server-only";

import { db } from "./db";
import { embed } from "./nvidia";

/* ---------------------------------------------------------------------------
   Retrieval over the user's CVs and documents.

   Embeddings are JSON float arrays in SQLite and similarity is a linear scan
   in process. At the scale this feature has — a handful of documents per user,
   a few hundred chunks — that costs well under a millisecond, and it avoids
   standing up a vector database to answer one query per interview question.
   --------------------------------------------------------------------------- */

const CHUNK_TARGET = 900;
const CHUNK_OVERLAP = 150;
const MAX_CHUNKS_PER_DOC = 120;

/**
 * Splits on blank lines and packs paragraphs up to the target size, so a CV
 * bullet is never cut in half. Oversized paragraphs are hard-split on
 * sentence boundaries.
 */
export function chunkText(text: string): string[] {
  const clean = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!clean) return [];

  const paragraphs = clean.split(/\n\s*\n/);
  const chunks: string[] = [];
  let current = "";

  const flush = () => {
    const trimmed = current.trim();
    if (trimmed) chunks.push(trimmed);
    // Carry a tail of the previous chunk so a fact spanning the boundary is
    // still retrievable from either side.
    current = trimmed.length > CHUNK_OVERLAP ? trimmed.slice(-CHUNK_OVERLAP) : "";
  };

  for (const paragraph of paragraphs) {
    const pieces =
      paragraph.length <= CHUNK_TARGET
        ? [paragraph]
        : paragraph.split(/(?<=[.!?])\s+/);

    for (const piece of pieces) {
      if (current && current.length + piece.length + 2 > CHUNK_TARGET) flush();
      current = current ? `${current}\n${piece}` : piece;
      if (current.length >= CHUNK_TARGET) flush();
    }
    if (current && !current.endsWith("\n")) current += "\n";
  }
  flush();

  return chunks
    .map((c) => c.trim())
    .filter((c) => c.length > 40)
    .slice(0, MAX_CHUNKS_PER_DOC);
}

export function cosine(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom === 0 ? 0 : dot / denom;
}

/**
 * Chunks, embeds and stores a document. Called after text extraction.
 * Sets status to `ready`, or `error` with the reason attached — a document
 * that failed to index must not look identical to one that succeeded.
 */
export async function indexDocument(documentId: string): Promise<void> {
  const doc = await db.document.findUnique({ where: { id: documentId } });
  if (!doc) return;

  try {
    const chunks = chunkText(doc.text ?? "");
    if (chunks.length === 0) {
      await db.document.update({
        where: { id: documentId },
        data: {
          status: "failed",
          error:
            "No readable text found. Scanned or image-only PDFs need OCR before upload.",
        },
      });
      return;
    }

    await db.documentChunk.deleteMany({ where: { documentId } });

    // Batched so one oversized CV cannot blow the request body limit.
    const BATCH = 32;
    for (let i = 0; i < chunks.length; i += BATCH) {
      const slice = chunks.slice(i, i + BATCH);
      const vectors = await embed(slice, "passage");
      await db.documentChunk.createMany({
        data: slice.map((text, j) => ({
          documentId,
          ordinal: i + j,
          text,
          embedding: JSON.stringify(vectors[j] ?? []),
        })),
      });
    }

    await db.document.update({
      where: { id: documentId },
      data: { status: "ready", error: null },
    });
  } catch (err) {
    await db.document.update({
      where: { id: documentId },
      data: {
        status: "failed",
        error: err instanceof Error ? err.message.slice(0, 500) : "Indexing failed",
      },
    });
  }
}

type RetrieveOptions = {
  userId: string;
  query: string;
  /** The CV attached to this session. Its chunks are preferred. */
  resumeId?: string | null;
  limit?: number;
  maxChars?: number;
};

/**
 * Context block for an answer prompt. Returns "" when there is nothing
 * relevant — an empty context is better than an irrelevant one, which the
 * model will otherwise try to use.
 */
export async function retrieveContext({
  userId,
  query,
  resumeId,
  limit = 8,
  maxChars = 6000,
}: RetrieveOptions): Promise<string> {
  const chunks = await db.documentChunk.findMany({
    where: {
      document: { userId, status: "ready" },
    },
    select: {
      text: true,
      embedding: true,
      documentId: true,
      document: { select: { name: true, kind: true } },
    },
    take: 3000,
  });

  if (chunks.length === 0) return "";

  let queryVector: number[] = [];
  try {
    [queryVector] = await embed([query], "query");
  } catch {
    queryVector = [];
  }

  // Hybrid scoring: combine vector similarity + keyword overlap + recency boost
  const scored = chunks.map((chunk) => {
    let vector: number[] = [];
    if (queryVector.length) {
      try {
        vector = JSON.parse(chunk.embedding) as number[];
      } catch {
        vector = [];
      }
    }

    // Vector similarity (0-1)
    const vectorScore = vector.length ? cosine(queryVector, vector) : 0;
    
    // Keyword overlap (0-1)
    const keyword = keywordScore(query, chunk.text);
    
    // Document type boost: resume > document
    const typeBoost = chunk.document.kind === "resume" ? 0.08 : 0;
    
    // Resume ID match boost
    const resumeBoost = resumeId && chunk.documentId === resumeId ? 0.1 : 0;
    
    // Combined score with weights
    const score = 
      vectorScore * 0.6 +      // Semantic similarity (primary)
      keyword * 0.25 +         // Keyword overlap (secondary)  
      typeBoost +              // Resume preference
      resumeBoost;             // Session resume match

    return { ...chunk, score, vectorScore, keyword };
  });

  // Re-rank: sort by combined score, then apply MMR (Maximal Marginal Relevance) for diversity
  scored.sort((a, b) => b.score - a.score);
  
  // Apply MMR to avoid redundant chunks
  const selected: typeof scored = [];
  const candidates = [...scored];
  
  while (candidates.length > 0 && selected.length < limit * 2) {
    const best = candidates.shift()!;
    
    // Check diversity against already selected
    let isDiverse = true;
    for (const sel of selected) {
      const sim = vectorSimilarity(best.text, sel.text);
      if (sim > 0.85) { isDiverse = false; break; }
    }
    
    if (isDiverse || selected.length === 0) {
      selected.push(best);
    }
  }

  const picked: string[] = [];
  let used = 0;
  for (const chunk of selected.slice(0, limit)) {
    if (chunk.score < 0.08) continue;
    const block = `[${chunk.document.name}]\n${chunk.text}`;
    if (used + block.length > maxChars) break;
    picked.push(block);
    used += block.length;
  }

  return picked.join("\n\n---\n\n");
}

function keywordScore(query: string, text: string): number {
  const terms = new Set(
    query
      .toLowerCase()
      .split(/[^a-z0-9+#.]+/)
      .filter((t) => t.length > 3),
  );
  if (terms.size === 0) return 0;
  const haystack = text.toLowerCase();
  let hits = 0;
  for (const term of terms) if (haystack.includes(term)) hits++;
  return hits / terms.size;
}

/** Simple text similarity for MMR diversity check */
function vectorSimilarity(a: string, b: string): number {
  const aWords = new Set(a.toLowerCase().split(/\W+/).filter(w => w.length > 3));
  const bWords = new Set(b.toLowerCase().split(/\W+/).filter(w => w.length > 3));
  const intersection = [...aWords].filter(w => bWords.has(w)).length;
  const union = aWords.size + bWords.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/** Whole-document text, for the "attach CV" path where relevance is not needed. */
export async function fullResumeText(
  resumeId: string,
  maxChars = 6000,
): Promise<string> {
  const doc = await db.document.findUnique({
    where: { id: resumeId },
    select: { name: true, text: true },
  });
  if (!doc?.text) return "";
  return `[${doc.name}]\n${doc.text.slice(0, maxChars)}`;
}
