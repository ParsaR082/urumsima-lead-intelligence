import dotenv from "dotenv";
dotenv.config();

import prisma from "@/lib/db/prisma";
import { WhatsAppNotificationAdapter } from "@/modules/project-discovery/notifications/whatsapp.adapter";
import { notificationService } from "@/modules/project-discovery/notifications/notification-service";
import { dailyReportService } from "@/modules/project-discovery/reports/daily-report-service";

async function main() {
  console.log("================================================================================");
  console.log("  URUMSIMA LEAD INTELLIGENCE - WHATSAPP INTEGRATION TEST (ENGINE B)");
  console.log("================================================================================\n");

  const whatsAppNotificationAdapter = new WhatsAppNotificationAdapter();
  const isConfigured = whatsAppNotificationAdapter.isEnabled();

  console.log(`[Status] WhatsApp Enabled: ${process.env.WHATSAPP_ENABLED === "true"}`);
  console.log(`[Status] Phone Number ID: ${process.env.WHATSAPP_PHONE_NUMBER_ID || "NOT SET"}`);
  console.log(`[Status] Recipient Phone: ${process.env.WHATSAPP_RECIPIENT_PHONE || "NOT SET"}`);
  console.log(`[Status] Adapter Ready: ${isConfigured ? "YES (Live API mode)" : "NO (Simulation / Preview mode)"}\n`);

  // 1. Find a qualified opportunity in the database to test
  const qualifiedOpp = await prisma.opportunity.findFirst({
    where: {
      status: { in: ["QUALIFIED", "HIGH_PRIORITY"] },
      type: "PROJECT_LISTING",
    },
    include: {
      projectListing: true,
    },
    orderBy: { scoreOverall: "desc" },
  });

  if (qualifiedOpp) {
    console.log(`--- [1/2] Testing Instant Alert on: "${qualifiedOpp.title}" (Score: ${qualifiedOpp.scoreOverall}) ---`);

    const result = await notificationService.notifyIfQualified(qualifiedOpp.id);
    console.log("Immediate Alert Dispatch Result:", result);
  } else {
    console.log("No qualified opportunity found in DB to test instant alert.");
  }

  // 2. Test Daily Report Generation & Dispatch
  console.log("\n--- [2/2] Testing 24-Hour Daily CSV Report & WhatsApp Delivery ---");
  const reportResult = await dailyReportService.generateDailyReport({
    forceRegenerate: true,
  });

  console.log("Daily Report Generation Result:");
  console.log(`- Date: ${reportResult.reportDate}`);
  console.log(`- Qualified Records: ${reportResult.recordCount}`);
  console.log(`- High Priority: ${reportResult.highPriorityCount}`);
  console.log(`- CSV File Path: ${reportResult.filePath}`);
  console.log(`- Notification Dispatched: ${reportResult.notificationSent}`);

  console.log("\n================================================================================");
  if (!isConfigured) {
    console.log("NOTE: WhatsApp credentials are not yet set in .env.");
    console.log("To receive live messages on WhatsApp, add these variables to your .env file:");
    console.log("WHATSAPP_ENABLED=true");
    console.log("WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id");
    console.log("WHATSAPP_ACCESS_TOKEN=your_meta_system_user_token");
    console.log("WHATSAPP_RECIPIENT_PHONE=98912xxxxxxx");
  } else {
    console.log("Live WhatsApp alert sent to: " + process.env.WHATSAPP_RECIPIENT_PHONE);
  }
  console.log("================================================================================");
}

main().catch(console.error).finally(() => prisma.$disconnect());
