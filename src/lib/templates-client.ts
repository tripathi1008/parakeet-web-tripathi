/* ---------------------------------------------------------------------------
   Answer Templates — client-safe types and constants.
   --------------------------------------------------------------------------- */

export type AnswerTemplate = {
  id: string;
  userId: string;
  name: string;
  content: string;
  category: "behavioral" | "technical" | "coding" | "system_design" | "general";
  createdAt: Date;
  updatedAt: Date;
};

export const TEMPLATE_CATEGORIES = [
  { value: "behavioral", label: "Behavioural" },
  { value: "technical", label: "Technical" },
  { value: "coding", label: "Coding" },
  { value: "system_design", label: "System Design" },
  { value: "general", label: "General" },
] as const;