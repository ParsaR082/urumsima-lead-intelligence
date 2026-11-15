# Metric Definitions & Mathematical Foundations (Phase 4.4.1)
## Formal Mathematical Specifications, Denominators, and Record-Level Traceability

**Document Version:** 1.0.0-phase4.4.1  
**Scope:** Evaluation and Commercial Qualification Metrics across Canonical Benchmark (N=185)  
**Baseline Model:** Rule Engine `v2.0-remediated` (Commit `ff00417`)  
**Data Reference:** [`RECONCILED_OPPORTUNITY_DATASET.csv`](file:///d:/Projects/lead/RECONCILED_OPPORTUNITY_DATASET.csv)  

---

## 1. Metric Hierarchy & Structural Decoupling

To prevent the conflation of classification accuracy with commercial viability, Phase 4.4.1 establishes seven distinct, mathematically rigorous metrics. Each metric targets a specific decision boundary:

```mermaid
flowchart TD
    AllListings["1. All Discovered Listings (N=185)"] --> Relevance["Relevant Listing Precision<br/>(Dimension A)"]
    Relevance --> Intent["Client Intent Precision & Recall<br/>(Dimension B: Direct Client Request)"]
    Intent --> CommQual["Commercial Qualification Precision & Recall<br/>(Pipeline Admission: isQualifiedProject)"]
    CommQual --> Actionable["Actionable Opportunity Precision<br/>(Dimension C: Actual B2B Viability)"]
```

---

## 2. Formal Metric Definitions & Formulas

### 2.1 Direct Client Project Precision
* **Definition:** The proportion of records predicted as `DIRECT_CLIENT_PROJECT` that genuinely represent direct client project requests according to reference labels.
* **Formula:**
  $$\text{Precision}_{\text{DIR}} = \frac{TP_{\text{DIR}}}{TP_{\text{DIR}} + FP_{\text{DIR}}}$$
* **Numerator ($TP_{\text{DIR}} = 4$):**
  - `freelancer-projects_40818836`
  - `freelancer-projects_40818807`
  - `freelancer-projects_40818776`
  - `freelancer-projects_40818818`
* **Denominator ($TP_{\text{DIR}} + FP_{\text{DIR}} = 11$):**
  - 4 True Positives + 7 False Positives (`freelancer-projects_40818844`, `freelancer-projects_40814459`, `freelancer-projects_40818826`, `freelancer-projects_40818794`, `remotive-projects_2091158`, `weworkremotely-projects_...dremio`, `hackernews-freelance_50500910`).
* **Calculation:**
  $$\text{Precision}_{\text{DIR}} = \frac{4}{11} \approx 36.36\% \quad (\text{Wilson 95\% CI: } [15.17\%, 64.62\%])$$
* **Limitation:** Reference labels in benchmark are forensic heuristic derivations; definitive precision requires human ground truth.

---

### 2.2 Direct Client Project Recall
* **Definition:** The proportion of actual direct client projects in the benchmark that were successfully captured by the classifier.
* **Formula:**
  $$\text{Recall}_{\text{DIR}} = \frac{TP_{\text{DIR}}}{TP_{\text{DIR}} + FN_{\text{DIR}}}$$
* **Numerator ($TP_{\text{DIR}} = 4$):** 4 captured records.
* **Denominator ($TP_{\text{DIR}} + FN_{\text{DIR}} = 8$):**
  - Total benchmark records with `ReferenceLabel === 'DIRECT_CLIENT_PROJECT'`.
  - 4 False Negatives:
    - `freelancer-projects_40818850` (Routed to `FREELANCE_CONTRACT` due to hourly rate)
    - `freelancer-projects_40818854` (Routed to `IRRELEVANT` due to minimal title)
    - `freelancer-projects_40818846` (Routed to `IRRELEVANT` due to ambiguous scope)
    - `freelancer-projects_40818823` (Routed to `IRRELEVANT` due to lack of digital keywords)
* **Calculation:**
  $$\text{Recall}_{\text{DIR}} = \frac{4}{8} = 50.00\%$$
* **Limitation:** Denominator is bounded by $N=8$ positive examples in the historical snapshot.

---

### 2.3 Commercial Qualification Precision
* **Definition:** The proportion of opportunities admitted into the agency qualification queue (`isQualifiedProject === true`) that are truly actionable business opportunities (`IsTrulyActionable === 'TRUE'`).
* **Formula:**
  $$\text{Precision}_{\text{CommQual}} = \frac{|\{r \mid \text{Qualified}(r) \land \text{TrulyActionable}(r)\}|}{|\{r \mid \text{Qualified}(r)\}|}$$
* **Numerator ($N=3$):**
  1. `freelancer-projects_40818850` (PalmStudio Agency Website)
  2. `freelancer-projects_40818836` (Bestatter Logo & Webseite)
  3. `freelancer-projects_40818807` (Modern Responsive Website)
* **Denominator ($N=8$):**
  - All 8 records with `isQualifiedProject === true` (detailed in `COMMERCIAL_QUALIFICATION_FORENSIC_AUDIT.md`).
* **Calculation:**
  $$\text{Precision}_{\text{CommQual}} = \frac{3}{8} = 37.50\% \quad (\text{Wilson 95\% CI: } [13.68\%, 69.43\%])$$
* **Impact:** 6.6x improvement over legacy baseline ($5.68\% \rightarrow 37.50\%$).

---

### 2.4 Commercial Qualification Recall
* **Definition:** The proportion of all truly actionable business opportunities in the entire benchmark captured by the commercial qualification engine.
* **Formula:**
  $$\text{Recall}_{\text{CommQual}} = \frac{|\{r \mid \text{Qualified}(r) \land \text{TrulyActionable}(r)\}|}{|\{r \mid \text{TrulyActionable}(r)\}|}$$
* **Numerator ($N=3$):** The 3 captured actionable records.
* **Denominator ($N=3$):** In the forensic audit of the 185-record canonical dataset, exactly **3 records** met all commercial criteria (legal B2B eligibility, economic budget feasibility, active status, and technical agency fit).
* **Calculation:**
  $$\text{Recall}_{\text{CommQual}} = \frac{3}{3} = 100.00\%$$
* **Methodological Limitation Notice:** Because the ground-truth actionable count in the canonical dataset is extremely small ($N=3$), this 100% recall figure reflects complete capture of known historical candidates, but carries wide uncertainty. It must NOT be interpreted as guaranteed 100% recall across open web distributions.

---

### 2.5 Relevant Listing Precision (Dimension A)
* **Definition:** The proportion of listings predicted as technically relevant that actually involve digital software, web, mobile, UI/UX, or SEO capabilities.
* **Formula:**
  $$\text{Precision}_{\text{Rel}} = \frac{|\{r \mid \text{PredRelevance}(r) = \text{RELEVANT} \land \text{TrueRelevance}(r) = \text{RELEVANT}\}|}{|\{r \mid \text{PredRelevance}(r) = \text{RELEVANT}\}|}$$
* **Numerator ($N=109$):** Real technical listings (75 corporate IT roles, 20 public IT tenders, 11 contractor roles, 3 client projects).
* **Denominator ($N=124$):** Total records with `res.relevance === 'RELEVANT'`.
* **Calculation:**
  $$\text{Precision}_{\text{Rel}} = \frac{109}{124} \approx 87.90\%$$

---

### 2.6 Client Intent Precision (Dimension B)
* **Definition:** The proportion of listings assigned a commercial purchasing intent (`DIRECT_CLIENT_REQUEST`, `FREELANCE_CONTRACT`, `PUBLIC_TENDER`) that truly represent a client seeking external services rather than internal employment or discussion.
* **Formula:**
  $$\text{Precision}_{\text{Intent}} = \frac{|\{r \mid \text{PredIntent}(r) \in \text{CommercialIntents} \land \text{TrueIntent}(r) \in \text{CommercialIntents}\}|}{|\{r \mid \text{PredIntent}(r) \in \text{CommercialIntents}\}|}$$
* **Numerator ($N=25$):** 20 Public Tenders + 4 Direct Client Projects + 1 Freelance Contract.
* **Denominator ($N=32$):** 20 Tenders + 11 Direct Client Projects + 1 Freelance Contract.
* **Calculation:**
  $$\text{Precision}_{\text{Intent}} = \frac{25}{32} \approx 78.13\%$$

---

### 2.7 Actionable Opportunity Precision (Dimension C)
* **Definition:** The strict commercial yield of the entire discovery funnel — the probability that an alert delivered to the sales team represents an instantly actionable, profitable project.
* **Formula:**
  $$\text{Precision}_{\text{Actionable}} = \frac{\text{Truly Actionable Leads Admitted}}{\text{Total Pipeline Leads Admitted}} = \frac{3}{8} = 37.50\%$$

---

## 3. Complete Traceability Table

| Metric | Numerator | Denominator | Value | Exact Numerator IDs |
| :--- | :---: | :---: | :---: | :--- |
| **Direct Client Project Precision** | 4 | 11 | **36.36%** | `freelancer-projects_40818836`, `freelancer-projects_40818807`, `freelancer-projects_40818776`, `freelancer-projects_40818818` |
| **Direct Client Project Recall** | 4 | 8 | **50.00%** | `freelancer-projects_40818836`, `freelancer-projects_40818807`, `freelancer-projects_40818776`, `freelancer-projects_40818818` |
| **Commercial Qualification Precision** | 3 | 8 | **37.50%** | `freelancer-projects_40818850`, `freelancer-projects_40818836`, `freelancer-projects_40818807` |
| **Commercial Qualification Recall** | 3 | 3 | **100.00%** | `freelancer-projects_40818850`, `freelancer-projects_40818836`, `freelancer-projects_40818807` |
| **Relevant Listing Precision** | 109 | 124 | **87.90%** | All 109 technical listings across tenders, contractors, and client requests |
| **Client Intent Precision** | 25 | 32 | **78.13%** | 20 Tenders + 4 Client Projects + 1 Freelance Contract |
| **Actionable Opportunity Precision** | 3 | 8 | **37.50%** | `freelancer-projects_40818850`, `freelancer-projects_40818836`, `freelancer-projects_40818807` |
