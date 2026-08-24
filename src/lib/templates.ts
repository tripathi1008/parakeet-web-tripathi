/* ---------------------------------------------------------------------------
   Answer Templates — saved prompt snippets for common scenarios.
   --------------------------------------------------------------------------- */

import "server-only";
import { db } from "./db";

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

export const DEFAULT_TEMPLATES: Omit<AnswerTemplate, "id" | "userId" | "createdAt" | "updatedAt">[] = [
  {
    name: "STAR Story",
    category: "behavioral",
    content: "Answer in STAR format (Situation, Task, Action, Result). Use a specific example with metrics.",
  },
  {
    name: "Technical Deep Dive",
    category: "technical",
    content: "Give the correct answer first, then explain the why, then mention one trade-off or gotcha.",
  },
  {
    name: "Code Solution",
    category: "coding",
    content: "Provide a brief approach, then complete working code in a fenced block, then time/space complexity.",
  },
  {
    name: "System Design",
    category: "system_design",
    content: "Structure as: requirements & scale → core components → data flow → storage choice → bottleneck & scaling.",
  },
  {
    name: "Concise",
    category: "general",
    content: "Keep it to 2-3 sentences. Lead with the answer, no fluff.",
  },
];

export async function getTemplates(userId: string): Promise<AnswerTemplate[]> {
  const templates = await db.answerTemplate.findMany({
    where: { userId },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
  return templates as AnswerTemplate[];
}

export async function createTemplate(
  userId: string,
  data: Omit<AnswerTemplate, "id" | "userId" | "createdAt" | "updatedAt">
): Promise<AnswerTemplate> {
  const template = await db.answerTemplate.create({
    data: { ...data, userId },
  });
  return template as AnswerTemplate;
}

export async function updateTemplate(
  id: string,
  userId: string,
  data: Partial<Omit<AnswerTemplate, "id" | "userId" | "createdAt" | "updatedAt">>
): Promise<AnswerTemplate> {
  const template = await db.answerTemplate.update({
    where: { id, userId },
    data,
  });
  return template as AnswerTemplate;
}

export async function deleteTemplate(id: string, userId: string): Promise<void> {
  await db.answerTemplate.delete({ where: { id, userId } });
}

export async function seedDefaultTemplates(userId: string): Promise<void> {
  const existing = await db.answerTemplate.count({ where: { userId } });
  if (existing > 0) return;

  await db.answerTemplate.createMany({
    data: DEFAULT_TEMPLATES.map((t) => ({ ...t, userId })),
  });
}