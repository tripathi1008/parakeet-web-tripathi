"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function getTemplatesAction(): Promise<
  { id: string; name: string; content: string; category: string }[]
> {
  const user = await requireUser();
  return db.answerTemplate.findMany({
    where: { userId: user.id },
    orderBy: [{ category: "asc" }, { name: "asc" }],
    select: { id: true, name: true, content: true, category: true },
  });
}

export async function createTemplateAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const name = formData.get("name")?.toString().trim() || "";
  const content = formData.get("content")?.toString().trim() || "";
  const category = formData.get("category")?.toString() || "general";

  if (!name || !content) throw new Error("Name and content required");

  await db.answerTemplate.create({
    data: { userId: user.id, name, content, category },
  });
  revalidatePath("/dashboard");
}

export async function updateTemplateAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = formData.get("id")?.toString() || "";
  const name = formData.get("name")?.toString().trim() || "";
  const content = formData.get("content")?.toString().trim() || "";
  const category = formData.get("category")?.toString() || "general";

  if (!id || !name || !content) throw new Error("All fields required");

  await db.answerTemplate.update({
    where: { id, userId: user.id },
    data: { name, content, category },
  });
  revalidatePath("/dashboard");
}

export async function deleteTemplateAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = formData.get("id")?.toString() || "";
  if (!id) throw new Error("ID required");

  await db.answerTemplate.delete({ where: { id, userId: user.id } });
  revalidatePath("/dashboard");
}