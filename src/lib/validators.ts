import { z } from "zod";

/* Shared shapes. Kept in one file so the client form and the server action
   can never drift on what counts as valid. */

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .email("That does not look like an email address")
  .max(200, "Email is too long")
  .transform((v) => v.toLowerCase());

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(200, "Password is too long");

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(80, "Name is too long"),
  email: emailSchema,
  password: passwordSchema,
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const SESSION_MODES = ["interview", "regular", "mock"] as const;
export type SessionMode = (typeof SESSION_MODES)[number];

export const ANSWER_MODELS = ["fast", "deep"] as const;
export const ANSWER_STYLES = ["concise", "balanced", "detailed"] as const;

export const createSessionSchema = z.object({
  title: z.string().trim().max(120).optional().default(""),
  mode: z.enum(SESSION_MODES).default("interview"),
  role: z.string().trim().max(120).optional().default(""),
  company: z.string().trim().max(120).optional().default(""),
  instructions: z.string().trim().max(4000).optional().default(""),
  language: z.string().trim().max(16).default("en-US"),
  resumeId: z.string().trim().optional().default(""),
  answerModel: z.enum(ANSWER_MODELS).default("fast"),
  answerStyle: z.enum(ANSWER_STYLES).default("balanced"),
  autoAnswer: z.boolean().default(false),
  saveTranscript: z.boolean().default(true),
});

export type CreateSessionInput = z.infer<typeof createSessionSchema>;

/** Languages offered in the live-call picker. */
export const LANGUAGES = [
  { code: "en-US", label: "English (US)" },
  { code: "en-GB", label: "English (UK)" },
  { code: "en-IN", label: "English (India)" },
  { code: "es-ES", label: "Spanish" },
  { code: "fr-FR", label: "French" },
  { code: "de-DE", label: "German" },
  { code: "pt-BR", label: "Portuguese (BR)" },
  { code: "hi-IN", label: "Hindi" },
  { code: "zh-CN", label: "Chinese (Mandarin)" },
  { code: "ja-JP", label: "Japanese" },
  { code: "ko-KR", label: "Korean" },
  { code: "nl-NL", label: "Dutch" },
  { code: "it-IT", label: "Italian" },
  { code: "pl-PL", label: "Polish" },
  { code: "tr-TR", label: "Turkish" },
] as const;
