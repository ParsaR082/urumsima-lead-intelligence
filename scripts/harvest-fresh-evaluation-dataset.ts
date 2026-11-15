import fs from 'fs';
import path from 'path';
import { parseCsv, sanitizeCsvValue } from './forensic-recalculation';
import { RemotiveProjectAdapter } from '../src/modules/project-discovery/adapters/remotive.adapter';
import { ArbeitnowProjectAdapter } from '../src/modules/project-discovery/adapters/arbeitnow.adapter';
import { WeWorkRemotelyProjectAdapter } from '../src/modules/project-discovery/adapters/we-work-remotely.adapter';
import { WorkingNomadsProjectAdapter } from '../src/modules/project-discovery/adapters/working-nomads.adapter';
import { FreelancerProjectAdapter } from '../src/modules/project-discovery/adapters/freelancer.adapter';
import { TedProcurementAdapter } from '../src/modules/project-discovery/adapters/ted-procurement.adapter';
import { HackerNewsWhoIsHiringAdapter } from '../src/modules/project-discovery/adapters/hacker-news.adapter';
import { RawDiscoveredListing, NormalizedProjectListing } from '../src/modules/project-discovery/domain/types';

interface FreshListingRow {
  FreshRecordID: string;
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
  LanguageCode: string;
  IsDuplicateOfHistoricalBenchmark: string;
  ProvenanceStatus: string;
  HumanReviewStatus: string;
  HumanRelevance: string;
  HumanClientIntent: string;
  HumanCommercialActionability: string;
  HumanConfidence: string;
  ReviewerID: string;
  ReviewedAt: string;
  ReviewerNotes: string;
}

interface ExcludedDuplicate {
  recordId: string;
  sourceKey: string;
  title: string;
  reason: 'EXISTS_IN_FROZEN_BENCHMARK' | 'DUPLICATE_IN_CURRENT_BATCH';
}

