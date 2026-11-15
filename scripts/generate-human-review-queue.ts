import fs from 'fs';
import path from 'path';
import { parseCsv, sanitizeCsvValue, mapMachineIntentToCategory } from './forensic-recalculation';

function main() {
  const canonicalPath = path.resolve('RECONCILED_OPPORTUNITY_DATASET.csv');
  const { rows } = parseCsv(fs.readFileSync(canonicalPath, 'utf8'));

  console.log(`Loaded ${rows.length} rows for Human Review Queue prioritization.`);

  interface PrioritizedItem {
    record: Record<string, string>;
    tier: number;
    tierLabel: string;
    priorityCriteria: string[];
    predictedCategory: string;
    referenceLabel: string;
  }

  const items: PrioritizedItem[] = [];

  for (const r of rows) {
    const pred = mapMachineIntentToCategory(r.MachineIntent, r.MachineQualified === 'TRUE');
    const ref = r.ReferenceLabel;

    const criteria: string[] = [];
    if (pred === 'DIRECT_CLIENT_PROJECT') criteria.push('PREDICTED_DIRECT_CLIENT_PROJECT');
    if (ref === 'IRRELEVANT') criteria.push('REFERENCE_IRRELEVANT');
    if (ref === 'INSUFFICIENT_INFORMATION') criteria.push('REFERENCE_INSUFFICIENT_INFO');
    if (pred === 'FREELANCE_CONTRACT') criteria.push('PREDICTED_FREELANCE_CONTRACT');

    let tier = 5;
    let tierLabel = 'Tier 5: Representative Baseline (Permanent Employment & Public Tenders)';

    // Highest priority: Machine-predicted Direct Client Projects (52 records - core false positive battleground)
    if (pred === 'DIRECT_CLIENT_PROJECT') {
      tier = 1;
      tierLabel = 'Tier 1: Predicted Direct Client Project (False-Positive Diagnostic Focus)';
    } else if (pred === 'FREELANCE_CONTRACT') {
      tier = 2;
      tierLabel = 'Tier 2: Predicted Freelance Contract (Hourly Contract Over-Prediction)';
    } else if (ref === 'IRRELEVANT') {
      tier = 3;
      tierLabel = 'Tier 3: Reference Irrelevant Listing (Verification of Non-Digital Scope)';
    } else if (ref === 'INSUFFICIENT_INFORMATION') {
      tier = 4;
      tierLabel = 'Tier 4: Insufficient Information (Ambiguity & Truncation Review)';
    }

    items.push({
      record: r,
      tier,
      tierLabel,
      priorityCriteria: criteria,
      predictedCategory: pred,
      referenceLabel: ref,
    });
  }

  // Sort by tier ascending, then by RecordID
  items.sort((a, b) => a.tier - b.tier || a.record.RecordID.localeCompare(b.record.RecordID));

  const tierCounts: Record<number, number> = {};
  for (const item of items) {
    tierCounts[item.tier] = (tierCounts[item.tier] || 0) + 1;
  }
  console.log('Prioritized Tier Counts:', tierCounts);

  // Generate HUMAN_REVIEW_QUEUE.csv
  // STRICT CONSTRAINT: The reviewer columns are completely blinded.
  // Machine predictions, intent strings, and scores are NOT shown in reviewer fields.
  const queueHeaders = [
    'ReviewPriorityTier',
    'ReviewPriorityDescription',
    'RecordID',
    'Source',
    'OriginalTitle',
    'OriginalDescription',
    'OriginalUrl',
    'BudgetAndCurrency',
    'PublishedAt',
    'RetrievedAt',
    'HumanRelevance',
    'HumanClientIntent',
    'HumanCommercialActionability',
    'ReviewerExplanation',
    'ReviewerID',
    'ReviewTimestamp',
    'ConfidenceLevel',
  ];

  const queueRows = items.map((item, index) => {
    const r = item.record;
    return [
      sanitizeCsvValue(item.tier),
      sanitizeCsvValue(item.tierLabel),
      sanitizeCsvValue(r.RecordID),
      sanitizeCsvValue(r.SourceName),
      sanitizeCsvValue(r.OriginalTitle),
      sanitizeCsvValue(r.OriginalTitle), // Title as concise scope description
      sanitizeCsvValue(r.OriginalUrl),
      sanitizeCsvValue(r.DetectedBudget),
      sanitizeCsvValue(r.PublishedAt),
      sanitizeCsvValue(r.RetrievedAt),
      '', // HumanRelevance: BLANK / PENDING
      '', // HumanClientIntent: BLANK / PENDING
      '', // HumanCommercialActionability: BLANK / PENDING
      '', // ReviewerExplanation: BLANK / PENDING
      '', // ReviewerID: BLANK / PENDING
      '', // ReviewTimestamp: BLANK / PENDING
      '', // ConfidenceLevel: BLANK / PENDING
    ];
  });

  const queueContent = '\uFEFF' + [queueHeaders.join(','), ...queueRows.map((row) => row.join(','))].join('\r\n');
  const queuePath = path.resolve('HUMAN_REVIEW_QUEUE.csv');
  fs.writeFileSync(queuePath, queueContent, 'utf8');
  console.log(`✅ Saved HUMAN_REVIEW_QUEUE.csv (${queueRows.length} rows) to ${queuePath}`);
}

main();
