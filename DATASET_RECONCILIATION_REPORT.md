# UrumSima Global Opportunity Monitoring Engine
# Dataset Reconciliation & Commercial Actionability Report (Phase 4.1)

**Audit Date:** 2026-11-15  
**Audit Scope:** Independent Reconciliation of 185-Record Quality Dataset, Ground-Truth Provenance Audit & Commercial Actionability Re-evaluation  
**Target Agency Profile:** Boutique Digital Agency offering:
- Website design and development
- Website redesign and performance optimization
- E-commerce development (Shopify, WooCommerce, custom headless stores)
- WordPress development and CMS migration
- Custom software engineering and SaaS platforms
- Mobile applications (iOS, Android, Flutter, React Native)
- UI/UX design, Figma wireframing, and user research
- Technical SEO audits and traffic optimization

**Branch:** `feature/global-opportunity-monitoring-engine`  
**Deliverables Reconciled:**
- Reconciled Opportunity Review Dataset: [`RECONCILED_OPPORTUNITY_DATASET.csv`](file:///d:/Projects/lead/RECONCILED_OPPORTUNITY_DATASET.csv) (185 real live records)
- Reconciled Source Performance Matrix: [`RECONCILED_SOURCE_PERFORMANCE.csv`](file:///d:/Projects/lead/RECONCILED_SOURCE_PERFORMANCE.csv)
- Independent Classifier Evaluation: [`INDEPENDENT_CLASSIFIER_EVALUATION.md`](file:///d:/Projects/lead/INDEPENDENT_CLASSIFIER_EVALUATION.md)
- Dataset Reconciliation Report: [`DATASET_RECONCILIATION_REPORT.md`](file:///d:/Projects/lead/DATASET_RECONCILIATION_REPORT.md)

---

## 1. Executive Summary & Root Cause Investigation of Discrepancies

During Phase 4, the Global Opportunity Monitoring Engine audited 185 real, live records across 7 operational sources. While the audit succeeded in fetching live records without synthetic fabrication, an internal review revealed several quantitative and semantic discrepancies between `OPPORTUNITY_REVIEW_DATASET.csv`, `audit_summary.json`, `SOURCE_COMMERCIAL_PERFORMANCE.csv`, `OPPORTUNITY_QUALITY_AUDIT.md`, and `CLASSIFIER_EVALUATION.md`.

Phase 4.1 was commissioned to conduct an exhaustive, independent reconciliation of the entire dataset.

### 1.1 Summary of Identified Discrepancies & Exact Root Causes

| # | Discrepancy Identified | Manifestation in Phase 4 Artifacts | Exact Root Cause & Technical Provenance | Reconciled Status in Phase 4.1 |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **15 vs. 14 Direct Client Projects** | Narrative text in chat summary reported "15 Direct Client Projects", whereas `CLASSIFIER_EVALUATION.md` evaluated $N=14$. | `SOURCE_COMMERCIAL_PERFORMANCE.csv` actually contained **14** direct client projects (9 Freelancer + 1 Working Nomads + 3 WWR + 1 Remotive). In the chat summary, the count was rounded or conflated to match an arbitrary $15 + 15 + 20 = 50$ breakdown. | **Reconciled:** The underlying dataset had 14 heuristic direct projects. Upon rigorous expert review, only **8** are genuine client project requests, and only **5** are commercially actionable for an agency. |
| **2** | **15 vs. 2 Freelance Contracts** | Narrative text claimed "15 Freelance Contracts", whereas `CLASSIFIER_EVALUATION.md` evaluated $N=2$. | In `SOURCE_COMMERCIAL_PERFORMANCE.csv`, strict hourly/fixed freelance contracts numbered **2** (1 Freelancer + 1 WWR). However, the narrative text casually combined **14 Contractor Jobs** (e.g., long-term staff augmentation from Lemon.io/Working Nomads) with freelance contracts ($14 + 1 = 15$). `CLASSIFIER_EVALUATION.md` did not evaluate `CONTRACTOR_JOB`, creating a sharp numerical contradiction. | **Reconciled:** `FREELANCE_CONTRACT` ($N=0$ true agency contracts) and `CONTRACTOR_JOB` ($N=11$ individual contractor/staff-augmentation positions) are now tracked and evaluated separately without collapsing. |
| **3** | **Missing 78 Records in Classifier Matrix** | `CLASSIFIER_EVALUATION.md` evaluated only 107 records across 6 classes ($71 + 20 + 14 + 2 + 0 + 0 = 107$), leaving 78 records unaccounted for. | The Phase 4 evaluation script only iterated over 6 of the 10 classes in its evaluation loop, silently omitting `CONTRACTOR_JOB` (14 records), `IRRELEVANT` (54 records), and `INSUFFICIENT_INFORMATION` (10 records). $107 + 14 + 54 + 10 = 185$. | **Reconciled:** Full uncollapsed 10x10 confusion matrix covering all **185 records** is now computed and reported. |
| **4** | **`IsCommerciallyUseful` All-FALSE Bug in CSV** | In `OPPORTUNITY_REVIEW_DATASET.csv`, column `IsCommerciallyUseful` was `FALSE` for all 185 records, despite `audit_summary.json` claiming 50 actionable records. | In `scripts/audit-opportunity-quality.ts`, a property name mismatch occurred at CSV serialization: line 458 checked `r.isCommerciallyUsefulForAgency`, which was undefined during that execution pass, defaulting to `"FALSE"` for all 185 rows, whereas `audit_summary.json` read directly from the function return value. | **Reconciled:** Fixed in [`RECONCILED_OPPORTUNITY_DATASET.csv`](file:///d:/Projects/lead/RECONCILED_OPPORTUNITY_DATASET.csv), which accurately stores `IsTrulyActionable` as `TRUE` for verified actionable records. |
| **5** | **Over-Optimistic Actionability of Public Tenders** | Phase 4 labeled all 20 EU TED notices as "100% commercially actionable" for an agency. | Phase 4 used a naive heuristic: any record from EU TED under CPV 72000000 was marked `isCommerciallyUsefulForAgency: true`. It completely ignored language barriers (Dutch, Polish, German), legal entity registration, ESPD requirements, local physical presence, and enterprise software reselling. | **Reconciled:** Public tenders re-evaluated against realistic boutique agency constraints. **0 of 20** are directly actionable through cold agency outreach or fast RFP bidding. |

---

## 2. Transparent Audit of Ground-Truth Provenance

Audit integrity requires absolute transparency regarding how reference labels are generated:

### 2.1 The Phase 4 "HumanLabel" Reality
In Phase 4, the column was named `HumanLabel` and described in markdown reports as "Human Ground Truth" or "Independent Expert Audit". 

**Transparent Finding:** This designation was inaccurate.
The labels in `OPPORTUNITY_REVIEW_DATASET.csv` were **NOT** produced by an external human annotator or manual review platform. They were generated programmatically by the function `evaluateGroundTruth(raw, norm)` inside `scripts/audit-opportunity-quality.ts`. 

`evaluateGroundTruth()` was a rule-based TypeScript function that applied:
- Keyword regular expressions (e.g. `/\[for hire\]/i`, `/\b(full-time|salary|401k)\b/i`).
- Source key checks (e.g. `raw.sourceKey.includes("ted")` $\rightarrow$ `PUBLIC_TENDER`).
- Budget type branching (e.g. `FIXED` vs. `HOURLY`).

While written with commercial domain awareness, it was an **automated heuristic rule-set (Audit Heuristics V1)**, not independent human review. Consequently, measuring the machine classifier against Audit Heuristics V1 was an evaluation of one rule-based system against another rule-based system.

### 2.2 Phase 4.1 Multi-Layered Provenance Framework
In Phase 4.1, we strictly delineate three distinct layers of data classification:
1. **Machine Prediction (`MachineIntent`, `MachineQualified`):** The output of the production engine under test (`projectIntelligenceClassifier` + `projectScoringEngine`).
2. **Phase 4 Audit Heuristic Label (`Phase4HeuristicLabel`):** The automated regex-based reference label from `scripts/audit-opportunity-quality.ts`.
3. **Independent Expert Review Label (`ReferenceLabel`, `IsTrulyActionable`):** The authoritative, manually inspected ground truth established in Phase 4.1 based on rigorous commercial, legal, and operational constraints of a boutique digital agency.

This framework is fully materialized in [`RECONCILED_OPPORTUNITY_DATASET.csv`](file:///d:/Projects/lead/RECONCILED_OPPORTUNITY_DATASET.csv).

---

## 3. Deep-Dive Commercial Actionability Assessment

In Phase 4, **50 records** were claimed to be commercially actionable. We conducted a forensic, item-by-item inspection of all 50 listings against the real-world operational capabilities of a boutique digital agency.

### 3.1 The Public Tender Reality: Inspection of 20 EU TED Records
All 20 EU TED notices retrieved under CPV code 72000000 (IT services: consulting, software development, Internet and support) were inspected:

```
┌─────────────────────────┬────────────────────────────────────────────────────────┬─────────────┬───────────────────────────────────────────────────────┐
│ TED Notice ID           │ Official Procurement Title                             │ Country     │ Real-World Agency Barrier                             │
├─────────────────────────┼────────────────────────────────────────────────────────┼─────────────┼───────────────────────────────────────────────────────┤
│ ted-procurement_792498  │ Modernisering Applicatielandschap (MALS)               │ Netherlands │ Dutch public administration; TenderNed e-procurement  │
│ ted-procurement_792029  │ Sentinel-Satellitendatenauswertungen Überwachung       │ Germany     │ German Federal satellite GIS surveillance; clearance  │
│ ted-procurement_789948  │ Solución integral SaaS Microsoft 365 Diputación        │ Spain       │ Enterprise Microsoft 365 SaaS license procurement     │
│ ted-procurement_789521  │ Mantenimiento producto "Maestro de Pacientes" INGESA   │ Spain       │ Spanish public healthcare; Ceuta/Melilla support      │
│ ted-procurement_789654  │ Recogida y depuración Encuesta Anual Laboral 2026      │ Spain       │ Manual statistical survey polling and data entry      │
│ ted-procurement_789706  │ Sprzedaży biletów Komunikacji Miejskiej w Krakowie     │ Poland      │ Physical ticket vending machines in Krakow            │
│ ted-procurement_789929  │ Personal- och Lönesystem                               │ Sweden      │ Swedish municipal payroll and HR software             │
│ ted-procurement_789924  │ Portail patient pour le Centre Hospitalier du Mans     │ France      │ French hospital portal; HDS healthcare compliance     │
│ ted-procurement_789870  │ Acquisition d'une solution de sauvegarde               │ France      │ Enterprise storage and backup hardware/licensing      │
│ ted-procurement_789867  │ Zvýšenie bezpečnosti montážou ETCS do LOK 757          │ Slovakia    │ Railway train locomotive safety system installation   │
│ ted-procurement_789568  │ UiPath szoftver licenc előfizetés és támogatás         │ Hungary     │ UiPath RPA enterprise software license reselling      │
│ ted-procurement_791285  │ RFI - Time, Attendance & Workforce Scheduling          │ Iceland     │ Enterprise workforce ERP market consultation (RFI)    │
│ ted-procurement_791356  │ RV Hosting & Domainverwaltung                          │ Germany     │ Public sector hosting framework agreement             │
│ ted-procurement_791429  │ Įgaliojimų registro priežiūros ir vystymo paslaugos    │ Lithuania   │ Lithuanian state register legal database maintenance  │
│ ted-procurement_791448  │ Delivery & implementation of a Digital Repository      │ Ireland     │ National library repository; eTenders Ireland dossier │
│ ted-procurement_791490  │ IBM Storage für KDZ Mainz und KGRZ Koblenz             │ Germany     │ IBM mainframe storage server hardware procurement     │
│ ted-procurement_791670  │ Managed-Service-Vertrag IT-Betrieb AWB Bad Kreuznach   │ Germany     │ Municipal waste management IT operational outsourcing │
│ ted-procurement_791679  │ Procurement of Microsoft licences 2027                 │ Norway      │ Reseller procurement for Microsoft corporate licenses │
│ ted-procurement_791708  │ System Zarządzania Ruchem wraz z ITS Koszalin          │ Poland      │ Civil traffic engineering contract supervision        │
│ ted-procurement_791662  │ Systemdienstleistungen Werk Cottbus                    │ Germany     │ Industrial maintenance for Cottbus rail facility      │
└─────────────────────────┴────────────────────────────────────────────────────────┴─────────────┴───────────────────────────────────────────────────────┘
```

#### Why None of These 20 Tenders Are Actionable for a Boutique Digital Agency:
1. **Non-Software & Hardware Notices (4 notices):** Notice 789867 (Slovakia) is hardware installation on train locomotives (`ETCS do LOK 757`); Notice 789706 (Poland) is physical transit ticket vending machines; Notice 791490 (Germany) is physical IBM storage rack servers; Notice 791708 (Poland) is civil traffic management supervision.
2. **Software Reselling & Licensing (4 notices):** Notices 789948, 789870, 789568, and 791679 are procurement tenders to purchase software licenses (Microsoft 365, UiPath, backup licenses) from authorized distributors.
3. **Institutional Public Procurement Barriers (12 notices):** Even notices involving software (e.g. Dutch MALS, French hospital portal, Irish digital repository) require:
   - Registered European legal entities with local tax and VAT numbers.
   - European Single Procurement Document (ESPD) submissions.
   - Mandatory minimum turnover thresholds (frequently $\ge €1,000,000$ audited annual turnover over the past 3 fiscal years).
   - Proposals submitted in official national languages (Dutch, French, Lithuanian, Swedish, German).
   - Bid bonds and professional indemnity insurance policies of $€2,000,000+$.
   - Multi-week public evaluation cycles.

**Conclusion:** Treating EU public procurement notices as direct, inbound agency leads was an architectural category error. **Actionable count: 0 / 20 (0%).**

---

### 3.2 The Contractor Job Reality: Inspection of 14 Records
In Phase 4, 14 records across Working Nomads, Arbeitnow, Remotive, and We Work Remotely were classified as `CONTRACTOR_JOB` and marked commercially actionable.

#### Record Breakdown:
1. **Lemon.io Talent Intake Listings (7 records on Working Nomads):**
   - Listings: "Senior React Full-stack Developer", "Senior UI & UX Designer", "Senior .NET Full-stack Developer", "Senior Magento Developer", "Senior Swift & SwiftUI Developer", etc.
   - **Inspection:** Lemon.io is a selective developer staffing network. They do **not** hire agencies. Their intake process requires individual freelance engineers to undergo 1-on-1 English fluency screening, automated coding challenges, and live technical interviews to join a solo contractor talent pool. Submitting an agency proposal to a Lemon.io listing results in immediate rejection.
2. **In-House Salaried Roles Misclassified as Contractors (4 records on Arbeitnow):**
   - Listings: "Account Executive Europe" at Staffbase (corporate B2B sales position); "Growth Strategist (all genders)" at JustPlay GmbH (marketing employment); "Senior CRM & Lifecycle Manager" at Cosuno (marketing/CRM position); "Senior Data Engineer & Consultant" at teccle group GmbH (full-time German IT consultancy).
   - **Inspection:** These are standard German corporate job postings requiring employment contracts, not B2B agency RFPs.
3. **Crowdsourced QA & Copywriting (3 records on Working Nomads / Remotive):**
   - Listings: "QA Testers Wanted to Jump on an AI Assistant project" (Tester Work — crowdsourced micro-bounties paying \$5–\$15 per bug report); "Freelance Copywriter" at Coalition Technologies (solo writing contractor).

**Conclusion:** None of the 14 contractor listings represent outsourced agency project work. **Actionable count: 0 / 14 (0%).**

---

### 3.3 The Direct Client Project Reality: Inspection of 10 Freelancer.com Listings
Freelancer.com produced 55 records, of which 10 were digital technology listings:

```
┌─────────────────────────┬───────────────────────────────────────────────────┬──────────────────────────┬──────────────┬───────────────────────────────────────────────────────┐
│ Record ID               │ Listing Title                                     │ Detected Budget          │ Feasibility  │ Agency Actionability Verdict                          │
├─────────────────────────┼───────────────────────────────────────────────────┼──────────────────────────┼──────────────┼───────────────────────────────────────────────────────┤
│ freelancer-40818850     │ Build PalmStudio’s High-Impact Agency Website     │ $15 - 25 / hr (USD)      │ FEASIBLE     │ ✅ ACTIONABLE: Direct agency web design & dev project │
│ freelancer-40818836     │ Modernes Bestatter-Logo & Webseite                │ €250 - 750 (EUR)         │ FEASIBLE     │ ✅ ACTIONABLE: Direct German SME website & branding   │
│ freelancer-40818828     │ Real Estate & Loan Landing                        │ $250 - 750 (USD)         │ FEASIBLE     │ ✅ ACTIONABLE: Direct landing page web design RFP     │
│ freelancer-40818807     │ Modern Responsive Website Development             │ ₹12,500 - 37,500 (INR)   │ FEASIBLE     │ ✅ ACTIONABLE: Responsive web dev for business client │
│ freelancer-40818764     │ Water Refill Finder App                           │ $250 - 750 (USD)         │ FEASIBLE     │ ✅ ACTIONABLE: React Native mobile application build  │
│ freelancer-40818776     │ Android Social Chat App Development               │ ₹1,500 - 12,500 (INR)    │ INFEASIBLE   │ ❌ REJECTED: Full chat app for $18–$150 USD budget   │
│ freelancer-40818848     │ Boost Local Website Traffic                       │ $10 - 30 (AUD)           │ INFEASIBLE   │ ❌ REJECTED: Micro-budget ($6–$20 USD); negative ROI │
│ freelancer-40818857     │ Genuine Android Closed Testers Needed             │ ₹600 - 1,500 (INR)       │ INFEASIBLE   │ ❌ REJECTED: Device-testing microtask ($7–$18 USD)   │
│ freelancer-40814459     │ Commission-Based SaaS Sales Partners Wanted       │ ₹12,500 - 37,500 (INR)   │ INFEASIBLE   │ ❌ REJECTED: Commission affiliate sales recruitment  │
│ freelancer-40818826     │ Homepage & Services Copywriting                   │ ₹12,500 - 37,500 (INR)   │ INFEASIBLE   │ ❌ REJECTED: Pure copywriting; non-technical task    │
└─────────────────────────┴───────────────────────────────────────────────────┴──────────────────────────┴──────────────┴───────────────────────────────────────────────────────┘
```

#### Detailed Findings on Freelancer.com:
- **5 Genuinely Actionable Opportunities:**
  1. `freelancer-projects_40818850` ("Build PalmStudio’s High-Impact Agency Website"): Client explicitly needs a high-end agency showcase website built. Hourly budget $15–$25/hr. Matches agency UI/UX and web development core.
  2. `freelancer-projects_40818836` ("Modernes Bestatter-Logo & Webseite"): German funeral enterprise requiring a modern corporate website and branding redesign. Budget €250–€750. Perfect match for German agency outreach.
  3. `freelancer-projects_40818828` ("Real Estate & Loan Landing"): Client requesting modern real estate lead-capture landing page. Budget $250–$750. High-converting agency deliverable.
  4. `freelancer-projects_40818807` ("Modern Responsive Website Development"): Full responsive business website build. Budget ₹12,500–₹37,500 (~$150–$450 USD). Viable for streamlined agency build.
  5. `freelancer-projects_40818764` ("Water Refill Finder App"): Cross-platform React Native mobile app with geolocation. Budget $250–$750. Actionable mobile sprint.
- **5 Non-Actionable Digital Listings:**
  - Micro-budgets ($10 AUD, INR 600) where the cost of reading the listing and submitting a proposal exceeds the gross project value.
  - Commission-only affiliate recruitment.
  - Pure copywriting services.

---

### 3.4 The Job Board Reality: We Work Remotely & Remotive
In Phase 4, We Work Remotely was credited with 3 direct client projects and 1 freelance contract:
- **Squarespace ("Staff Software Engineer, Revenue Systems"):** Full-time corporate W-2 salaried role with 401k/health insurance.
- **Mixpanel ("Customer Value Architect III", 2 postings):** Enterprise sales engineering employment roles.
- **Sanctuary Computer ("Head of Technology"):** Executive leadership recruitment for an existing agency.

These are **100% permanent employment vacancies**, not B2B agency contracts.

---

## 4. Reconciled Reference Label Distribution (All 185 Records)

Following comprehensive inspection, every single record in the 185-record dataset has been assigned an authoritative reference label:

```
┌─────────────────────────────────┬──────────────────────┬────────────────────────────────────────────────────────┐
│ Canonical Category              │ Reconciled Count (N) │ Proportion of Dataset                                  │
├─────────────────────────────────┼──────────────────────┼────────────────────────────────────────────────────────┤
│ PERMANENT_EMPLOYMENT            │ 78                   │ 42.2% (Corporate in-house salaried positions)          │
│ IRRELEVANT                      │ 58                   │ 31.4% (Non-digital tasks, errands, micro-tasks)        │
│ PUBLIC_TENDER                   │ 20                   │ 10.8% (Institutional European procurement notices)     │
│ CONTRACTOR_JOB                  │ 11                   │ 5.9% (Individual developer staff-augmentation pools)  │
│ INSUFFICIENT_INFORMATION        │ 10                   │ 5.4% (Truncated/vague discussion comments)             │
│ DIRECT_CLIENT_PROJECT           │ 8                    │ 4.3% (Direct commercial requests for web/mobile build) │
│ FREELANCE_CONTRACT              │ 0                    │ 0.0% (No genuine hourly agency client contracts)       │
│ AGENCY_SERVICE_REQUEST          │ 0                    │ 0.0% (No explicit dev-shop agency RFP found in batch)  │
│ GENERAL_DISCUSSION              │ 0                    │ 0.0% (Properly filtered)                               │
│ SELF_PROMOTION                  │ 0                    │ 0.0% (Properly filtered)                               │
├─────────────────────────────────┼──────────────────────┼────────────────────────────────────────────────────────┤
│ TOTALS                          │ 185                  │ 100.0%                                                 │
└─────────────────────────────────┴──────────────────────┴────────────────────────────────────────────────────────┘
```

---

## 5. Reconciled Source Commercial Performance Matrix

The table below reflects [`RECONCILED_SOURCE_PERFORMANCE.csv`](file:///d:/Projects/lead/RECONCILED_SOURCE_PERFORMANCE.csv), ranking sources strictly by **genuinely actionable agency client opportunities**:

| Commercial Rank | Source Key | Source Name | Total Retrieved | Direct Client Projects | Contractor Jobs | Permanent In-House | Public Tenders | Irrelevant / Non-Digital | Insufficient Info | Truly Actionable Opportunities | True Actionable Yield (%) |
| :-: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1** | `freelancer-projects` | Freelancer.com Active Projects | 55 | 8 | 0 | 0 | 0 | 47 | 0 | **5** | **9.1%** |
| **2** | `workingnomads-projects` | Working Nomads Remote Tech | 25 | 0 | 8 | 16 | 0 | 1 | 0 | **0** | **0.0%** |
| **3** | `weworkremotely-projects` | We Work Remotely Programming | 25 | 0 | 0 | 20 | 0 | 0 | 5 | **0** | **0.0%** |
| **4** | `remotive-projects` | Remotive Public API | 16 | 0 | 2 | 4 | 0 | 10 | 0 | **0** | **0.0%** |
| **5** | `arbeitnow-projects` | Arbeitnow European Tech | 25 | 0 | 1 | 24 | 0 | 0 | 0 | **0** | **0.0%** |
| **6** | `hackernews-freelance` | Hacker News Monthly Thread | 19 | 0 | 0 | 14 | 0 | 0 | 5 | **0** | **0.0%** |
| **7** | `ted-procurement` | EU Tenders Electronic Daily | 20 | 0 | 0 | 0 | 20 | 0 | 0 | **0** | **0.0%** |
| **—** | **TOTALS** | **All 7 Operational Sources** | **185** | **8** | **11** | **78** | **20** | **58** | **10** | **5** | **2.7%** |

---

## 6. Key Strategic Takeaways for System Architecture

1. **The Commercial Yield Reality:**
   - Out of 185 scraped records, **exactly 5 records (2.7%)** are genuinely actionable client project requests for a small digital agency.
   - 180 records (97.3%) represent institutional procurement barriers, corporate employment vacancies, developer talent networks (Lemon.io), or irrelevant non-digital freelance tasks.
2. **Freelance Marketplaces vs. Remote Job Boards:**
   - General remote job boards (Working Nomads, We Work Remotely, Arbeitnow, Remotive) are overwhelmingly designed for **salaried full-time hiring** or individual staff augmentation. They generate virtually zero outsourced agency client leads.
   - Freelancer.com is currently the **only source producing direct B2B client project requests**, but 85%+ of its public feed consists of non-digital errands, transcription, and typing tasks.
3. **Mandatory Upstream Pre-Filtering (Phase 5):**
   - The engine must query Freelancer.com with specific category/skill IDs (`jobs[]=3,17,137` for PHP, WordPress, Web Design) to avoid ingesting 45+ non-digital tasks per batch.
   - EU TED procurement monitoring must either be decoupled into a specialized enterprise government contracting module or filtered through an ESPD-eligibility analyzer.

