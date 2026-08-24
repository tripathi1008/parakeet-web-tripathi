import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";

/**
 * Health check endpoint for monitoring and load balancers.
 * Returns service status and dependency health.
 */
export async function GET() {
  const startTime = Date.now();
  const checks = {
    database: false,
    timestamp: new Date().toISOString(),
  };

  // Check database connectivity
  try {
    await db.$queryRaw`SELECT 1`;
    checks.database = true;
  } catch (error) {
    logger.error('Health check: database connection failed', { error: error as Error });
  }

  const healthy = checks.database;
  const durationMs = Date.now() - startTime;

  const response = {
    status: healthy ? 'healthy' : 'degraded',
    checks,
    latencyMs: durationMs,
    version: process.env.npm_package_version || 'unknown',
    env: process.env.NODE_ENV || 'development',
  };

  logger.info('Health check', {
    action: 'health_check',
    healthy,
    durationMs,
  });

  return NextResponse.json(response, {
    status: healthy ? 200 : 503,
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
  });
}