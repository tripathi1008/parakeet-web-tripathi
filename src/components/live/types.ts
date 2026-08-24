/* Shared shapes for the live-call components. Kept apart from the engine so a
   presentational component can import a type without pulling the whole
   capture stack into its module graph. */

import type { QuestionKind } from "@/lib/questions";
import type { Speaker } from "@/lib/stt";

export type { Speaker };

export type LiveTurn = {
  key: string;
  speaker: Speaker;
  text: string;
  offsetMs: number;
  confidence: number;
  provider: string;
};

export type AnswerCard = {
  key: string;
  questionId: string | null;
  question: string;
  kind: QuestionKind;
  trigger: "auto" | "manual" | "screenshot";
  text: string;
  streaming: boolean;
  latencyMs: number | null;
  model: "fast" | "deep" | null;
  usedContext: boolean;
  error: string | null;
  offsetMs: number;
  hasScreenshot: boolean;
};

export type ChatTurn = {
  key: string;
  role: "user" | "assistant";
  content: string;
  streaming: boolean;
};

export type SourceStatus = "off" | "connecting" | "listening" | "error";

export type Phase = "idle" | "starting" | "live" | "ended";
