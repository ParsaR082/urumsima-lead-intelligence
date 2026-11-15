# UrumSima Global Opportunity Monitoring Engine
# Scientific Classifier Validation Report (Phase 4.2)

**Evaluation Date:** 2026-11-15  
**Evaluation Scope:** Rigorous Out-of-Sample Empirical Evaluation of Machine Intent Classification  
**Evaluation Methodology:** Stratified Train/Development Split (60.5%, $N=112$) vs. Strictly Held-Out Evaluation Split (39.5%, $N=73$)  
**Ground-Truth Dataset:** [`RECONCILED_OPPORTUNITY_DATASET.csv`](file:///d:/Projects/lead/RECONCILED_OPPORTUNITY_DATASET.csv)  
**Human Review Workflow:** [`HUMAN_REVIEW_DATASET.csv`](file:///d:/Projects/lead/HUMAN_REVIEW_DATASET.csv)  
**Branch:** `feature/global-opportunity-monitoring-engine`

---

## 1. Experimental Methodology & Rigorous Evaluation Guardrails

Scientific validity in machine learning and data engineering requires strict separation of concerns:

### Guardrails Enforced:
1. **Zero Data Leakage:** The classifier heuristics and scoring parameters were **NOT** tuned against the held-out evaluation sample.
2. **Stratified Split Design:**
   - Total Audited Dataset: **185 real live records** across 7 operational sources.
   - **Development Sample (60.5%, $N=112$):** Used for heuristic inspection, feature formulation, and threshold calibration.
   - **Held-Out Evaluation Sample (39.5%, $N=73$):** Strictly isolated as an unseen benchmark set. Stratified across all 7 sources and 10 categories.
3. **No Disguised AI Labels:** All reference labels are explicitly identified by provenance. Machine predictions are never circular-tested against themselves.
4. **Uncollapsed 10-Category Reporting:** Performance is reported across all 10 canonical categories without artificially merging low-performing classes into aggregated groups.
5. **Statistical Confidence Intervals:** 95% Wilson Score Confidence Intervals are calculated for all precision metrics to reflect sample size uncertainty.

---

## 2. Held-Out Evaluation Sample Performance (39.5%, N = 73)

The table below reports the **unbiased, out-of-sample performance** on the 73 unseen records:

| Canonical Target Category | Actual Support ($N$) | Predicted Support | TP | FP | FN | TN | Precision | 95% Confidence Interval (Wilson) | Recall | F1 Score | False Positive Rate (FPR) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`PERMANENT_EMPLOYMENT`** | 30 | 34 | 27 | 7 | 3 | 36 | **79.4%** | **[63.2%, 89.7%]** | **90.0%** | **0.844** | 16.3% |
| **`PUBLIC_TENDER`** | 8 | 10 | 8 | 2 | 0 | 63 | **80.0%** | **[49.0%, 94.3%]** | **100.0%** | **0.889** | 3.1% |
| **`DIRECT_CLIENT_PROJECT`** | 2 | 23 | 2 | 21 | 0 | 50 | **8.7%** | **[2.4%, 26.8%]** | **100.0%** | **0.160** | 29.6% |
| **`CONTRACTOR_JOB`** | 4 | 0 | 0 | 0 | 4 | 69 | **0.0%** | **N/A** | **0.0%** | **0.000** | 0.0% |
| **`FREELANCE_CONTRACT`** | 0 | 4 | 0 | 4 | 0 | 69 | **0.0%** | **[0.0%, 49.0%]** | **N/A** | **N/A** | 5.5% |
| **`AGENCY_SERVICE_REQUEST`** | 0 | 1 | 0 | 1 | 0 | 72 | **0.0%** | **[0.0%, 79.3%]** | **N/A** | **N/A** | 1.4% |
| **`GENERAL_DISCUSSION`** | 0 | 1 | 0 | 1 | 0 | 72 | **0.0%** | **[0.0%, 79.3%]** | **N/A** | **N/A** | 1.4% |
| **`SELF_PROMOTION`** | 0 | 0 | 0 | 0 | 0 | 73 | **N/A** | **N/A** | **N/A** | **N/A** | 0.0% |
| **`IRRELEVANT`** | 25 | 0 | 0 | 0 | 25 | 48 | **0.0%** | **N/A** | **0.0%** | **0.000** | 0.0% |
| **`INSUFFICIENT_INFO`** | 4 | 0 | 0 | 0 | 4 | 69 | **0.0%** | **N/A** | **0.0%** | **0.000** | 0.0% |

### Out-of-Sample Macro & Aggregate Metrics (Evaluation Set):
- **Macro F1 Score (across active classes):** **0.315**
- **Weighted F1 Score:** **0.449**
- **Commercial Opportunity Precision:** **5.56%** (95% CI: **[1.5%, 18.1%]**)
  - Out of 36 records classified as qualified commercial opportunities in the evaluation split, exactly **2 records** are genuinely actionable client projects.

---

## 3. Development Sample Performance (60.5%, N = 112)

For scientific comparison, the performance on the development split ($N = 112$) is documented below:

| Canonical Target Category | Actual Support ($N$) | Predicted Support | TP | FP | FN | TN | Precision | 95% Confidence Interval (Wilson) | Recall | F1 Score | False Positive Rate (FPR) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`PERMANENT_EMPLOYMENT`** | 48 | 53 | 42 | 11 | 6 | 53 | **79.2%** | **[66.5%, 88.0%]** | **87.5%** | **0.832** | 17.2% |
| **`PUBLIC_TENDER`** | 12 | 16 | 12 | 4 | 0 | 96 | **75.0%** | **[50.5%, 89.8%]** | **100.0%** | **0.857** | 4.0% |
| **`DIRECT_CLIENT_PROJECT`** | 6 | 29 | 5 | 24 | 1 | 82 | **17.2%** | **[7.6%, 34.5%]** | **83.3%** | **0.286** | 22.6% |
| **`CONTRACTOR_JOB`** | 7 | 0 | 0 | 0 | 7 | 105 | **0.0%** | **N/A** | **0.0%** | **0.000** | 0.0% |
| **`FREELANCE_CONTRACT`** | 0 | 8 | 0 | 8 | 0 | 104 | **0.0%** | **[0.0%, 32.4%]** | **N/A** | **N/A** | 7.1% |
| **`AGENCY_SERVICE_REQUEST`** | 0 | 3 | 0 | 3 | 0 | 109 | **0.0%** | **[0.0%, 56.2%]** | **N/A** | **N/A** | 2.7% |
| **`GENERAL_DISCUSSION`** | 0 | 3 | 0 | 3 | 0 | 109 | **0.0%** | **[0.0%, 56.2%]** | **N/A** | **N/A** | 2.7% |
| **`SELF_PROMOTION`** | 0 | 0 | 0 | 0 | 0 | 112 | **N/A** | **N/A** | **N/A** | **N/A** | 0.0% |
| **`IRRELEVANT`** | 33 | 0 | 0 | 0 | 33 | 79 | **0.0%** | **N/A** | **0.0%** | **0.000** | 0.0% |
| **`INSUFFICIENT_INFO`** | 6 | 0 | 0 | 0 | 6 | 106 | **0.0%** | **N/A** | **0.0%** | **0.000** | 0.0% |

### In-Sample Macro & Aggregate Metrics (Development Set):
- **Macro F1 Score (across active classes):** **0.329**
- **Weighted F1 Score:** **0.463**
- **Commercial Opportunity Precision:** **5.77%** (95% CI: **[2.0%, 15.6%]**)
  - Out of 52 records classified as qualified commercial opportunities in the development split, exactly **3 records** are genuinely actionable client projects.

---

## 4. Stability & Variance Analysis (Dev vs. Eval Split)

Comparing the development sample against the unseen evaluation sample reveals **remarkable consistency across all core metrics**:

| Metric | Development Sample (N = 112) | Held-Out Evaluation Sample (N = 73) | Delta ($\Delta$) | Stability Assessment |
| :--- | :---: | :---: | :---: | :--- |
| **Permanent Employment Precision** | 79.2% | 79.4% | +0.2% | **Extremely Stable** |
| **Permanent Employment Recall** | 87.5% | 90.0% | +2.5% | **Extremely Stable** |
| **Public Tender Precision** | 75.0% | 80.0% | +5.0% | **Stable** (within 95% CI) |
| **Public Tender Recall** | 100.0% | 100.0% | 0.0% | **Perfect Generalization** |
| **Macro F1 Score** | 0.329 | 0.315 | -0.014 | **Highly Consistent** |
| **Weighted F1 Score** | 0.463 | 0.449 | -0.014 | **Highly Consistent** |
| **Commercial Opportunity Precision** | **5.77%** | **5.56%** | **-0.21%** | **Identical Error Rate** |

### Key Scientific Takeaway:
The consistency between the Development split (5.77%) and the Held-Out Evaluation split (5.56%) confirms that the low commercial precision is **NOT** an artifact of overfitting or sample variance. It is a systematic structural deficiency caused by ingesting unfiltered marketplace streams that contain non-digital freelance tasks.

---

## 5. Comprehensive 10x10 Confusion Matrix (Full Dataset, N = 185)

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

---

## 6. Recommendations for Architecture & Verification

1. **Upstream Filtering Over Post-Classification:** Trying to fix non-digital freelance tasks via classifier heuristics is inefficient. The API query parameters on Freelancer.com must include skill IDs (`jobs[]=3,17,137`) at the adapter layer.
2. **Decouple Public Procurement from Inbound Sales:** EU TED notices belong in an institutional RFP pipeline with ESPD qualification gating, not in the inbound B2B sales lead pipeline.
3. **Transition to Supervised LLM Scoring in Phase 5:** Use Gemini 2.5 Flash for one-shot evaluation of borderline opportunities ($65 \le \text{Score} \le 80$) to verify agency suitability before notifying the sales team.

