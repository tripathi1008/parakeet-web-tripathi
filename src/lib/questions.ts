/* ---------------------------------------------------------------------------
   Question detection.

   Runs in the browser on every finalised transcript line, so it has to be
   free and instant. The heuristic decides the clear cases (~90% of real
   interview lines) and only escalates genuinely borderline ones to the model
   via /api/sessions/[id]/classify.

   Deliberately biased toward recall: a missed question is a candidate sitting
   in silence, while a false positive is one ignored card.
   --------------------------------------------------------------------------- */

export type QuestionKind =
  | "behavioral"
  | "technical"
  | "coding"
  | "system_design"
  | "followup"
  | "general";

export type Detection = {
  isQuestion: boolean;
  /** 0..1. Between LOW and HIGH the caller should ask the model. */
  confidence: number;
  kind: QuestionKind;
};

export const UNCERTAIN_LOW = 0.34;
export const UNCERTAIN_HIGH = 0.62;

/** Opens a direct question when it is the first word. */
const INTERROGATIVES = [
  "what", "why", "how", "when", "where", "which", "who", "whom", "whose",
  "can", "could", "would", "will", "shall", "should", "do", "does", "did",
  "is", "are", "was", "were", "am", "have", "has", "had", "may", "might",
];

/** Imperatives that demand an answer even though they are not questions. */
const IMPERATIVE_OPENERS = [
  "tell me", "walk me", "talk me", "walk us", "tell us", "describe",
  "explain", "give me", "give us", "share", "elaborate", "expand on",
  "let's talk about", "lets talk about", "i'd like to hear", "id like to hear",
  "i want to hear", "help me understand", "take me through", "run me through",
  "suppose", "imagine", "consider", "assume", "pretend",
  "write a", "write me", "implement", "code up", "design a", "design me",
  "solve", "reverse", "optimize", "optimise", "refactor", "debug",
  "what if", "any questions",
];

/** Interviewer noise that ends in a question mark but wants no real answer. */
const SMALL_TALK = [
  "how are you", "how's it going", "hows it going", "how are you doing",
  "can you hear me", "can you see my screen", "am i audible", "do you hear me",
  "is that okay", "is that ok", "does that make sense", "make sense",
  "sound good", "sounds good", "you there", "are you there", "ready",
  "shall we start", "shall we begin", "any issues", "all good",
  "right?", "yeah?", "okay?", "ok?",
];

const CODING_MARKERS = [
  "function", "algorithm", "array", "string", "linked list", "binary tree",
  "hash map", "hashmap", "dictionary", "recursion", "recursive", "iterate",
  "time complexity", "space complexity", "big o", "big-o", "leetcode",
  "sort", "sorting", "search", "traverse", "stack", "queue", "heap",
  "two pointer", "sliding window", "dynamic programming", "memoize",
  "write code", "code this", "implement", "runtime", "o(n", "edge case",
];

const SYSTEM_DESIGN_MARKERS = [
  "design a", "design an", "architecture", "architect", "scale", "scaling",
  "scalable", "throughput", "load balancer", "microservice", "sharding",
  "shard", "replication", "cache", "caching", "cdn", "message queue",
  "kafka", "rate limit", "rate limiter", "high availability", "consistency",
  "eventual consistency", "cap theorem", "distributed", "million users",
  "billion", "qps", "requests per second", "database schema", "data model",
];

const BEHAVIORAL_MARKERS = [
  "tell me about a time", "tell me about yourself", "walk me through your",
  "describe a situation", "give me an example of a time", "a time when",
  "conflict", "disagree", "disagreement", "failure", "failed", "mistake",
  "challenge", "challenging", "difficult", "proud", "proudest", "weakness",
  "strength", "strengths", "why do you want", "why are you", "why this",
  "why us", "why our", "leadership", "led a team", "teammate", "colleague",
  "stakeholder", "deadline", "pressure", "feedback", "your background",
  "your experience", "your resume", "your cv", "five years", "career",
  "motivat", "salary", "compensation", "notice period", "relocat",
];

