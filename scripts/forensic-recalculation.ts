import fs from 'fs';
import path from 'path';

// RFC 4180 CSV parser
export function parseCsv(text: string): { headers: string[]; rows: Record<string, string>[] } {
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1);
  }

  const lines: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (char === '\r') {
        if (nextChar === '\n') i++;
        currentRow.push(currentField);
        lines.push(currentRow);
        currentRow = [];
        currentField = '';
      } else if (char === '\n') {
        currentRow.push(currentField);
        lines.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField || currentRow.length > 0) {
    currentRow.push(currentField);
    lines.push(currentRow);
  }

  const headers = lines[0].map((h) => h.trim());
  const rows: Record<string, string>[] = [];

  for (let r = 1; r < lines.length; r++) {
    const line = lines[r];
    if (line.length === 1 && line[0].trim() === '') continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = line[c] !== undefined ? line[c].trim() : '';
    }
    rows.push(obj);
  }

  return { headers, rows };
}

export function sanitizeCsvValue(val: any): string {
  if (val === null || val === undefined) return '';
  let str = String(val).trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
  }
  return str;
}

export function calculateWilsonInterval(successes: number, total: number): { lower: number; upper: number } {
  if (total === 0) return { lower: 0, upper: 0 };
  const z = 1.96; // 95% confidence
  const p = successes / total;
  const denominator = 1 + (z * z) / total;
  const center = (p + (z * z) / (2 * total)) / denominator;
  const margin = (z * Math.sqrt((p * (1 - p)) / total + (z * z) / (4 * total * total))) / denominator;
  return {
    lower: Math.max(0, parseFloat((center - margin).toFixed(4))),
    upper: Math.min(1, parseFloat((center + margin).toFixed(4))),
  };
}

export const CANONICAL_CATEGORIES = [
  'DIRECT_CLIENT_PROJECT',
  'AGENCY_SERVICE_REQUEST',
  'FREELANCE_CONTRACT',
  'CONTRACTOR_JOB',
  'PERMANENT_EMPLOYMENT',
  'PUBLIC_TENDER',
  'SELF_PROMOTION',
  'GENERAL_DISCUSSION',
  'IRRELEVANT',
  'INSUFFICIENT_INFORMATION',
] as const;

export type CanonicalCategory = typeof CANONICAL_CATEGORIES[number];

export function mapMachineIntentToCategory(intent: string, isQualified: boolean): CanonicalCategory {
  if (intent === 'PUBLIC_TENDER') return 'PUBLIC_TENDER';
  if (intent === 'PERMANENT_EMPLOYMENT_VACANCY') return 'PERMANENT_EMPLOYMENT';
  if (intent === 'AGENCY_SERVICE_REQUEST') return 'AGENCY_SERVICE_REQUEST';
  if (intent === 'SELF_PROMOTION') return 'SELF_PROMOTION';
  if (intent === 'GENERAL_DISCUSSION') return 'GENERAL_DISCUSSION';
  if (intent === 'IRRELEVANT_TASK') return 'IRRELEVANT';
  if (intent === 'INSUFFICIENT_INFORMATION') return 'INSUFFICIENT_INFORMATION';
  if (intent === 'HOURLY_CONTRACT') return 'FREELANCE_CONTRACT';
  if (intent === 'DIRECT_FREELANCE_PROJECT' || intent === 'FIXED_PRICE_PROJECT') return 'DIRECT_CLIENT_PROJECT';
  if (intent === 'CONTRACT_OPPORTUNITY') return 'DIRECT_CLIENT_PROJECT';
  return isQualified ? 'DIRECT_CLIENT_PROJECT' : 'IRRELEVANT';
}

export interface CategoryMetrics {
  category: CanonicalCategory;
  actualSupport: number;
  predictedSupport: number;
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  precision: number;
  precisionCI95: { lower: number; upper: number };
  recall: number;
  f1: number;
  fpr: number;
  fnr: number;
}

