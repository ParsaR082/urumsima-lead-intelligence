import { RemotiveProjectsAdapter } from "../src/modules/sources/adapters/remotive-projects.adapter.js";
import { ArbeitnowProjectsAdapter } from "../src/modules/sources/adapters/arbeitnow-projects.adapter.js";

async function main() {
  console.log("==================================================================");
  console.log("   URUMSIMA V2 AUDIT: EMPLOYMENT VS FREELANCE CLASSIFICATION");
  console.log("==================================================================\n");

  const remotive = new RemotiveProjectsAdapter();
  const arbeitnow = new ArbeitnowProjectsAdapter();

  console.log("--- 1. Testing Remotive Adapter (PRJ-F04) ---");
  const remotiveResults = await remotive.search({ limit: 10 });
  console.log(`Retrieved ${remotiveResults.length} records from Remotive:`);

  let remotiveEmploymentCount = 0;
  let remotiveFreelanceCount = 0;

  for (const r of remotiveResults) {
    const rawType = r.rawMetadata?.job_type || "N/A";
    if (r.isEmploymentSignal) remotiveEmploymentCount++;
    else remotiveFreelanceCount++;

    console.log(
      `  - [${r.projectType}] ${r.title.slice(0, 45).padEnd(46)} | Raw Type: ${rawType.padEnd(12)} | isEmploymentSignal: ${r.isEmploymentSignal}`
    );
  }
  console.log(`Remotive Summary: ${remotiveEmploymentCount} Employment Signals, ${remotiveFreelanceCount} Freelance Contracts\n`);

  console.log("--- 2. Testing Arbeitnow Adapter (PRJ-F05) ---");
  const arbeitnowResults = await arbeitnow.search({ limit: 10 });
  console.log(`Retrieved ${arbeitnowResults.length} records from Arbeitnow:`);

  let arbeitnowEmploymentCount = 0;
  let arbeitnowFreelanceCount = 0;

  for (const r of arbeitnowResults) {
    const rawTypes = Array.isArray(r.rawMetadata?.job_types) ? r.rawMetadata.job_types.join(",") : "N/A";
    if (r.isEmploymentSignal) arbeitnowEmploymentCount++;
    else arbeitnowFreelanceCount++;

    console.log(
      `  - [${r.projectType}] ${r.title.slice(0, 45).padEnd(46)} | Raw Types: ${rawTypes.padEnd(16)} | isEmploymentSignal: ${r.isEmploymentSignal}`
    );
  }
  console.log(`Arbeitnow Summary: ${arbeitnowEmploymentCount} Employment Signals, ${arbeitnowFreelanceCount} Freelance Contracts\n`);

  // Assertion: Ensure no full-time employment vacancy is classified as FREELANCE_CONTRACT
  const misclassifiedRemotive = remotiveResults.filter(
    (r) => r.projectType === "FREELANCE_CONTRACT" && r.rawMetadata?.job_type?.toLowerCase() === "full_time"
  );
  if (misclassifiedRemotive.length > 0) {
    console.error(`[FAIL] Found ${misclassifiedRemotive.length} full-time jobs misclassified as FREELANCE_CONTRACT in Remotive!`);
  } else {
    console.log("[PASS] Remotive strictly distinguishes employment signals from freelance contracts.");
  }

  const misclassifiedArbeitnow = arbeitnowResults.filter(
    (r) =>
      r.projectType === "FREELANCE_CONTRACT" &&
      Array.isArray(r.rawMetadata?.job_types) &&
      r.rawMetadata.job_types.includes("full_time")
  );
  if (misclassifiedArbeitnow.length > 0) {
    console.error(`[FAIL] Found ${misclassifiedArbeitnow.length} full-time jobs misclassified as FREELANCE_CONTRACT in Arbeitnow!`);
  } else {
    console.log("[PASS] Arbeitnow strictly distinguishes employment signals from freelance contracts.");
  }
}

main().catch(console.error);

