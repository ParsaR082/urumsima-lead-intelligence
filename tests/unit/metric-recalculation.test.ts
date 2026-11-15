import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Phase 4.3 Forensic Metric Recalculation & Arithmetic Verification', () => {
  const jsonPath = path.resolve('METRIC_RECALCULATION.json');
  const canonicalCsvPath = path.resolve('CANONICAL_DATASET_VALIDATION.csv');
  const snapshotCsvPath = path.resolve('VERIFIED_OPPORTUNITY_SNAPSHOT.csv');

  it('verifies METRIC_RECALCULATION.json exists and contains complete structure', () => {
    expect(fs.existsSync(jsonPath)).toBe(true);
    const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

    expect(data.metadata).toBeDefined();
    expect(data.metadata.totalRecords).toBe(185);
    expect(data.fullDataset).toBeDefined();
    expect(data.developmentSample).toBeDefined();
    expect(data.heldOutEvaluationSample).toBeDefined();
  });

  it('verifies source distribution sums to 185 and matches actual records', () => {
    const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    const dist = data.metadata.verifiedSourceDistribution;

    expect(dist['freelancer-projects']).toBe(55);
    expect(dist['workingnomads-projects']).toBe(25);
    expect(dist['weworkremotely-projects']).toBe(25);
    expect(dist['remotive-projects']).toBe(16);
    expect(dist['arbeitnow-projects']).toBe(25);
    expect(dist['hackernews-freelance']).toBe(19);
    expect(dist['ted-procurement']).toBe(20);

    const sum = Object.values(dist as Record<string, number>).reduce((a, b) => a + b, 0);
    expect(sum).toBe(185);
  });

  it('verifies reference label distribution sums to 185 and refutes the 190-count discrepancy', () => {
    const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    const dist = data.metadata.verifiedReferenceLabelDistribution;

    expect(dist['PERMANENT_EMPLOYMENT']).toBe(78);
    expect(dist['IRRELEVANT']).toBe(58);
    expect(dist['PUBLIC_TENDER']).toBe(20);
    expect(dist['CONTRACTOR_JOB']).toBe(11);
    expect(dist['INSUFFICIENT_INFORMATION']).toBe(10);
    expect(dist['DIRECT_CLIENT_PROJECT']).toBe(8);

    // Categories with zero support
    expect(dist['AGENCY_SERVICE_REQUEST']).toBeUndefined();
    expect(dist['FREELANCE_CONTRACT']).toBeUndefined();
    expect(dist['GENERAL_DISCUSSION']).toBeUndefined();
    expect(dist['SELF_PROMOTION']).toBeUndefined();

    const sum = Object.values(dist as Record<string, number>).reduce((a, b) => a + b, 0);
    expect(sum).toBe(185);
    // Explicitly confirm sum is NOT 190
    expect(sum).not.toBe(190);
  });

  it('verifies exact arithmetic of the confusion matrix on the full dataset', () => {
    const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    const metrics = data.fullDataset.categoryMetrics;

    for (const [cat, m] of Object.entries(metrics as Record<string, any>)) {
      // Conservation of records
      expect(m.tp + m.fp + m.fn + m.tn).toBe(185);
      expect(m.tp + m.fn).toBe(m.actualSupport);
      expect(m.tp + m.fp).toBe(m.predictedSupport);

      // Precision arithmetic
      if (m.predictedSupport > 0) {
        const expectedPrec = parseFloat((m.tp / m.predictedSupport).toFixed(4));
        expect(Math.abs(m.precision - expectedPrec)).toBeLessThanOrEqual(0.0001);
      } else {
        expect(m.precision).toBe(0);
      }

      // Recall arithmetic
      if (m.actualSupport > 0) {
        const expectedRecall = parseFloat((m.tp / m.actualSupport).toFixed(4));
        expect(Math.abs(m.recall - expectedRecall)).toBeLessThanOrEqual(0.0001);
      } else {
        expect(m.recall).toBe(0);
      }

      // F1 arithmetic
      if (m.precision + m.recall > 0) {
        const expectedF1 = parseFloat(((2 * m.precision * m.recall) / (m.precision + m.recall)).toFixed(4));
        expect(Math.abs(m.f1 - expectedF1)).toBeLessThanOrEqual(0.001);
      }

      // FPR arithmetic
      if (m.fp + m.tn > 0) {
        const expectedFPR = parseFloat((m.fp / (m.fp + m.tn)).toFixed(4));
        expect(Math.abs(m.fpr - expectedFPR)).toBeLessThanOrEqual(0.0001);
      }
    }
  });

  it('validates the known recall discrepancies: PE recall is 88.5% and PT recall is 100.0%', () => {
    const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    const full = data.fullDataset.categoryMetrics;

    // Permanent Employment Recall: 69 / 78 = 88.46%
    expect(full['PERMANENT_EMPLOYMENT'].tp).toBe(69);
    expect(full['PERMANENT_EMPLOYMENT'].actualSupport).toBe(78);
    expect(full['PERMANENT_EMPLOYMENT'].recall).toBe(0.8846);
    // Explicitly refutes the hallucinated 92.6%
    expect(full['PERMANENT_EMPLOYMENT'].recall).not.toBe(0.926);

    // Public Tender Recall: 20 / 20 = 100.0%
    expect(full['PUBLIC_TENDER'].tp).toBe(20);
    expect(full['PUBLIC_TENDER'].actualSupport).toBe(20);
    expect(full['PUBLIC_TENDER'].recall).toBe(1);
    // Explicitly refutes the hallucinated 66.7%
    expect(full['PUBLIC_TENDER'].recall).not.toBe(0.667);
  });

  it('verifies development vs held-out evaluation sample partition integrity', () => {
    const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    const dev = data.developmentSample;
    const evalSet = data.heldOutEvaluationSample;

    expect(dev.totalRecords).toBe(112);
    expect(evalSet.totalRecords).toBe(73);
    expect(dev.totalRecords + evalSet.totalRecords).toBe(185);

    // Development commercial precision: 3 / 52 = 5.77%
    expect(dev.trulyActionableCount).toBe(3);
    expect(dev.totalClassifiedAsCommercial).toBe(52);
    expect(dev.commercialOpportunityPrecision).toBe(0.0577);

    // Evaluation commercial precision: 2 / 36 = 5.56%
    expect(evalSet.trulyActionableCount).toBe(2);
    expect(evalSet.totalClassifiedAsCommercial).toBe(36);
    expect(evalSet.commercialOpportunityPrecision).toBe(0.0556);

    // Full commercial precision: 5 / 88 = 5.68%
    expect(data.fullDataset.trulyActionableCount).toBe(5);
    expect(data.fullDataset.totalClassifiedAsCommercial).toBe(88);
    expect(data.fullDataset.commercialOpportunityPrecision).toBe(0.0568);
  });

  it('verifies CANONICAL_DATASET_VALIDATION.csv contains exactly 185 valid rows', () => {
    expect(fs.existsSync(canonicalCsvPath)).toBe(true);
    const content = fs.readFileSync(canonicalCsvPath, 'utf8');
    const lines = content.trim().split('\r\n');
    expect(lines.length).toBe(186); // 1 header + 185 data rows

    const header = lines[0];
    expect(header).toContain('RecordID');
    expect(header).toContain('HeuristicReferenceLabel');
    expect(header).toContain('ProvenanceStatus');
    expect(header).toContain('HumanReviewStatus');
  });

  it('verifies VERIFIED_OPPORTUNITY_SNAPSHOT.csv preserves historical raw budgets and explains discrepancies', () => {
    expect(fs.existsSync(snapshotCsvPath)).toBe(true);
    const content = fs.readFileSync(snapshotCsvPath, 'utf8');
    const lines = content.trim().split('\r\n');
    expect(lines.length).toBe(6); // 1 header + 5 rows

    // 40818850 must have hourly $15-25 raw budget
    expect(lines[1]).toContain('freelancer-projects_40818850');
    expect(lines[1]).toContain('$ 15 - 25 (per hour)');
    expect(lines[1]).toContain('HOURLY');

    // 40818836 must have €250-750 EUR raw budget
    expect(lines[2]).toContain('freelancer-projects_40818836');
    expect(lines[2]).toContain('€ 250 - 750 (fixed price)');

    // 40818807 must have ₹12,500-37,500 INR raw budget
    expect(lines[4]).toContain('freelancer-projects_40818807');
    expect(lines[4]).toContain('₹ 12500 - 37500 (fixed price)');
    expect(lines[4]).toContain('INR');
  });
});

