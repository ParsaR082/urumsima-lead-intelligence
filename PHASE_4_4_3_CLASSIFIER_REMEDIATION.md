# PHASE 4.4.3 — Classifier & Pipeline Integrity Remediation Report

**Classifier Version:** `v2.1-employment-remediation`  
**Previous Baseline Version:** `v2.0-remediated` (Commit: `ff0041758ee70c6d3902a5d7bef671c7598bb67f`)  
**Git Branch:** `feature/global-opportunity-monitoring-engine`  
**Date:** November 15, 2026  
**Status:** Completed & Verified  

---

## 1. Executive Summary

Phase 4.4.2 revealed a critical architectural defect in the opportunity monitoring pipeline: **51 corporate employment vacancies** (50 from Arbeitnow, 1 from WeWorkRemotely) contaminated the commercially qualified agency pipeline as `DIRECT_FREELANCE_PROJECT` or `DIRECT_CLIENT_REQUEST`. Salaried corporate jobs constituted **87.93% (51/58)** of all supposedly actionable agency opportunities.

Phase 4.4.3 executes an end-to-end remediation of the ingestion and classification engine. By correcting adapter category classification, enforcing strict signal propagation through normalization, implementing **Employment Detection V3** (German AGG markers + German/English hiring terminology), and eliminating the un-gated fallback in Step 11 (`isDigitalCore`), the pipeline achieved:

- **100% elimination of employment false positives from the qualified pipeline:** 51 corporate vacancies reduced to **0**.
- **100% preservation of genuine commercial opportunities:** 6 out of 6 confirmed client project requests preserved.
- **Commercial pipeline precision increased from 10.34% to 85.71%** (+75.37 percentage points).
- **Commercial pipeline pollution rate dropped from 89.66% down to 14.29%** (-75.37 percentage points).
- **Employment detection recall increased from 22.73% to 100.00%** (all 66 true employment vacancies detected).

---

## 2. Root Cause Summary Across Pipeline Layers

Forensic investigation revealed that the 51 employment false positives bypassed detection through compounding failures across 4 architectural layers:

```
[Layer 1: Adapters]
  arbeitnow, weworkremotely, remotive, workingnomads hardcoded as category: "FREELANCE"
  instead of "JOB_BOARD".
         │
         ▼
[Layer 2: Normalization]
  `isEmploymentSignal` computed via overly broad `!isContract`.
  Mentions of "project" in job descriptions falsely made `isContract = true`,
  causing `isEmploymentSignal` to be set to `false`.
         │
         ▼
[Layer 3: Step 9 Classification]
  Under-specified regex tested only 15 English/German terms. Lacked German AGG gender
  markers `(m/w/d)`, German hiring phrases (`zur Verstärkung unseres Teams`), and
  English corporate benefits (`401k`, `annual salary`, `join our team`).
         │
         ▼
[Layer 4: Step 11 Permissive Fallback]
  Any listing matching technical terms (Python, React, API, Website) that passed Step 9
  automatically defaulted to `DIRECT_FREELANCE_PROJECT` and `isQualifiedProject = true`.
```

---

## 3. Remediation Architecture: Employment Detection V3

### 3.1 Adapter Category & Normalization Correction
All four employment job board adapters were updated to their canonical `SourceCategory = "JOB_BOARD"`:

| Adapter | File | Previous Category | Remediated Category | Normalization Signal Logic |
| :--- | :--- | :--- | :--- | :--- |
| **Arbeitnow** | `arbeitnow.adapter.ts` | `FREELANCE` | `JOB_BOARD` | `isEmploymentSignal = !isExplicitContract \|\| hasGermanEmployment` |
| **WeWorkRemotely** | `we-work-remotely.adapter.ts` | `FREELANCE` | `JOB_BOARD` | `isEmploymentSignal = !isExplicitContract \|\| hasEmploymentTerms` |
| **Remotive** | `remotive.adapter.ts` | `FREELANCE` | `JOB_BOARD` | `isEmploymentSignal = !isExplicitContract \|\| hasEmploymentTerms` |
| **Working Nomads** | `working-nomads.adapter.ts` | `FREELANCE` | `JOB_BOARD` | `isEmploymentSignal = !isExplicitContract \|\| hasEmploymentTerms` |

