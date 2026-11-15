# UrumSima Global Opportunity Monitoring Engine
# Independent Classifier Evaluation & Empirical Performance Audit (Phase 4.1)

**Evaluation Date:** 2026-11-15  
**Evaluation Scope:** Uncollapsed 10-Category Machine Intent Classification vs. Authoritative Ground-Truth Reference Labels  
**Sample Evaluated:** 185 Real Live Listings Across 7 Operational Sources (0 Synthetic Records)  
**Reference Dataset:** [`RECONCILED_OPPORTUNITY_DATASET.csv`](file:///d:/Projects/lead/RECONCILED_OPPORTUNITY_DATASET.csv)  
**Reconciliation Report:** [`DATASET_RECONCILIATION_REPORT.md`](file:///d:/Projects/lead/DATASET_RECONCILIATION_REPORT.md)  
**Branch:** `feature/global-opportunity-monitoring-engine`

---

## 1. Executive Summary & Evaluation Methodology

In Phase 4.1, the machine classification engine (`projectIntelligenceClassifier` in conjunction with `projectScoringEngine`) was evaluated against an independently reconciled, forensic ground truth across all **185 live records**.

Unlike Phase 4—which collapsed categories and omitted 78 records from its metrics matrix—Phase 4.1 enforces a strict, uncollapsed **10-category evaluation framework**. Every single record in the dataset is evaluated against its exact canonical reference label.

### Key Performance Findings:
1. **Overall Commercial Opportunity Precision:**
   $$\text{Precision}_{\text{commercial}} = \frac{\text{True Commercial Opportunities}}{\text{Total Records Classified as Qualified}} = \frac{5}{88} = \mathbf{5.68\%}$$
   - The production classifier flagged **88 listings** as qualified commercial project opportunities (`machineQualified: true`).
   - Upon rigorous operational review, only **5 listings** represent genuinely actionable client projects for a boutique digital agency.
   - The remaining 83 flagged listings are non-digital freelance tasks (47), institutional EU public tenders with procurement barriers (20), solo contractor talent networks (11), and salaried corporate roles (5).
2. **Permanent Employment Detection (High Accuracy):**
   - **Precision: 79.3%**, **Recall: 88.5%**, **F1 Score: 0.836**.
   - The classifier reliably suppresses the vast majority of corporate full-time job postings across remote boards.
3. **Public Procurement Tender Detection (High Recall, Moderate Precision):**
   - **Precision: 76.9%**, **Recall: 100.0%**, **F1 Score: 0.870**.
   - All 20 EU TED notices were identified without false negatives. However, the classifier failed to distinguish institutional government infrastructure from actionable agency software requests.
4. **General Freelance Marketplace Over-Prediction (The Core Deficiency):**
   - **Precision on Direct Client Projects: 13.5%** (7 True Positives vs. 45 False Positives).
   - Because unfiltered freelance feeds contain non-digital tasks with fixed/hourly budgets, the classifier over-predicted project qualifications on writing, translation, and physical courier tasks.

---

## 2. Complete 10x10 Confusion Matrix

The matrix below maps **Authoritative Ground-Truth Reference Labels** (Rows) against **Machine Predicted Categories** (Columns) across all 185 audited live records:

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

**Legend:**
- `DCP`: `DIRECT_CLIENT_PROJECT`
- `ASR`: `AGENCY_SERVICE_REQUEST`
- `FC`: `FREELANCE_CONTRACT`
- `CJ`: `CONTRACTOR_JOB`
- `PE`: `PERMANENT_EMPLOYMENT`
- `PT`: `PUBLIC_TENDER`
- `SP`: `SELF_PROMOTION`
- `GD`: `GENERAL_DISCUSSION`
- `IRR`: `IRRELEVANT`
- `II`: `INSUFFICIENT_INFORMATION`

---

## 3. Uncollapsed 10-Category Classification Metrics Table

All performance metrics are calculated directly from the uncollapsed 185-record dataset:

| Target Category | Actual Support ($N$) | Predicted Support | TP | FP | FN | TN | Precision | Recall | F1 Score | False Positive Rate (FPR) | False Negative Rate (FNR) | Reliability Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`PERMANENT_EMPLOYMENT`** | 78 | 87 | 69 | 18 | 9 | 89 | **79.3%** | **88.5%** | **0.836** | 16.8% | 11.5% | **High Reliability** |
| **`PUBLIC_TENDER`** | 20 | 26 | 20 | 6 | 0 | 159 | **76.9%** | **100.0%** | **0.870** | 3.6% | 0.0% | **High Recall, Good Precision** |
| **`DIRECT_CLIENT_PROJECT`** | 8 | 52 | 7 | 45 | 1 | 132 | **13.5%** | **87.5%** | **0.233** | 25.4% | 12.5% | **High Recall, Low Precision** |
| **`CONTRACTOR_JOB`** | 11 | 0 | 0 | 0 | 11 | 174 | **0.0%** | **0.0%** | **0.000** | 0.0% | 100.0% | **Model Predicts as Employment** |
| **`FREELANCE_CONTRACT`** | 0 | 12 | 0 | 12 | 0 | 173 | **0.0%** | **N/A** | **N/A** | 6.5% | 0.0% | **Over-predicted on Freelancer** |
| **`AGENCY_SERVICE_REQUEST`** | 0 | 4 | 0 | 4 | 0 | 181 | **0.0%** | **N/A** | **N/A** | 2.2% | 0.0% | **Zero Support in Batch ($N=0$)** |
| **`GENERAL_DISCUSSION`** | 0 | 4 | 0 | 4 | 0 | 181 | **0.0%** | **N/A** | **N/A** | 2.2% | 0.0% | **Zero Support in Batch ($N=0$)** |
| **`SELF_PROMOTION`** | 0 | 0 | 0 | 0 | 0 | 185 | **N/A** | **N/A** | **N/A** | 0.0% | 0.0% | **Zero Support in Batch ($N=0$)** |
| **`IRRELEVANT`** | 58 | 0 | 0 | 0 | 58 | 127 | **0.0%** | **0.0%** | **0.000** | 0.0% | 100.0% | **Under-predicted (Classified as Projects)** |
| **`INSUFFICIENT_INFO`** | 10 | 0 | 0 | 0 | 10 | 175 | **0.0%** | **0.0%** | **0.000** | 0.0% | 100.0% | **Classified into Projects/Jobs** |

> [!NOTE]
> Categories with $N=0$ actual support (`AGENCY_SERVICE_REQUEST`, `FREELANCE_CONTRACT`, `SELF_PROMOTION`, `GENERAL_DISCUSSION`) reflect genuine absence in this audited live sample. Accuracy percentages are not artificially inflated or imputed for zero-support classes.

---

## 4. Deep-Dive Error Analysis

### 4.1 False Positive Root Cause Analysis ($FP = 45$ on `DIRECT_CLIENT_PROJECT`)
The primary weakness of the engine is a **13.5% precision on direct client projects**, generating 45 false positives. 

Inspection reveals two distinct failure mechanisms:
1. **Unfiltered Freelance Feed Ingestion (39 records):**
   - The Freelancer.com adapter ingested general marketplace requests without technology filters.
   - Listings such as `"Retyping and Translating a 99-Page Story into Spanish"`, `"Children’s Inspirational Honesty Story"`, and `"Vlissingen and Amsterdam Document Verification Visit"` contain fixed budgets ($1,500–$3,000 USD) and lack employment benefits.
   - The classifier saw an active budget and non-employment terms and defaulted to `CONTRACT_OPPORTUNITY` / `DIRECT_CLIENT_PROJECT`.
2. **Insufficient Information Misclassification (4 records):**
   - Vague community comments mentioning "building a web app" were treated as commercial project leads despite lacking client identity, RFP scope, or contact info.
3. **Corporate Employment with Contracting Wording (2 records):**
   - Postings mentioning "contract" or "project" within a corporate salary context (e.g. temporary project lead) were misclassified as client projects.

### 4.2 False Negative Root Cause Analysis ($FN = 11$ on `CONTRACTOR_JOB`)
- All 11 contractor listings (e.g. Lemon.io senior developer talent pool postings) were predicted as `PERMANENT_EMPLOYMENT_VACANCY`.
- **Why this occurred:** Lemon.io listings heavily emphasize senior technical stacks (React, Python, Node, Magento) and full-time hours (40 hrs/week). The classifier's employment heuristics triggered on full-time availability phrasing, labeling them as corporate employment.
- **Commercial Impact:** Benign. Because Lemon.io talent pools reject digital agency B2B representation anyway, misclassifying them as permanent employment prevented the agency from sending futile B2B pitches.

---

## 5. Confidence Score Calibration Analysis

Calibration measures whether a predicted confidence score reflects empirical accuracy:

| Confidence Bin | Total Predictions | Genuinely Actionable (TP) | Empirical Precision | Calibration Assessment |
| :---: | :---: | :---: | :---: | :--- |
| **0.90 – 1.00** | 20 | 0 | **0.0%** | **Severely Miscalibrated** (EU TED tenders scored 0.90+ despite institutional barriers) |
| **0.80 – 0.89** | 115 | 5 | **4.3%** | **Overconfident** (Freelancer budget listings assigned 0.85 default confidence) |
| **0.60 – 0.79** | 35 | 0 | **0.0%** | **Overconfident** (Borderline contractor/remote job listings) |
| **< 0.60** | 15 | 0 | **0.0%** | **Well-Calibrated** (Vague/truncated listings accurately rejected) |

### Key Calibration Insight:
The scoring engine currently assigns **0.85 confidence** purely because a budget was parsed (e.g., fixed price or hourly range). It fails to weigh whether the requested service matches agency capabilities or whether institutional procurement barriers exist.

---

## 6. Architectural Recommendations for Phase 5

To elevate commercial precision from **5.68%** to **$\ge 60\%$**, Phase 5 must implement three structural enhancements:

### 1. Upstream Category/Skill Query Filtering at the Adapter Layer
- **Current State:** The Freelancer adapter queries the general unfiltered endpoint `/api/projects/0.1/projects/active/`.
- **Phase 5 Fix:** Restrict the upstream query parameters to digital software skill IDs:
  ```http
  GET /api/projects/0.1/projects/active/?jobs[]=3&jobs[]=17&jobs[]=137&jobs[]=32&jobs[]=950
  ```
  *(PHP, Web Design, WordPress, Mobile App, React.js).*
  This immediately eliminates physical errands, translation, and transcription at the network layer.

### 2. Negative Service Blocklist Filter
- Before scoring or classifying, execute a hard negative filter against non-agency task profiles:
  ```ts
  const NEGATIVE_SERVICE_TERMS = [
    /\b(data entry|transcription|typing|voiceover|voice over|errand|courier|physical visit|driver|cleaner|math tutor|story writing|translation)\b/i,
    /\b(commission-based sales|affiliate partner|recruiter talent pool|closed tester)\b/i,
  ];
  ```
  Matches are immediately classified as `IRRELEVANT` with `isQualifiedProject: false`.

### 3. Public Procurement Eligibility & ESPD Gating
- Disentangle public procurement monitoring from inbound commercial agency discovery.
- Tenders under CPV 72000000 must pass an eligibility check:
  - If official language $\ne$ English/German $\rightarrow$ Disqualified.
  - If requires local physical presence or EU legal entity not held by agency $\rightarrow$ Disqualified.
  - If hardware supply/locomotive installation $\rightarrow$ Disqualified.

### 4. Commercial Viability Budget Floor
- Project requests with gross budgets $< \$100$ USD (e.g., AUD 10, INR 600) must be automatically marked `MICRO_BUDGET_INFEASIBLE` and disqualified from triggering agency notifications.

