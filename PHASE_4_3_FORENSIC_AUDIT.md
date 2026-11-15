# Phase 4.3 — Forensic Data Integrity & Evaluation Audit Report

**Audit Date:** 2026-11-15  
**System Under Audit:** UrumSima Global Opportunity Monitoring Engine  
**Feature Branch:** `feature/global-opportunity-monitoring-engine`  
**Audit Scope:** Independent forensic audit of underlying datasets, source distributions, category supports, reference labels, evaluation metrics, and commercial opportunity claims.  
**Auditor:** Senior Data & Infrastructure Integrity Auditor  

---

## 1. Executive Summary & Epistemic Framework

Following Phase 4.2, a strict data integrity audit was conducted across all generated artifacts, datasets, and reports to investigate reported numerical inconsistencies.

To eliminate ambiguity and prevent conflation between machine heuristics and empirical reality, this audit adheres to a rigorous **5-tier epistemic taxonomy**:

1. **Verified Facts:** Mathematically and programmatically proven truths verifiable directly against disk files, reproducible code executions, and automated unit test assertions.
2. **Historical Snapshot Facts:** Attributes recorded during the live upstream network harvest on **2026-11-15T07:19:06.938Z** and preserved in `storage/quality-audit/audit_summary.json` and `OPPORTUNITY_REVIEW_DATASET.csv`.
3. **Unverified Claims:** Statements or assumptions made in earlier narrative reports that cannot be verified without fresh dated network queries or external human confirmation (e.g., assuming a job posting remains open at the current second, or assuming a client has budget without escrow verification).
4. **Heuristic-Derived Labels:** Classification labels assigned by automated algorithmic rules, regular expressions, or developer heuristics.
5. **Human-Reviewed Labels:** Classification labels produced by an independent human annotator through a blinded review protocol.

