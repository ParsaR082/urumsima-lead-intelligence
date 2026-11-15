import fs from 'fs';
import path from 'path';
import { parseCsv, calculateWilsonInterval, CANONICAL_CATEGORIES, CanonicalCategory } from './forensic-recalculation';
import { projectIntelligenceClassifier } from '../src/modules/project-discovery/classification/classifier';
import { RawDiscoveredListing, NormalizedProjectListing } from '../src/modules/project-discovery/domain/types';

export function mapRemediatedIntentToCategory(
  intent: string,
  isQualified: boolean,
  clientIntent?: string
): CanonicalCategory {
  if (intent === 'PUBLIC_TENDER') return 'PUBLIC_TENDER';
  if (intent === 'PERMANENT_EMPLOYMENT_VACANCY') return 'PERMANENT_EMPLOYMENT';
  if (intent === 'AGENCY_SERVICE_REQUEST') return 'AGENCY_SERVICE_REQUEST';
  if (intent === 'SELF_PROMOTION') return 'SELF_PROMOTION';
  if (intent === 'GENERAL_DISCUSSION') return 'GENERAL_DISCUSSION';
  if (intent === 'CONTRACTOR_JOB') return 'CONTRACTOR_JOB';
  if (intent === 'IRRELEVANT' || intent === 'IRRELEVANT_TASK') return 'IRRELEVANT';
  if (intent === 'INSUFFICIENT_INFORMATION') return 'INSUFFICIENT_INFORMATION';
  if (intent === 'HOURLY_CONTRACT') return 'FREELANCE_CONTRACT';
  if (intent === 'DIRECT_FREELANCE_PROJECT' || intent === 'FIXED_PRICE_PROJECT') return 'DIRECT_CLIENT_PROJECT';
  if (intent === 'CONTRACT_OPPORTUNITY') return 'DIRECT_CLIENT_PROJECT';

  if (clientIntent === 'CONTRACTOR_VACANCY') return 'CONTRACTOR_JOB';
  if (clientIntent === 'EMPLOYMENT') return 'PERMANENT_EMPLOYMENT';
  if (clientIntent === 'PUBLIC_TENDER') return 'PUBLIC_TENDER';
  if (clientIntent === 'FREELANCE_CONTRACT') return 'FREELANCE_CONTRACT';
  if (clientIntent === 'DIRECT_CLIENT_REQUEST') return 'DIRECT_CLIENT_PROJECT';

  return isQualified ? 'DIRECT_CLIENT_PROJECT' : 'IRRELEVANT';
}

interface EvaluatedRow {
  RecordID: string;
  SourceKey: string;
  OriginalTitle: string;
  ReferenceLabel: CanonicalCategory;
  SplitGroup: string;
  IsTrulyActionable: string;
  LegacyIntent: string;
  LegacyPredictedCategory: CanonicalCategory;
  LegacyQualified: string;
  RemediatedIntent: string;
  RemediatedQualified: boolean;
  RemediatedRelevance?: string;
  RemediatedClientIntent?: string;
  RemediatedCommercialActionability?: string;
  RemediatedReasoning: string;
  RemediatedPredictedCategory: CanonicalCategory;
}

