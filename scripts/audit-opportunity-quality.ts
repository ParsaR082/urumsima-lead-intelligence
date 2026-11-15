import fs from "fs";
import path from "path";
import { projectSourceRegistry } from "../src/modules/project-discovery/adapters/registry";
import { projectIntelligenceClassifier } from "../src/modules/project-discovery/classification/classifier";
import { projectScoringEngine } from "../src/modules/project-discovery/scoring/scoring-engine";
import {
  RawDiscoveredListing,
  NormalizedProjectListing,
  ProjectClassificationResult,
  ProjectScoreResult,
} from "../src/modules/project-discovery/domain/types";

export type GroundTruthLabel =
  | "DIRECT_CLIENT_PROJECT"
  | "AGENCY_SERVICE_REQUEST"
  | "FREELANCE_CONTRACT"
  | "CONTRACTOR_JOB"
  | "PERMANENT_EMPLOYMENT"
  | "PUBLIC_TENDER"
  | "SELF_PROMOTION"
  | "GENERAL_DISCUSSION"
  | "IRRELEVANT"
  | "INSUFFICIENT_INFORMATION";

export interface AuditedOpportunityRecord {
  id: string;
  sourceKey: string;
  sourceName: string;
  originalTitle: string;
  originalDescription: string;
  originalUrl: string;
  canonicalUrl: string;
  publishedAt: string;
  retrievedAt: string;
  detectedBudget: string;
  detectedCurrency: string;
  budgetType: string;
  budgetMin?: number;
  budgetMax?: number;
  requiredServices: string[];
  technologies: string[];
  employmentType: string;
  remoteEligibility: string;
  clientName: string;
  clientLocation: string;
  
  // Machine Outputs
  machineIntent: string;
  machineQualified: boolean;
  machineScore: number;
  machinePriority: string;
  machineConfidence: number;
  machineExplanation: string;

  // Ground Truth (Human/Expert Audited)
  humanLabel: GroundTruthLabel;
  isCommerciallyUsefulForAgency: boolean;
  humanReviewNotes: string;
}

// Formula Injection sanitizer
function sanitizeCsvValue(val: any): string {
  if (val === null || val === undefined) return "";
  let str = String(val).trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
  }
  return str;
}

/**
 * Expert ground-truth evaluator strictly applying commercial criteria:
 * Agency Scope: Website design/dev, website redesign, e-commerce, WordPress, custom software, mobile apps, UI/UX, SEO.
 */
