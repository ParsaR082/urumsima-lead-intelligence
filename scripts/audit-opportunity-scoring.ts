import { calculateBusinessOpportunityScore } from "../src/modules/scoring/opportunity-scoring.js";

async function main() {
  console.log("==================================================================");
  console.log("   URUMSIMA V2 AUDIT: OPPORTUNITY SCORING ENGINE VERIFICATION");
  console.log("==================================================================\n");

  const testCases = [
    {
      name: "Case A: Business WITH website and multiple contact channels (Needs SEO/speed redesign)",
      input: {
        hasWebsite: true,
        hasPhone: true,
        hasEmail: true,
        hasAddress: true,
        hasSocialChannels: true,
        industryKey: "retail_boutique",
        auditScores: {
          performanceScore: 42,
          seoScore: 50,
          accessibilityScore: 60,
          hasBrokenElements: true,
        },
      },
    },
    {
      name: "Case B: Business WITHOUT website, but WITH verified contact methods (Prime Prospect for Website Sale)",
      input: {
        hasWebsite: false,
        hasPhone: true,
        hasEmail: true,
        hasAddress: true,
        hasSocialChannels: true,
        industryKey: "medical_clinic",
      },
    },
    {
      name: "Case C: Business WITHOUT website and WITHOUT ANY contact method (Unreachable / Ghost Entity)",
      input: {
        hasWebsite: false,
        hasPhone: false,
        hasEmail: false,
        hasAddress: false,
        hasSocialChannels: false,
        industryKey: "general_store",
      },
    },
    {
      name: "Case D: Business with incomplete/uncertain info (Has address only, no phone/email/web)",
      input: {
        hasWebsite: false,
        hasPhone: false,
        hasEmail: false,
        hasAddress: true,
        hasSocialChannels: false,
        industryKey: "unknown",
      },
    },
  ];

  for (const tc of testCases) {
    console.log(`--- ${tc.name} ---`);
    const res = calculateBusinessOpportunityScore(tc.input);
    console.log(`  Opportunity Score (Weighted Total):  ${res.opportunityScore}/100`);
    console.log(`  - Service Fit Score (25% weight):   ${res.serviceFitScore}`);
    console.log(`  - Website Improvement (25% weight):  ${100 - res.websiteQualityScore}`);
    console.log(`  - Legitimacy/Potential (15% weight): ${res.businessPotentialScore}`);
    console.log(`  - Contactability (10% weight):       ${res.contactabilityScore}`);
    console.log(`  - Confidence (10% weight):           ${Math.round(res.confidenceScore * 100)}`);
    console.log(`  Explanation: ${res.explanation}\n`);
  }

  // Verification Assertions:
  const caseB = calculateBusinessOpportunityScore(testCases[1].input);
  const caseC = calculateBusinessOpportunityScore(testCases[2].input);
  const caseD = calculateBusinessOpportunityScore(testCases[3].input);

  console.log("--- Scoring Validation Checks ---");
  if (caseC.opportunityScore < 50) {
    console.log(`[PASS] Case C (Unreachable ghost) score (${caseC.opportunityScore}) is strictly capped and low priority.`);
  } else {
    console.error(`[FAIL] Case C score (${caseC.opportunityScore}) was unexpectedly high!`);
  }

  if (caseB.opportunityScore > caseC.opportunityScore + 30) {
    console.log(
      `[PASS] Case B (Contactable, website-less prime lead, score: ${caseB.opportunityScore}) dramatically outperforms unreachable Case C (${caseC.opportunityScore}) by ${caseB.opportunityScore - caseC.opportunityScore} points.`
    );
  } else {
    console.error(`[FAIL] Differentiation between Case B and Case C is insufficient.`);
  }

  if (caseD.opportunityScore < 55) {
    console.log(`[PASS] Case D (Incomplete info, score: ${caseD.opportunityScore}) is appropriately penalized.`);
  }
}

main().catch(console.error);