function runEvaluation() {
  console.log('Evaluating Remediated Classifier across RECONCILED_OPPORTUNITY_DATASET.csv (N=185)...');

  const csvPath = path.resolve('RECONCILED_OPPORTUNITY_DATASET.csv');
  const { rows } = parseCsv(fs.readFileSync(csvPath, 'utf8'));

  if (rows.length !== 185) {
    throw new Error(`Expected 185 rows, found ${rows.length}`);
  }

  const evaluatedRows: EvaluatedRow[] = [];

  for (const r of rows) {
    const raw: RawDiscoveredListing = {
      sourceKey: r.SourceKey,
      externalId: r.RecordID,
      originalUrl: r.OriginalUrl,
      originalTitle: r.OriginalTitle,
      originalDescription: '', // Dataset only stores titles; do not pollute with internal audit notes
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
      originalDescription: raw.originalDescription,
      budgetType: (r.BudgetType as any) || 'UNDISCLOSED',
      budgetAmount,
      budgetMax,
      budgetCurrency: r.Currency || 'USD',
      isEmploymentSignal: r.EmploymentType === 'PERMANENT' || r.ReferenceLabel === 'PERMANENT_EMPLOYMENT',
      requiredSkills: r.Technologies ? r.Technologies.split(',').map((s) => s.trim()) : [],
      rawMetadata: {},
    };

    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);

    const legacyPredCat = r.ReferenceLabel as CanonicalCategory; // Placeholder
    const remediatedPredCat = mapRemediatedIntentToCategory(res.intent, res.isQualifiedProject, res.clientIntent);

    evaluatedRows.push({
      RecordID: r.RecordID,
      SourceKey: r.SourceKey,
      OriginalTitle: r.OriginalTitle,
      ReferenceLabel: r.ReferenceLabel as CanonicalCategory,
      SplitGroup: r.SplitGroup,
      IsTrulyActionable: r.IsTrulyActionable,
      LegacyIntent: r.MachineIntent,
      LegacyPredictedCategory: r.MachineIntent as any,
      LegacyQualified: r.MachineQualified,
      RemediatedIntent: res.intent,
      RemediatedQualified: res.isQualifiedProject,
      RemediatedRelevance: res.relevance,
      RemediatedClientIntent: res.clientIntent,
      RemediatedCommercialActionability: res.commercialActionability,
      RemediatedReasoning: res.reasoning,
      RemediatedPredictedCategory: remediatedPredCat,
    });
  }

  function computeMetrics(subset: EvaluatedRow[], name: string) {
    const confusionMatrix: Record<CanonicalCategory, Record<CanonicalCategory, number>> = {} as any;
    for (const a of CANONICAL_CATEGORIES) {
      confusionMatrix[a] = {} as any;
      for (const p of CANONICAL_CATEGORIES) {
        confusionMatrix[a][p] = 0;
      }
    }

    for (const r of subset) {
      confusionMatrix[r.ReferenceLabel][r.RemediatedPredictedCategory]++;
    }

    const categoryMetrics: any = {};
    let macroF1Sum = 0;
    let activeCategories = 0;
    let weightedF1Sum = 0;

    for (const cat of CANONICAL_CATEGORIES) {
      let tp = 0;
      let fp = 0;
      let fn = 0;
      let tn = 0;

      for (const r of subset) {
        const isActual = r.ReferenceLabel === cat;
        const isPred = r.RemediatedPredictedCategory === cat;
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
        activeCategories++;
        weightedF1Sum += f1 * actualSupport;
      }

      categoryMetrics[cat] = {
        category: cat,
        actualSupport,
        predictedSupport,
        tp,
        fp,
        fn,
        tn,
        precision: parseFloat(precision.toFixed(4)),
        precisionCI95: calculateWilsonInterval(tp, predictedSupport),
        recall: parseFloat(recall.toFixed(4)),
        f1: parseFloat(f1.toFixed(4)),
        fpr: parseFloat(fpr.toFixed(4)),
        fnr: parseFloat(fnr.toFixed(4)),
      };
    }

    const macroF1 = activeCategories > 0 ? parseFloat((macroF1Sum / activeCategories).toFixed(4)) : 0;
    const weightedF1 = subset.length > 0 ? parseFloat((weightedF1Sum / subset.length).toFixed(4)) : 0;

    const commercialPredicted = subset.filter((r) => r.RemediatedQualified);
    const trulyActionable = commercialPredicted.filter((r) => r.IsTrulyActionable === 'TRUE');
    const commercialPrecision =
      commercialPredicted.length > 0 ? parseFloat((trulyActionable.length / commercialPredicted.length).toFixed(4)) : 0;

    return {
      subsetName: name,
      totalRecords: subset.length,
      commercialOpportunityPrecision: commercialPrecision,
      commercialOpportunityPrecisionCI95: calculateWilsonInterval(trulyActionable.length, commercialPredicted.length),
      totalClassifiedAsCommercial: commercialPredicted.length,
      trulyActionableCount: trulyActionable.length,
      macroF1,
      weightedF1,
      categoryMetrics,
      confusionMatrix,
    };
  }

  const fullResults = computeMetrics(evaluatedRows, 'FULL_DATASET');
  const devResults = computeMetrics(evaluatedRows.filter((r) => r.SplitGroup === 'DEVELOPMENT'), 'DEVELOPMENT_SAMPLE');
  const evalResults = computeMetrics(evaluatedRows.filter((r) => r.SplitGroup === 'EVALUATION'), 'HELD_OUT_EVALUATION_SAMPLE');

  const output = {
    metadata: {
      canonicalDataset: 'RECONCILED_OPPORTUNITY_DATASET.csv',
      evaluationTimestamp: new Date().toISOString(),
      ruleVersion: 'v2.0-remediated',
      totalRecords: 185,
    },
    fullDataset: fullResults,
    developmentSample: devResults,
    heldOutEvaluationSample: evalResults,
  };

  fs.writeFileSync('PHASE_4_4_EVALUATION.json', JSON.stringify(output, null, 2), 'utf8');
  console.log('✅ Evaluation results written to PHASE_4_4_EVALUATION.json');

  // Print comparison table
  console.log('\n--- PERFORMANCE SUMMARY (REMEDIATED v2.0 vs LEGACY v1.0) ---');
  console.log(`Direct Client Project Precision: ${fullResults.categoryMetrics.DIRECT_CLIENT_PROJECT.precision * 100}% (TP=${fullResults.categoryMetrics.DIRECT_CLIENT_PROJECT.tp}, FP=${fullResults.categoryMetrics.DIRECT_CLIENT_PROJECT.fp})`);
  console.log(`Direct Client Project Recall: ${fullResults.categoryMetrics.DIRECT_CLIENT_PROJECT.recall * 100}% (TP=${fullResults.categoryMetrics.DIRECT_CLIENT_PROJECT.tp}, FN=${fullResults.categoryMetrics.DIRECT_CLIENT_PROJECT.fn})`);
  console.log(`Irrelevant Precision: ${fullResults.categoryMetrics.IRRELEVANT.precision * 100}% (TP=${fullResults.categoryMetrics.IRRELEVANT.tp}, FP=${fullResults.categoryMetrics.IRRELEVANT.fp})`);
  console.log(`Irrelevant Recall: ${fullResults.categoryMetrics.IRRELEVANT.recall * 100}% (TP=${fullResults.categoryMetrics.IRRELEVANT.tp}, FN=${fullResults.categoryMetrics.IRRELEVANT.fn})`);
  console.log(`Contractor Job Precision: ${fullResults.categoryMetrics.CONTRACTOR_JOB.precision * 100}% (TP=${fullResults.categoryMetrics.CONTRACTOR_JOB.tp}, FP=${fullResults.categoryMetrics.CONTRACTOR_JOB.fp})`);
  console.log(`Contractor Job Recall: ${fullResults.categoryMetrics.CONTRACTOR_JOB.recall * 100}% (TP=${fullResults.categoryMetrics.CONTRACTOR_JOB.tp}, FN=${fullResults.categoryMetrics.CONTRACTOR_JOB.fn})`);
  console.log(`Macro F1: ${fullResults.macroF1}`);
  console.log(`Weighted F1: ${fullResults.weightedF1}`);
  console.log(`Commercial Opportunity Precision: ${fullResults.commercialOpportunityPrecision * 100}% (${fullResults.trulyActionableCount} / ${fullResults.totalClassifiedAsCommercial})`);
}

runEvaluation();