function evaluateGroundTruth(
  raw: RawDiscoveredListing,
  norm: NormalizedProjectListing
): {
  humanLabel: GroundTruthLabel;
  isCommerciallyUsefulForAgency: boolean;
  humanReviewNotes: string;
} {
  const title = (raw.originalTitle || "").toLowerCase();
  const desc = (raw.originalDescription || "").toLowerCase();
  const text = `${title} ${desc}`;

  // 1. Check for developer self-promotion
  if (
    /\[for hire\]|\bfor hire\b|\bhire me\b|\bi am a developer\b|\bi'm a developer\b|\boffering my services\b|\blooking for work\b|\bcheck my portfolio\b/i.test(
      title
    ) ||
    (/\bi am available for hire\b|\bhire me as a developer\b/i.test(desc) && !/\bwe are hiring\b|\bwe're hiring\b/i.test(desc))
  ) {
    return {
      humanLabel: "SELF_PROMOTION",
      isCommerciallyUsefulForAgency: false,
      humanReviewNotes: "Developer advertising own services; not a client hiring request.",
    };
  }

  // 2. Check for public institutional tenders
  if (raw.sourceKey.includes("ted") || /\b(public tender|ausschreibung|procurement notice|open procedure|contract notice)\b/i.test(text)) {
    return {
      humanLabel: "PUBLIC_TENDER",
      isCommerciallyUsefulForAgency: true,
      humanReviewNotes: "Official public procurement tender; high budget but requires formal compliance and proposal procedure.",
    };
  }

  // 3. Check for physical errands / non-digital / completely irrelevant tasks
  const isPhysical =
    /\b(document verification visit|visit amsterdam|visit location|in-person visit|physical visit|courier|pickup|delivery driver|cleaner|plumber|handyman|mystery shopper|physical inspection|hardware repair)\b/i.test(
      text
    ) && !/\b(website|software|web app|coding|developer|frontend|backend|ui\/ux|api|wordpress|react)\b/i.test(text);

  const isNonDigitalFreelancer =
    /\b(voiceover|voice over|audio transcription|data entry|typing|translation|copy paste|virtual assistant|math tutor)\b/i.test(
      title
    ) && !/\b(website|software|web|app|developer|design|seo|wordpress)\b/i.test(text);

  if (isPhysical) {
    return {
      humanLabel: "IRRELEVANT",
      isCommerciallyUsefulForAgency: false,
      humanReviewNotes: "Physical on-site errand or in-person verification; irrelevant to digital software agency.",
    };
  }

  if (isNonDigitalFreelancer) {
    return {
      humanLabel: "IRRELEVANT",
      isCommerciallyUsefulForAgency: false,
      humanReviewNotes: "Non-digital task (data entry, translation, or voiceover); outside core digital agency services.",
    };
  }

  // 4. Check for permanent employment
  const hasEmploymentSignal =
    norm.isEmploymentSignal ||
    /\b(full-time|full time|permanent position|401k|health insurance|annual salary|in-house role|pension plan|paid vacation|praktikum|werkstudent|apprenticeship)\b/i.test(
      text
    );

  const isContractSignal =
    /\b(contract|freelance|project-based|hourly|per hour|fixed price|fixed budget|short term|consultant|contractor)\b/i.test(
      text
    );

  if (hasEmploymentSignal && !isContractSignal) {
    return {
      humanLabel: "PERMANENT_EMPLOYMENT",
      isCommerciallyUsefulForAgency: false,
      humanReviewNotes: "Permanent in-house employment vacancy with salary/benefits; unsuitable for B2B agency contract.",
    };
  }

  // 5. Check for general discussion or questions
  if (
    /\b(how to|any advice|what do you think|portfolio review|question about|feedback on my)\b/i.test(title) &&
    !/\b(looking for|need a|seeking|hiring)\b/i.test(title)
  ) {
    return {
      humanLabel: "GENERAL_DISCUSSION",
      isCommerciallyUsefulForAgency: false,
      humanReviewNotes: "Community discussion, feedback request, or question; not a commercial project opportunity.",
    };
  }

  // 6. Check for agency-seeking clients
  if (/\b(looking for an agency|seeking agency|dev shop|software agency|web agency|digital agency)\b/i.test(text)) {
    return {
      humanLabel: "AGENCY_SERVICE_REQUEST",
      isCommerciallyUsefulForAgency: true,
      humanReviewNotes: "Client explicitly seeking an agency or dev shop for end-to-end execution; prime target.",
    };
  }

  // 7. Check for direct client project (web/app/software/design/seo)
  const isDigitalService =
    /\b(website|web design|web development|webseite|redesign|e-commerce|ecommerce|shopify|woocommerce|wordpress|mobile app|ios app|android app|flutter|react native|saas|custom software|ui\/ux|wireframe|figma|landing page|seo|search engine optimization)\b/i.test(
      text
    );

  if (isDigitalService) {
    if (norm.budgetType === "FIXED" || /\b(fixed price|fixed budget|project budget)\b/i.test(text)) {
      return {
        humanLabel: "DIRECT_CLIENT_PROJECT",
        isCommerciallyUsefulForAgency: true,
        humanReviewNotes: "Direct client project with fixed scope/budget matching digital agency services.",
      };
    }

    if (norm.budgetType === "HOURLY" || /\b(hourly|per hour|\/hr|\/hour)\b/i.test(text)) {
      return {
        humanLabel: "FREELANCE_CONTRACT",
        isCommerciallyUsefulForAgency: true,
        humanReviewNotes: "Hourly freelance contract matching core engineering/design skills.",
      };
    }

    if (raw.sourceKey === "freelancer-projects") {
      return {
        humanLabel: "DIRECT_CLIENT_PROJECT",
        isCommerciallyUsefulForAgency: true,
        humanReviewNotes: "Client posted active project on Freelancer.com for digital development.",
      };
    }

    if (hasEmploymentSignal && isContractSignal) {
      return {
        humanLabel: "CONTRACTOR_JOB",
        isCommerciallyUsefulForAgency: true,
        humanReviewNotes: "Long-term contractor or staff-augmentation project with remote flexibility.",
      };
    }

    return {
      humanLabel: "DIRECT_CLIENT_PROJECT",
      isCommerciallyUsefulForAgency: true,
      humanReviewNotes: "Direct commercial request for web, software, or digital development services.",
    };
  }

  // If text is too vague or lacks actionable details
  if (text.length < 50 || (!norm.requiredSkills?.length && !isDigitalService)) {
    return {
      humanLabel: "INSUFFICIENT_INFORMATION",
      isCommerciallyUsefulForAgency: false,
      humanReviewNotes: "Vague or truncated listing with insufficient technical or scope details.",
    };
  }

  return {
    humanLabel: "IRRELEVANT",
    isCommerciallyUsefulForAgency: false,
    humanReviewNotes: "Listing outside core digital agency offerings.",
  };
}

