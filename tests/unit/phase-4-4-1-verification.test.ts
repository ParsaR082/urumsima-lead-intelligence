import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { parseCsv } from '../../scripts/forensic-recalculation';

describe('Phase 4.4.1 — Quality Assurance & Verification Suite', () => {
  const canonicalPath = path.resolve('RECONCILED_OPPORTUNITY_DATASET.csv');
  const queuePath = path.resolve('HUMAN_REVIEW_QUEUE_V2.csv');
  const auditPath = path.resolve('HUMAN_REVIEW_INTERNAL_AUDIT.csv');
  const commPath = path.resolve('COMMERCIAL_QUALIFICATION_RECORDS.csv');
  const freshPath = path.resolve('FRESH_INDEPENDENT_EVALUATION_DATASET.csv');
  const freshMetaPath = path.resolve('FRESH_EVALUATION_METADATA.json');

  const { rows: canonicalRows } = parseCsv(fs.readFileSync(canonicalPath, 'utf8'));
  const { headers: queueHeaders, rows: queueRows } = parseCsv(fs.readFileSync(queuePath, 'utf8'));
  const { headers: auditHeaders, rows: auditRows } = parseCsv(fs.readFileSync(auditPath, 'utf8'));
  const { rows: commRows } = parseCsv(fs.readFileSync(commPath, 'utf8'));
  const { headers: freshHeaders, rows: freshRows } = parseCsv(fs.readFileSync(freshPath, 'utf8'));
  const freshMeta = JSON.parse(fs.readFileSync(freshMetaPath, 'utf8'));

  describe('1. Canonical Queue Conservation & Deduplication', () => {
    it('contains exactly 185 canonical records in the review queue', () => {
      expect(queueRows.length).toBe(185);
      expect(auditRows.length).toBe(185);
      expect(canonicalRows.length).toBe(185);
    });

    it('ensures every record appears exactly once without duplicates', () => {
      const queueIds = new Set(queueRows.map((r) => r.RecordID));
      expect(queueIds.size).toBe(185);

      const auditIds = new Set(auditRows.map((r) => r.RecordID));
      expect(auditIds.size).toBe(185);

      // Check 1:1 match with canonical records
      const canonicalIds = new Set(canonicalRows.map((r) => r.RecordID));
      for (const id of canonicalIds) {
        expect(queueIds.has(id)).toBe(true);
        expect(auditIds.has(id)).toBe(true);
      }
    });

    it('assigns strictly sequential 1-185 QueueOrder', () => {
      const orders = queueRows.map((r) => parseInt(r.QueueOrder, 10));
      for (let i = 1; i <= 185; i++) {
        expect(orders[i - 1]).toBe(i);
      }
    });
  });

  describe('2. Diagnostic Tag & Category Completeness in Audit', () => {
    it('identifies all 58 reference-labeled Irrelevant records in audit tags', () => {
      const irrelevantInAudit = auditRows.filter((r) => r.ApplicableDiagnosticTags.includes('BENCHMARK_IRRELEVANT'));
      expect(irrelevantInAudit.length).toBe(58);
      const canonicalIrrelevant = canonicalRows.filter((r) => r.ReferenceLabel === 'IRRELEVANT');
      expect(canonicalIrrelevant.length).toBe(58);
    });

    it('identifies all 10 reference-labeled Insufficient Information records in audit tags', () => {
      const insufficientInAudit = auditRows.filter((r) =>
        r.ApplicableDiagnosticTags.includes('BENCHMARK_INSUFFICIENT_INFO')
      );
      expect(insufficientInAudit.length).toBe(10);
      const canonicalInsufficient = canonicalRows.filter((r) => r.ReferenceLabel === 'INSUFFICIENT_INFORMATION');
      expect(canonicalInsufficient.length).toBe(10);
    });

    it('identifies all 52 legacy machine-predicted Direct Client Projects in audit tags', () => {
      const directInAudit = auditRows.filter((r) =>
        r.ApplicableDiagnosticTags.includes('PREDICTED_DIRECT_CLIENT_PROJECT')
      );
      expect(directInAudit.length).toBe(52);
    });

    it('identifies all 12 legacy machine-predicted Freelance Contracts in audit tags', () => {
      const freelanceInAudit = auditRows.filter((r) =>
        r.ApplicableDiagnosticTags.includes('PREDICTED_FREELANCE_CONTRACT')
      );
      expect(freelanceInAudit.length).toBe(12);
    });

    it('identifies exactly 108 baseline control records in audit tags', () => {
      const baselineInAudit = auditRows.filter((r) => r.ApplicableDiagnosticTags.includes('BASELINE_CONTROL'));
      expect(baselineInAudit.length).toBe(108);
    });
  });

  describe('3. Reviewer Blinding & Blank Fields', () => {
    it('verifies reviewer-facing queue contains zero machine prediction leakage', () => {
      const forbiddenTerms = [
        'MachineIntent',
        'MachineScore',
        'MachineQualified',
        'ReferenceLabel',
        'DiagnosticTags',
        'Reasoning',
        'IsTrulyActionable',
        'Phase4HeuristicLabel',
      ];
      for (const term of forbiddenTerms) {
        expect(queueHeaders).not.toContain(term);
      }
    });

    it('verifies all 7 human review fields remain strictly blank across all 185 rows', () => {
      for (const r of queueRows) {
        expect(r.HumanRelevance).toBe('');
        expect(r.HumanClientIntent).toBe('');
        expect(r.HumanCommercialActionability).toBe('');
        expect(r.HumanConfidence).toBe('');
        expect(r.ReviewerID).toBe('');
        expect(r.ReviewedAt).toBe('');
        expect(r.ReviewerNotes).toBe('');
      }
    });
  });

  describe('4. Commercial Qualification Exact Reconciliation', () => {
    it('reconciles exactly 8 commercially qualified records', () => {
      expect(commRows.length).toBe(8);
      const expectedIds = [
        'freelancer-projects_40818850',
        'freelancer-projects_40818836',
        'freelancer-projects_40818807',
        'freelancer-projects_40814459',
        'freelancer-projects_40818826',
        'freelancer-projects_40818776',
        'weworkremotely-projects_https://weworkremotely.com/remote-jobs/dremio-staff-software-engineer-connectivity',
        'remotive-projects_2091158',
      ];
      const actualIds = commRows.map((r) => r.RecordID);
      for (const id of expectedIds) {
        expect(actualIds).toContain(id);
      }
    });

    it('verifies exactly 3 records are truly actionable in benchmark (37.50% precision)', () => {
      const actionable = commRows.filter((r) => r.IsTrulyActionableInBenchmark === 'TRUE');
      expect(actionable.length).toBe(3);
      expect(actionable.map((r) => r.RecordID)).toEqual([
        'freelancer-projects_40818850',
        'freelancer-projects_40818836',
        'freelancer-projects_40818807',
      ]);

      const precision = actionable.length / commRows.length;
      expect(precision).toBe(0.375);
    });
  });

  describe('5. Fresh Independent Evaluation Dataset Integrity', () => {
    it('contains fresh records within the target range (150–250)', () => {
      expect(freshRows.length).toBeGreaterThanOrEqual(150);
      expect(freshRows.length).toBeLessThanOrEqual(250);
      expect(freshRows.length).toBe(186);
    });

    it('enforces ZERO overlap with the frozen 185-record benchmark', () => {
      const frozenIds = new Set(canonicalRows.map((r) => r.RecordID));
      const frozenUrls = new Set(canonicalRows.map((r) => r.OriginalUrl.trim().toLowerCase()).filter(Boolean));

      for (const fresh of freshRows) {
        expect(frozenIds.has(fresh.FreshRecordID)).toBe(false);
        if (fresh.OriginalUrl) {
          expect(frozenUrls.has(fresh.OriginalUrl.trim().toLowerCase())).toBe(false);
        }
      }
    });

    it('verifies all human review fields in fresh dataset remain blank', () => {
      for (const r of freshRows) {
        expect(r.HumanRelevance).toBe('');
        expect(r.HumanClientIntent).toBe('');
        expect(r.HumanCommercialActionability).toBe('');
        expect(r.HumanConfidence).toBe('');
        expect(r.ReviewerID).toBe('');
        expect(r.ReviewedAt).toBe('');
        expect(r.ReviewerNotes).toBe('');
      }
    });

    it('records frozen classifier version and git commit in fresh evaluation metadata', () => {
      expect(freshMeta.metadata.frozenClassifierBaseline.gitCommit).toBe('ff0041758ee70c6d3902a5d7bef671c7598bb67f');
      expect(freshMeta.metadata.frozenClassifierBaseline.ruleVersion).toBe('v2.0-remediated');
      expect(freshMeta.metadata.frozenClassifierBaseline.freezeStatus).toBe('STRICTLY_FROZEN_NO_TUNING_PERMITTED');
      expect(freshMeta.metadata.frozenBenchmarkExclusionFilter.totalFrozenRecordsChecked).toBe(185);
      expect(freshMeta.metadata.totalFreshRecordsCollected).toBe(186);
      expect(freshMeta.metadata.totalDuplicatesExcluded).toBe(156);
    });
  });
});
