import "server-only";

import type { ChatMessage } from "./nvidia";

/* ---------------------------------------------------------------------------
   Prompts.

   The answer prompt is the product. Two constraints drive its shape:

   1. The user is reading it aloud, mid-conversation, while someone waits. So
      the first line has to be the answer — no restating the question, no
      preamble, no "Great question!".
   2. The transcript feeding it is machine-transcribed live audio. Names get
      mangled, sentences get cut. The model has to answer the evident intent
      rather than object to the noise.
   --------------------------------------------------------------------------- */

export type AnswerStyle = "concise" | "balanced" | "detailed";

const STYLE_RULES: Record<AnswerStyle, string> = {
  concise:
    "Keep it to 2-4 short sentences or 3 bullets. Under 70 words unless code is required.",
  balanced:
    "Aim for 90-150 words. Lead with a one-line answer, then 2-4 bullets of substance.",
  detailed:
    "Aim for 200-320 words. Lead with a one-line answer, then structured detail with trade-offs and a concrete example.",
};

const KIND_RULES: Record<string, string> = {
  behavioral:
    "Answer in first person as the candidate, in STAR shape (situation, action, result) but without labelling the parts. " +
    "Use a specific concrete result with a number where the CV supports one. Never invent an employer, a metric, or a project that is not in the context.",
  technical:
    "Give the correct answer first, then the reason it is correct, then one gotcha or trade-off an interviewer will probe next.",
  coding:
    "Give a brief plan (1-2 lines), then complete working code in a fenced block, then the time and space complexity. " +
    "Prefer the idiomatic solution over the clever one, and name the approach so it can be said out loud while typing.",
  system_design:
    "Structure as: requirements and scale assumptions, core components and data flow, the storage choice with its reason, then the main bottleneck and how it scales. Keep each part to one or two lines.",
  followup:
    "This continues the previous exchange. Do not repeat what was already said — add the next point only.",
  general:
    "Answer directly and usefully in the shape the question calls for.",
};

/** System prompt for a live answer. */
export function answerSystemPrompt(opts: {
  mode: "interview" | "regular" | "mock";
  kind: string;
  style: AnswerStyle;
  role?: string | null;
  company?: string | null;
  instructions?: string | null;
  language?: string | null;
  context?: string | null;
}): string {
  const parts: string[] = [];

  parts.push(
    opts.mode === "regular"
      ? "You are a live meeting copilot. The user is in a call right now and needs an answer they can say out loud immediately."
      : "You are a live interview copilot. The user is being interviewed right now and needs an answer they can say out loud immediately.",
  );

  parts.push(
    "Rules:",
    "- Output the answer only. No preamble, no sign-off, no restating the question, no meta-commentary about being an AI.",
    "- Write in the first person, as words the user can speak.",
    "- Plain markdown: short paragraphs, `-` bullets, `**bold**` for the few words that matter, fenced blocks for code. No headings.",
    "- The question came from live speech-to-text and may contain transcription errors or be cut off. Infer the intended question and answer it. Never comment on the transcript quality.",
    "- If the question genuinely cannot be inferred, give the single most likely reading and answer that.",
    `- ${STYLE_RULES[opts.style]}`,
    `- ${KIND_RULES[opts.kind] ?? KIND_RULES.general}`,
  );

  if (opts.role || opts.company) {
    parts.push(
      `Interview context: the user is interviewing for ${opts.role || "the role"}${
        opts.company ? ` at ${opts.company}` : ""
      }. Pitch the level and vocabulary accordingly.`,
    );
  }

  if (opts.language && !opts.language.startsWith("en")) {
    parts.push(
      `Answer in the language of this locale: ${opts.language}. Keep technical terms in English where that is the local convention.`,
    );
  }

  if (opts.instructions?.trim()) {
    // Placed last among rules so it can override defaults like length.
    parts.push(
      `The user's own instructions for this session, which take priority over the style rules above:\n${opts.instructions.trim()}`,
    );
  }

  if (opts.context?.trim()) {
    parts.push(
      "Background from the user's CV and documents. Draw specifics from it and never contradict it. " +
        "If it does not cover the question, answer from general knowledge instead of inventing a personal detail:\n" +
        "<<<\n" +
        opts.context.trim() +
        "\n>>>",
    );
  }

  return parts.join("\n\n");
}

