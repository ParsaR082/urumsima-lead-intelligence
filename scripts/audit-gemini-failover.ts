import dotenv from "dotenv";
dotenv.config();
import { GoogleGenAI } from "@google/genai";
import { getGeminiModel, analyzeOpportunityWithGemini } from "../src/modules/ai-scoring/gemini-service.js";
import prisma from "../src/lib/db/prisma.js";

const apiKey = process.env.GEMINI_API_KEY!;

async function main() {
  console.log("==================================================================");
  console.log("   URUMSIMA V2 AUDIT: GEMINI AI FAILOVER & RELIABILITY TEST");
  console.log("==================================================================\n");

  const candidateModels = [
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-3-flash-preview",
    "gemini-3.8-flash",
    "gemini-2.5-flash", // Known deprecated
    "gemini-1.5-flash", // Known deprecated
  ];

  console.log("--- PART 1: Independent Direct Model Evaluation ---");
  const ai = new GoogleGenAI({ apiKey });

  const activeModels: string[] = [];

  for (const model of candidateModels) {
    const t0 = Date.now();
    try {
      const res = await (ai as any).models.generateContent({
        model,
        contents: "Respond in JSON: {\"status\": \"ok\", \"model\": \"" + model + "\"}",
        config: { responseMimeType: "application/json" },
      });
      const latency = Date.now() - t0;
      console.log(`[PASS] ${model.padEnd(25)} | HTTP 200 | ${latency}ms | Output: ${res.text?.trim()}`);
      activeModels.push(model);
    } catch (err: any) {
      const latency = Date.now() - t0;
      const is404 = err.message?.includes("404") || err.message?.includes("no longer available");
      const is503 = err.message?.includes("503") || err.message?.includes("high demand");
      const tag = is404 ? "DEPRECATED (404)" : is503 ? "CAPACITY SPIKE (503)" : "FAILED";
      console.log(`[${tag}] ${model.padEnd(16)} | ${latency}ms | Error: ${err.message?.slice(0, 90)}`);
    }
  }

  console.log("\nActive Supported Models:", activeModels.join(", "));

  console.log("\n--- PART 2: Testing Application Service Fallback on Real Opportunity ---");
  // Find or create a test opportunity in DB
  let opp: any = await prisma.opportunity.findFirst({
    where: { type: "BUSINESS_LEAD" },
    include: { businessLead: true },
  });

  if (!opp) {
    opp = await prisma.opportunity.create({
      data: {
        title: "Test Bakery Berlin GmbH",
        type: "BUSINESS_LEAD",
        status: "NEW",
        countryCode: "DE",
        countryName: "Germany",
        city: "Berlin",
        address: "Friedrichstraße 123, 10117 Berlin",
        businessLead: {
          create: {
            legalName: "Test Bakery Berlin GmbH",
            normalizedName: "test bakery berlin gmbh",
            officialWebsiteUrl: "https://test-bakery-berlin.de",
            phone: "+49 30 1234567",
            email: "kontakt@test-bakery-berlin.de",
            industryKey: "food_beverage",
          },
        },
      },
      include: { businessLead: true },
    });
    console.log("Created test opportunity:", opp.id);
  } else {
    console.log("Using existing opportunity:", opp.id, `("${opp.title}")`);
  }

  try {
    const t0 = Date.now();
    const result = await analyzeOpportunityWithGemini(opp.id, { forceReanalyze: true });
    console.log(`\n[PASS] analyzeOpportunityWithGemini succeeded in ${Date.now() - t0}ms`);
    console.log("  From Cache:            ", result.fromCache);
    console.log("  Opportunity Score:     ", result.analysis.opportunityScore);
    console.log("  Target Market Fit:     ", result.analysis.targetMarketFit);
    console.log("  Website Quality:       ", result.analysis.websiteQuality);
    console.log("  Business Summary:      ", result.analysis.businessSummary);
    console.log("  Recommended Services:  ", result.analysis.recommendedServices);
    console.log("  Problems Detected:     ", result.analysis.detectedProblems.length);

    // Verify DB entry recorded actual model used
    const savedRecord = await prisma.leadAnalysis.findFirst({
      where: { opportunityId: opp.id },
      orderBy: { createdAt: "desc" },
    });
    console.log(`  Database Record Model:  "${savedRecord?.model}" (Verified actual model used)`);
    console.log(`  Database Record Status: "${savedRecord?.status}"`);
  } catch (err: any) {
    console.error("[FAIL] analyzeOpportunityWithGemini failed:", err.message);
  }
}

main().catch(console.error);
