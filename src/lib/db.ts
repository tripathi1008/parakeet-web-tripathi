import { PrismaClient } from "@prisma/client";

/**
 * In dev, Next's hot reload re-evaluates modules on every edit. A fresh
 * PrismaClient per reload exhausts SQLite's connection handles within a few
 * minutes, so the instance is parked on globalThis and reused.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
