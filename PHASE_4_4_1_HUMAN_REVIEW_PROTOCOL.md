# Phase 4.4.1 Human Review Protocol & Blinded Workflow Specification
## Standard Operating Procedure for Independent Benchmark Ground Truth Annotation

**Document Version:** 2.0.0-phase4.4.1  
**Dataset Scope:** Canonical 185-Record Benchmark (`HUMAN_REVIEW_QUEUE_V2.csv`)  
**Internal Audit Reference:** [`HUMAN_REVIEW_INTERNAL_AUDIT.csv`](file:///d:/Projects/lead/HUMAN_REVIEW_INTERNAL_AUDIT.csv)  
**Taxonomy Reference:** [`TAXONOMY_V2.md`](file:///d:/Projects/lead/TAXONOMY_V2.md)  
**Effective Date:** November 2026  

---

## 1. Objective & Integrity Mandate

The primary objective of this protocol is to transition the Global Opportunity Monitoring Engine benchmark from **heuristic-derived reference baselines** to **independently verified human ground truth**.

> [!IMPORTANT]
> **Strict Integrity Constraints:**
> 1. **Complete Blinding:** Human reviewers must make judgments based solely on the raw listing text, source, original URL, detected budget, and publication date. Reviewers are never shown machine predictions, heuristic labels, confidence scores, or diagnostic tags.
> 2. **Zero Pre-Population:** All seven human annotation columns in `HUMAN_REVIEW_QUEUE_V2.csv` are strictly blank. No synthetic or algorithmic labels may be inserted.
> 3. **Decoupled 3D Evaluation:** Reviewers must record independent decisions across all three orthogonal dimensions of **Taxonomy V2**:
>    - **Dimension A:** Technical Relevance
>    - **Dimension B:** Client Intent
>    - **Dimension C:** Commercial Actionability

---

## 2. Reviewer Dataset Architecture

To guarantee absolute blinding while maintaining 100% forensic auditability, the benchmark dataset is split into two complementary files:

```mermaid
flowchart TD
    Canonical["Canonical Benchmark (N=185)"] --> Public["HUMAN_REVIEW_QUEUE_V2.csv<br/>(Blinded Reviewer Queue)"]
    Canonical --> Private["HUMAN_REVIEW_INTERNAL_AUDIT.csv<br/>(Internal Diagnostic Audit)"]
    Public --> Reviewer["Independent Human Annotator<br/>(Zero Machine Leakage)"]
    Private --> Auditor["Data Lead & QA Auditor<br/>(Reconciliation & Kappa)"]
```

### 2.1 Blinded Reviewer Queue: `HUMAN_REVIEW_QUEUE_V2.csv`
Contains 22 columns. Columns 1–15 provide objective listing context; columns 16–22 are reserved for the human reviewer:

| Col # | Field Name | Description | Source / Pre-population |
| :---: | :--- | :--- | :--- |
| 1 | `QueuePriorityTier` | Review priority tier (1 to 5) | System-assigned ordering |
| 2 | `QueueOrder` | Sequential queue index (1 to 185) | Deterministic sequential index |
| 3 | `RecordID` | Stable universal record identifier | Canonical dataset |
| 4 | `SourceKey` | Originating adapter key | Canonical dataset |
| 5 | `SourceName` | Human-readable platform name | Canonical dataset |
| 6 | `OriginalTitle` | Raw opportunity title | Canonical dataset |
| 7 | `OriginalDescription` | Original scope/description text | Canonical dataset |
| 8 | `OriginalUrl` | Direct link to original listing | Canonical dataset |
| 9 | `PublishedAt` | Original publication timestamp | Canonical dataset |
| 10 | `RetrievedAt` | Engine retrieval timestamp | Canonical dataset |
| 11 | `DetectedBudget` | Raw budget string as published | Canonical dataset |
| 12 | `Currency` | Detected ISO-4217 currency code | Canonical dataset |
| 13 | `BudgetType` | `FIXED`, `HOURLY`, `RANGE`, `NOT_DISCLOSED` | Canonical dataset |
| 14 | `BudgetMin` | Minimum parsed budget amount | Canonical dataset |
| 15 | `BudgetMax` | Maximum parsed budget amount | Canonical dataset |
| 16 | `HumanRelevance` | Human decision for Dimension A | **BLANK (Reviewer Input)** |
| 17 | `HumanClientIntent` | Human decision for Dimension B | **BLANK (Reviewer Input)** |
| 18 | `HumanCommercialActionability` | Human decision for Dimension C | **BLANK (Reviewer Input)** |
| 19 | `HumanConfidence` | Reviewer confidence (`HIGH`, `MEDIUM`, `LOW`) | **BLANK (Reviewer Input)** |
| 20 | `ReviewerID` | Reviewer identifier (e.g., `REV-01`, `REV-02`) | **BLANK (Reviewer Input)** |
| 21 | `ReviewedAt` | ISO-8601 review completion timestamp | **BLANK (Reviewer Input)** |
| 22 | `ReviewerNotes` | Qualitative commentary / edge case reason | **BLANK (Reviewer Input)** |

### 2.2 Internal Diagnostic Audit File: `HUMAN_REVIEW_INTERNAL_AUDIT.csv`
Stored separately and restricted to the lead data engineer. Maintains full historical linkage:
- `PrimaryQueueTier`: The exclusive priority assigned to the review queue.
- `ApplicableDiagnosticTags`: Semicolon-delimited tags preserving all diagnostic group memberships:
  - `PREDICTED_DIRECT_CLIENT_PROJECT` (All 52 records predicted as direct client projects in Phase 4.3).
  - `PREDICTED_FREELANCE_CONTRACT` (All 12 records predicted as hourly contracts in Phase 4.3).
  - `BENCHMARK_IRRELEVANT` (All 58 records categorized as irrelevant in the benchmark).
  - `BENCHMARK_INSUFFICIENT_INFO` (All 10 records with insufficient information).
  - `BASELINE_CONTROL` (All 108 remaining baseline control records: employment and tenders).
  - `REMEDIATED_COMMERCIALLY_QUALIFIED` (All 8 records qualified by the frozen remediated classifier).
- `HeuristicReferenceLabel`: Legacy heuristic baseline label.
- `LegacyMachineIntent` & `LegacyMachineScore`: Legacy Phase 4.3 classification results.
- `FrozenRemediatedIntent` & `FrozenRemediatedQualified`: Results from frozen Rule Engine `v2.0-remediated`.

---

## 3. Queue Priority Tier Logic & Overlap Reconciliation

Every record appears **exactly once** in `HUMAN_REVIEW_QUEUE_V2.csv`. Ordering prioritizes diagnostic value:

| Priority Tier | Tier Name | Record Count | Selection Logic & Diagnostic Justification | Overlap Accounting |
| :---: | :--- | :---: | :--- | :--- |
| **Tier 1** | `TIER_1_PREDICTED_CLIENT_PROJECT` | **52** | High false positive risk. Listings that the legacy machine engine flagged as direct client projects. Crucial for measuring commercial precision. | Contains 39 records tagged `BENCHMARK_IRRELEVANT` and 4 tagged `BENCHMARK_INSUFFICIENT_INFO`. |
| **Tier 2** | `TIER_2_PREDICTED_FREELANCE_CONTRACT` | **12** | Hourly rate ambiguity. Listings flagged as hourly contracts where scope may be non-technical. | Contains 12 records tagged `BENCHMARK_IRRELEVANT`. |
| **Tier 3** | `TIER_3_BENCHMARK_IRRELEVANT` | **7** | Negative ground truth control. Remaining benchmark-irrelevant records not already inspected in Tiers 1 or 2. | Completes the review of all 58 benchmark-irrelevant records (39 + 12 + 7 = 58). |
| **Tier 4** | `TIER_4_BENCHMARK_INSUFFICIENT_INFO` | **6** | Scope adjudication. Remaining records flagged as lacking minimum information not in Tier 1. | Completes the review of all 10 insufficient info records (4 + 6 = 10). |
| **Tier 5** | `TIER_5_BASELINE_CONTROL` | **108** | Negative baseline controls. Standard permanent corporate employment vacancies and formal public procurement tenders. | 78 corporate jobs + 20 EU TED tenders + 10 other controls. |
| **Total** | **Conserved Canonical Dataset** | **185** | **100% of canonical records reviewed exactly once.** | **No records dropped or fabricated.** |

---

## 4. Human Review Guidelines (Taxonomy V2)

Reviewers must evaluate listings against the three independent dimensions:

### 4.1 Dimension A: Technical Relevance
Does the listing involve software engineering, web development, mobile apps, UI/UX design, or technical SEO?
- `RELEVANT`: Requests involving coding, fullstack web development, mobile applications, software architecture, UI/UX design, or technical SEO.
- `IRRELEVANT`: Non-digital services (translation, language proofreading, voiceover, typing, PDF transcription, physical courier visits, mystery shopping, plumbing, academic tutoring, telemarketing, commission sales).
- `INSUFFICIENT_INFORMATION`: Listing has fewer than 15 characters, has an empty title, or contains insufficient context to determine whether technical work is involved.

### 4.2 Dimension B: Client Intent
What is the structural nature of the relationship being sought?
- `DIRECT_CLIENT_REQUEST`: A business or individual seeking to hire a development provider/agency to build, redesign, or deliver a defined project.
- `FREELANCE_CONTRACT`: A request for a freelance specialist or hourly contractor to work on an ongoing or milestone basis.
- `EMPLOYMENT`: A permanent, salaried corporate position (in-house role, 401k, health insurance, Festanstellung, CDI).
- `CONTRACTOR_VACANCY`: A long-term staff augmentation role or talent network vetting process (e.g., Lemon.io, Toptal, Gun.io) requiring individual solo contributors.
- `PUBLIC_TENDER`: Formal governmental or public sector procurement (e.g., EU TED, municipal ausschreibung).
- `SELF_PROMOTION`: A developer or agency advertising their own services or portfolio (`[For Hire]`).
- `GENERAL_DISCUSSION`: Community questions, advice seeking, or forum discussions without buying intent.
- `UNKNOWN`: Intent cannot be established from the provided text.

### 4.3 Dimension C: Commercial Actionability
Can our digital agency legally, operationally, and profitably deliver this opportunity?
- `ACTIONABLE`: Real client request with feasible budget (>€1,000 / >$1,000 or reasonable hourly rate) accessible to an external B2B digital agency.
- `MICRO_BUDGET_INFEASIBLE`: Genuine project request but budget is commercially infeasible (<$100 USD, <€100 EUR, <₹8,000 INR).
- `PROCUREMENT_BARRIERS`: Public tender or institutional procurement requiring formal national registration, bank guarantees, or EU ESPD filings that bar external small agencies.
- `INDIVIDUAL_ONLY`: Strictly restricted to solo individuals (talent networks vetting coders, W-2 employment, freelance platforms requiring individual identity KYC).
- `GEOGRAPHICALLY_RESTRICTED`: Ineligible due to residency, citizenship (e.g., US citizen only), or on-site attendance requirements.
- `INSUFFICIENT_DETAILS`: Scope or budget is too vague to price or evaluate without extensive back-and-forth.
- `CLOSED_OR_EXPIRED`: The opportunity has already expired, been awarded, or removed.
- `NEEDS_MANUAL_REVIEW`: Borderline edge case requiring senior management commercial assessment.

---

## 5. Review Execution & Verification Workflow

1. Open [`HUMAN_REVIEW_QUEUE_V2.csv`](file:///d:/Projects/lead/HUMAN_REVIEW_QUEUE_V2.csv) in a standard CSV editor (Excel, Google Sheets, LibreOffice Calc).
2. For each row from 1 to 185:
   - Click the `OriginalUrl` to view the original posting if additional context is needed.
   - Enter your identifier in `ReviewerID` (e.g., `REV-A`).
   - Enter the current timestamp in `ReviewedAt` (e.g., `2026-11-15T14:30:00Z`).
   - Fill in `HumanRelevance`, `HumanClientIntent`, and `HumanCommercialActionability` using the exact enum values defined above.
   - Enter `HumanConfidence` (`HIGH`, `MEDIUM`, `LOW`).
   - Add concise explanatory notes in `ReviewerNotes` for any non-obvious decision.
3. Save the file with UTF-8 encoding.
4. Submit the file for inter-annotator agreement evaluation. Dual annotations will be scored using Cohen’s Kappa ($\kappa$). Any record with $\kappa < 0.70$ between two reviewers will be escalated to a senior arbitrator.