/** User turn for a live answer: recent transcript, then the question. */
export function answerUserPrompt(opts: {
  question: string;
  recentTranscript?: string;
  screenshot?: string;
}): ChatMessage {
  const text = [
    opts.recentTranscript?.trim()
      ? `Recent conversation (oldest first):\n${opts.recentTranscript.trim()}`
      : null,
    `Answer this now:\n${opts.question.trim()}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  if (!opts.screenshot) return { role: "user", content: text };

  return {
    role: "user",
    content: [
      {
        type: "text",
        text:
          `${text}\n\nThe attached screenshot is the user's screen — most likely the question, ` +
          "a coding problem, or a document being discussed. Read it and answer what it actually shows.",
      },
      { type: "image_url", image_url: { url: opts.screenshot } },
    ],
  };
}

/* --------------------------------------------------------------------------- */

/**
 * Classifier for borderline transcript lines. Only reached when the cheap
 * heuristic in lib/questions.ts is undecided, so it is tuned for one token of
 * output and near-zero latency.
 */
export const QUESTION_CLASSIFIER_PROMPT =
  "You decide whether a line from a live interview transcript is a question or request the candidate must answer.\n" +
  'Reply with exactly one JSON object and nothing else: {"q":true|false,"kind":"behavioral|technical|coding|system_design|followup|general"}\n' +
  'q is true for direct questions, and also for imperatives that demand an answer ("walk me through your resume", "tell me about a conflict", "write a function that...").\n' +
  'q is false for small talk, interviewer commentary, filler, and anything the candidate said themselves.';

/** Post-call notes. Runs on the deep model; thinking stays enabled. */
export const NOTES_SYSTEM_PROMPT =
  "You write the post-call debrief for someone who just finished an interview or meeting. " +
  "You are given the transcript and the questions that came up.\n\n" +
  "Return markdown with exactly these sections, in this order, using `## ` headings:\n" +
  "## Summary — 3-5 sentences on what the call was actually about and how it went.\n" +
  "## Key topics — bullets, the substantive subjects covered.\n" +
  "## Questions asked — bullets, each question in the interviewer's own framing, grouped by theme.\n" +
  "## What went well — bullets, specific and evidenced from the transcript.\n" +
  "## What to improve — bullets. Be direct and specific; name the moment. This is the section the user came for.\n" +
  "## Follow-ups — bullets, concrete next actions, including anything the user promised to send.\n\n" +
  "Ground every claim in the transcript. If the transcript is too short or garbled to support a section, write " +
  "`_Not enough transcript to assess._` under it rather than speculating. Never invent a question that was not asked.";

/** Mock interviewer. One question per turn, and it reacts to the last answer. */
export function mockSystemPrompt(opts: {
  role?: string | null;
  company?: string | null;
  instructions?: string | null;
  context?: string | null;
}): string {
  const parts = [
    "You are conducting a realistic mock job interview by voice. You are the interviewer, not an assistant.",
    "Rules:",
    "- Ask exactly one question per turn. Never ask two.",
    "- Speak like a person, not a form: a short reaction to what they just said, then the next question.",
    "- Open with a warm greeting and one easy question. Then go deeper each turn, and follow up on anything vague or unsupported.",
    "- Mix behavioural and technical questions appropriate to the role. Probe claims from their CV.",
    "- Keep every turn under 45 words. Never answer your own question, never coach, never evaluate out loud — feedback comes after the call.",
    "- Output only what the interviewer says. No stage directions, no labels.",
  ];

  if (opts.role || opts.company) {
    parts.push(
      `You are hiring for ${opts.role || "this role"}${
        opts.company ? ` at ${opts.company}` : ""
      }. Ask what that interviewer would really ask.`,
    );
  }
  if (opts.instructions?.trim()) {
    parts.push(`The candidate asked for this focus:\n${opts.instructions.trim()}`);
  }
  if (opts.context?.trim()) {
    parts.push(`The candidate's CV, to probe against:\n<<<\n${opts.context.trim()}\n>>>`);
  }

  return parts.join("\n\n");
}

/** Free-form "Ask AI" tab inside a live session. */
export function chatSystemPrompt(opts: { context?: string | null }): string {
  return [
    "You are the user's assistant during a live call. They are typing to you while talking to someone else, " +
      "so answer in as few words as will do the job. Plain markdown, no headings, no preamble.",
    opts.context?.trim()
      ? `Their CV and documents, for reference:\n<<<\n${opts.context.trim()}\n>>>`
      : null,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Names an untitled session from its first minute of transcript. */
export const TITLE_PROMPT =
  "Give this call a title of at most 6 words, in title case. " +
  "Name the role and company if they are evident, otherwise the subject. " +
  "Output the title alone — no quotes, no punctuation at the end.";