const TECHNICAL_MARKERS = [
  "difference between", "what is a", "what is the", "explain how",
  "how does", "why does", "framework", "library", "language", "typescript",
  "javascript", "python", "java", "react", "node", "sql", "nosql",
  "postgres", "mongodb", "redis", "docker", "kubernetes", "api", "rest",
  "graphql", "http", "tcp", "dns", "async", "promise", "closure",
  "garbage collection", "memory", "thread", "concurrency", "mutex",
  "transaction", "acid", "index", "join", "normalization", "oop",
  "inheritance", "polymorphism", "immutable", "pure function", "testing",
  "unit test", "ci/cd", "git", "deployment", "security", "encryption",
  "authentication", "authorization", "token", "jwt",
];

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[‘’]/g, "'")
    .trim();
}

function startsWithAny(text: string, list: string[]): boolean {
  return list.some((p) => text.startsWith(p));
}

function includesAny(text: string, list: string[]): boolean {
  return list.some((p) => text.includes(p));
}

export function classifyKind(text: string): QuestionKind {
  const t = normalize(text);
  // Order matters: "design a rate limiter" is system design, not coding, and
  // "tell me about a time you scaled X" is behavioural, not architecture.
  if (includesAny(t, BEHAVIORAL_MARKERS)) return "behavioral";
  if (includesAny(t, SYSTEM_DESIGN_MARKERS)) return "system_design";
  if (includesAny(t, CODING_MARKERS)) return "coding";
  if (includesAny(t, TECHNICAL_MARKERS)) return "technical";
  return "general";
}

export function detectQuestion(raw: string): Detection {
  const text = normalize(raw);
  const words = text.split(" ").filter(Boolean);
  const kind = classifyKind(raw);
  const no = (confidence = 0.05): Detection => ({ isQuestion: false, confidence, kind });

  if (words.length < 3) return no();

  // Small talk wins over the question mark — "does that make sense?" is not a
  // question to answer, and answering it derails the user.
  if (includesAny(text, SMALL_TALK) && words.length < 12) return no(0.1);

  const hasMark = /\?\s*$/.test(raw.trim());
  const first = words[0].replace(/[^a-z']/g, "");

  let score = 0;

  if (hasMark) score += 0.55;
  if (INTERROGATIVES.includes(first)) score += 0.3;
  if (startsWithAny(text, IMPERATIVE_OPENERS)) score += 0.4;

  // "so what happens if", "and how would you" — interviewers rarely start clean.
  if (/^(so|and|but|now|ok|okay|alright|right|um|uh|well)\b/.test(text)) {
    const rest = words.slice(1).join(" ");
    const restFirst = (words[1] ?? "").replace(/[^a-z']/g, "");
    if (INTERROGATIVES.includes(restFirst)) score += 0.28;
    if (startsWithAny(rest, IMPERATIVE_OPENERS)) score += 0.35;
  }

  // Mid-sentence question shapes: "I'd love to know how you would...".
  if (/\b(how|what|why|when|which|whether)\s+(would|do|did|does|are|is|was|were|can|could|should|you|your)\b/.test(text)) {
    score += 0.18;
  }

  // A domain question with a mark is almost never small talk.
  if (hasMark && kind !== "general") score += 0.12;

  // Interviewers pose long problems without ever using a question mark.
  if (!hasMark && words.length > 14 && kind !== "general") score += 0.12;

  // Statements about the interviewer's own company are context, not questions.
  if (!hasMark && /^(we|our|i|i'm|im|at)\b/.test(text) && score < 0.4) score -= 0.18;

  // The candidate thinking out loud, transcribed from their own mic, is not a
  // question — but the speaker filter upstream is the real defence here.
  if (/^(i think|i mean|i guess|i would|i'd|yeah|yes|no|right|exactly|got it)\b/.test(text)) {
    score -= 0.25;
  }

  const confidence = Math.max(0, Math.min(1, score));
  return { isQuestion: confidence >= UNCERTAIN_HIGH, confidence, kind };
}

export function isUncertain(d: Detection): boolean {
  return d.confidence > UNCERTAIN_LOW && d.confidence < UNCERTAIN_HIGH;
}

const KIND_LABELS: Record<QuestionKind, string> = {
  behavioral: "Behavioural",
  technical: "Technical",
  coding: "Coding",
  system_design: "System design",
  followup: "Follow-up",
  general: "General",
};

export function kindLabel(kind: string): string {
  return KIND_LABELS[kind as QuestionKind] ?? "General";
}