export interface EvaluationResult {
  subsetName: string;
  totalRecords: number;
  categoryMetrics: Record<CanonicalCategory, CategoryMetrics>;
  confusionMatrix: Record<CanonicalCategory, Record<CanonicalCategory, number>>;
  macroF1: number;
  weightedF1: number;
  commercialOpportunityPrecision: number;
  commercialOpportunityPrecisionCI95: { lower: number; upper: number };
  totalClassifiedAsCommercial: number;
  trulyActionableCount: number;
}

export function evaluateDataset(rows: Record<string, string>[], subsetName: string): EvaluationResult {
  const confusionMatrix: Record<CanonicalCategory, Record<CanonicalCategory, number>> = {} as any;
  for (const a of CANONICAL_CATEGORIES) {
    confusionMatrix[a] = {} as any;
    for (const p of CANONICAL_CATEGORIES) {
      confusionMatrix[a][p] = 0;
    }
  }

  for (const r of rows) {
    const actual = r.ReferenceLabel as CanonicalCategory;
    const predicted = mapMachineIntentToCategory(r.MachineIntent, r.MachineQualified === 'TRUE');
    if (!CANONICAL_CATEGORIES.includes(actual)) {
      throw new Error(`Invalid actual category: ${actual} in record ${r.RecordID}`);
    }
    confusionMatrix[actual][predicted]++;
  }

  let macroF1Sum = 0;
  let activeCategoryCount = 0;
  let weightedF1Sum = 0;

  const categoryMetrics: Record<CanonicalCategory, CategoryMetrics> = {} as any;

  for (const cat of CANONICAL_CATEGORIES) {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    let tn = 0;

    for (const r of rows) {
      const isActual = r.ReferenceLabel === cat;
      const isPred = mapMachineIntentToCategory(r.MachineIntent, r.MachineQualified === 'TRUE') === cat;

      if (isActual && isPred) tp++;
      else if (!isActual && isPred) fp++;
      else if (isActual && !isPred) fn++;
      else tn++;
    }

    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    const fpr = fp + tn > 0 ? fp / (fp + tn) : 0;
    const fnr = tp + fn > 0 ? fn / (tp + fn) : 0;

    const actualSupport = tp + fn;
    const predictedSupport = tp + fp;

    if (actualSupport > 0) {
      macroF1Sum += f1;
      activeCategoryCount++;
      weightedF1Sum += f1 * actualSupport;
    }

    const precisionCI = calculateWilsonInterval(tp, predictedSupport);

    categoryMetrics[cat] = {
      category: cat,
      actualSupport,
      predictedSupport,
      tp,
      fp,
      fn,
      tn,
      precision: parseFloat(precision.toFixed(4)),
      precisionCI95: precisionCI,
      recall: parseFloat(recall.toFixed(4)),
      f1: parseFloat(f1.toFixed(4)),
      fpr: parseFloat(fpr.toFixed(4)),
      fnr: parseFloat(fnr.toFixed(4)),
    };
  }

  const macroF1 = activeCategoryCount > 0 ? parseFloat((macroF1Sum / activeCategoryCount).toFixed(4)) : 0;
  const weightedF1 = rows.length > 0 ? parseFloat((weightedF1Sum / rows.length).toFixed(4)) : 0;

  const classifiedAsCommercial = rows.filter((r) => r.MachineQualified === 'TRUE');
  const trulyActionable = classifiedAsCommercial.filter((r) => r.IsTrulyActionable === 'TRUE');
  const commercialPrecision = classifiedAsCommercial.length > 0 ? parseFloat((trulyActionable.length / classifiedAsCommercial.length).toFixed(4)) : 0;
  const commCI = calculateWilsonInterval(trulyActionable.length, classifiedAsCommercial.length);

  return {
    subsetName,
    totalRecords: rows.length,
    categoryMetrics,
    confusionMatrix,
    macroF1,
    weightedF1,
    commercialOpportunityPrecision: commercialPrecision,
    commercialOpportunityPrecisionCI95: commCI,
    totalClassifiedAsCommercial: classifiedAsCommercial.length,
    trulyActionableCount: trulyActionable.length,
  };
}

