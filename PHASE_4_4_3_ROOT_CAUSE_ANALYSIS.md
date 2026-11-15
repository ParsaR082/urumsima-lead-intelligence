# Forensic Root Cause Analysis — Employment False Positives & Pipeline Integrity

**Investigation Date:** 2026-11-15  
**Active Git Branch:** `feature/global-opportunity-monitoring-engine`  
**Current Commit:** `ad17ef7`  
**Classifier Baseline:** `v2.0-remediated`  
**Remediation Target Version:** `v2.1-employment-remediation`  
**Primary Defect:** Salaried corporate employment vacancies incorrectly entering the commercially qualified agency pipeline (`isQualifiedProject: true`) as direct freelance or client projects.

---

## 1. Executive Summary of Findings

During Phase 4.4.2, forensic inspection of the 58 "Commercially Qualified" predictions on the fresh evaluation dataset revealed that **51 records (87.93%) were corporate employment vacancies** (50 from `arbeitnow-projects`, 1 from `weworkremotely-projects`).

Our deep pipeline trace established that this failure was **not caused by a single bug**, but by a systemic **cascade of six compounding breakdowns** spanning source adapter configuration, normalization loss, serialization omission, evaluation script initialization, classifier regex under-specification, and permissive classification fallback defaults.

```mermaid
flowchart TD
    A["1. Adapter Misclassification<br>Arbeitnow marked as FREELANCE instead of JOB_BOARD"] --> B["2. Normalization Incompleteness<br>isEmploymentSignal checked jobTypes array only"]
    B --> C["3. CSV Serialization Loss<br>isEmploymentSignal omitted from dataset CSV schema"]
    C --> D["4. Evaluation Script Fallback<br>evaluateFreshDataset hardcoded isEmploymentSignal: false"]
    D --> E["5. Regex Under-Specification<br>employmentRegex lacked German AGG markers and hiring verbs"]
    E --> F["6. Permissive Step 11 Default<br>Any digital keyword without full-time regex defaulted to qualified project"]
    F --> G["CRITICAL DEFECT<br>51 Salaried Corporate Jobs Admitted to Commercial Pipeline"]
```

---

## 2. End-to-End Data Flow Trace (Before Remediation)

The discovered listing pipeline operates through nine sequential phases:
$$\text{Source Adapter} \to \text{Raw Payload} \to \text{Normalization} \to \text{Signal Extraction} \to \text{Classification} \to \text{Intent Gating} \to \text{Commercial Qualification} \to \text{Scoring} \to \text{Persistence}$$

### Phase-by-Phase Trace of a Representative Failure:
*Example:* `arbeitnow-projects_data-platform-engineer-berlin-328247` (*Data Platform Engineer (m/f/d)* at **Flix**).

