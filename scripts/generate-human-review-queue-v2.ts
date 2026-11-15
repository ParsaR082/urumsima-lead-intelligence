import fs from 'fs';
import path from 'path';
import { parseCsv, sanitizeCsvValue } from './forensic-recalculation';
import { projectIntelligenceClassifier } from '../src/modules/project-discovery/classification/classifier';
import { RawDiscoveredListing, NormalizedProjectListing } from '../src/modules/project-discovery/domain/types';

interface InternalAuditRecord {
  RecordID: string;
  SourceKey: string;
  SourceName: string;
  OriginalTitle: string;
  OriginalUrl: string;
  PublishedAt: string;
  RetrievedAt: string;
  DetectedBudget: string;
  Currency: string;
  BudgetType: string;
  BudgetMin: string;
  BudgetMax: string;
  PrimaryQueueTier: string;
  ApplicableDiagnosticTags: string;
  HeuristicReferenceLabel: string;
  LegacyMachineIntent: string;
  LegacyMachineQualified: string;
  LegacyMachineScore: string;
  FrozenRemediatedIntent: string;
  FrozenRemediatedQualified: boolean;
  FrozenRemediatedRelevance: string;
  FrozenRemediatedClientIntent: string;
  FrozenRemediatedCommercialActionability: string;
  FrozenRemediatedReasoning: string;
  SplitGroup: string;
}

interface ReviewerFacingRecord {
  QueuePriorityTier: number;
  QueueOrder: number;
  RecordID: string;
  SourceKey: string;
  SourceName: string;
  OriginalTitle: string;
  OriginalDescription: string;
  OriginalUrl: string;
  PublishedAt: string;
  RetrievedAt: string;
  DetectedBudget: string;
  Currency: string;
  BudgetType: string;
  BudgetMin: string;
  BudgetMax: string;
  HumanRelevance: string;
  HumanClientIntent: string;
  HumanCommercialActionability: string;
  HumanConfidence: string;
  ReviewerID: string;
  ReviewedAt: string;
  ReviewerNotes: string;
}