### 3.2 German Employment & AGG Marker Detection
In German employment law and hiring practice, the General Equal Treatment Act (*Allgemeines Gleichbehandlungsgesetz* - AGG) requires job advertisements to include non-discriminatory gender markers. These markers are standard indicators of salaried employment vacancies when paired with employer hiring context.

```typescript
// German AGG Gender Markers
const hasAggMarker = /\b(m\/w\/d|m\/f\/d|w\/m\/d|m\/w\/x|f\/m\/d|gn)\b/i.test(text);
const hasGermanHiringContext =
  /\b(wir suchen|team|entwickler|engineer|developer|job|stellen|position|unternehmen|karriere|ab sofort|standort|gehalt|bewerbung|arbeitgeber|festanstellung|vollzeit|teilzeit|mitarbeiter|mitarbeiterin|consultant|fachkraft|aufgaben|profil|bieten)\b/i.test(text);
const isGermanAggEmployment = hasAggMarker && (hasGermanHiringContext || isJobBoardSource);

// German Salaried Employment Terms & Phrases
const hasGermanEmploymentTerms =
  /\b(festanstellung|vollzeit|teilzeit|unbefristet|befristet|stellenangebot|stellenanzeige|stellenbeschreibung|stellenmarkt|arbeitsort|standort|dienstsitz|arbeitgeber|arbeitsvertrag|arbeitszeit|urlaubstage|30 tage urlaub|jahresgehalt|grundgehalt|monatsgehalt|tarifvertrag|altersvorsorge|betriebliche altersvorsorge|bav|weiterbildungsbudget|jobrad|mitarbeiterbenefits|sozialleistungen|krankenversicherung|mitarbeiter|mitarbeiterin)\b/i.test(text) ||
  /\b(wir suchen\s+(?:zur verstärkung|neue mitarbeiter|dich|einen mitarbeiter|eine mitarbeiterin|feste mitarbeiter|vollzeit|teilzeit|für unser team)|zur verstärkung unseres teams|unser team sucht|werde teil unseres teams|werde teil von|du bist zuständig für|das bringst du mit|was wir bieten|wir bieten dir|das bieten wir|jetzt bewerben|bewerbungsunterlagen|lebenslauf)\b/i.test(text) ||
  /\b(praktikum|werkstudent|werkstudenten|trainee|ausbildung|duales studium)\b/i.test(text);
```

### 3.3 English Salaried Employment & Benefit Detection
Comprehensive coverage of corporate benefits, salaried compensation structures, and hiring language:

```typescript
const hasEnglishEmploymentTerms =
  /\b(full-time|full time|part-time|part time|permanent position|permanent role|permanent contract|salaried position|salaried role|annual salary|base salary|compensation package|ote|on-target earnings|in-house role|in-house position)\b/i.test(text) ||
  /\b(401\(k\)|401k|health insurance|dental and vision|medical insurance|life insurance|pension plan|paid time off|\bpto\b|paid vacation|parental leave|maternity leave|paternity leave|equity package|stock options|equal opportunity employer|\beoe\b)\b/i.test(text) ||
  /\b(join our team|we are hiring|we're hiring|hiring an engineer|hiring a developer|become part of our team|about the role|about the team|about you|what you'll do|what you will do|what we offer|our perks|perks & benefits|staff engineer|principal engineer|direct report|reporting to)\b/i.test(text) ||
  /\b(internship|intern|interns|trainee|apprenticeship)\b/i.test(text);
```

### 3.4 Disambiguation & Genuine Freelance Protection
To avoid false positive rejection of legitimate client requests:
1. **Freelance Marketplaces Protected:** Sourced from `freelancer-projects`, `upwork-rss`, or `craigslist-gigs` without salaried corporate benefits are protected from employment classification.
2. **Explicit Client Procurement:** Phrases such as `"seeking an agency"`, `"looking for a dev shop"`, `"webseite entwicklung für handwerksbetrieb"`, or fixed-price budgets are recognized as commercial client requests.
3. **Contractor Networks Disambiguated:** Talent platforms (Lemon.io, Toptal, Gun.io) and staff augmentation roles are routed to `CONTRACTOR_JOB` (`isQualifiedProject: false`, `commercialActionability: "INDIVIDUAL_ONLY"`).

