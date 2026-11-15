import fs from 'fs';
import path from 'path';
import { parseCsv } from './forensic-recalculation';
import { projectIntelligenceClassifier } from '../src/modules/project-discovery/classification/classifier';
import { RawDiscoveredListing, NormalizedProjectListing } from '../src/modules/project-discovery/domain/types';

interface FreshPredictionRecord {
  FreshRecordID: string;
  SourceKey: string;
  SourceName: string;
  OriginalTitle: string;
  OriginalUrl: string;
  PredictedIntent: string;
  IsQualifiedProject: boolean;
  Relevance?: string;
  ClientIntent?: string;
  CommercialActionability?: string;
  ConfidenceScore: number;
  IntentScore: number;
  RuleVersion: string;
  Reasoning: string;
  EvaluatedAt: string;
}

function evaluateFreshDataset() {
  console.log('Evaluating Fresh Independent Evaluation Dataset using Frozen Classifier (v2.0-remediated)...');

  const datasetPath = path.resolve('FRESH_INDEPENDENT_EVALUATION_DATASET.csv');
  if (!fs.existsSync(datasetPath)) {
    throw new Error('Fresh dataset not found at FRESH_INDEPENDENT_EVALUATION_DATASET.csv');
  }

  const { rows } = parseCsv(fs.readFileSync(datasetPath, 'utf8'));
  console.log(`Loaded ${rows.length} fresh independent records.`);

  const predictions: FreshPredictionRecord[] = [];
  const intentCounts: Record<string, number> = {};
  const relevanceCounts: Record<string, number> = {};
  const clientIntentCounts: Record<string, number> = {};
  const actionabilityCounts: Record<string, number> = {};
  let commerciallyQualifiedCount = 0;

  for (const r of rows) {
    const raw: RawDiscoveredListing = {
      sourceKey: r.SourceKey,
      externalId: r.FreshRecordID.replace(`${r.SourceKey}_`, ''),
      originalUrl: r.OriginalUrl,
      originalTitle: r.OriginalTitle,
      originalDescription: r.OriginalDescription || '',
      budgetRaw: r.DetectedBudget || undefined,
    };

    const budgetMin = parseFloat(r.BudgetMin) || undefined;
    const budgetMax = parseFloat(r.BudgetMax) || undefined;
    const budgetAmount = budgetMin || budgetMax || undefined;

    const norm: NormalizedProjectListing = {
      sourceKey: r.SourceKey,
      externalId: raw.externalId,
      originalUrl: r.OriginalUrl,
      originalTitle: r.OriginalTitle,
      originalDescription: raw.originalDescription,
      budgetType: (r.BudgetType as any) || 'NOT_DISCLOSED',
      budgetAmount,
      budgetMax,
      budgetCurrency: r.Currency || 'USD',
      isEmploymentSignal: false,
      requiredSkills: [],
      rawMetadata: {},
    };

    const res = projectIntelligenceClassifier.classifyWithHeuristics(raw, norm);

    intentCounts[res.intent] = (intentCounts[res.intent] || 0) + 1;
    if (res.relevance) relevanceCounts[res.relevance] = (relevanceCounts[res.relevance] || 0) + 1;
    if (res.clientIntent) clientIntentCounts[res.clientIntent] = (clientIntentCounts[res.clientIntent] || 0) + 1;
    if (res.commercialActionability) actionabilityCounts[res.commercialActionability] = (actionabilityCounts[res.commercialActionability] || 0) + 1;
    if (res.isQualifiedProject) commerciallyQualifiedCount++;

    predictions.push({
      FreshRecordID: r.FreshRecordID,
      SourceKey: r.SourceKey,
      SourceName: r.SourceName,
      OriginalTitle: r.OriginalTitle,
      OriginalUrl: r.OriginalUrl,
      PredictedIntent: res.intent,
      IsQualifiedProject: res.isQualifiedProject,
      Relevance: res.relevance,
      ClientIntent: res.clientIntent,
      CommercialActionability: res.commercialActionability,
      ConfidenceScore: res.confidenceScore,
      IntentScore: res.intentScore,
      RuleVersion: res.ruleVersion || 'v2.0-remediated',
      Reasoning: res.reasoning,
      EvaluatedAt: new Date().toISOString(),
    });
  }

  // Save separate predictions file
  const outputPath = path.resolve('FRESH_EVALUATION_PREDICTIONS.json');
  const outputData = {
    metadata: {
      freshDataset: 'FRESH_INDEPENDENT_EVALUATION_DATASET.csv',
      evaluatedRecordCount: predictions.length,
      evaluationTimestamp: new Date().toISOString(),
      frozenClassifierCommit: 'ff0041758ee70c6d3902a5d7bef671c7598bb67f',
      ruleVersion: 'v2.0-remediated',
      summaryDistributions: {
        totalEvaluated: predictions.length,
        commerciallyQualifiedCount,
        predictedIntents: intentCounts,
        relevanceDistribution: relevanceCounts,
        clientIntentDistribution: clientIntentCounts,
        commercialActionabilityDistribution: actionabilityCounts,
      },
    },
    predictions,
  };

  fs.writeFileSync(outputPath, JSON.stringify(outputData, null, 2), 'utf8');
  console.log(`✅ Saved fresh predictions to FRESH_EVALUATION_PREDICTIONS.json (${predictions.length} records)`);

  console.log('\n--- FROZEN CLASSIFIER INFERENCE ON FRESH DATASET ---');
  console.log(`Total Fresh Records Evaluated: ${predictions.length}`);
  console.log(`Commercially Qualified Pipeline Leads: ${commerciallyQualifiedCount} (${((commerciallyQualifiedCount / predictions.length) * 100).toFixed(2)}%)`);
  console.log('Relevance Breakdown:', relevanceCounts);
  console.log('Client Intent Breakdown:', clientIntentCounts);
  console.log('Commercial Actionability Breakdown:', actionabilityCounts);
}

evaluateFreshDataset();