function generateQueues() {
  console.log('Generating Audited & Blinded Human Review Queue V2...');

  const canonicalPath = path.resolve('RECONCILED_OPPORTUNITY_DATASET.csv');
  const { rows } = parseCsv(fs.readFileSync(canonicalPath, 'utf8'));

  if (rows.length !== 185) {
    throw new Error(`Expected 185 canonical rows, got ${rows.length}`);
  }

  const seenIds = new Set<string>();
  const internalAuditRecords: InternalAuditRecord[] = [];
  const reviewerFacingRecords: ReviewerFacingRecord[] = [];

  // Group counters
  let countPredictedDirectClient = 0;
  let countPredictedFreelance = 0;
  let countBenchmarkIrrelevant = 0;
  let countBenchmarkInsufficient = 0;
  let countBaselineControls = 0;

  for (const r of rows) {
    if (seenIds.has(r.RecordID)) {
      throw new Error(`Duplicate RecordID detected: ${r.RecordID}`);
    }
    seenIds.add(r.RecordID);

    // Evaluate against frozen remediated classifier (v2.0-remediated)
    const raw: RawDiscoveredListing = {
      sourceKey: r.SourceKey,
      externalId: r.RecordID,
      originalUrl: r.OriginalUrl,
      originalTitle: r.OriginalTitle,
      originalDescription: '',
      budgetRaw: r.DetectedBudget || undefined,
      clientRaw: r.ClientName ? { clientName: r.ClientName, countryCode: r.ClientLocation } : undefined,
    };

    const budgetMin = parseFloat(r.BudgetMin) || undefined;
    const budgetMax = parseFloat(r.BudgetMax) || undefined;
    const budgetAmount = budgetMin || budgetMax || undefined;

    const norm: NormalizedProjectListing = {
      sourceKey: r.SourceKey,
      externalId: r.RecordID,
      originalUrl: r.OriginalUrl,
      originalTitle: r.OriginalTitle,
      originalDescription: '',
      budgetType: (r.BudgetType as any) || 'NOT_DISCLOSED',
      budgetAmount,
      budgetMax,
      budgetCurrency: r.Currency || 'USD',
      isEmploymentSignal: r.EmploymentType === 'PERMANENT' || r.ReferenceLabel === 'PERMANENT_EMPLOYMENT',
      requiredSkills: r.Technologies ? r.Technologies.split(',').map((s) => s.trim()) : [],
      rawMetadata: {},
    };

    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);

    // Identify all applicable diagnostic tags
    const tags: string[] = [];

    // Tag 1: Legacy machine-predicted Direct Client Project (52 records)
    const isLegacyPredictedClientProject =
      r.MachineIntent === 'CONTRACT_OPPORTUNITY' ||
      r.MachineIntent === 'DIRECT_FREELANCE_PROJECT' ||
      r.MachineIntent === 'FIXED_PRICE_PROJECT' ||
      r.MachineIntent === 'DEVELOPER_RECOMMENDATION_REQUEST';
    if (isLegacyPredictedClientProject) {
      tags.push('PREDICTED_DIRECT_CLIENT_PROJECT');
      countPredictedDirectClient++;
    }

    // Tag 2: Legacy machine-predicted Freelance Contract (12 records)
    const isLegacyPredictedFreelance = r.MachineIntent === 'HOURLY_CONTRACT';
    if (isLegacyPredictedFreelance) {
      tags.push('PREDICTED_FREELANCE_CONTRACT');
      countPredictedFreelance++;
    }

    // Tag 3: Reference label Irrelevant (58 records)
    const isBenchmarkIrrelevant = r.ReferenceLabel === 'IRRELEVANT';
    if (isBenchmarkIrrelevant) {
      tags.push('BENCHMARK_IRRELEVANT');
      countBenchmarkIrrelevant++;
    }

    // Tag 4: Reference label Insufficient Information (10 records)
    const isBenchmarkInsufficient = r.ReferenceLabel === 'INSUFFICIENT_INFORMATION';
    if (isBenchmarkInsufficient) {
      tags.push('BENCHMARK_INSUFFICIENT_INFO');
      countBenchmarkInsufficient++;
    }

    // Tag 5: Remediated Commercially Qualified (8 records)
    if (res.isQualifiedProject) {
      tags.push('REMEDIATED_COMMERCIALLY_QUALIFIED');
    }

    // Baseline control tag if none of the above or represents standard baseline
    if (!isLegacyPredictedClientProject && !isLegacyPredictedFreelance && !isBenchmarkIrrelevant && !isBenchmarkInsufficient) {
      tags.push('BASELINE_CONTROL');
      countBaselineControls++;
    }

    // Assign Primary Priority Tier based on diagnostic necessity:
    // Tier 1: Machine-predicted client project (highest commercial risk of false positive)
    // Tier 2: Machine-predicted freelance contract (hourly rate ambiguity)
    // Tier 3: Benchmark Irrelevant not in Tier 1 or 2 (negative ground truth verification)
    // Tier 4: Benchmark Insufficient Info not in Tier 1 or 2 (unclear scope adjudication)
    // Tier 5: Baseline controls (corporate employment vacancies and public tenders)
    let primaryTier = 5;
    let primaryTierName = 'TIER_5_BASELINE_CONTROL';

    if (isLegacyPredictedClientProject) {
      primaryTier = 1;
      primaryTierName = 'TIER_1_PREDICTED_CLIENT_PROJECT';
    } else if (isLegacyPredictedFreelance) {
      primaryTier = 2;
      primaryTierName = 'TIER_2_PREDICTED_FREELANCE_CONTRACT';
    } else if (isBenchmarkIrrelevant) {
      primaryTier = 3;
      primaryTierName = 'TIER_3_BENCHMARK_IRRELEVANT';
    } else if (isBenchmarkInsufficient) {
      primaryTier = 4;
      primaryTierName = 'TIER_4_BENCHMARK_INSUFFICIENT_INFO';
    }

    internalAuditRecords.push({
      RecordID: r.RecordID,
      SourceKey: r.SourceKey,
      SourceName: r.SourceName,
      OriginalTitle: r.OriginalTitle,
      OriginalUrl: r.OriginalUrl,
      PublishedAt: r.PublishedAt,
      RetrievedAt: r.RetrievedAt,
      DetectedBudget: r.DetectedBudget || '',
      Currency: r.Currency || '',
      BudgetType: r.BudgetType || '',
      BudgetMin: r.BudgetMin || '',
      BudgetMax: r.BudgetMax || '',
      PrimaryQueueTier: primaryTierName,
      ApplicableDiagnosticTags: tags.join(';'),
      HeuristicReferenceLabel: r.ReferenceLabel,
      LegacyMachineIntent: r.MachineIntent,
      LegacyMachineQualified: r.MachineQualified,
      LegacyMachineScore: r.MachineScore,
      FrozenRemediatedIntent: res.intent,
      FrozenRemediatedQualified: res.isQualifiedProject,
      FrozenRemediatedRelevance: res.relevance || 'UNKNOWN',
      FrozenRemediatedClientIntent: res.clientIntent || 'UNKNOWN',
      FrozenRemediatedCommercialActionability: res.commercialActionability || 'UNKNOWN',
      FrozenRemediatedReasoning: res.reasoning,
      SplitGroup: r.SplitGroup,
    });

    reviewerFacingRecords.push({
      QueuePriorityTier: primaryTier,
      QueueOrder: 0, // Will be set after sorting
      RecordID: r.RecordID,
      SourceKey: r.SourceKey,
      SourceName: r.SourceName,
      OriginalTitle: r.OriginalTitle,
      OriginalDescription: '', // Conceal internal audit notes; original text is in title/URL
      OriginalUrl: r.OriginalUrl,
      PublishedAt: r.PublishedAt,
      RetrievedAt: r.RetrievedAt,
      DetectedBudget: r.DetectedBudget || '',
      Currency: r.Currency || '',
      BudgetType: r.BudgetType || '',
      BudgetMin: r.BudgetMin || '',
      BudgetMax: r.BudgetMax || '',
      HumanRelevance: '',
      HumanClientIntent: '',
      HumanCommercialActionability: '',
      HumanConfidence: '',
      ReviewerID: '',
      ReviewedAt: '',
      ReviewerNotes: '',
    });
  }

  // Sort reviewer facing records by Tier, then by SourceKey and RecordID for deterministic ordering
  reviewerFacingRecords.sort((a, b) => {
    if (a.QueuePriorityTier !== b.QueuePriorityTier) {
      return a.QueuePriorityTier - b.QueuePriorityTier;
    }
    if (a.SourceKey !== b.SourceKey) {
      return a.SourceKey.localeCompare(b.SourceKey);
    }
    return a.RecordID.localeCompare(b.RecordID);
  });

  // Assign sequential 1-185 QueueOrder
  reviewerFacingRecords.forEach((r, idx) => {
    r.QueueOrder = idx + 1;
  });

  // Sort internal audit records to match exactly
  internalAuditRecords.sort((a, b) => {
    const aOrder = reviewerFacingRecords.find((r) => r.RecordID === a.RecordID)?.QueueOrder || 0;
    const bOrder = reviewerFacingRecords.find((r) => r.RecordID === b.RecordID)?.QueueOrder || 0;
    return aOrder - bOrder;
  });

  // Write HUMAN_REVIEW_INTERNAL_AUDIT.csv
  const internalHeaders = [
    'RecordID',
    'SourceKey',
    'SourceName',
    'OriginalTitle',
    'OriginalUrl',
    'PublishedAt',
    'RetrievedAt',
    'DetectedBudget',
    'Currency',
    'BudgetType',
    'BudgetMin',
    'BudgetMax',
    'PrimaryQueueTier',
    'ApplicableDiagnosticTags',
    'HeuristicReferenceLabel',
    'LegacyMachineIntent',
    'LegacyMachineQualified',
    'LegacyMachineScore',
    'FrozenRemediatedIntent',
    'FrozenRemediatedQualified',
    'FrozenRemediatedRelevance',
    'FrozenRemediatedClientIntent',
    'FrozenRemediatedCommercialActionability',
    'FrozenRemediatedReasoning',
    'SplitGroup',
  ];

  const internalCsvRows = [
    internalHeaders.join(','),
    ...internalAuditRecords.map((r) =>
      [
        sanitizeCsvValue(r.RecordID),
        sanitizeCsvValue(r.SourceKey),
        sanitizeCsvValue(r.SourceName),
        sanitizeCsvValue(r.OriginalTitle),
        sanitizeCsvValue(r.OriginalUrl),
        sanitizeCsvValue(r.PublishedAt),
        sanitizeCsvValue(r.RetrievedAt),
        sanitizeCsvValue(r.DetectedBudget),
        sanitizeCsvValue(r.Currency),
        sanitizeCsvValue(r.BudgetType),
        sanitizeCsvValue(r.BudgetMin),
        sanitizeCsvValue(r.BudgetMax),
        sanitizeCsvValue(r.PrimaryQueueTier),
        sanitizeCsvValue(r.ApplicableDiagnosticTags),
        sanitizeCsvValue(r.HeuristicReferenceLabel),
        sanitizeCsvValue(r.LegacyMachineIntent),
        sanitizeCsvValue(r.LegacyMachineQualified),
        sanitizeCsvValue(r.LegacyMachineScore),
        sanitizeCsvValue(r.FrozenRemediatedIntent),
        sanitizeCsvValue(r.FrozenRemediatedQualified ? 'TRUE' : 'FALSE'),
        sanitizeCsvValue(r.FrozenRemediatedRelevance),
        sanitizeCsvValue(r.FrozenRemediatedClientIntent),
        sanitizeCsvValue(r.FrozenRemediatedCommercialActionability),
        sanitizeCsvValue(r.FrozenRemediatedReasoning),
        sanitizeCsvValue(r.SplitGroup),
      ].join(',')
    ),
  ].join('\n');

  fs.writeFileSync('HUMAN_REVIEW_INTERNAL_AUDIT.csv', '\uFEFF' + internalCsvRows, 'utf8');
  console.log(`✅ Saved HUMAN_REVIEW_INTERNAL_AUDIT.csv (185 records)`);

  // Write HUMAN_REVIEW_QUEUE_V2.csv
  const reviewerHeaders = [
    'QueuePriorityTier',
    'QueueOrder',
    'RecordID',
    'SourceKey',
    'SourceName',
    'OriginalTitle',
    'OriginalDescription',
    'OriginalUrl',
    'PublishedAt',
    'RetrievedAt',
    'DetectedBudget',
    'Currency',
    'BudgetType',
    'BudgetMin',
    'BudgetMax',
    'HumanRelevance',
    'HumanClientIntent',
    'HumanCommercialActionability',
    'HumanConfidence',
    'ReviewerID',
    'ReviewedAt',
    'ReviewerNotes',
  ];

  const reviewerCsvRows = [
    reviewerHeaders.join(','),
    ...reviewerFacingRecords.map((r) =>
      [
        r.QueuePriorityTier,
        r.QueueOrder,
        sanitizeCsvValue(r.RecordID),
        sanitizeCsvValue(r.SourceKey),
        sanitizeCsvValue(r.SourceName),
        sanitizeCsvValue(r.OriginalTitle),
        sanitizeCsvValue(r.OriginalDescription),
        sanitizeCsvValue(r.OriginalUrl),
        sanitizeCsvValue(r.PublishedAt),
        sanitizeCsvValue(r.RetrievedAt),
        sanitizeCsvValue(r.DetectedBudget),
        sanitizeCsvValue(r.Currency),
        sanitizeCsvValue(r.BudgetType),
        sanitizeCsvValue(r.BudgetMin),
        sanitizeCsvValue(r.BudgetMax),
        r.HumanRelevance,
        r.HumanClientIntent,
        r.HumanCommercialActionability,
        r.HumanConfidence,
        r.ReviewerID,
        r.ReviewedAt,
        r.ReviewerNotes,
      ].join(',')
    ),
  ].join('\n');

  fs.writeFileSync('HUMAN_REVIEW_QUEUE_V2.csv', '\uFEFF' + reviewerCsvRows, 'utf8');
  console.log(`✅ Saved HUMAN_REVIEW_QUEUE_V2.csv (185 records)`);

  console.log('\n--- DIAGNOSTIC TAG COVERAGE SUMMARY ---');
  console.log(`1. All 52 Machine-Predicted Direct Client Projects: ${countPredictedDirectClient}`);
  console.log(`2. All 58 Reference-Labeled Irrelevant Records: ${countBenchmarkIrrelevant}`);
  console.log(`3. All 10 Reference-Labeled Insufficient Information Records: ${countBenchmarkInsufficient}`);
  console.log(`4. All 12 Machine-Predicted Freelance Contracts: ${countPredictedFreelance}`);
  console.log(`5. Baseline Controls: ${countBaselineControls}`);
  console.log(`Total Conserved Canonical Records: ${reviewerFacingRecords.length}`);
}

generateQueues();
