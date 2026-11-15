import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { parseCsv } from '../../scripts/forensic-recalculation';

describe('Phase 4.4.2 — Forensic Audit & Commercial Opportunity Validation Suite', () => {
  const freshCsvPath = path.resolve('FRESH_INDEPENDENT_EVALUATION_DATASET.csv');
  const auditCsvPath = path.resolve('FRESH_COMMERCIAL_QUALIFICATION_AUDIT.csv');
  const candidatesCsvPath = path.resolve('FRESH_ACTIONABLE_CANDIDATES.csv');
  const metricsJsonPath = path.resolve('PHASE_4_4_2_METRICS.json');
  const benchmarkCsvPath = path.resolve('RECONCILED_OPPORTUNITY_DATASET.csv');
  const freshPredsPath = path.resolve('FRESH_EVALUATION_PREDICTIONS.json');

  it('verifies that FRESH_INDEPENDENT_EVALUATION_DATASET.csv exists and contains exactly 186 unique records', () => {
    expect(fs.existsSync(freshCsvPath)).toBe(true);
    const { rows, headers } = parseCsv(fs.readFileSync(freshCsvPath, 'utf8'));
    expect(rows.length).toBe(186);
    expect(headers).toContain('FreshRecordID');
    expect(headers).toContain('SourceKey');
    expect(headers).toContain('OriginalUrl');

    const ids = new Set(rows.map((r: any) => r.FreshRecordID));
    expect(ids.size).toBe(186);

    const urls = new Set(rows.map((r: any) => r.OriginalUrl));
    expect(urls.size).toBe(186);
  });

  it('verifies zero overlap between fresh dataset and 185-record benchmark dataset', () => {
    const { rows: freshRows } = parseCsv(fs.readFileSync(freshCsvPath, 'utf8'));
    const { rows: benchRows } = parseCsv(fs.readFileSync(benchmarkCsvPath, 'utf8'));
    expect(benchRows.length).toBe(185);

    const benchIds = new Set(benchRows.map((r: any) => r.CanonicalID || r.RecordID));
    const benchUrls = new Set(benchRows.map((r: any) => r.OriginalUrl?.toLowerCase().trim()));

    const idOverlap = freshRows.filter((r: any) => benchIds.has(r.FreshRecordID));
    const urlOverlap = freshRows.filter((r: any) => benchUrls.has(r.OriginalUrl?.toLowerCase().trim()));

    expect(idOverlap.length).toBe(0);
    expect(urlOverlap.length).toBe(0);
  });

  it('verifies source distribution in the fresh evaluation dataset totals exactly 186', () => {
    const { rows } = parseCsv(fs.readFileSync(freshCsvPath, 'utf8'));
    const sourceCounts: Record<string, number> = {};
    for (const r of rows) {
      sourceCounts[r.SourceKey] = (sourceCounts[r.SourceKey] || 0) + 1;
    }

    expect(sourceCounts['arbeitnow-projects']).toBe(75);
    expect(sourceCounts['freelancer-projects']).toBe(60);
    expect(sourceCounts['ted-procurement']).toBe(49);
    expect(sourceCounts['weworkremotely-projects']).toBe(2);
    expect(sourceCounts['remotive-projects'] || 0).toBe(0);
    expect(sourceCounts['workingnomads-projects'] || 0).toBe(0);
    expect(sourceCounts['hackernews-freelance'] || 0).toBe(0);

    const sum = Object.values(sourceCounts).reduce((a, b) => a + b, 0);
    expect(sum).toBe(186);
  });

  it('verifies FRESH_COMMERCIAL_QUALIFICATION_AUDIT.csv contains exactly 58 rows and matches predictions', () => {
    expect(fs.existsSync(auditCsvPath)).toBe(true);
    const { rows, headers } = parseCsv(fs.readFileSync(auditCsvPath, 'utf8'));
    expect(rows.length).toBe(58);
    expect(headers).toContain('StableID');
    expect(headers).toContain('EvidenceAuditStatus');
    expect(headers).toContain('AuditCategory');

    const predsData = JSON.parse(fs.readFileSync(freshPredsPath, 'utf8'));
    const qualifiedPreds = predsData.predictions.filter((p: any) => p.IsQualifiedProject);
    expect(qualifiedPreds.length).toBe(58);

    const predIds = new Set(qualifiedPreds.map((p: any) => p.FreshRecordID));
    for (const r of rows) {
      expect(predIds.has(r.StableID)).toBe(true);
    }
  });

  it('verifies category breakdown of the 58 audited commercial predictions', () => {
    const { rows } = parseCsv(fs.readFileSync(auditCsvPath, 'utf8'));
    const categoryCounts: Record<string, number> = {};
    const statusCounts: Record<string, number> = {};

    for (const r of rows) {
      categoryCounts[r.AuditCategory] = (categoryCounts[r.AuditCategory] || 0) + 1;
      statusCounts[r.EvidenceAuditStatus] = (statusCounts[r.EvidenceAuditStatus] || 0) + 1;
    }

    expect(statusCounts['EMPLOYMENT']).toBe(51);
    expect(statusCounts['CLEAR_DIRECT_REQUEST']).toBe(5);
    expect(statusCounts['CLEAR_FREELANCE_CONTRACT']).toBe(1);
    expect(statusCounts['IRRELEVANT']).toBe(1);

    expect(categoryCounts['Category C — Employment']).toBe(51);
    expect(categoryCounts['Category A — Direct Client Opportunities']).toBe(5);
    expect(categoryCounts['Category B — Freelance Contracts']).toBe(1);
    expect(categoryCounts['Category F — Irrelevant']).toBe(1);
  });

  it('verifies FRESH_ACTIONABLE_CANDIDATES.csv contains exactly 6 candidates from Freelancer.com', () => {
    expect(fs.existsSync(candidatesCsvPath)).toBe(true);
    const { rows, headers } = parseCsv(fs.readFileSync(candidatesCsvPath, 'utf8'));
    expect(rows.length).toBe(6);
    expect(headers).toContain('CandidateRank');
    expect(headers).toContain('RecordID');
    expect(headers).toContain('ViabilityTier');

    const expectedIds = [
      'freelancer-projects_40818973',
      'freelancer-projects_40818922',
      'freelancer-projects_40818858',
      'freelancer-projects_40818947',
      'freelancer-projects_40818897',
      'freelancer-projects_40818896',
    ];

    const actualIds = rows.map((r: any) => r.RecordID);
    expect(actualIds).toEqual(expectedIds);

    for (const r of rows) {
      expect(r.Source).toBe('freelancer-projects');
      expect(r.AgencyService).toBeTruthy();
      expect(r.EconomicViability).toBeTruthy();
    }
  });

  it('verifies historical ID anomaly resolution between 408188794 and 40818794', () => {
    const { rows: benchRows } = parseCsv(fs.readFileSync(benchmarkCsvPath, 'utf8'));
    const id40818794 = benchRows.find((r: any) => (r.CanonicalID || r.RecordID) === 'freelancer-projects_40818794');
    expect(id40818794).toBeDefined();
    expect(id40818794!.OriginalTitle).toContain('Migrate Node.js Application to a New VPS Server');

    const id408188794 = benchRows.find((r: any) => (r.CanonicalID || r.RecordID) === 'freelancer-projects_408188794');
    expect(id408188794).toBeUndefined();
  });

  it('verifies PHASE_4_4_2_METRICS.json structure and mathematical reconciliation', () => {
    expect(fs.existsSync(metricsJsonPath)).toBe(true);
    const metrics = JSON.parse(fs.readFileSync(metricsJsonPath, 'utf8'));

    expect(metrics.datasetReconciliation.freshIndependentRecords).toBe(186);
    expect(metrics.datasetReconciliation.canonicalBenchmarkRecords).toBe(185);
    expect(metrics.datasetReconciliation.benchmarkOverlapCount).toBe(0);

    const rel = metrics.reconciliationOfPredictions.relevanceDimension;
    expect(rel.relevant + rel.irrelevant + rel.insufficient).toBe(186);

    const intent = metrics.reconciliationOfPredictions.clientIntentDimension;
    const sumIntent =
      intent.directClientRequest +
      intent.freelanceContract +
      intent.employment +
      intent.contractorVacancy +
      intent.publicTender +
      intent.selfPromotion +
      intent.unknown;
    expect(sumIntent).toBe(186);

    const act = metrics.reconciliationOfPredictions.commercialActionabilityDimension;
    const sumAct =
      act.actionable +
      act.insufficientDetails +
      act.individualOnly +
      act.microBudgetInfeasible +
      act.procurementBarriers;
    expect(sumAct).toBe(186);

    const audit = metrics.auditOf58CommerciallyQualifiedPredictions;
    expect(audit.totalAudited).toBe(58);
    expect(audit.evidenceBasedAuditStatus.EMPLOYMENT).toBe(51);
    expect(audit.evidenceBasedAuditStatus.CLEAR_DIRECT_REQUEST).toBe(5);
    expect(audit.evidenceBasedAuditStatus.CLEAR_FREELANCE_CONTRACT).toBe(1);
    expect(audit.evidenceBasedAuditStatus.IRRELEVANT).toBe(1);

    expect(metrics.actionableAgencyCandidates.totalCandidates).toBe(6);
    expect(metrics.actionableAgencyCandidates.tier1PrimeCandidates).toBe(3);
    expect(metrics.actionableAgencyCandidates.tier2ConditionalLowMarginCandidates).toBe(3);
  });
});
