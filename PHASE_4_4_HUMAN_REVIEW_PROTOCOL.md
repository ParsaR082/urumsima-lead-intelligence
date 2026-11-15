# Phase 4.4 — Human Ground Truth Review Protocol

**Document Version:** 1.0.0  
**Effective Date:** 2026-11-15  
**Review Target Dataset:** [`HUMAN_REVIEW_QUEUE.csv`](file:///d:/Projects/lead/HUMAN_REVIEW_QUEUE.csv) (185 Records)  
**Taxonomy Reference:** [`TAXONOMY_V2.md`](file:///d:/Projects/lead/TAXONOMY_V2.md)  
**System Under Evaluation:** UrumSima Global Opportunity Monitoring Engine  

---

## 1. Protocol Objective & Ethical Principles

The primary objective of Phase 4.4 is to establish an **authentic, non-circular human ground truth benchmark** for evaluating online commercial opportunity discovery.

### Guiding Principles:
1. **Strict Blinding:** Reviewers must **never** be exposed to machine-predicted categories, heuristic intent tags, priority scores, or automated confidence levels during the review process.
2. **Zero Fabrication:** Under no circumstances may AI assistants, heuristics, or scripts populate the human review columns. Every completed review row must represent an authentic decision by a human reviewer.
3. **Three-Dimensional Independence:** Reviewers evaluate each listing across three orthogonal axes (Relevance, Client Intent, Commercial Actionability) rather than forcing complex listings into a single monolithic bucket.
4. **Reproducibility & Provenance:** Every annotation requires a human reviewer identifier, timestamp, confidence level, and brief textual rationale.

---

## 2. Prioritized Review Queue Structure

The review queue [`HUMAN_REVIEW_QUEUE.csv`](file:///d:/Projects/lead/HUMAN_REVIEW_QUEUE.csv) contains all 185 records from the historical benchmark, ranked into 5 priority tiers to maximize diagnostic value:

| Priority Tier | Description | Record Count ($N$) | Diagnostic Purpose |
| :---: | :--- | :---: | :--- |
| **Tier 1** | **Machine-Predicted Direct Client Projects** | **52** | Primary false-positive diagnostic zone. Identifies which listings are real agency projects vs. non-digital tasks. |
| **Tier 2** | **Machine-Predicted Freelance Contracts** | **12** | Over-prediction diagnostic zone. Evaluates whether hourly contract listings represent digital software work. |
| **Tier 3** | **Reference-Labeled Irrelevant Tasks** | **7** | Verification of edge cases to ensure no genuine digital agency requests were accidentally labeled irrelevant. |
| **Tier 4** | **Insufficient Information Posts** | **6** | Ambiguity resolution. Determines if external URLs contain sufficient scope to qualify. |
| **Tier 5** | **Representative Baseline Sample** | **108** | Control group comprising permanent corporate jobs ($N=78$), public tenders ($N=20$), and contractor roles ($N=10$). |
| **Total** | | **185** | **100% of benchmark records preserved without silent drops.** |

---

## 3. Human Review Column Specifications

Reviewers record their judgments directly in [`HUMAN_REVIEW_QUEUE.csv`](file:///d:/Projects/lead/HUMAN_REVIEW_QUEUE.csv) across the following 7 standardized fields:

### 1. `HumanRelevance` (Required)
- **`RELEVANT`**: The listing requests work within the digital agency scope (web development, mobile apps, custom software, UI/UX, e-commerce, SEO).
- **`IRRELEVANT`**: The task is outside digital agency capabilities (translation, voiceover, courier, physical inspection, plumbing, data entry, academic homework).
- **`INSUFFICIENT_INFORMATION`**: Text is truncated, broken, or contains $<50$ characters with no discernible service.

### 2. `HumanClientIntent` (Required)
- **`DIRECT_CLIENT_REQUEST`**: Fixed-deliverable outsourced project from a client/business.
- **`FREELANCE_CONTRACT`**: Hourly or flexible freelance engagement.
- **`EMPLOYMENT`**: Permanent salaried employee role with benefits.
- **`CONTRACTOR_VACANCY`**: Talent network recruitment (Lemon.io, Toptal) for individual staff augmentation.
- **`PUBLIC_TENDER`**: Official government or public sector procurement notice.
- **`SELF_PROMOTION`**: Developer or agency advertising their own services.
- **`GENERAL_DISCUSSION`**: Community question, tech debate, or feedback request.
- **`UNKNOWN`**: Intent cannot be established.

### 3. `HumanCommercialActionability` (Required)
- **`ACTIONABLE`**: Direct agency fit, feasible budget ($\ge \$100$), remote delivery feasible, B2B entity accepted.
- **`MICRO_BUDGET_INFEASIBLE`**: Relevant project, but budget is below \$100 USD (e.g., AUD 10, INR 600).
- **`PROCUREMENT_BARRIERS`**: Public tender requiring ESPD, ISO certifications, or registered EU corporate entity.
- **`INDIVIDUAL_ONLY`**: Engagement strictly prohibits agencies/dev shops and requires solo developer vetting.
- **`GEOGRAPHICALLY_RESTRICTED`**: Requires physical on-site presence or citizenship restrictions.
- **`INSUFFICIENT_DETAILS`**: Scope or budget unknown without contacting poster.
- **`CLOSED_OR_EXPIRED`**: Stated deadline has elapsed.
- **`NEEDS_MANUAL_REVIEW`**: Borderline or complex legal terms requiring senior partner review.

### 4. `ReviewerExplanation` (Required)
- A 1–2 sentence explanation summarizing why the decision was made (e.g., *"Client requests Next.js landing page with $500 fixed budget. Commercially actionable B2B project."* or *"Task is physical on-site courier in Amsterdam; irrelevant."*).

### 5. `ReviewerID` (Required)
- The pseudonymous identifier of the annotator (e.g., `REV_01`, `REV_02`).

### 6. `ReviewTimestamp` (Required)
- ISO-8601 timestamp of annotation (e.g., `2026-11-15T12:00:00Z`).

### 7. `ConfidenceLevel` (Required)
- **`HIGH`**: Obvious categorization with complete scope and budget details.
- **`MEDIUM`**: Minor ambiguity in scope or budget, but clear intent.
- **`LOW`**: Ambiguous listing requiring educated inference.

---

## 4. Annotation Calibration Examples

| Original Title | Budget Raw | Human Relevance | Human Client Intent | Human Commercial Actionability | Reviewer Explanation |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Build PalmStudio’s High-Impact Agency Website** | `$ 15 - 25 (per hour)` | `RELEVANT` | `FREELANCE_CONTRACT` | `ACTIONABLE` | Direct client redesigning digital agency website. Hourly rate ($15-25/hr) is commercially viable for turnkey remote delivery. |
| **Modernes Bestatter-Logo & Webseite** | `€ 250 - 750 (fixed price)` | `RELEVANT` | `DIRECT_CLIENT_REQUEST` | `ACTIONABLE` | German SME requesting logo and corporate website. Solid B2B agency opportunity in DACH region. |
| **Boost Local Website Traffic** | `AUD 10 - 30 (fixed price)` | `RELEVANT` | `DIRECT_CLIENT_REQUEST` | `MICRO_BUDGET_INFEASIBLE` | Relevant SEO/traffic task, but AUD 10–30 budget is economically unviable for agency overhead. |
| **Senior Data Engineer & Consultant** | `€65,000 - €85,000` | `RELEVANT` | `EMPLOYMENT` | `INDIVIDUAL_ONLY` | In-house German employment role with health insurance and social security; unsuitable for agency B2B project contract. |
| **Physical Document Verification Amsterdam** | `€ 50 (fixed price)` | `IRRELEVANT` | `DIRECT_CLIENT_REQUEST` | `GEOGRAPHICALLY_RESTRICTED` | In-person physical courier and document verification errand. Zero software or digital service relevance. |

---

## 5. Reviewer Workflow Steps

1. Open [`HUMAN_REVIEW_QUEUE.csv`](file:///d:/Projects/lead/HUMAN_REVIEW_QUEUE.csv) in a spreadsheet editor (Excel, LibreOffice Calc, or Google Sheets) using UTF-8 encoding.
2. Filter or sort by `ReviewPriorityTier` (start with Tier 1: records 1 to 52).
3. For each row:
   - Read `OriginalTitle`, `OriginalDescription`, `OriginalUrl`, and `BudgetAndCurrency`.
   - If description is brief, open `OriginalUrl` in browser to inspect full client brief.
   - Enter values for columns 11 through 17 (`HumanRelevance`, `HumanClientIntent`, `HumanCommercialActionability`, `ReviewerExplanation`, `ReviewerID`, `ReviewTimestamp`, `ConfidenceLevel`).
4. Save the completed file as UTF-8 CSV.
5. Submit to the lead data engineer for inter-annotator agreement calculation (Fleiss' Kappa) and automated metrics generation.
