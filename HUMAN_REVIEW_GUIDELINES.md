# UrumSima Global Opportunity Monitoring Engine
# Independent Human Review Guidelines & Protocol (Phase 4.2)

**Document Version:** 1.0.0  
**Effective Date:** 2026-11-15  
**Review Target:** Independent Classification and Commercial Qualification of Web & Software Leads  
**Blinded Review Dataset:** [`HUMAN_REVIEW_DATASET.csv`](file:///d:/Projects/lead/HUMAN_REVIEW_DATASET.csv)  
**Branch:** `feature/global-opportunity-monitoring-engine`

---

## 1. Principles of Independent Human Review

To establish an uncompromised ground truth, human reviewers must evaluate discovered opportunities objectively, rigorously, and independently.

### Core Protocol Rules:
1. **Blinded Review (Zero Machine Bias):**
   - The reviewer must **never** be exposed to machine predictions (`MachineIntent`), confidence scores (`MachineConfidence`), opportunity scores (`MachineScore`), or regex heuristic labels before submitting their independent evaluation.
   - [`HUMAN_REVIEW_DATASET.csv`](file:///d:/Projects/lead/HUMAN_REVIEW_DATASET.csv) contains only upstream raw metadata (Title, Description, Source, URL, Budget). All evaluation fields are left blank for human review.
2. **Never Pretend AI Review is Human Ground Truth:**
   - Machine predictions and regex heuristic rules must never be copied, backfilled, or disguised as "human review".
   - If a record has not been personally inspected by a human domain expert, its human label must remain explicitly `PENDING` or `NEEDS_MANUAL_REVIEW`.
3. **Agency Scope Grounding:**
   - Reviewers must evaluate opportunities specifically through the lens of a **boutique digital agency** delivering:
     - Corporate Website Design and Development
     - Website Redesign, Speed, and Technical Optimization
     - E-Commerce Development (Shopify, WooCommerce, custom headless storefronts)
     - WordPress Development, Plugin Engineering, and CMS Migration
     - Custom Web Applications and SaaS MVPs
     - Cross-Platform Mobile Applications (iOS, Android, React Native, Flutter)
     - UI/UX Design, Figma Wireframes, and Design Systems
     - Technical SEO Audits and Conversion Optimization

---

## 2. Strict Commercial Taxonomy (10 Canonical Categories)

Every reviewed record must be assigned **exactly one** of the following mutually exclusive categories in the `HumanReferenceLabel` column:

```
┌─────────────────────────────────┬────────────────────────────────────────────────────────────────────────┐
│ Canonical Category              │ Definition & Verification Criteria                                     │
├─────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤
│ DIRECT_CLIENT_PROJECT           │ An end-client directly requesting outsourced software, web, or mobile  │
│                                 │ development for a specific project with defined deliverables.          │
├─────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤
│ AGENCY_SERVICE_REQUEST          │ A client explicitly seeking a digital agency, dev shop, or design      │
│                                 │ studio to handle an end-to-end digital build or long-term retainer.    │
├─────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤
│ FREELANCE_CONTRACT              │ A project-based or hourly freelance engagement suitable for agency     │
│                                 │ execution under an external commercial services agreement.             │
├─────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤
│ CONTRACTOR_JOB                  │ A long-term staff augmentation or solo contractor role (e.g. 40 hrs/wk │
│                                 │ developer placement via Lemon.io, Gun.io, or recruitment firms).       │
├─────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤
│ PERMANENT_EMPLOYMENT            │ A full-time, part-time, or salaried in-house corporate job vacancy     │
│                                 │ offering internal benefits (401k, health insurance, paid leave).      │
├─────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤
│ PUBLIC_TENDER                   │ A formal public procurement notice issued by an institutional, state,  │
│                                 │ or municipal body (e.g., EU Tenders Electronic Daily notices).         │
├─────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤
│ SELF_PROMOTION                  │ A developer, designer, or agency advertising their own services        │
│                                 │ ([For Hire], check portfolio, seeking freelance work).                 │
├─────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤
│ GENERAL_DISCUSSION              │ Community discussion, question, career advice, code troubleshooting,   │
│                                 │ or portfolio review without commercial hiring intent.                  │
├─────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤
│ IRRELEVANT                      │ Non-digital task (physical errand, in-person visit, document delivery) │
│                                 │ or non-technical task (translation, voiceover, typing, data entry).    │
├─────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤
│ INSUFFICIENT_INFORMATION        │ Listing truncated, corrupted, or lacking sufficient technical scope,   │
│                                 │ budget, or contact details to determine intent.                        │
└─────────────────────────────────┴────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Commercial Qualification Taxonomy (4 Operational Labels)

A record may be a genuine client project, yet completely non-actionable due to microscopic budgets, platform constraints, or legal restrictions.

Reviewers must assign **one** of the following four labels in the `CommercialQualification` column:

### 1. `ACTIONABLE`
- **Definition:** The project is a genuine client request, fits core digital agency services, permits external B2B corporate representation, is deliverable 100% remotely, has a budget justifying proposal costs, and has an active, accessible application channel.
- **Example:** A German SME requesting a corporate website and brand redesign for €500 fixed price.

### 2. `RELEVANT_BUT_NOT_ACTIONABLE`
- **Definition:** The listing involves software or web development, but cannot be acted upon due to legal, geographic, financial, or platform barriers.
- **Examples:**
  - An EU public procurement notice requiring a Dutch legal entity, ESPD submission, and €2M balance-sheet guarantees.
  - A client requesting a full mobile chat application for an AUD $15 or INR 1,500 budget (negative ROI).
  - A Lemon.io listing requiring an individual developer to complete solo video vetting.

### 3. `NOT_RELEVANT`
- **Definition:** The listing is outside digital software agency services (in-house salaried employment, translation, physical courier errand, video editing, data entry, affiliate sales recruitment).
- **Example:** A corporate posting for a full-time Senior React Developer with health benefits and 401k at Squarespace.

### 4. `NEEDS_MANUAL_REVIEW`
- **Definition:** The listing has ambiguous contracting terms, incomplete scope, or an unverified client identity requiring secondary review by the managing partner.
- **Example:** A brief Hacker News comment stating "Email me if you know Next.js" without company name or project details.

---

## 4. Field-by-Field Review Instructions for `HUMAN_REVIEW_DATASET.csv`

Reviewers must inspect each row in [`HUMAN_REVIEW_DATASET.csv`](file:///d:/Projects/lead/HUMAN_REVIEW_DATASET.csv) and populate the following 10 human review columns:

| Column Name | Allowed Values | Guidelines & Evaluation Criteria |
| :--- | :--- | :--- |
| `HumanReferenceLabel` | One of the 10 canonical categories | Follow Section 2 taxonomy strictly. |
| `CommercialQualification` | `ACTIONABLE`<br>`RELEVANT_BUT_NOT_ACTIONABLE`<br>`NOT_RELEVANT`<br>`NEEDS_MANUAL_REVIEW` | Follow Section 3 definitions. |
| `CommercialRelevance` | `HIGH`, `MEDIUM`, `LOW`, `NONE` | `HIGH`: Core web/app/e-comm/WordPress/SEO.<br>`MEDIUM`: SaaS MVP, general software.<br>`LOW`: Tangential copywriting/QA.<br>`NONE`: In-house job or physical errand. |
| `AgencyEligibility` | `ELIGIBLE_B2B`<br>`RESTRICTED_INDIVIDUAL`<br>`DISQUALIFIED_EMPLOYMENT`<br>`DISQUALIFIED_PROCUREMENT_BARRIERS` | `ELIGIBLE_B2B`: Can bill as a corporate entity.<br>`RESTRICTED_INDIVIDUAL`: Talent pool requiring solo freelancer vetting.<br>`DISQUALIFIED_EMPLOYMENT`: W-2/salaried employment.<br>`DISQUALIFIED_PROCUREMENT_BARRIERS`: Requires ESPD, local entity, or national registry. |
| `GeographicEligibility` | `WORLDWIDE_REMOTE`<br>`EU_ONLY`<br>`COUNTRY_RESTRICTED`<br>`ON_SITE_REQUIRED` | Evaluate whether an international remote agency can legally and practically deliver the project. |
| `RemoteFeasibility` | `FULL_REMOTE`, `HYBRID`, `ON_SITE` | Pure digital code/design delivery = `FULL_REMOTE`. If in-person meetings or hardware access required = `HYBRID` or `ON_SITE`. |
| `BudgetFeasibility` | `FEASIBLE`<br>`MICRO_BUDGET_INFEASIBLE`<br>`SALARY_OR_COMMISSION`<br>`UNDISCLOSED_OR_ENTERPRISE` | `FEASIBLE`: Budget $\ge \$100$ USD and covers agency proposal overhead.<br>`MICRO_BUDGET_INFEASIBLE`: Budget $< \$100$ USD (AUD 10, INR 600).<br>`SALARY_OR_COMMISSION`: Corporate wage or commission-only sales.<br>`UNDISCLOSED_OR_ENTERPRISE`: Undisclosed tender or enterprise scope. |
| `EstimatedProjectValue` | Number or `UNDISCLOSED` | Estimated commercial value in EUR or USD based on project scope. |
| `ReviewerExplanation` | Plain text sentence | Brief rationale explaining the classification decision and any specific barriers identified. |
| `ReviewTimestamp` | ISO 8601 String | UTC timestamp when human review occurred (e.g. `2026-11-15T12:00:00Z`). |

---

## 5. Exemplar Review Cases

### Case 1: Direct Client Website Project
- **Title:** "Modernes Bestatter-Logo & Webseite"
- **Budget:** €250 – €750 EUR
- **Reference Label:** `DIRECT_CLIENT_PROJECT`
- **Commercial Qualification:** `ACTIONABLE`
- **Explanation:** Direct German business seeking corporate website and branding redesign. Budget covers template/custom build. Full remote digital delivery.

### Case 2: Institutional Public Procurement Tender
- **Title:** "Netherlands – Software implementation services – Modernisering Applicatielandschap (MALS)"
- **Budget:** NOT_DISCLOSED
- **Reference Label:** `PUBLIC_TENDER`
- **Commercial Qualification:** `RELEVANT_BUT_NOT_ACTIONABLE`
- **Explanation:** Government tender requiring Dutch legal entity registration, official Dutch language submission, ESPD compliance, and balance-sheet guarantees.

### Case 3: Talent Network Contractor Listing
- **Title:** "Senior React Full-stack Developer" at Lemon.io
- **Budget:** NOT_DISCLOSED
- **Reference Label:** `CONTRACTOR_JOB`
- **Commercial Qualification:** `RELEVANT_BUT_NOT_ACTIONABLE`
- **Explanation:** Staff augmentation talent network. Requires individual developer technical vetting; rejects agency or dev-shop representation.

### Case 4: Freelancer Micro-Budget Task
- **Title:** "Boost Local Website Traffic"
- **Budget:** $10 – $30 AUD (~$6–$20 USD)
- **Reference Label:** `DIRECT_CLIENT_PROJECT`
- **Commercial Qualification:** `RELEVANT_BUT_NOT_ACTIONABLE`
- **Explanation:** Genuine client request for SEO/ads, but total project value (<$20 USD) is far below the cost of proposal submission and management overhead.

### Case 5: Corporate In-House Engineering Job
- **Title:** "Staff Software Engineer, Revenue Systems" at Squarespace
- **Budget:** NOT_DISCLOSED
- **Reference Label:** `PERMANENT_EMPLOYMENT`
- **Commercial Qualification:** `NOT_RELEVANT`
- **Explanation:** Salaried internal corporate engineering role with 401k and healthcare benefits. Incompatible with B2B agency contract.