function runForensicPipeline() {
  console.log('Starting Forensic Recalculation & Validation Pipeline...');

  // 1. Read Canonical Dataset
  const canonicalCsvPath = path.resolve('RECONCILED_OPPORTUNITY_DATASET.csv');
  const { headers: originalHeaders, rows } = parseCsv(fs.readFileSync(canonicalCsvPath, 'utf8'));

  console.log(`Loaded Canonical Dataset: ${rows.length} rows, ${originalHeaders.length} columns.`);
  if (rows.length !== 185) {
    throw new Error(`Integrity Violation: Expected 185 rows, got ${rows.length}`);
  }

  // 2. Validate Source Distribution
  const sourceCounts: Record<string, number> = {};
  for (const r of rows) {
    sourceCounts[r.SourceKey] = (sourceCounts[r.SourceKey] || 0) + 1;
  }
  console.log('Source Distribution:', sourceCounts);

  // 3. Validate Reference Label Distribution
  const refLabelCounts: Record<string, number> = {};
  for (const r of rows) {
    refLabelCounts[r.ReferenceLabel] = (refLabelCounts[r.ReferenceLabel] || 0) + 1;
  }
  console.log('Reference Label Distribution:', refLabelCounts);

  // 4. Perform Complete Evaluation
  const devRows = rows.filter((r) => r.SplitGroup === 'DEVELOPMENT');
  const evalRows = rows.filter((r) => r.SplitGroup === 'EVALUATION');

  const fullEval = evaluateDataset(rows, 'FULL_DATASET');
  const devEval = evaluateDataset(devRows, 'DEVELOPMENT_SAMPLE');
  const evalEval = evaluateDataset(evalRows, 'HELD_OUT_EVALUATION_SAMPLE');

  // 5. Generate METRIC_RECALCULATION.json
  const metricRecalculation = {
    metadata: {
      canonicalDataset: 'RECONCILED_OPPORTUNITY_DATASET.csv',
      datasetVersion: '1.0.0-reconciled-20261115',
      provenanceSnapshotTimestamp: '2026-11-15T07:19:06.938Z',
      auditExecutionTimestamp: new Date().toISOString(),
      totalRecords: rows.length,
      split: {
        developmentSampleCount: devRows.length,
        developmentPercentage: parseFloat(((devRows.length / rows.length) * 100).toFixed(2)),
        evaluationSampleCount: evalRows.length,
        evaluationPercentage: parseFloat(((evalRows.length / rows.length) * 100).toFixed(2)),
      },
      verifiedSourceDistribution: sourceCounts,
      verifiedReferenceLabelDistribution: refLabelCounts,
    },
    fullDataset: fullEval,
    developmentSample: devEval,
    heldOutEvaluationSample: evalEval,
  };

  const metricJsonPath = path.resolve('METRIC_RECALCULATION.json');
  fs.writeFileSync(metricJsonPath, JSON.stringify(metricRecalculation, null, 2), 'utf8');
  console.log(`✅ Saved METRIC_RECALCULATION.json to ${metricJsonPath}`);

  // 6. Generate CANONICAL_DATASET_VALIDATION.csv
  const valHeaders = [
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
    'HeuristicReferenceLabel',
    'CommercialQualification',
    'CommercialRelevance',
    'AgencyEligibility',
    'GeographicEligibility',
    'BudgetFeasibility',
    'RemoteEligibilityVerified',
    'IsTrulyActionable',
    'SplitGroup',
    'ProvenanceStatus',
    'HumanReviewStatus',
  ];

  const valRows = rows.map((r) => [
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
    sanitizeCsvValue(r.ReferenceLabel), // HeuristicReferenceLabel
    sanitizeCsvValue(r.CommercialQualification),
    sanitizeCsvValue(r.CommercialRelevance),
    sanitizeCsvValue(r.AgencyEligibility),
    sanitizeCsvValue(r.GeographicEligibility),
    sanitizeCsvValue(r.BudgetFeasibility),
    sanitizeCsvValue(r.RemoteEligibilityVerified),
    sanitizeCsvValue(r.IsTrulyActionable),
    sanitizeCsvValue(r.SplitGroup),
    sanitizeCsvValue('HISTORICAL_LIVE_SNAPSHOT_2026_11_15'),
    sanitizeCsvValue('PENDING_INDEPENDENT_HUMAN_REVIEW'),
  ]);

  const valCsvContent = '\uFEFF' + [valHeaders.join(','), ...valRows.map((row) => row.join(','))].join('\r\n');
  const valCsvPath = path.resolve('CANONICAL_DATASET_VALIDATION.csv');
  fs.writeFileSync(valCsvPath, valCsvContent, 'utf8');
  console.log(`✅ Saved CANONICAL_DATASET_VALIDATION.csv (${valRows.length} records) to ${valCsvPath}`);

  // 7. Generate VERIFIED_OPPORTUNITY_SNAPSHOT.csv
  // Side-by-side comparison of the 5 Freelancer opportunities
  const target5 = [
    {
      id: 'freelancer-projects_40818850',
      title: 'Build PalmStudio’s High-Impact Agency Website',
      rawUrl: 'https://www.freelancer.com/projects/website-design/Build-PalmStudio-High-Impact-Agency',
      rawBudget: '$ 15 - 25 (per hour)',
      rawCurrency: 'USD',
      rawBudgetType: 'HOURLY',
      rawMin: '15',
      rawMax: '25',
      phase4Display: '$15 - $25 / hr (HOURLY)',
      phase41Display: '$15 - $25 / hr (HOURLY)',
      phase42ErronousDisplay: '$250 - $750 USD',
      discrepancyNote: 'Phase 4.2 table erroneously converted hourly rate ($15-25/hr) into a fictitious fixed budget ($250-$750 USD). Raw record is HOURLY.',
      liveStatus: 'HISTORICAL_SNAPSHOT_OPEN (2026-11-15T07:18:55Z); CURRENT_STATUS_UNVERIFIED_WITHOUT_NETWORK_CALL',
    },
    {
      id: 'freelancer-projects_40818836',
      title: 'Modernes Bestatter-Logo & Webseite',
      rawUrl: 'https://www.freelancer.com/projects/logo-design/Modernes-Bestatter-Logo-Webseite',
      rawBudget: '€ 250 - 750 (fixed price)',
      rawCurrency: 'EUR',
      rawBudgetType: 'RANGE',
      rawMin: '250',
      rawMax: '750',
      phase4Display: '€250 - €750 EUR',
      phase41Display: '€250 - €750 EUR',
      phase42ErronousDisplay: '€1,000 - €1,500 EUR',
      discrepancyNote: 'Phase 4.2 table erroneously inflated fixed budget (€250-€750 EUR) to €1,000-€1,500 EUR. Raw record is €250-€750 EUR.',
      liveStatus: 'HISTORICAL_SNAPSHOT_OPEN (2026-11-15T07:18:55Z); CURRENT_STATUS_UNVERIFIED_WITHOUT_NETWORK_CALL',
    },
    {
      id: 'freelancer-projects_40818828',
      title: 'Real Estate & Loan Landing',
      rawUrl: 'https://www.freelancer.com/projects/web-design/Real-Estate-Loan-Landing',
      rawBudget: '$ 250 - 750 (fixed price)',
      rawCurrency: 'USD',
      rawBudgetType: 'RANGE',
      rawMin: '250',
      rawMax: '750',
      phase4Display: '$250 - $750 USD',
      phase41Display: '$250 - $750 USD',
      phase42ErronousDisplay: '$250 - $750 USD',
      discrepancyNote: 'Consistent across all phases. Fixed budget $250 - $750 USD.',
      liveStatus: 'HISTORICAL_SNAPSHOT_OPEN (2026-11-15T07:18:55Z); CURRENT_STATUS_UNVERIFIED_WITHOUT_NETWORK_CALL',
    },
    {
      id: 'freelancer-projects_40818807',
      title: 'Modern Responsive Website Development',
      rawUrl: 'https://www.freelancer.com/projects/web-development/Modern-Responsive-Website-Development-40818807',
      rawBudget: '₹ 12500 - 37500 (fixed price)',
      rawCurrency: 'INR',
      rawBudgetType: 'RANGE',
      rawMin: '12500',
      rawMax: '37500',
      phase4Display: '₹12,500 - ₹37,500 INR (approx $150-$450 USD)',
      phase41Display: '₹12,500 - ₹37,500 INR',
      phase42ErronousDisplay: '$1,500 - $3,000 USD',
      discrepancyNote: 'Phase 4.2 table erroneously replaced Indian Rupee budget (₹12,500-₹37,500 INR) with a fictitious $1,500-$3,000 USD. Raw record is in INR.',
      liveStatus: 'HISTORICAL_SNAPSHOT_OPEN (2026-11-15T07:18:55Z); CURRENT_STATUS_UNVERIFIED_WITHOUT_NETWORK_CALL',
    },
    {
      id: 'freelancer-projects_40818764',
      title: 'Water Refill Finder App',
      rawUrl: 'https://www.freelancer.com/projects/react-native/Water-Refill-Finder-App',
      rawBudget: '$ 250 - 750 (fixed price)',
      rawCurrency: 'USD',
      rawBudgetType: 'RANGE',
      rawMin: '250',
      rawMax: '750',
      phase4Display: '$250 - $750 USD',
      phase41Display: '$250 - $750 USD',
      phase42ErronousDisplay: '$750 - $1,500 USD',
      discrepancyNote: 'Phase 4.2 table erroneously inflated fixed budget ($250-$750 USD) to $750-$1,500 USD. Raw record is $250-$750 USD.',
      liveStatus: 'HISTORICAL_SNAPSHOT_OPEN (2026-11-15T07:18:55Z); CURRENT_STATUS_UNVERIFIED_WITHOUT_NETWORK_CALL',
    },
  ];

  const snapHeaders = [
    'RecordID',
    'ProjectTitle',
    'OriginalUrl',
    'HistoricalRawBudget',
    'Currency',
    'BudgetType',
    'BudgetMin',
    'BudgetMax',
    'Phase4ReportedBudget',
    'Phase41ReportedBudget',
    'Phase42ErronousBudget',
    'ForensicDiscrepancyExplanation',
    'LiveVerificationStatus',
  ];

  const snapRows = target5.map((t) => [
    sanitizeCsvValue(t.id),
    sanitizeCsvValue(t.title),
    sanitizeCsvValue(t.rawUrl),
    sanitizeCsvValue(t.rawBudget),
    sanitizeCsvValue(t.rawCurrency),
    sanitizeCsvValue(t.rawBudgetType),
    sanitizeCsvValue(t.rawMin),
    sanitizeCsvValue(t.rawMax),
    sanitizeCsvValue(t.phase4Display),
    sanitizeCsvValue(t.phase41Display),
    sanitizeCsvValue(t.phase42ErronousDisplay),
    sanitizeCsvValue(t.discrepancyNote),
    sanitizeCsvValue(t.liveStatus),
  ]);

  const snapCsvContent = '\uFEFF' + [snapHeaders.join(','), ...snapRows.map((row) => row.join(','))].join('\r\n');
  const snapCsvPath = path.resolve('VERIFIED_OPPORTUNITY_SNAPSHOT.csv');
  fs.writeFileSync(snapCsvPath, snapCsvContent, 'utf8');
  console.log(`✅ Saved VERIFIED_OPPORTUNITY_SNAPSHOT.csv to ${snapCsvPath}`);
}

runForensicPipeline();

