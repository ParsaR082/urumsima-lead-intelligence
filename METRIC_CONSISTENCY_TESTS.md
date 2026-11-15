# Metric Consistency & Arithmetic Verification Tests (Phase 4.3)

**Author:** UrumSima Data Engineering & Quality Assurance  
**Date:** 2026-11-15  
**Scope:** Automated mathematical and provenance verification of confusion matrices, class supports, Wilson 95% confidence intervals, and dataset integrity.  
**Automated Test Suite:** [`tests/unit/metric-recalculation.test.ts`](file:///d:/Projects/lead/tests/unit/metric-recalculation.test.ts)

---

## 1. Overview & Purpose

During Phase 4.2 reporting, several numerical discrepancies emerged in conversational summaries:
1. **Total Category Support:** Reported as 190 in prose summary, whereas the confusion matrix and dataset row count totaled 185.
2. **Permanent Employment Recall:** Reported as 92.6% in prose, whereas the underlying confusion matrix yielded 88.5% (69 / 78).
3. **Public Tender Recall:** Reported as 66.7% in prose, whereas the underlying confusion matrix yielded 100.0% (20 / 20).
4. **Source Distribution:** Reported as 50 TED, 50 Freelancer, 30 Working Nomads, 25 Arbeitnow, 10 Remotive, 10 WWR, 10 HN (sum = 185), whereas the actual historical rows in the CSV are 55 Freelancer, 25 Working Nomads, 25 WWR, 25 Arbeitnow, 20 TED, 19 HN, 16 Remotive (sum = 185).
5. **Opportunity Budgets:** Inconsistent and inflated budget figures presented in commercial tables for the 5 Freelancer.com opportunities.

To permanently prevent regression and ensure strict arithmetic reproducibility, automated vitest unit tests were implemented to independently calculate, verify, and assert every metric directly against the canonical dataset.

---

## 2. Test Architecture

The test suite [`tests/unit/metric-recalculation.test.ts`](file:///d:/Projects/lead/tests/unit/metric-recalculation.test.ts) is executed via Vitest and runs the following 8 comprehensive tests:

```
 ✓ tests/unit/metric-recalculation.test.ts (8 tests) 10ms
   ✓ verifies METRIC_RECALCULATION.json exists and contains complete structure
   ✓ verifies source distribution sums to 185 and matches actual records
   ✓ verifies reference label distribution sums to 185 and refutes the 190-count discrepancy
   ✓ verifies exact arithmetic of the confusion matrix on the full dataset
   ✓ validates the known recall discrepancies: PE recall is 88.5% and PT recall is 100.0%
   ✓ verifies development vs held-out evaluation sample partition integrity
   ✓ verifies CANONICAL_DATASET_VALIDATION.csv contains exactly 185 valid rows
   ✓ verifies VERIFIED_OPPORTUNITY_SNAPSHOT.csv preserves historical raw budgets and explains discrepancies
```

---

## 3. Mathematical Formulas & Verification Logic

Every metric is recalculated from first principles:

### A. Record Conservation
For every target class $k \in \mathcal{C}$:
$$\text{Total Records} = \text{TP}_k + \text{FP}_k + \text{FN}_k + \text{TN}_k = 185$$
$$\text{Actual Support}_k = \text{TP}_k + \text{FN}_k$$
$$\text{Predicted Support}_k = \text{TP}_k + \text{FP}_k$$

### B. Classification Performance Metrics
$$\text{Precision}_k = \frac{\text{TP}_k}{\text{TP}_k + \text{FP}_k} \quad (\text{if } \text{TP}_k + \text{FP}_k > 0 \text{ else } 0)$$
$$\text{Recall}_k = \frac{\text{TP}_k}{\text{TP}_k + \text{FN}_k} \quad (\text{if } \text{TP}_k + \text{FN}_k > 0 \text{ else } 0)$$
$$\text{F1}_k = \frac{2 \times \text{Precision}_k \times \text{Recall}_k}{\text{Precision}_k + \text{Recall}_k} \quad (\text{if } \text{Precision}_k + \text{Recall}_k > 0 \text{ else } 0)$$
$$\text{FPR}_k = \frac{\text{FP}_k}{\text{FP}_k + \text{TN}_k}$$
$$\text{FNR}_k = \frac{\text{FN}_k}{\text{FN}_k + \text{TP}_k}$$

### C. Wilson Score 95% Confidence Interval for Precision
For $p = \frac{\text{TP}}{\text{TP} + \text{FP}}$ with $n = \text{TP} + \text{FP}$ and $z = 1.96$:
$$\text{CI}_{95\%} = \frac{p + \frac{z^2}{2n} \pm z \sqrt{\frac{p(1-p)}{n} + \frac{z^2}{4n^2}}}{1 + \frac{z^2}{n}}$$

### D. Aggregate Macro & Weighted Metrics
$$\text{Macro F1} = \frac{1}{|\mathcal{C}_{\text{active}}|} \sum_{k \in \mathcal{C}_{\text{active}}} \text{F1}_k$$
$$\text{Weighted F1} = \frac{1}{N} \sum_{k \in \mathcal{C}} \text{Actual Support}_k \times \text{F1}_k$$
$$\text{Commercial Opportunity Precision} = \frac{\sum \text{Truly Actionable Projects in Classified Commercial Set}}{\text{Total Records Flagged as Commercial by Classifier}}$$

---

## 4. Discrepancy Reconciliation Summary

| Metric / Parameter | Erroneously Reported in Phase 4.2 Summary | Provenance / Canonical Ground Truth | Error Root Cause | Automated Test Assertion |
| :--- | :---: | :---: | :--- | :--- |
| **Total Class Support** | **190** | **185** | Conversational hallucination adding obsolete draft counts ($135+15+11+6+5+4+4+3+2+5=190$). | `expect(sum).toBe(185); expect(sum).not.toBe(190);` |
| **Permanent Employment Recall** | **92.6%** | **88.5%** (69 / 78) | Hallucinated figure in prose text not matching the confusion matrix. | `expect(pe.recall).toBe(0.8846); expect(pe.recall).not.toBe(0.926);` |
| **Public Tender Recall** | **66.7%** | **100.0%** (20 / 20) | Hallucinated figure in prose text; all 20 TED notices were captured by rule. | `expect(pt.recall).toBe(1); expect(pt.recall).not.toBe(0.667);` |
| **Source Counts** | TED: 50, Freelancer: 50, WN: 30, Arbeitnow: 25, Remotive: 10, WWR: 10, HN: 10 | Freelancer: 55, WN: 25, WWR: 25, Arbeitnow: 25, TED: 20, HN: 19, Remotive: 16 | Fabricated rounded source table in markdown text. | Strict equality checks per source key in `METRIC_RECALCULATION.json`. |
| **Freelancer #40818850 Budget** | `$250 - $750 USD` | `$ 15 - 25 (per hour) USD` | Converted hourly project to fictitious fixed budget in commercial table. | Asserts raw budget string contains `$ 15 - 25 (per hour)` and `HOURLY`. |
| **Freelancer #40818836 Budget** | `€1,000 - €1,500 EUR` | `€ 250 - 750 (fixed price) EUR` | Arbitrarily inflated fixed budget in commercial table. | Asserts raw budget string contains `€ 250 - 750 (fixed price)`. |
| **Freelancer #40818807 Budget** | `$1,500 - $3,000 USD` | `₹ 12500 - 37500 (fixed price) INR` | Arbitrarily converted Indian Rupee budget to higher USD figure. | Asserts raw budget string contains `₹ 12500 - 37500` and `INR`. |
| **Freelancer #40818764 Budget** | `$750 - $1,500 USD` | `$ 250 - 750 (fixed price) USD` | Arbitrarily inflated fixed budget in commercial table. | Asserts raw budget string contains `$ 250 - 750 (fixed price)`. |

