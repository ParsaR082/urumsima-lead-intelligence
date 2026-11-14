import { PrismaClient } from "@prisma/client";
import { getRedisClient } from "../src/lib/redis/client";
import { queues } from "../src/lib/queue/bullmq";
import dotenv from "dotenv";

dotenv.config();

const prisma = new PrismaClient();

async function runHealthCheck() {
  console.log("=== UrumSima Lead Intelligence Health Check ===\n");
  let allHealthy = true;

  // 1. PostgreSQL Check
  try {
    const start = Date.now();
    const result = await prisma.$queryRaw<any[]>`SELECT 1 as connected;`;
    const latency = Date.now() - start;
    if (result && result.length > 0) {
      console.log(`[OK] PostgreSQL: Connected (Latency: ${latency}ms)`);
    } else {
      throw new Error("Query returned empty result");
    }
  } catch (err: any) {
    allHealthy = false;
    console.error(`[FAIL] PostgreSQL: ${err.message}`);
  }

  // 2. Redis Check
  try {
    const redis = getRedisClient();
    const start = Date.now();
    const pong = await redis.ping();
    const latency = Date.now() - start;
    if (pong === "PONG") {
      console.log(`[OK] Redis: Connected (PONG received in ${latency}ms)`);
    } else {
      throw new Error(`Unexpected Redis response: ${pong}`);
    }
  } catch (err: any) {
    allHealthy = false;
    console.error(`[FAIL] Redis: ${err.message}`);
  }

  // 3. BullMQ Queues Check
  try {
    for (const [name, queue] of Object.entries(queues)) {
      const counts = await queue.getJobCounts("waiting", "active", "completed", "failed");
      console.log(`[OK] Queue [${name}]: waiting=${counts.waiting}, active=${counts.active}, completed=${counts.completed}, failed=${counts.failed}`);
    }
  } catch (err: any) {
    allHealthy = false;
    console.error(`[FAIL] BullMQ Queues: ${err.message}`);
  }

  // 4. Gemini Configuration Check
  if (process.env.GEMINI_API_KEY) {
    console.log(`[INFO] Gemini AI: Configured (Model: ${process.env.GEMINI_MODEL || "gemini-3.8-flash"})`);
  } else {
    console.log(`[INFO] Gemini AI: Not configured (Optional: core CRM and local audit functionality work without key)`);
  }

  // 5. Overpass / OSM Provider Check
  const overpassUrl = process.env.OVERPASS_API_URL || "https://overpass-api.de/api/interpreter";
  console.log(`[INFO] Discovery Provider (Overpass): Endpoint set to ${overpassUrl}`);

  console.log("\n===============================================");
  if (allHealthy) {
    console.log("System Health Status: ALL SYSTEMS OPERATIONAL");
    process.exit(0);
  } else {
    console.error("System Health Status: DEGRADED / UNHEALTHY");
    process.exit(1);
  }
}

runHealthCheck()
  .catch((e) => {
    console.error("Fatal health check failure:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    const redis = getRedisClient();
    await redis.quit();
  });

