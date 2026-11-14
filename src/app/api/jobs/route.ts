import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";
import { queues, QueueName } from "@/lib/queue/bullmq";

export async function GET() {
  try {
    await requireAuth();
    const jobs = await prisma.jobRun.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    return NextResponse.json({ success: true, jobs });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth();
    const body = await request.json();
    const { jobRunId } = body;

    const jobRun = await prisma.jobRun.findUnique({ where: { id: jobRunId } });
    if (!jobRun) {
      return NextResponse.json({ error: "JobRun not found" }, { status: 404 });
    }

    const queue = queues[jobRun.queueName as QueueName];
    if (queue && jobRun.externalQueueJobId) {
      const bJob = await queue.getJob(jobRun.externalQueueJobId);
      if (bJob) {
        await bJob.retry();
      }
    }

    await prisma.jobRun.update({
      where: { id: jobRunId },
      data: { status: "WAITING", errorMessage: null },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

