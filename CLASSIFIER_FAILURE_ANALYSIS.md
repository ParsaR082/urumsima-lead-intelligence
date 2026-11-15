# Classifier Failure Analysis (Phase 4.4)

**Document Version:** 1.0.0  
**Audit Date:** 2026-11-15  
**Target Engine:** `ProjectIntelligenceClassifier` (`src/modules/project-discovery/classification/classifier.ts`)  
**Audited Sample:** 185 Real Live Listings Across 7 Operational Sources  
**Primary Diagnostic Benchmark:** [`RECONCILED_OPPORTUNITY_DATASET.csv`](file:///d:/Projects/lead/RECONCILED_OPPORTUNITY_DATASET.csv)

---

## 1. Executive Diagnostic Summary

Evaluation of the production rule-based classification heuristics revealed an unacceptable error profile for production deployment:

- **Commercial Opportunity Precision:** **5.68%** (Only 5 truly actionable client opportunities out of 88 predicted commercial opportunities).
- **Direct Client Project Precision:** **13.46%** (7 True Positives vs. 45 False Positives).
- **Misclassification of Irrelevant Records:** **58 out of 58 (100%)** reference-labeled irrelevant records were misclassified.
- **Leakage of Irrelevant Records into Client Projects:** **39 irrelevant records** were incorrectly predicted as `DIRECT_CLIENT_PROJECT`.
- **Missed Contractor Jobs:** **11 out of 11 (100%)** contractor jobs were misclassified as permanent salaried employment.
- **Spurious Freelance Contracts:** **12 records** were predicted as `FREELANCE_CONTRACT`, despite zero actual reference support in the batch.

This analysis provides the root causes behind each pathology.

---

## 2. Root Cause 1: Why 39 Irrelevant Listings Became Direct Client Projects

### The Pathology
Out of 58 non-digital, irrelevant tasks in the benchmark (e.g., German/English translation, typing, physical document verification, audio transcription, car repair), **39 records** were classified as `DIRECT_CLIENT_PROJECT`.

### The Mechanism in `classifier.ts`
In `classifier.ts` (lines 115–148), the heuristic intent detection flow was structured as follows:

```typescript
// 1. Ultra-narrow physical errand check
const isPhysicalOrNonDigital =
  /\b(document verification visit|visit location|in-person visit|visit amsterdam|physical visit|courier|pickup|pick up|delivery driver|mystery shopper|physical inspection|hardware repair|cleaner|plumber|handyman)\b/i.test(
    text
  ) && !/\b(website|software|web app|coding|code|developer|frontend|backend|ui\/ux|api|react|wordpress)\b/i.test(text);

// 2. Intent assignment cascade
let intent: OpportunityIntent = "CONTRACT_OPPORTUNITY"; // <-- DEFAULT INITIALIZATION
if (isSelfPromotion) {
  intent = "SELF_PROMOTION";
} else if (isPhysicalOrNonDigital) {
  intent = "IRRELEVANT";
} else if (isEmployment) {
  intent = "PERMANENT_EMPLOYMENT_VACANCY";
} ...
} else if (normalized.budgetType === "FIXED" || /\b(fixed price|fixed budget|project budget|flat fee)\b/i.test(text)) {
  intent = "FIXED_PRICE_PROJECT";
} else {
  intent = "CONTRACT_OPPORTUNITY"; // <-- FALLBACK DEFAULT
}
```

### The Failure Cascade
1. **The Irrelevance Regex was Grossly Under-Specified:**  
   The regex `isPhysicalOrNonDigital` only looked for 14 physical keywords (like "visit amsterdam", "courier", "plumber"). It had **zero coverage** for:
   - Language translation ("German to English translator needed")
   - Audio transcription / voiceover ("French voiceover for promotional clip")
   - Virtual assistance & manual data entry ("Copy data from PDF into Google Sheets")
   - Offline mechanical / trade requests ("Repaint hood of car")
   - Student academic assistance ("Need tutor for linear algebra homework")
2. **Presence of Fixed Budget Triggered `FIXED_PRICE_PROJECT`:**  
   Because Freelancer.com requires every client to set a budget (e.g., \$25 fixed, \$50 fixed), `normalized.budgetType === "FIXED"` evaluated to `true`.
3. **Default Fallback Triggered `CONTRACT_OPPORTUNITY`:**  
   Even if no fixed budget was detected, the fallback `else` branch defaulted to `"CONTRACT_OPPORTUNITY"`.
4. **Metric Mapping Conflation:**  
   In the evaluation mapper:
   ```typescript
   if (intent === 'DIRECT_FREELANCE_PROJECT' || intent === 'FIXED_PRICE_PROJECT') return 'DIRECT_CLIENT_PROJECT';
   if (intent === 'CONTRACT_OPPORTUNITY') return 'DIRECT_CLIENT_PROJECT';
   ```
   Both `FIXED_PRICE_PROJECT` and `CONTRACT_OPPORTUNITY` were treated as `DIRECT_CLIENT_PROJECT`!
5. **Outcome:** Any non-digital errand with a fixed price on Freelancer.com was labeled as a `DIRECT_CLIENT_PROJECT`.

---

## 3. Root Cause 2: Why 58/58 Irrelevant Records Were Never Classified as Irrelevant

### The Pathology
Across the entire 185-record dataset, the classifier predicted `IRRELEVANT` for **0 records** ($TP = 0, FP = 0$).

### The Mechanism
1. **Intent String Discrepancy:**  
   In `classifier.ts` line 125:
   ```typescript
   intent = "IRRELEVANT";
   ```
   However, in `scripts/forensic-recalculation.ts` line 67:
   ```typescript
   if (intent === 'IRRELEVANT_TASK') return 'IRRELEVANT';
   ```
   The mapper checked for `'IRRELEVANT_TASK'`, whereas the classifier assigned `'IRRELEVANT'`. Because of this string mismatch, the mapper fell through to:
   ```typescript
   return isQualified ? 'DIRECT_CLIENT_PROJECT' : 'IRRELEVANT';
   ```
2. **`isQualifiedProject` Was Set to `true`:**  
   In `classifier.ts` line 150:
   ```typescript
   const isQualifiedProject = !isEmployment && !isDiscussion && !isSelfPromotion && !isPhysicalOrNonDigital;
   ```
   Because non-digital tasks failed `isPhysicalOrNonDigital`, `isQualifiedProject` was evaluated as `true`! The fallback then returned `'DIRECT_CLIENT_PROJECT'`!
3. **Zero Positive Predictions:** As a result, the classifier never emitted `IRRELEVANT`, achieving a **0.0% Recall** on irrelevant listings.

---

## 4. Root Cause 3: Why 11 Contractor Jobs Were Misclassified as Employment

### The Pathology
11 records in the benchmark (8 from Working Nomads, 2 from Remotive, 1 from Arbeitnow) represent individual contractor / B2B consultancy roles. All 11 were predicted as `PERMANENT_EMPLOYMENT_VACANCY`.

### The Mechanism
1. **The Precedence Bug:**  
   In `classifier.ts`:
   ```typescript
   const employmentRegex = /\b(full-time|full time|vollzeit|cdi|permanent position|401k|health insurance|annual salary|in-house role|pension plan|paid vacation|internship|intern|interns|praktikum|werkstudent|trainee|apprenticeship)\b/i;
   const isEmployment = employmentRegex.test(text) || normalized.isEmploymentSignal;
   ```
2. **Remote Job Board Signal Overwrite:**  
   Working Nomads, Arbeitnow, and Remotive adapters set `normalized.isEmploymentSignal = true` if the listing originated from a job board feed, even when the listing was explicitly tagged as a "Contract" or "Freelance" posting.
3. **Keyword Collision:**  
   Talent networks like Lemon.io describe their contract opportunities as *"Full-time remote contractor (40 hrs/week)"*. Because the word `"full-time"` was present, `isEmployment` immediately became `true`.
4. **Lack of Contractor Intent Concept:**  
   `classifier.ts` had no intent category for `CONTRACTOR_JOB` or `CONTRACTOR_VACANCY`. The intent cascade checked `isEmployment` before any contract keywords, immediately locking the record into `PERMANENT_EMPLOYMENT_VACANCY`.

---

## 5. Root Cause 4: Why 12 Records Were Predicted as Freelance Contracts (Zero Support)

### The Pathology
12 records were predicted as `FREELANCE_CONTRACT`, but actual support in the benchmark was **0**.

### The Mechanism
1. **Budget-Driven Classification Over Service Scope:**  
   In `classifier.ts` line 140:
   ```typescript
   } else if (normalized.budgetType === "HOURLY" || /\b(per hour|\/hr|\/hour|hourly rate|hourly project)\b/i.test(text)) {
     intent = "HOURLY_CONTRACT";
   }
   ```
2. **Hourly Non-Digital Tasks:**  
   On Freelancer.com, non-digital tasks (e.g., transcription at \$15/hr, typing at \$10/hr) were posted as hourly projects.
3. Because `budgetType === "HOURLY"`, `classifier.ts` assigned `HOURLY_CONTRACT`.
4. `mapMachineIntentToCategory` mapped `HOURLY_CONTRACT` to `FREELANCE_CONTRACT`.
5. Because these listings were non-digital tasks, their ground-truth reference label was `IRRELEVANT`. Hence, all 12 predictions were False Positives ($FP = 12, TP = 0$).

---

## 6. Architectural Summary of Failure Modes

| Component | Flaw Description | Consequence |
| :--- | :--- | :--- |
| **Service Scope Filter** | Absence of negative keyword filtering for common non-digital freelancing services (translation, data entry, voiceover, academic writing). | 39 non-digital listings leaked into agency project leads. |
| **Default Fallback** | Defaulting unclassified listings to `CONTRACT_OPPORTUNITY`. | Any ambiguous or unparsed text was assumed to be a commercial project. |
| **Adapter Signals** | Job board adapters blindly asserting `isEmploymentSignal = true` on hybrid contract listings. | Contractor consultancy roles converted to salaried jobs. |
| **Precedence Cascade** | Rigid `if / else if` hierarchy checking employment before contract signals. | Full-time contractor listings blocked from contract classification. |
| **Mapper Inconsistency** | String divergence between `IRRELEVANT` in classifier and `IRRELEVANT_TASK` in evaluation mapper. | Complete suppression of the `IRRELEVANT` class ($N=0$ predicted). |
| **Budget Type Dominance** | Hourly budget type overriding lack of software/digital development keywords. | 12 non-digital hourly tasks converted to `FREELANCE_CONTRACT`. |

---

## 7. Remediation Strategy

To remediate these structural failures, Phase 4.4 implements:
1. **Explicit Negative Service Filtering (`NON_DIGITAL_TASK_PATTERNS`):** Strict suppression of non-digital domains before evaluating intent.
2. **Explicit Digital Agency Competency Gating:** A listing must actively contain at least one positive digital service keyword (web, mobile, software, cloud, UI/UX, database) to qualify as a commercial project.
3. **Decoupled 3-Dimensional Classification:** Emitting independent values for Relevance, Client Intent, and Commercial Actionability.
4. **Contractor Disambiguation:** Prioritizing contract keywords ("contractor", "freelance", "B2B", "consultant") over generic "full-time" markers when talent network or contractor signals exist.
5. **Harmonized Enum Mapping & Explainability:** Ensuring 100% string alignment across domain types, schemas, and evaluation mappers, complete with rule versioning (`v2.0-remediated`).
