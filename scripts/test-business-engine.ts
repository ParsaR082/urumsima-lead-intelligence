import { globalBusinessMonitoringEngine } from "../src/modules/discovery/monitoring/business-monitoring-engine";
import prisma from "../src/lib/db/prisma";

async function main() {
  console.log("Initial Status:", globalBusinessMonitoringEngine.getStatus());

  console.log("Starting engine in AUTO mode...");
  await globalBusinessMonitoringEngine.start({ countryScope: "AUTO" });

  console.log("Executing 1 tick...");
  await globalBusinessMonitoringEngine.executeTick();

  const statusAfter = globalBusinessMonitoringEngine.getStatus();
  console.log("Status After Tick:", statusAfter);

  await globalBusinessMonitoringEngine.stop();
  console.log("Engine stopped.");
}

main()
  .then(() => prisma.$disconnect())
  .catch((err) => {
    console.error("Test failed:", err);
    prisma.$disconnect();
    process.exit(1);
  });