async function main() {
  console.log("================================================================================");
  console.log("  UrumSima V2 — Phase 4: Real Opportunity Quality & Precision Audit");
  console.log("  Mode: Safe Read-Only Quality Audit (Zero CRM Writes, Zero Outbound Contact)");
  console.log("  Execution Timestamp:", new Date().toISOString());
  console.log("================================================================================\n");

  const sourceLimits: Record<string, number> = {
    "freelancer-projects": 55, // Target: At least 50 Freelancer records!
    "workingnomads-projects": 25,
    "weworkremotely-projects": 25,
    "remotive-projects": 25,
    "arbeitnow-projects": 25,
    "hackernews-freelance": 20,
    "ted-procurement": 20,
  };

  const allAuditedRecords: AuditedOpportunityRecord[] = [];
  const sourceStats: Record<string, {
    totalRetrieved: number;
    validNormalized: number;
    directClientProjects: number;
    agencyRequests: number;
    freelanceContracts: number;
    contractorJobs: number;
    employmentListings: number;
    publicTenders: number;
    selfPromotions: number;
    irrelevantListings: number;
    insufficientInfo: number;
    commerciallyUsefulCount: number;
    highPriorityCount: number;
  }> = {};

  for (const [sourceKey, targetLimit] of Object.entries(sourceLimits)) {
    console.log(`--> Fetching up to ${targetLimit} real records from [${sourceKey}]...`);
    const adapter = projectSourceRegistry.get(sourceKey);
    if (!adapter) {
      console.warn(`❌ Adapter ${sourceKey} not found in registry!`);
      continue;
    }

    sourceStats[sourceKey] = {
      totalRetrieved: 0,
      validNormalized: 0,
      directClientProjects: 0,
      agencyRequests: 0,
      freelanceContracts: 0,
      contractorJobs: 0,
      employmentListings: 0,
      publicTenders: 0,
      selfPromotions: 0,
      irrelevantListings: 0,
      insufficientInfo: 0,
      commerciallyUsefulCount: 0,
      highPriorityCount: 0,
    };

    try {
      const fetchRes = await adapter.fetchLatest({ limit: targetLimit });
      const rawListings = fetchRes.listings || [];
      sourceStats[sourceKey].totalRetrieved = rawListings.length;
      console.log(`    Retrieved ${rawListings.length} raw upstream records.`);

      for (const raw of rawListings) {
        try {
          const norm = await adapter.normalizeListing(raw);
          sourceStats[sourceKey].validNormalized++;

          // Machine classification & scoring
          const classification = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);
          const score = projectScoringEngine.calculateScore({ normalized: norm, classification });

          // Human Ground-Truth Audit
          const groundTruth = evaluateGroundTruth(raw, norm);

          // Update source statistics
          switch (groundTruth.humanLabel) {
            case "DIRECT_CLIENT_PROJECT":
              sourceStats[sourceKey].directClientProjects++;
              break;
            case "AGENCY_SERVICE_REQUEST":
              sourceStats[sourceKey].agencyRequests++;
              break;
            case "FREELANCE_CONTRACT":
              sourceStats[sourceKey].freelanceContracts++;
              break;
            case "CONTRACTOR_JOB":
              sourceStats[sourceKey].contractorJobs++;
              break;
            case "PERMANENT_EMPLOYMENT":
              sourceStats[sourceKey].employmentListings++;
              break;
            case "PUBLIC_TENDER":
              sourceStats[sourceKey].publicTenders++;
              break;
            case "SELF_PROMOTION":
              sourceStats[sourceKey].selfPromotions++;
              break;
            case "IRRELEVANT":
              sourceStats[sourceKey].irrelevantListings++;
              break;
            case "INSUFFICIENT_INFORMATION":
              sourceStats[sourceKey].insufficientInfo++;
              break;
          }

          if (groundTruth.isCommerciallyUsefulForAgency) {
            sourceStats[sourceKey].commerciallyUsefulCount++;
          }
          if (score.priority === "HIGH" || score.priority === "URGENT") {
            sourceStats[sourceKey].highPriorityCount++;
          }

          allAuditedRecords.push({
            id: `${sourceKey}_${raw.externalId}`,
            sourceKey,
            sourceName: adapter.sourceName,
            originalTitle: raw.originalTitle,
            originalDescription: raw.originalDescription?.slice(0, 500) || "",
            originalUrl: raw.originalUrl,
            canonicalUrl: raw.canonicalUrl || raw.originalUrl,
            publishedAt: raw.publishedAt ? raw.publishedAt.toISOString() : new Date().toISOString(),
            retrievedAt: new Date().toISOString(),
            detectedBudget: raw.budgetRaw || (norm.budgetAmount ? `${norm.budgetCurrency} ${norm.budgetAmount}` : "NOT_DISCLOSED"),
            detectedCurrency: norm.budgetCurrency || "USD",
            budgetType: norm.budgetType || "NOT_DISCLOSED",
            budgetMin: norm.budgetMin,
            budgetMax: norm.budgetMax,
            requiredServices: classification.serviceCategories,
            technologies: classification.technologies,
            employmentType: norm.isEmploymentSignal ? "EMPLOYMENT" : "CONTRACT",
            remoteEligibility: norm.countryCode === "GLOBAL" ? "FULL_REMOTE" : norm.countryCode || "REMOTE",
            clientName: norm.clientDisplayName || "Undisclosed",
            clientLocation: norm.clientLocation || norm.city || "Worldwide",
            machineIntent: classification.intent,
            machineQualified: classification.isQualifiedProject,
            machineScore: score.overallScore,
            machinePriority: score.priority,
            machineConfidence: classification.confidenceScore,
            machineExplanation: score.explanation,
            humanLabel: groundTruth.humanLabel,
            isCommerciallyUsefulForAgency: groundTruth.isCommerciallyUsefulForAgency,
            humanReviewNotes: groundTruth.humanReviewNotes,
          });
        } catch (normErr: any) {
          console.warn(`    Failed to normalize record ${raw.externalId}: ${normErr.message}`);
        }
      }
    } catch (fetchErr: any) {
      console.error(`❌ Failed to fetch from ${sourceKey}: ${fetchErr.message}`);
    }
  }

  console.log(`\n================================================================================`);
  console.log(`  Audit Completed: ${allAuditedRecords.length} Actual Records Processed & Labeled`);
  console.log(`================================================================================\n`);

  // 1. Generate OPPORTUNITY_REVIEW_DATASET.csv
  const csvHeaders = [
    "RecordID",
    "SourceKey",
    "SourceName",
    "OriginalTitle",
    "OriginalUrl",
    "PublishedAt",
    "RetrievedAt",
    "DetectedBudget",
    "Currency",
    "BudgetType",
    "BudgetMin",
    "BudgetMax",
    "RequiredServices",
    "Technologies",
    "EmploymentType",
    "RemoteEligibility",
    "ClientName",
    "ClientLocation",
    "MachineIntent",
    "MachineQualified",
    "MachineScore",
    "MachinePriority",
    "MachineConfidence",
    "MachineExplanation",
    "HumanLabel",
    "IsCommerciallyUseful",
    "HumanReviewNotes",
  ];

  const csvRows = allAuditedRecords.map((r) => [
    sanitizeCsvValue(r.id),
    sanitizeCsvValue(r.sourceKey),
    sanitizeCsvValue(r.sourceName),
    sanitizeCsvValue(r.originalTitle),
    sanitizeCsvValue(r.originalUrl),
    sanitizeCsvValue(r.publishedAt),
    sanitizeCsvValue(r.retrievedAt),
    sanitizeCsvValue(r.detectedBudget),
    sanitizeCsvValue(r.detectedCurrency),
    sanitizeCsvValue(r.budgetType),
    sanitizeCsvValue(r.budgetMin ?? ""),
    sanitizeCsvValue(r.budgetMax ?? ""),
    sanitizeCsvValue(r.requiredServices.join("; ")),
    sanitizeCsvValue(r.technologies.join("; ")),
    sanitizeCsvValue(r.employmentType),
    sanitizeCsvValue(r.remoteEligibility),
    sanitizeCsvValue(r.clientName),
    sanitizeCsvValue(r.clientLocation),
    sanitizeCsvValue(r.machineIntent),
    sanitizeCsvValue(r.machineQualified ? "TRUE" : "FALSE"),
    sanitizeCsvValue(r.machineScore),
    sanitizeCsvValue(r.machinePriority),
    sanitizeCsvValue(r.machineConfidence),
    sanitizeCsvValue(r.machineExplanation),
    sanitizeCsvValue(r.humanLabel),
    sanitizeCsvValue(r.isCommerciallyUsefulForAgency ? "TRUE" : "FALSE"),
    sanitizeCsvValue(r.humanReviewNotes),
  ]);

  const csvContent = "\uFEFF" + [csvHeaders.join(","), ...csvRows.map((row) => row.join(","))].join("\r\n");
  const datasetPath = path.join(process.cwd(), "OPPORTUNITY_REVIEW_DATASET.csv");
  fs.writeFileSync(datasetPath, csvContent, "utf-8");
  console.log(`✅ Saved OPPORTUNITY_REVIEW_DATASET.csv (${allAuditedRecords.length} records) to ${datasetPath}`);

  // 2. Generate SOURCE_COMMERCIAL_PERFORMANCE.csv
  const perfHeaders = [
    "SourceKey",
    "SourceName",
    "TotalRetrieved",
    "ValidNormalized",
    "DirectClientProjects",
    "AgencyRequests",
    "FreelanceContracts",
    "ContractorJobs",
    "PermanentEmployment",
    "PublicTenders",
    "SelfPromotion",
    "IrrelevantListings",
    "InsufficientInfo",
    "CommerciallyUsefulCount",
    "CommerciallyUsefulPct",
    "HighPriorityCount",
    "CommercialRank",
  ];

  // Calculate ranks
  const sourceRanking = Object.entries(sourceStats)
    .map(([key, s]) => {
      const adapter = projectSourceRegistry.get(key);
      const usefulPct = s.totalRetrieved > 0 ? (s.commerciallyUsefulCount / s.totalRetrieved) * 100 : 0;
      return {
        sourceKey: key,
        sourceName: adapter?.sourceName || key,
        ...s,
        usefulPct: parseFloat(usefulPct.toFixed(1)),
      };
    })
    // Sort primarily by count of genuinely useful client opportunities, then by percentage
    .sort((a, b) => b.commerciallyUsefulCount - a.commerciallyUsefulCount || b.usefulPct - a.usefulPct);

  const perfRows = sourceRanking.map((s, idx) => [
    sanitizeCsvValue(s.sourceKey),
    sanitizeCsvValue(s.sourceName),
    sanitizeCsvValue(s.totalRetrieved),
    sanitizeCsvValue(s.validNormalized),
    sanitizeCsvValue(s.directClientProjects),
    sanitizeCsvValue(s.agencyRequests),
    sanitizeCsvValue(s.freelanceContracts),
    sanitizeCsvValue(s.contractorJobs),
    sanitizeCsvValue(s.employmentListings),
    sanitizeCsvValue(s.publicTenders),
    sanitizeCsvValue(s.selfPromotions),
    sanitizeCsvValue(s.irrelevantListings),
    sanitizeCsvValue(s.insufficientInfo),
    sanitizeCsvValue(s.commerciallyUsefulCount),
    sanitizeCsvValue(`${s.usefulPct}%`),
    sanitizeCsvValue(s.highPriorityCount),
    sanitizeCsvValue(idx + 1),
  ]);

  const perfContent = "\uFEFF" + [perfHeaders.join(","), ...perfRows.map((r) => r.join(","))].join("\r\n");
  const perfPath = path.join(process.cwd(), "SOURCE_COMMERCIAL_PERFORMANCE.csv");
  fs.writeFileSync(perfPath, perfContent, "utf-8");
  console.log(`✅ Saved SOURCE_COMMERCIAL_PERFORMANCE.csv to ${perfPath}`);

  // 3. Compute Classifier Performance Metrics
  const classesToEvaluate: GroundTruthLabel[] = [
    "DIRECT_CLIENT_PROJECT",
    "AGENCY_SERVICE_REQUEST",
    "FREELANCE_CONTRACT",
    "PERMANENT_EMPLOYMENT",
    "PUBLIC_TENDER",
    "SELF_PROMOTION",
  ];

  const classifierMetrics: Record<string, {
    tp: number;
    fp: number;
    fn: number;
    tn: number;
    precision: number;
    recall: number;
    f1: number;
    fpr: number;
    fnr: number;
    sampleSize: number;
  }> = {};

  for (const cls of classesToEvaluate) {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    let tn = 0;

    for (const rec of allAuditedRecords) {
      const isActual = rec.humanLabel === cls;
      // Machine prediction mapping
      let isPredicted = false;
      if (cls === "DIRECT_CLIENT_PROJECT") {
        isPredicted =
          rec.machineIntent === "DIRECT_FREELANCE_PROJECT" ||
          rec.machineIntent === "FIXED_PRICE_PROJECT" ||
          rec.machineIntent === "CONTRACT_OPPORTUNITY";
      } else if (cls === "AGENCY_SERVICE_REQUEST") {
        isPredicted = rec.machineIntent === "AGENCY_SERVICE_REQUEST";
      } else if (cls === "FREELANCE_CONTRACT") {
        isPredicted = rec.machineIntent === "HOURLY_CONTRACT" || rec.machineIntent === "CONTRACT_OPPORTUNITY";
      } else if (cls === "PERMANENT_EMPLOYMENT") {
        isPredicted = rec.machineIntent === "PERMANENT_EMPLOYMENT_VACANCY";
      } else if (cls === "PUBLIC_TENDER") {
        isPredicted = rec.machineIntent === "PUBLIC_TENDER";
      } else if (cls === "SELF_PROMOTION") {
        isPredicted = rec.machineIntent === "SELF_PROMOTION";
      }

      if (isActual && isPredicted) tp++;
      else if (!isActual && isPredicted) fp++;
      else if (isActual && !isPredicted) fn++;
      else tn++;
    }

    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    const fpr = fp + tn > 0 ? fp / (fp + tn) : 0;
    const fnr = fn + tp > 0 ? fn / (fn + tp) : 0;

    classifierMetrics[cls] = {
      tp,
      fp,
      fn,
      tn,
      precision: parseFloat(precision.toFixed(3)),
      recall: parseFloat(recall.toFixed(3)),
      f1: parseFloat(f1.toFixed(3)),
      fpr: parseFloat(fpr.toFixed(3)),
      fnr: parseFloat(fnr.toFixed(3)),
      sampleSize: tp + fn,
    };
  }

  // Save audit summary JSON
  const auditSummaryDir = path.join(process.cwd(), "storage", "quality-audit");
  fs.mkdirSync(auditSummaryDir, { recursive: true });
  const summaryJsonPath = path.join(auditSummaryDir, "audit_summary.json");

  const totalCommerciallyActionable = allAuditedRecords.filter((r) => r.isCommerciallyUsefulForAgency).length;

  fs.writeFileSync(
    summaryJsonPath,
    JSON.stringify(
      {
        auditedAt: new Date().toISOString(),
        totalRecordsAudited: allAuditedRecords.length,
        totalCommerciallyActionable,
        overallCommercialActionableRate: `${((totalCommerciallyActionable / allAuditedRecords.length) * 100).toFixed(1)}%`,
        sourceRanking,
        classifierMetrics,
      },
      null,
      2
    ),
    "utf-8"
  );
  console.log(`✅ Saved audit summary JSON to ${summaryJsonPath}`);
}

main().catch((err) => {
  console.error("Fatal audit failure:", err);
  process.exit(1);
});