### 3.5 Elimination of Permissive Fallback in Step 11 (`isDigitalCore`)
Step 11 no longer defaults ambiguous technical listings to `DIRECT_FREELANCE_PROJECT` or `isQualifiedProject: true`.
Instead, listings containing technical keywords MUST have either:
- Sourced from a verified project marketplace (`freelancer-projects`, `upwork-rss`, `craigslist-gigs`), OR
- Multilingual client project procurement intent (`build`, `develop`, `redesign`, `entwickl`, `neugestalt`, `gesucht`, `créer`, Persian `طراحی/راه‌اندازی`), OR
- An explicit fixed or hourly commercial project budget.

If technical keywords are present without client procurement intent:
```typescript
return {
  intent: "CONTRACT_OPPORTUNITY",
  isQualifiedProject: false,
  isPermanentEmployment: false,
  serviceCategories,
  technologies: Array.from(techSet),
  titleFa: `بررسی فرصت بالقوه: ${raw.originalTitle.slice(0, 70)}`,
  summaryFa: "آگهی شامل کلیدواژه‌های فنی است اما فاقد درخواست مشخص کارفرما یا جزئیات برون‌سپاری پروژه است.",
  urgency: "LOW",
  confidenceScore: 0.75,
  intentScore: 35,
  reasoning: "Rule [v2.1-employment-remediation/AMBIGUOUS_TECH_SCOPE]: Contains digital core technologies but lacks explicit client project purchase intent or verified freelance contract signals. Requires manual review.",
  relevance: "RELEVANT",
  clientIntent: "UNKNOWN",
  commercialActionability: "NEEDS_MANUAL_REVIEW",
  ruleVersion: "v2.1-employment-remediation",
};
```

---

## 4. Verification and Regression Testing

The test suite in `tests/unit/phase-4-4-3-employment.test.ts` validates all 15 required criteria:

| Test Item | Verification Description | Result |
| :--- | :--- | :--- |
| **Test 1** | English corporate employment detection (Oportun 401k/health/PTO) | PASS |
| **Test 2** | German corporate employment detection (Festanstellung/Vollzeit/Urlaub/bAV) | PASS |
| **Test 3** | German AGG gender markers with employer hiring context (`(m/w/d)` + team) | PASS |
| **Test 4** | Preservation of hourly freelance contracts ($50/hr RAG Assistant) | PASS |
| **Test 5** | Preservation of fixed-price client requests ($750 Flutter App) | PASS |
| **Test 6** | Preservation of agency partnerships & subcontracting ($20,000 Next.js Portal) | PASS |
| **Test 7** | Adapter normalization category to `JOB_BOARD` and `isEmploymentSignal` propagation | PASS |
| **Test 8** | Preservation of `isEmploymentSignal` without silent reset across pipeline | PASS |
| **Test 9** | Unknown technical scope routed to `NEEDS_MANUAL_REVIEW` (`isQualifiedProject: false`) | PASS |
| **Test 10** | Employment opportunities archived and score capped below 35 in scoring engine | PASS |
| **Test 11** | Talent networks (Lemon.io) classified as `CONTRACTOR_JOB` (`INDIVIDUAL_ONLY`) | PASS |
| **Test 12** | Public procurement (TED) classified as `PUBLIC_TENDER` (`PROCUREMENT_BARRIERS`) | PASS |
| **Test 13** | Micro-budgets (<$100 USD) flagged as `MICRO_BUDGET_INFEASIBLE` (`isQualifiedProject: false`) | PASS |
| **Test 14** | Historical datasets and evaluations preserved without modification | PASS |
| **Test 15** | Previous genuine commercial examples remain classified as actionable client projects | PASS |

**Full Vitest Suite:** 23 test files passed, 170 tests passed, 0 failures.