async function harvestFreshDataset() {
  const harvestStartTime = new Date().toISOString();
  console.log(`================================================================================`);
  console.log(`  Phase 4.4.1 — Harvest Fresh Independent Evaluation Dataset (Target: 150–250)`);
  console.log(`  Retrieval Started: ${harvestStartTime}`);
  console.log(`================================================================================\n`);

  // 1. Load Frozen Benchmark IDs & URLs to ensure ZERO data leakage
  const canonicalPath = path.resolve('RECONCILED_OPPORTUNITY_DATASET.csv');
  const { rows: frozenRows } = parseCsv(fs.readFileSync(canonicalPath, 'utf8'));
  const frozenRecordIds = new Set<string>();
  const frozenUrls = new Set<string>();

  for (const r of frozenRows) {
    frozenRecordIds.add(r.RecordID);
    if (r.OriginalUrl) frozenUrls.add(r.OriginalUrl.trim().toLowerCase());
  }
  console.log(`Loaded ${frozenRecordIds.size} frozen benchmark records for strict exclusion filtering.`);

  const seenInBatchIds = new Set<string>();
  const seenInBatchUrls = new Set<string>();
  const freshRows: FreshListingRow[] = [];
  const excludedDuplicates: ExcludedDuplicate[] = [];
  const sourceStats: Record<string, { fetched: number; netAdded: number; excludedBenchmark: number; excludedBatch: number; error?: string }> = {};

  const fetchTasks: Array<{ key: string; name: string; adapter: any; options: any }> = [
    // Freelancer active projects (limit 100)
    { key: 'freelancer-projects', name: 'Freelancer.com Worldwide Active Projects', adapter: new FreelancerProjectAdapter(), options: { limit: 100 } },
    // Arbeitnow Page 1 & Page 2
    { key: 'arbeitnow-projects', name: 'Arbeitnow European Tech & Contract Opportunities', adapter: new ArbeitnowProjectAdapter(), options: { limit: 50, cursor: '1' } },
    { key: 'arbeitnow-projects', name: 'Arbeitnow European Tech & Contract Opportunities', adapter: new ArbeitnowProjectAdapter(), options: { limit: 50, cursor: '2' } },
    // TED Procurement Page 1 & Page 2
    { key: 'ted-procurement', name: 'EU Tenders Electronic Daily (Public Procurement)', adapter: new TedProcurementAdapter(), options: { limit: 30, cursor: '1' } },
    { key: 'ted-procurement', name: 'EU Tenders Electronic Daily (Public Procurement)', adapter: new TedProcurementAdapter(), options: { limit: 30, cursor: '2' } },
    // WeWorkRemotely RSS
    { key: 'weworkremotely-projects', name: 'We Work Remotely Programming & Contract Projects', adapter: new WeWorkRemotelyProjectAdapter(), options: { limit: 50 } },
    // Working Nomads API
    { key: 'workingnomads-projects', name: 'Working Nomads Remote Development & Tech Contracts', adapter: new WorkingNomadsProjectAdapter(), options: { limit: 40 } },
    // Remotive API
    { key: 'remotive-projects', name: 'Remotive Public Projects & Contracts', adapter: new RemotiveProjectAdapter(), options: { limit: 50 } },
    // Hacker News Freelance
    { key: 'hackernews-freelance', name: 'Hacker News Freelance & Contract Requests', adapter: new HackerNewsWhoIsHiringAdapter(), options: { limit: 20 } },
  ];

  for (const { key, name, adapter, options } of fetchTasks) {
    console.log(`Fetching from [${key}] (options: ${JSON.stringify(options)})...`);
    if (!sourceStats[key]) {
      sourceStats[key] = { fetched: 0, netAdded: 0, excludedBenchmark: 0, excludedBatch: 0 };
    }

    try {
      const fetchRes = await adapter.fetchLatest(options);
      const rawListings: RawDiscoveredListing[] = fetchRes.listings || [];
      sourceStats[key].fetched += rawListings.length;
      console.log(`  Retrieved ${rawListings.length} raw listings from ${key}.`);

      for (const raw of rawListings) {
        const recordId = `${raw.sourceKey}_${raw.externalId}`;
        const urlNorm = (raw.originalUrl || '').trim().toLowerCase();

        // Check if in frozen benchmark
        if (frozenRecordIds.has(recordId) || (urlNorm && frozenUrls.has(urlNorm))) {
          sourceStats[key].excludedBenchmark++;
          excludedDuplicates.push({
            recordId,
            sourceKey: key,
            title: raw.originalTitle,
            reason: 'EXISTS_IN_FROZEN_BENCHMARK',
          });
          continue;
        }

        // Check if duplicate within current batch
        if (seenInBatchIds.has(recordId) || (urlNorm && seenInBatchUrls.has(urlNorm))) {
          sourceStats[key].excludedBatch++;
          excludedDuplicates.push({
            recordId,
            sourceKey: key,
            title: raw.originalTitle,
            reason: 'DUPLICATE_IN_CURRENT_BATCH',
          });
          continue;
        }

        seenInBatchIds.add(recordId);
        if (urlNorm) seenInBatchUrls.add(urlNorm);

        // Normalize listing to extract structured budget & skills
        let norm: NormalizedProjectListing;
        try {
          norm = await adapter.normalizeListing(raw);
        } catch {
          norm = {
            sourceKey: raw.sourceKey,
            externalId: raw.externalId,
            originalUrl: raw.originalUrl,
            originalTitle: raw.originalTitle,
            originalDescription: raw.originalDescription,
            budgetType: 'NOT_DISCLOSED',
            requiredSkills: [],
            isEmploymentSignal: false,
            rawMetadata: {},
          };
        }

        // Language detection
        const fullText = `${raw.originalTitle} ${raw.originalDescription || ''}`.toLowerCase();
        let lang = 'en';
        if (/[\u0600-\u06FF]/.test(fullText)) lang = 'fa';
        else if (/[äöüß]/.test(fullText) || /\b(wir suchen|für unser|webseite)\b/i.test(fullText)) lang = 'de';
        else if (/[éèêàùç]/.test(fullText) || /\b(projet|création|développement)\b/i.test(fullText)) lang = 'fr';

        freshRows.push({
          FreshRecordID: recordId,
          SourceKey: raw.sourceKey,
          SourceName: name,
          OriginalTitle: raw.originalTitle,
          OriginalDescription: raw.originalDescription || '',
          OriginalUrl: raw.originalUrl || '',
          PublishedAt: raw.publishedAt ? new Date(raw.publishedAt).toISOString() : '',
          RetrievedAt: new Date().toISOString(),
          DetectedBudget: raw.budgetRaw || '',
          Currency: norm.budgetCurrency || 'USD',
          BudgetType: norm.budgetType || 'NOT_DISCLOSED',
          BudgetMin: norm.budgetAmount ? String(norm.budgetAmount) : '',
          BudgetMax: norm.budgetMax ? String(norm.budgetMax) : norm.budgetAmount ? String(norm.budgetAmount) : '',
          LanguageCode: lang,
          IsDuplicateOfHistoricalBenchmark: 'FALSE',
          ProvenanceStatus: 'FRESH_LIVE_HARVEST_20261115',
          HumanReviewStatus: 'PENDING_INDEPENDENT_REVIEW',
          HumanRelevance: '',
          HumanClientIntent: '',
          HumanCommercialActionability: '',
          HumanConfidence: '',
          ReviewerID: '',
          ReviewedAt: '',
          ReviewerNotes: '',
        });

        sourceStats[key].netAdded++;
      }
    } catch (err: any) {
      console.error(`  ❌ Error fetching from ${key}: ${err.message}`);
      sourceStats[key].error = err.message;
    }
  }

  const harvestEndTime = new Date().toISOString();
  console.log(`\nHarvest completed at ${harvestEndTime}. Total fresh net records collected: ${freshRows.length}`);

  // Write FRESH_INDEPENDENT_EVALUATION_DATASET.csv
  const headers = [
    'FreshRecordID',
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
    'LanguageCode',
    'IsDuplicateOfHistoricalBenchmark',
    'ProvenanceStatus',
    'HumanReviewStatus',
    'HumanRelevance',
    'HumanClientIntent',
    'HumanCommercialActionability',
    'HumanConfidence',
    'ReviewerID',
    'ReviewedAt',
    'ReviewerNotes',
  ];

  const csvRows = [
    headers.join(','),
    ...freshRows.map((r) =>
      [
        sanitizeCsvValue(r.FreshRecordID),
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
        sanitizeCsvValue(r.LanguageCode),
        sanitizeCsvValue(r.IsDuplicateOfHistoricalBenchmark),
        sanitizeCsvValue(r.ProvenanceStatus),
        sanitizeCsvValue(r.HumanReviewStatus),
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

  fs.writeFileSync('FRESH_INDEPENDENT_EVALUATION_DATASET.csv', '\uFEFF' + csvRows, 'utf8');
  console.log(`✅ Saved FRESH_INDEPENDENT_EVALUATION_DATASET.csv (${freshRows.length} records)`);

  // Write FRESH_EVALUATION_METADATA.json
  const metadata = {
    metadata: {
      datasetName: 'FRESH_INDEPENDENT_EVALUATION_DATASET.csv',
      harvestPeriod: {
        startedAt: harvestStartTime,
        completedAt: harvestEndTime,
      },
      frozenClassifierBaseline: {
        gitCommit: 'ff0041758ee70c6d3902a5d7bef671c7598bb67f',
        ruleVersion: 'v2.0-remediated',
        freezeStatus: 'STRICTLY_FROZEN_NO_TUNING_PERMITTED',
      },
      frozenBenchmarkExclusionFilter: {
        canonicalDataset: 'RECONCILED_OPPORTUNITY_DATASET.csv',
        totalFrozenRecordsChecked: frozenRecordIds.size,
      },
      totalFreshRecordsCollected: freshRows.length,
      totalDuplicatesExcluded: excludedDuplicates.length,
      sourceBreakdown: sourceStats,
      excludedDuplicatesSummary: {
        totalBenchmarkDuplicatesExcluded: excludedDuplicates.filter((d) => d.reason === 'EXISTS_IN_FROZEN_BENCHMARK').length,
        totalBatchDuplicatesExcluded: excludedDuplicates.filter((d) => d.reason === 'DUPLICATE_IN_CURRENT_BATCH').length,
        sampleExcludedRecords: excludedDuplicates.slice(0, 15),
      },
    },
  };

  fs.writeFileSync('FRESH_EVALUATION_METADATA.json', JSON.stringify(metadata, null, 2), 'utf8');
  console.log(`✅ Saved FRESH_EVALUATION_METADATA.json`);
}

harvestFreshDataset();
