import "server-only";

import { chat, MODELS } from "./nvidia";

const TRANSLATION_PROMPT = `You are a real-time translator. Translate the input text to the target language.
Rules:
- Output ONLY the translation, no explanations
- Preserve speaker tone and informal speech patterns
- Keep technical terms in English if commonly used in the target language
- If the text is already in the target language, return it unchanged
- Handle partial/broken sentences from live transcription gracefully`;

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "pt", label: "Portuguese" },
  { code: "it", label: "Italian" },
  { code: "nl", label: "Dutch" },
  { code: "pl", label: "Polish" },
  { code: "tr", label: "Turkish" },
  { code: "ru", label: "Russian" },
  { code: "ja", label: "Japanese" },
  { code: "ko", label: "Korean" },
  { code: "zh", label: "Chinese (Simplified)" },
  { code: "hi", label: "Hindi" },
  { code: "ar", label: "Arabic" },
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number]["code"];

export async function translateText(
  text: string,
  targetLang: SupportedLanguage,
  sourceLang?: string
): Promise<string> {
  if (!text.trim()) return "";

  const targetLabel = SUPPORTED_LANGUAGES.find((l) => l.code === targetLang)?.label || targetLang;
  const sourceLabel = sourceLang
    ? SUPPORTED_LANGUAGES.find((l) => l.code === sourceLang)?.label || sourceLang
    : "auto-detect";

  try {
    const result = await chat({
      model: MODELS.fast,
      temperature: 0.1,
      maxTokens: 500,
      thinking: false,
      messages: [
        { role: "system", content: TRANSLATION_PROMPT },
        {
          role: "user",
          content: `Translate from ${sourceLabel} to ${targetLabel}:\n\n${text}`,
        },
      ],
    });

    return result.trim();
  } catch (error) {
    console.error("Translation error:", error);
    return text; // Return original on error
  }
}

export async function translateStream(
  text: string,
  targetLang: SupportedLanguage,
  onChunk: (chunk: string) => void
): Promise<void> {
  // For now, just translate in one go and stream the result
  // Could be enhanced with actual streaming from the model
  const translated = await translateText(text, targetLang);
  onChunk(translated);
}