1. **Source Adapter ([`arbeitnow.adapter.ts`](file:///d:/Projects/lead/src/modules/project-discovery/adapters/arbeitnow.adapter.ts#L18)):**
   - Adapter declared `category: SourceCategory = "FREELANCE";` instead of `"JOB_BOARD"`.
   - The API response payload contained job metadata, but `job_types` did not include explicit tokens `contract` or `freelance`.
2. **Normalization ([`arbeitnow.adapter.ts`](file:///d:/Projects/lead/src/modules/project-discovery/adapters/arbeitnow.adapter.ts#L114-L140)):**
   - `normalizeListing` attempted to evaluate `isEmploymentSignal = !isContract`.
   - However, when raw payloads had missing or non-array `jobTypes`, or when listings were processed outside the adapter, this signal defaulted to `false`.
3. **Dataset Ingestion & Serialization ([`scripts/harvest-fresh-evaluation-dataset.ts`](file:///d:/Projects/lead/scripts/harvest-fresh-evaluation-dataset.ts#L160-L184)):**
   - When generating `FRESH_INDEPENDENT_EVALUATION_DATASET.csv`, 24 fields were exported.
   - `norm.isEmploymentSignal` **was omitted entirely from the CSV column definition**, causing irreversible signal loss upon writing to disk.
4. **Evaluation Pipeline Reconstruction ([`scripts/evaluate-fresh-dataset.ts`](file:///d:/Projects/lead/scripts/evaluate-fresh-dataset.ts#L67)):**
   - When the fresh dataset was re-evaluated, `norm` was reconstructed from CSV rows.
   - Line 67 explicitly hardcoded: `isEmploymentSignal: false`.
   - The adapter’s normalization logic was completely bypassed.
5. **Classifier Intent Classification ([`classifier.ts`](file:///d:/Projects/lead/src/modules/project-discovery/classification/classifier.ts#L286-L288)):**
   - Step 9 checked:
     ```ts
     const employmentRegex = /\b(full-time|full time|vollzeit|cdi|permanent position|annual salary|in-house role|pension plan|paid vacation|internship|intern|interns|praktikum|werkstudent|trainee|apprenticeship|festanstellung)\b/i;
     const isEmployment = (employmentRegex.test(text) || normalized.isEmploymentSignal) && !isExplicitContractor;
     ```
   - Flix's snippet: *"We're looking for a Data Platform Engineer (m/f/d) to join our team and help build and operate the data infrastructure that powers Flix's mobility platform..."*
   - It did **not** contain `full-time`, `vollzeit`, or `festanstellung`.
   - Because `normalized.isEmploymentSignal` was `false`, `isEmployment` evaluated to **`false`**.
6. **Permissive Fallback in Step 11 ([`classifier.ts`](file:///d:/Projects/lead/src/modules/project-discovery/classification/classifier.ts#L334-L432)):**
   - The snippet matched `isDigitalCore = true` (matched `platform`, `data`, `engineer`).
   - Because `isHourly` was false and budget was undisclosed, Step 11 defaulted to:
     ```ts
     intent = "DIRECT_FREELANCE_PROJECT";
     clientIntent = "DIRECT_CLIENT_REQUEST";
     commercialActionability = "ACTIONABLE";
     isQualifiedProject = true;
     ```
7. **Commercial Pipeline Pollution:**
   - Flix's in-house staff engineer job was classified as a qualified agency project.
   - This exact failure replicated across 50 Arbeitnow listings and 1 WeWorkRemotely listing.

---

## 3. Exact Code Locations & Failure Mechanisms

### 3.1. Adapter Category Misattribution
- **Files:**
  - [`src/modules/project-discovery/adapters/arbeitnow.adapter.ts#L18`](file:///d:/Projects/lead/src/modules/project-discovery/adapters/arbeitnow.adapter.ts#L18)
  - [`src/modules/project-discovery/adapters/we-work-remotely.adapter.ts#L18`](file:///d:/Projects/lead/src/modules/project-discovery/adapters/we-work-remotely.adapter.ts#L18)
  - [`src/modules/project-discovery/adapters/remotive.adapter.ts#L18`](file:///d:/Projects/lead/src/modules/project-discovery/adapters/remotive.adapter.ts#L18)
  - [`src/modules/project-discovery/adapters/working-nomads.adapter.ts#L18`](file:///d:/Projects/lead/src/modules/project-discovery/adapters/working-nomads.adapter.ts#L18)
- **Defect:** All four adapters were declared with `category: SourceCategory = "FREELANCE";`.
- **Impact:** Downstream classification, scoring, and deduplication treat these sources as freelance project marketplaces, removing the structural presumption of employment.

### 3.2. Signal Serialization Omission
- **File:** [`scripts/harvest-fresh-evaluation-dataset.ts#L159-L184`](file:///d:/Projects/lead/scripts/harvest-fresh-evaluation-dataset.ts#L159-L184)
- **Defect:** `isEmploymentSignal` was not included in `FreshListingRow` or written to CSV.
- **Impact:** Any diagnostic or evaluation script operating from CSV datasets has no access to the adapter’s extracted employment signal.

### 3.3. Evaluation Script Hardcoding
- **File:** [`scripts/evaluate-fresh-dataset.ts#L67`](file:///d:/Projects/lead/scripts/evaluate-fresh-dataset.ts#L67)
- **Defect:** Line 67 hardcoded `isEmploymentSignal: false`.
- **Impact:** Guaranteed that 100% of the listings evaluated had `normalized.isEmploymentSignal === false`, putting the entire burden onto the under-specified regex.

### 3.4. Classifier Linguistic Under-Specification
- **File:** [`src/modules/project-discovery/classification/classifier.ts#L286-L287`](file:///d:/Projects/lead/src/modules/project-discovery/classification/classifier.ts#L286-L287)
- **Defect:** The `employmentRegex` lacked:
  - German AGG legal gender markers: `(m/w/d)`, `(m/f/d)`, `(w/m/d)`, `(m/w/x)`, `(f/m/d)`, `(gn)`.
  - Common German hiring verbs: `wir suchen`, `suchen wir`, `zur verstärkung unseres teams`, `stellenangebot`, `stellenanzeige`, `arbeitgeber`.
  - English corporate hiring markers: `join our team`, `we are hiring`, `we're hiring`, `looking for a .* to join`, `equal opportunity employer`, `benefits:`, `OTE`, `annual salary`.
  - Corporate staff titles: `staff engineer`, `head of`, `director of`, `account executive`.

### 3.5. Permissive Step 11 Default Fallback
- **File:** [`src/modules/project-discovery/classification/classifier.ts#L386-L432`](file:///d:/Projects/lead/src/modules/project-discovery/classification/classifier.ts#L386-L432)
- **Defect:** In Step 11 (`isDigitalCore`), any record that was not hourly or fixed-price was assigned `intent = "DIRECT_FREELANCE_PROJECT"`, `clientIntent = "DIRECT_CLIENT_REQUEST"`, `commercialActionability = "ACTIONABLE"`, and `isQualifiedProject = true`.
- **Impact:** Presence of technical keywords without negative suppression was treated as *proof* of client demand.

---

## 4. Why Previous Tests Did Not Detect the Defect

1. **Benchmark Cohort Composition:** In the 185-record canonical benchmark, Arbeitnow contributed only 25 records. Most of those 25 records happened to contain explicit words like `festanstellung` or `vollzeit` or were classified as non-digital.
2. **Synthetic / Mock Fixture Bias:** Integration tests in `tests/integration/` utilized mock adapters (`mock-project.adapter.ts`) that explicitly fed clean freelance payloads with `isEmploymentSignal: false`.
3. **Absence of German In-House Fixtures:** Prior test suites contained tests for German translation errands (`tests/unit/germany-boundary.test.ts`), but zero tests asserting that `Data Platform Engineer (m/f/d) at Flix` or `Applied AI Engineer at OpenAI` must be rejected as corporate employment.
4. **Decoupled Metric Evaluation:** In Phase 4.4, precision was evaluated primarily against the 52 predicted direct client projects in the benchmark, where false positives were attributed to non-digital tasks rather than in-house corporate jobs.

---

## 5. Architectural Remediation Plan (V3)

1. **Adapter Source Categories:**
   - Update `arbeitnow.adapter.ts`, `we-work-remotely.adapter.ts`, `remotive.adapter.ts`, and `working-nomads.adapter.ts` to `category: SourceCategory = "JOB_BOARD";`.
2. **Multi-Source Signal Propagation:**
   - Update `NormalizedProjectListing` contract to preserve structured source type and evidence.
   - When an adapter operates on a `JOB_BOARD`, enforce `isEmploymentSignal: true` unless explicit contract/freelance metadata is present.
3. **Employment Detection Layer V3 in Classifier:**
   - Implement multi-stage employment detection combining:
     - Group A: Definitive English & German employment terms.
     - Group B: Gender markers `(m/w/d)`, `(m/f/d)`, etc., combined with hiring verbs or job board origins.
     - Group C: Corporate section headers (`About the team`, `What you'll do`, `Benefits`).
4. **Strict Commercial Project Gating:**
   - In Step 11, replace the permissive default. A listing may only be classified as `DIRECT_CLIENT_REQUEST` with `isQualifiedProject = true` if:
     - It originates from a verified project marketplace (`freelancer-projects`, `upwork-feed`, `craigslist-gigs`); OR
     - It contains explicit client hiring/purchase phrases (`need a developer to build`, `seeking agency`, `outsource`, etc.).
   - Ambiguous listings with technical keywords but no purchase signals must be assigned `NEEDS_MANUAL_REVIEW` and excluded from the qualified commercial pipeline (`isQualifiedProject: false`).
5. **Anti-False-Positive Protection:**
   - Explicitly protect genuine subcontracting (e.g. software agency subcontracting an AI engineer at $50/hr), agency RFPs, and fixed-price project requests from being misidentified as employment.

