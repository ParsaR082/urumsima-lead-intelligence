import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { getRedisClient } from "@/lib/redis/client";
import { queues } from "@/lib/queue/bullmq";
import { isGeminiConfigured, getGeminiModel } from "@/modules/ai-scoring/gemini-service";

export async function GET() {
  const status: Record<string, any> = {
    timestamp: new Date().toISOString(),
    status: "ok",
    services: {},
  };

  // 1. PostgreSQL check
  try {
    const start = Date.now();
    await prisma.$queryRaw`SELECT 1;`;
    status.services.database = {
      status: "healthy",
      latencyMs: Date.now() - start,
    };
  } catch (err: any) {
    status.status = "degraded";
    status.services.database = {
      status: "unhealthy",
      error: err.message,
    };
  }

  // 2. Redis check
  try {
    const redis = getRedisClient();
    const start = Date.now();
    const pong = await redis.ping();
    status.services.redis = {
      status: pong === "PONG" ? "healthy" : "unhealthy",
      latencyMs: Date.now() - start,
    };
  } catch (err: any) {
    status.status = "degraded";
    status.services.redis = {
      status: "unhealthy",
      error: err.message,
    };
  }

  // 3. Queues check
  try {
    const queueCounts: Record<string, any> = {};
    for (const [name, q] of Object.entries(queues)) {
      queueCounts[name] = await q.getJobCounts("waiting", "active", "completed", "failed");
    }
    status.services.queues = {
      status: "healthy",
      counts: queueCounts,
    };
  } catch (err: any) {
    status.services.queues = {
      status: "unhealthy",
      error: err.message,
    };
  }

  // 4. Gemini AI status
  status.services.gemini = {
    configured: isGeminiConfigured(),
    model: getGeminiModel(),
  };

  return NextResponse.json(status, {
    status: status.status === "ok" ? 200 : 503,
  });
}

