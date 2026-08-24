import "server-only";

import { db } from "./db";

export type FeedbackRating = "helpful" | "partially" | "not_helpful" | "incorrect";

export interface AnswerFeedback {
  answerId: string;
  sessionId: string;
  userId: string;
  rating: FeedbackRating;
  comment?: string;
  questionText: string;
  answerText: string;
  questionKind: string;
  modelUsed: string;
  createdAt: Date;
}

export async function submitFeedback(data: Omit<AnswerFeedback, "createdAt">): Promise<void> {
  await db.answerFeedback.create({
    data: {
      ...data,
      createdAt: new Date(),
    },
  });
}

export async function getFeedbackStats(userId: string): Promise<{
  total: number;
  helpful: number;
  partially: number;
  notHelpful: number;
  incorrect: number;
  byKind: Record<string, { total: number; avgScore: number }>;
  byModel: Record<string, { total: number; avgScore: number }>;
}> {
  const feedback = await db.answerFeedback.findMany({
    where: { userId },
    select: { rating: true, questionKind: true, modelUsed: true },
  });

  const ratingScores: Record<FeedbackRating, number> = {
    helpful: 1,
    partially: 0.5,
    not_helpful: 0,
    incorrect: -1,
  };

  const stats = {
    total: feedback.length,
    helpful: 0,
    partially: 0,
    notHelpful: 0,
    incorrect: 0,
    byKind: {} as Record<string, { total: number; avgScore: number }>,
    byModel: {} as Record<string, { total: number; avgScore: number }>,
  };

  let totalScore = 0;
  const kindScores: Record<string, number[]> = {};
  const modelScores: Record<string, number[]> = {};

  for (const f of feedback) {
    const score = ratingScores[f.rating as FeedbackRating];
    totalScore += score;

    stats[f.rating === "helpful" ? "helpful" : 
          f.rating === "partially" ? "partially" :
          f.rating === "not_helpful" ? "notHelpful" : "incorrect"]++;

    if (!kindScores[f.questionKind]) kindScores[f.questionKind] = [];
    kindScores[f.questionKind].push(score);

    if (!modelScores[f.modelUsed]) modelScores[f.modelUsed] = [];
    modelScores[f.modelUsed].push(score);
  }

  for (const [kind, scores] of Object.entries(kindScores)) {
    stats.byKind[kind] = {
      total: scores.length,
      avgScore: scores.reduce((a, b) => a + b, 0) / scores.length,
    };
  }

  for (const [model, scores] of Object.entries(modelScores)) {
    stats.byModel[model] = {
      total: scores.length,
      avgScore: scores.reduce((a, b) => a + b, 0) / scores.length,
    };
  }

  return stats;
}

export async function getRecentFeedback(userId: string, limit = 20): Promise<AnswerFeedback[]> {
  const feedback = await db.answerFeedback.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return feedback as AnswerFeedback[];
}

const RATING_LABELS: Record<FeedbackRating, string> = {
  helpful: "👍 Helpful",
  partially: "👍 Partially helpful",
  not_helpful: "👎 Not helpful",
  incorrect: "❌ Incorrect",
};

export function getRatingLabel(rating: FeedbackRating): string {
  return RATING_LABELS[rating];
}

export function getRatingScore(rating: FeedbackRating): number {
  return { helpful: 1, partially: 0.5, not_helpful: 0, incorrect: -1 }[rating];
}