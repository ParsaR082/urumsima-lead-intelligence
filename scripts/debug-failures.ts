import prisma from "../src/lib/db/prisma";

async function main() {
  const campaigns = await prisma.campaign.findMany({
    orderBy: { createdAt: "desc" },
    take: 5,
  });
  console.log("=== RECENT CAMPAIGNS ===");
  for (const c of campaigns) {
    console.log(`Campaign [${c.id}] "${c.name}": status=${c.status}`);
    console.log(`  Progress:`, JSON.stringify(c.progress));
  }

  const failedJobs = await prisma.jobRun.findMany({
    where: { status: "FAILED" },
    orderBy: { createdAt: "desc" },
    take: 5,
  });
  console.log("\n=== FAILED JOB RUNS ===");
  for (const j of failedJobs) {
    console.log(`JobRun [${j.id}] type=${j.queueName}/${j.jobType}:`);
    console.log(`  Error: ${j.errorMessage}`);
  }

  const allJobs = await prisma.jobRun.findMany({
    orderBy: { createdAt: "desc" },
    take: 5,
  });
  console.log("\n=== ALL RECENT JOB RUNS ===");
  for (const j of allJobs) {
    console.log(`JobRun [${j.id}] status=${j.status} type=${j.jobType} err=${j.errorMessage}`);
  }
}

main()
  .catch((err) => console.error("Debug error:", err.message))
  .finally(() => prisma.$disconnect());