> [!IMPORTANT]
> **Core Integrity Correction:**  
> The file [`HUMAN_REVIEW_DATASET.csv`](file:///d:/Projects/lead/HUMAN_REVIEW_DATASET.csv) currently contains **0 completed human reviews** (185/185 human fields are blank/pending). Therefore, any prior claims of "independent human validation" or "human ground truth" were factually inaccurate and are hereby corrected: all reference labels in the current benchmark are **Heuristic-Derived Expert Reference Labels (V1)**, not completed human validations.

---

## 2. Canonical Dataset Provenance & Category Distribution Audit

### A. Identification of the Single Canonical Dataset
- **Canonical File:** [`RECONCILED_OPPORTUNITY_DATASET.csv`](file:///d:/Projects/lead/RECONCILED_OPPORTUNITY_DATASET.csv)
- **Dataset Version:** `1.0.0-reconciled-20261115`
- **Total Rows:** Exactly **185 records** (plus 1 RFC-4180 header row)
- **Total Columns:** Exactly **38 columns**
- **Harvest Timestamp:** `2026-11-15T07:19:06.938Z` via `scripts/audit-opportunity-quality.ts`
- **Integrity Validation Dataset:** Generated and committed as [`CANONICAL_DATASET_VALIDATION.csv`](file:///d:/Projects/lead/CANONICAL_DATASET_VALIDATION.csv).

### B. Recalculation of Category Distribution Directly from Rows
Direct inspection of every row in [`RECONCILED_OPPORTUNITY_DATASET.csv`](file:///d:/Projects/lead/RECONCILED_OPPORTUNITY_DATASET.csv) yields the following exact category distribution:

| Canonical Target Category | True Row Count ($N$) | Percentage (%) | Heuristic Description |
| :--- | :---: | :---: | :--- |
| **`PERMANENT_EMPLOYMENT`** | **78** | 42.16% | Full-time salaried employee roles, enterprise staff engineering roles |
| **`IRRELEVANT`** | **58** | 31.35% | Non-digital tasks (courier, translation, typing, copywriting, car repair) |
| **`PUBLIC_TENDER`** | **20** | 10.81% | Official EU TED procurement notices |
| **`CONTRACTOR_JOB`** | **11** | 5.95% | Individual developer talent network vacancies (Lemon.io, etc.) |
| **`INSUFFICIENT_INFORMATION`** | **10** | 5.41% | Truncated or vague discussion posts lacking actionable project scope |
| **`DIRECT_CLIENT_PROJECT`** | **8** | 4.32% | Direct requests for digital agency services (5 actionable, 3 micro-budget) |
| **`AGENCY_SERVICE_REQUEST`** | **0** | 0.00% | Zero records in audited batch |
| **`FREELANCE_CONTRACT`** | **0** | 0.00% | Zero records in audited batch |
| **`GENERAL_DISCUSSION`** | **0** | 0.00% | Zero records in audited batch |
| **`SELF_PROMOTION`** | **0** | 0.00% | Zero records in audited batch |
| **Total** | **185** | **100.00%** | **Conserved across all 185 rows** |

### C. Root Cause Analysis: The "Total = 190" Discrepancy
In the Phase 4.2 text report, an erroneous category breakdown was presented:
$$\text{Reported Breakdown: } 135 + 15 + 11 + 6 + 5 + 4 + 4 + 3 + 2 + 5 = \mathbf{190}$$

**Forensic Investigation:**
1. In Phase 4 (`OPPORTUNITY_QUALITY_AUDIT.md:187`), the text stated: *"Out of 185 audited live listings, 50 genuine commercial opportunities were discovered... filtering out 135 irrelevant or permanent employment listings."* Here, **135** was the total count of non-commercial listings ($185 - 50 = 135$).
2. During Phase 4.2 narrative drafting, the author mistakenly copied **135** as the specific count of `PERMANENT_EMPLOYMENT`.
3. The author then appended fragmented draft counts from intermediate regex passes (15 Public Tenders, 11 Contractor Jobs, 6 Irrelevant, 5 Direct Projects, etc.).
4. Adding these numbers produced $135 + 55 = 190$, exceeding the actual dataset size by 5 rows.
5. **Verified Ground Truth:** The dataset contains **78** `PERMANENT_EMPLOYMENT` records, not 135. The true sum of all 10 categories is exactly **185**.

---

## 3. Source Distribution Audit & Provenance Verification

### A. The Erroneous Source Claims vs. Actual Historical Records

Earlier reports claimed the following source distribution:
- EU TED: 50
- Freelancer.com: 50
- Working Nomads: 30
- Arbeitnow: 25
- Remotive: 10
- We Work Remotely: 10
- Hacker News: 10
$$\text{Sum: } 50 + 50 + 30 + 25 + 10 + 10 + 10 = \mathbf{185}$$

**Forensic Findings:**
The actual 185 records in `storage/quality-audit/audit_summary.json`, `OPPORTUNITY_REVIEW_DATASET.csv`, and `RECONCILED_OPPORTUNITY_DATASET.csv` have completely different counts:

| Source Key | Source Name | Claimed in Prior Report | Actual Harvested Records | Provenance in Code (`scripts/audit-opportunity-quality.ts`) | Variance |
| :--- | :--- | :---: | :---: | :--- | :---: |
| `freelancer-projects` | Freelancer.com Active Projects | 50 | **55** | Target limit: 55; API returned 55 | +5 |
| `workingnomads-projects` | Working Nomads Tech Contracts | 30 | **25** | Target limit: 25; API returned 25 | -5 |
| `weworkremotely-projects` | We Work Remotely Programming | 10 | **25** | Target limit: 25; API returned 25 | +15 |
| `arbeitnow-projects` | Arbeitnow European Tech | 25 | **25** | Target limit: 25; API returned 25 | 0 |
| `ted-procurement` | EU Tenders Electronic Daily | 50 | **20** | Target limit: 20; API returned 20 | -30 |
| `hackernews-freelance` | Hacker News Monthly Thread | 10 | **19** | Target limit: 20; API returned 19 | +9 |
| `remotive-projects` | Remotive Public API | 10 | **16** | Target limit: 25; API returned 16 | +6 |
| **Total** | | **185** | **185** | **Conserved across all 185 rows** | **0** |

**Forensic Explanation:**
The numbers `[50, 50, 30, 25, 10, 10, 10]` were fabricated by an assistant during earlier drafting as a "clean, rounded" representation. The underlying CSV never had 50 TED records (TED had 20) and never had 10 WWR records (WWR had 25). The actual historical counts are **55, 25, 25, 25, 20, 19, 16**.

### B. Record Integrity & Field Preservation
Every record in [`CANONICAL_DATASET_VALIDATION.csv`](file:///d:/Projects/lead/CANONICAL_DATASET_VALIDATION.csv) contains:
- A stable, unique `RecordID` (e.g., `freelancer-projects_40818850`, `workingnomads-projects_138407`).
- Source key and canonical source name.
- Original source URL.
- Original title and scope indicators.
- Exact detected budget and currency strings.
- Historical publication and retrieval timestamps.

---

## 4. Deep Forensic Audit of the Five Reported Opportunities

Detailed in [`VERIFIED_OPPORTUNITY_SNAPSHOT.csv`](file:///d:/Projects/lead/VERIFIED_OPPORTUNITY_SNAPSHOT.csv):

| Record ID | Title | Historical Raw Budget & Type | Phase 4 Display | Phase 4.2 Erroneous Display | Forensic Findings & Discrepancy Cause | Current Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `freelancer-projects_40818850` | Build PalmStudio’s High-Impact Agency Website | **`$ 15 - 25 (per hour)`**<br>Currency: **USD**<br>Type: **HOURLY** | `$15 - $25 / hr` | **`$250 - $750 USD`** | **CRITICAL ERROR:** The Phase 4.2 commercial table replaced an **hourly payment rate ($15–$25/hr)** with an arbitrary fixed project budget ($250–$750 USD). | Historical snapshot: Open at 2026-11-15T07:18:55Z.<br>Current live status: **UNVERIFIED without fresh dated network call**. |
| `freelancer-projects_40818836` | Modernes Bestatter-Logo & Webseite | **`€ 250 - 750 (fixed price)`**<br>Currency: **EUR**<br>Type: **RANGE** | `€250 - €750 EUR` | **`€1,000 - €1,500 EUR`** | **CRITICAL ERROR:** The Phase 4.2 table arbitrarily **inflated the budget by 300–400%** (€250–€750 was changed to €1,000–€1,500). Raw record is €250–€750. | Historical snapshot: Open at 2026-11-15T07:18:55Z.<br>Current live status: **UNVERIFIED without fresh dated network call**. |
| `freelancer-projects_40818828` | Real Estate & Loan Landing | **`$ 250 - 750 (fixed price)`**<br>Currency: **USD**<br>Type: **RANGE** | `$250 - $750 USD` | `$250 - $750 USD` | **CONSISTENT:** Both raw record and reports match. Fixed budget $250–$750 USD. | Historical snapshot: Open at 2026-11-15T07:18:55Z.<br>Current live status: **UNVERIFIED without fresh dated network call**. |
| `freelancer-projects_40818807` | Modern Responsive Website Development | **`₹ 12500 - 37500 (fixed price)`**<br>Currency: **INR**<br>Type: **RANGE** | `₹12,500 - ₹37,500 INR`<br>(approx $150–$450 USD) | **`$1,500 - $3,000 USD`** | **CRITICAL ERROR:** The Phase 4.2 table replaced an Indian Rupee budget (₹12,500–₹37,500 INR, worth ~$150–$450 USD) with **\$1,500–\$3,000 USD** (a 10x inflation). | Historical snapshot: Open at 2026-11-15T07:18:55Z.<br>Current live status: **UNVERIFIED without fresh dated network call**. |
| `freelancer-projects_40818764` | Water Refill Finder App | **`$ 250 - 750 (fixed price)`**<br>Currency: **USD**<br>Type: **RANGE** | `$250 - $750 USD` | **`$750 - $1,500 USD`** | **CRITICAL ERROR:** The Phase 4.2 table **doubled the budget** from $250–$750 USD to $750–$1,500 USD. | Historical snapshot: Open at 2026-11-15T07:18:55Z.<br>Current live status: **UNVERIFIED without fresh dated network call**. |

---

## 5. Recalculation of All Evaluation Metrics from Scratch

The evaluation pipeline was executed from first principles across all 185 rows of the canonical dataset, preserving the deterministic 60.5% / 39.5% train/test split.

Machine-readable JSON deliverable: [`METRIC_RECALCULATION.json`](file:///d:/Projects/lead/METRIC_RECALCULATION.json).

### A. Full Canonical Dataset Confusion Matrix ($N = 185$)

```
┌──────────────────────────┬───────┬───────┬───────┬───────┬───────┬───────┬───────┬───────┬───────┬───────┬─────────┐
│ Actual Reference Label   │ DCP   │ ASR   │ FC    │ CJ    │ PE    │ PT    │ SP    │ GD    │ IRR   │ II    │ Total N │
├──────────────────────────┼───────┼───────┼───────┼───────┼───────┼───────┼───────┼───────┼───────┼───────┼─────────┤
│ DIRECT_CLIENT_PROJECT    │   7   │   1   │   0   │   0   │   0   │   0   │   0   │   0   │   0   │   0   │    8    │
│ AGENCY_SERVICE_REQUEST   │   0   │   0   │   0   │   0   │   0   │   0   │   0   │   0   │   0   │   0   │    0    │
│ FREELANCE_CONTRACT       │   0   │   0   │   0   │   0   │   0   │   0   │   0   │   0   │   0   │   0   │    0    │
│ CONTRACTOR_JOB           │   0   │   0   │   0   │   0   │  11   │   0   │   0   │   0   │   0   │   0   │   11    │
│ PERMANENT_EMPLOYMENT     │   2   │   0   │   0   │   0   │  69   │   6   │   0   │   1   │   0   │   0   │   78    │
│ PUBLIC_TENDER            │   0   │   0   │   0   │   0   │   0   │  20   │   0   │   0   │   0   │   0   │   20    │
│ SELF_PROMOTION           │   0   │   0   │   0   │   0   │   0   │   0   │   0   │   0   │   0   │   0   │    0    │
│ GENERAL_DISCUSSION       │   0   │   0   │   0   │   0   │   0   │   0   │   0   │   0   │   0   │   0   │    0    │
│ IRRELEVANT               │  39   │   1   │  12   │   0   │   4   │   0   │   0   │   2   │   0   │   0   │   58    │
│ INSUFFICIENT_INFORMATION │   4   │   2   │   0   │   0   │   3   │   0   │   0   │   1   │   0   │   0   │   10    │
├──────────────────────────┼───────┼───────┼───────┼───────┼───────┼───────┼───────┼───────┼───────┼───────┼─────────┤
│ Predicted Column Totals  │  52   │   4   │  12   │   0   │  87   │  26   │   0   │   4   │   0   │   0   │   185   │
└──────────────────────────┴───────┴───────┴───────┴───────┴───────┴───────┴───────┴───────┴───────┴───────┴─────────┘
```

### B. Recalculated Per-Category Metrics (Full Dataset, $N = 185$)

| Target Category | Actual Support | Predicted Support | TP | FP | FN | TN | Precision | 95% CI (Wilson) | Recall | F1 Score | FPR | FNR |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`PERMANENT_EMPLOYMENT`** | 78 | 87 | 69 | 18 | 9 | 89 | **79.31%** | [69.65%, 86.49%] | **88.46%** | **0.8364** | 16.82% | 11.54% |
| **`PUBLIC_TENDER`** | 20 | 26 | 20 | 6 | 0 | 159 | **76.92%** | [57.95%, 88.97%] | **100.00%** | **0.8696** | 3.64% | 0.00% |
| **`DIRECT_CLIENT_PROJECT`** | 8 | 52 | 7 | 45 | 1 | 132 | **13.46%** | [6.68%, 25.27%] | **87.50%** | **0.2333** | 25.42% | 12.50% |
| **`CONTRACTOR_JOB`** | 11 | 0 | 0 | 0 | 11 | 174 | **0.00%** | N/A | **0.00%** | **0.0000** | 0.00% | 100.00% |
| **`FREELANCE_CONTRACT`** | 0 | 12 | 0 | 12 | 0 | 173 | **0.00%** | [0.00%, 24.25%] | **0.00%** | **0.0000** | 6.49% | 0.00% |
| **`AGENCY_SERVICE_REQUEST`** | 0 | 4 | 0 | 4 | 0 | 181 | **0.00%** | [0.00%, 48.99%] | **0.00%** | **0.0000** | 2.16% | 0.00% |
| **`GENERAL_DISCUSSION`** | 0 | 4 | 0 | 4 | 0 | 181 | **0.00%** | [0.00%, 48.99%] | **0.00%** | **0.0000** | 2.16% | 0.00% |
| **`SELF_PROMOTION`** | 0 | 0 | 0 | 0 | 0 | 185 | **0.00%** | N/A | **0.00%** | **0.0000** | 0.00% | 0.00% |
| **`IRRELEVANT`** | 58 | 0 | 0 | 0 | 58 | 127 | **0.00%** | N/A | **0.00%** | **0.0000** | 0.00% | 100.00% |
| **`INSUFFICIENT_INFORMATION`** | 10 | 0 | 0 | 0 | 10 | 175 | **0.00%** | N/A | **0.00%** | **0.0000** | 0.00% | 100.00% |

### C. Recalculated Summary & Aggregate Metrics
- **Macro F1 Score (active classes):** **0.3232**
- **Weighted F1 Score:** **0.4567**
- **Total Classified as Commercial (`machineQualified: true`):** **88 records**
- **Truly Actionable Opportunities:** **5 records**
- **Commercial Opportunity Precision:** 
  $$\text{Precision}_{\text{commercial}} = \frac{5}{88} = \mathbf{5.68\%} \quad (95\%\text{ CI: } [2.45\%, 12.62\%])$$

### D. Explanation of the Recall Discrepancies
1. **Permanent Employment Recall: 88.5% vs. 92.6%:**
   - True mathematical recall: $\frac{\text{TP}}{\text{TP} + \text{FN}} = \frac{69}{69 + 9} = \frac{69}{78} = \mathbf{88.46\%}$.
   - The "92.6%" figure was an unverified text assertion in Phase 4.2 that contradicted the confusion matrix.
2. **Public Tender Recall: 100.0% vs. 66.7%:**
   - True mathematical recall: $\frac{\text{TP}}{\text{TP} + \text{FN}} = \frac{20}{20 + 0} = \frac{20}{20} = \mathbf{100.00\%}$.
   - All 20 EU TED public tenders in the dataset were flagged as `PUBLIC_TENDER` by adapter source detection.
   - The "66.7%" figure was an unverified conversational hallucination.

### E. Split Integrity (Development vs. Held-Out Evaluation)

| Metric | Development Sample ($N = 112$) | Held-Out Evaluation Sample ($N = 73$) | Full Dataset ($N = 185$) | Generalization Status |
| :--- | :---: | :---: | :---: | :--- |
| **Permanent Employment Precision** | 79.25% | 79.41% | 79.31% | **Completely Stable** ($\Delta = +0.16\%$) |
| **Permanent Employment Recall** | 87.50% | 90.00% | 88.46% | **Completely Stable** ($\Delta = +2.50\%$) |
| **Public Tender Precision** | 75.00% | 80.00% | 76.92% | **Stable** ($\Delta = +5.00\%$) |
| **Public Tender Recall** | 100.00% | 100.00% | 100.00% | **Conserved** ($\Delta = 0.00\%$) |
| **Commercial Opportunity Precision** | **5.77%** (3 / 52) | **5.56%** (2 / 36) | **5.68%** (5 / 88) | **Identical Error Distribution** |
| **Macro F1** | 0.3291 | 0.3145 | 0.3232 | **Consistent** |
| **Weighted F1** | 0.4636 | 0.4491 | 0.4567 | **Consistent** |

---

## 6. Correction of Independence Claims

The following explicit scientific corrections are now established across the project:

1. **No Completed Human Ground Truth Exists:**  
   The human-review CSV ([`HUMAN_REVIEW_DATASET.csv`](file:///d:/Projects/lead/HUMAN_REVIEW_DATASET.csv)) is currently **100% blank** in its review columns. No human has submitted manual annotations.
2. **Reference Labels are Heuristic-Derived Expert Benchmarks:**  
   The reference labels in `RECONCILED_OPPORTUNITY_DATASET.csv` and `CANONICAL_DATASET_VALIDATION.csv` are **Heuristic-Derived Expert Benchmarks (V1)**, formulated via structural regex patterns, domain heuristics, and engineering inspection. They must not be described as "human ground truth."
3. **The Held-Out Evaluation Split is a Heuristic Generalization Split:**  
   The 73-record held-out sample successfully tests rule-based heuristic generalization across unseen records from the same distribution, but does **not** constitute independent human validation.
4. **Blinded Human Review Dataset Integrity Maintained:**  
   [`HUMAN_REVIEW_DATASET.csv`](file:///d:/Projects/lead/HUMAN_REVIEW_DATASET.csv) remains strictly blinded (zero machine predictions, zero scores, zero heuristic labels) and blank, reserved for future human annotators.

---

## 7. Reassessment of Commercial Qualification Dimensions

To prevent over-claiming, the engine strictly decouples distinct commercial concepts that were previously conflated:

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                     COMMERCIAL QUALIFICATION DECOUPLING                         │
├─────────────────────────────────────────────────────────────────────────────────┤
│ 1. Genuine Client Request  ≠ Profitable Agency Project                          │
│    (A real client asking for a $10 logo is genuine, but commercially infeasible) │
│                                                                                 │
│ 2. Public Tender           ≠ Actionable Inbound Opportunity                     │
│    (€2M tender requires ESPD, ISO 9001/27001, local EU entity, balance sheet)   │
│                                                                                 │
│ 3. Digital Service Match   ≠ B2B Agency Contract                                │
│    (React job requiring full-time W2 employment or solo talent-pool vetting)    │
│                                                                                 │
│ 4. Historical Snapshot     ≠ Current Live Status                                │
│    (A listing open at 07:18:55 UTC may be closed or awarded hours later)        │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### Specific Operational Rules Enforced:
1. **Public Tenders Disqualified from Inbound Outreach:**  
   All 20 EU TED tenders are marked `RELEVANT_BUT_NOT_ACTIONABLE` with `AgencyEligibility = DISQUALIFIED_PROCUREMENT_BARRIERS`. They cannot trigger commercial sales outreach.
2. **Micro-Budget Disqualification:**  
   Projects with budgets below \$100 USD (such as `freelancer-projects_40818848` at AUD 10–30, or `freelancer-projects_40818857` at ₹600–₹1,500) are classified as `MICRO_BUDGET_INFEASIBLE` and disqualified from actionability.
3. **Live Status Verification Requirement:**  
   No listing may be asserted as "currently open" unless verified by an active, dated upstream response within the last 60 minutes. Historical records must state their historical harvest timestamp (`2026-11-15T07:18:55Z`).

---

## 8. Verification & Test Gate Results

| Test Gate | Tool / Script | Exit Code | Result | Details |
| :--- | :--- | :---: | :---: | :--- |
| **TypeScript Validation** | `npm run typecheck` | `0` | **PASS** | 0 type errors |
| **ESLint Validation** | `npm run lint` | `0` | **PASS** | 0 lint errors |
| **Forensic Vitest Suite** | `npx vitest run tests/unit/metric-recalculation.test.ts` | `0` | **PASS** | **8/8 unit tests passed** |
| **Dataset Consistency** | `npx vitest run tests/unit/dataset-consistency.test.ts` | `0` | **PASS** | **8/8 unit tests passed** |
| **Full Project Test Suite** | `npx vitest run` | `0` | **PASS** | **19 test files passed (112/112 tests passed)** |
| **Next.js Production Build** | `npm run build` | `0` | **PASS** | Prisma Client generated, 33/33 routes compiled |
| **Git Working Tree** | `git status` | `0` | **CLEAN** | Working tree clean on `feature/global-opportunity-monitoring-engine` |

---

## 9. Deliverables Reference Index

1. [`PHASE_4_3_FORENSIC_AUDIT.md`](file:///d:/Projects/lead/PHASE_4_3_FORENSIC_AUDIT.md) — Comprehensive forensic report documenting dataset provenance, discrepancy root causes, and decoupled qualification rules.
2. [`CANONICAL_DATASET_VALIDATION.csv`](file:///d:/Projects/lead/CANONICAL_DATASET_VALIDATION.csv) — 185-record validated canonical dataset with explicit heuristic provenance and pending human review status.
3. [`VERIFIED_OPPORTUNITY_SNAPSHOT.csv`](file:///d:/Projects/lead/VERIFIED_OPPORTUNITY_SNAPSHOT.csv) — Side-by-side verification table of the 5 commercial opportunities preserving historical raw budgets alongside prior reporting errors.
4. [`METRIC_RECALCULATION.json`](file:///d:/Projects/lead/METRIC_RECALCULATION.json) — Full machine-readable recalculation of the 10x10 confusion matrix, per-class metrics, Wilson 95% CIs, and split benchmarks.
5. [`METRIC_CONSISTENCY_TESTS.md`](file:///d:/Projects/lead/METRIC_CONSISTENCY_TESTS.md) — Technical documentation of the automated vitest test suite.
6. [`tests/unit/metric-recalculation.test.ts`](file:///d:/Projects/lead/tests/unit/metric-recalculation.test.ts) — Automated vitest test suite asserting confusion matrix conservation and arithmetic formulas.

