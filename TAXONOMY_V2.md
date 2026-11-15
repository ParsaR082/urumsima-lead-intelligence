# UrumSima Global Opportunity Intelligence — Taxonomy V2

**Document Version:** 2.0.0  
**Effective Date:** 2026-11-15  
**Scope:** Three-Dimensional Independent Classification Framework for Online Opportunities  
**Applicability:** Universal (Freelancer.com, EU TED, Arbeitnow, Working Nomads, Remotive, We Work Remotely, Hacker News, Upwork, Reddit, Craigslist)

---

## 1. Executive Summary & Architectural Motivation

In Taxonomy V1, commercial classification was conflated into a single flat categorical field (e.g., trying to decide whether a listing was `PUBLIC_TENDER` vs. `DIRECT_CLIENT_PROJECT` vs. `IRRELEVANT`). This caused severe classification pathology:
1. An EU government software RFP was both a **Genuine Software Project** and an **Institutional Tender with High Administrative Barriers**.
2. A Freelancer.com request for a \$10 logo design was a **Genuine Client Request**, but **Commercially Infeasible** due to micro-budgeting.
3. A Working Nomads posting for a remote developer on Lemon.io was a **Software Development Role**, but **Disqualified** because Lemon.io vets solo freelancers and rejects agency B2B subcontracting.

Taxonomy V2 resolves this by strictly decoupling the evaluation into **three independent, orthogonal dimensions**:

```
                                  LISTING TEXT & METADATA
                                             │
               ┌─────────────────────────────┼─────────────────────────────┐
               ▼                             ▼                             ▼
       DIMENSION A:                  DIMENSION B:                  DIMENSION C:
     AGENCY RELEVANCE               CLIENT INTENT             COMMERCIAL ACTIONABILITY
   ────────────────────          ────────────────────       ────────────────────────────
   • RELEVANT                    • DIRECT_CLIENT_REQUEST    • ACTIONABLE
   • IRRELEVANT                  • FREELANCE_CONTRACT       • MICRO_BUDGET_INFEASIBLE
   • INSUFFICIENT_INFORMATION    • EMPLOYMENT               • PROCUREMENT_BARRIERS
                                 • CONTRACTOR_VACANCY       • INDIVIDUAL_ONLY
                                 • PUBLIC_TENDER            • GEOGRAPHICALLY_RESTRICTED
                                 • SELF_PROMOTION           • INSUFFICIENT_DETAILS
                                 • GENERAL_DISCUSSION       • CLOSED_OR_EXPIRED
                                 • UNKNOWN                  • NEEDS_MANUAL_REVIEW
```

No single dimension implies or overrides another. Every listing receives one label from each dimension.

---

## 2. Dimension A: Service Relevance

Dimension A answers: **Does the core subject matter of the listing fall within the agency's technical and creative delivery capabilities?**

### Agency Core Capabilities Scope:
- Website design & front-end development (Next.js, React, Vue, HTML/CSS, Tailwind)
- Corporate website development & CMS (WordPress, Webflow, Strapi)
- E-commerce platforms & stores (Shopify, WooCommerce, Magento)
- Custom software & SaaS development (Node.js, TypeScript, Python, PHP/Laravel, Go)
- Mobile application development (React Native, Flutter, iOS, Android)
- UI/UX design, wireframing, and design systems (Figma)
- Technical SEO, speed optimization, and Core Web Vitals remediation

### Allowed Values & Criteria:

| Label | Definition | Positive Inclusion Heuristics | Exclusion Heuristics |
| :--- | :--- | :--- | :--- |
| **`RELEVANT`** | The request explicitly asks for work within the agency core scope. | Mentions website, web app, mobile app, software, API, UI/UX, database, e-commerce, SEO, or relevant programming languages. | Pure copywriting, translation, audio/video production, data entry, hardware, physical tasks. |
| **`IRRELEVANT`** | The request is entirely outside digital agency capabilities. | Non-digital tasks (car repair, plumbing, physical courier, translation, typing, voiceover, academic homework, telemarketing). | Contains digital development scope even if budget is small. |
| **`INSUFFICIENT_INFORMATION`** | The listing is truncated, vague, corrupted, or lacking scope details ($<50$ chars). | Listings like "Need help fast", "Check link", or broken RSS fragments with no discernible service description. | Listings with clear titles even if short (e.g. "Fix WordPress CSS bug"). |

---

## 3. Dimension B: Client Hiring Intent

Dimension B answers: **What is the commercial or contractual relationship sought by the poster?**

### Allowed Values & Criteria:

| Label | Definition | Positive Indicators | Boundary & Disambiguation Rules |
| :--- | :--- | :--- | :--- |
| **`DIRECT_CLIENT_REQUEST`** | An organization or business looking to outsource a specific project or deliverable on a fixed-scope or turnkey basis. | Fixed price budgets, explicit deliverables, "Need a website built", "Looking to redesign our app", RFP / tender from private business. | If the client asks for an hourly contractor or individual employee, do NOT use this label. |
| **`FREELANCE_CONTRACT`** | A short-to-medium term engagement paid on an hourly or flexible freelance basis for individual or team capacity. | Hourly rate specified (\$20–\$50/hr), milestone-based development sprints, flexible weekly commitment. | Must be project-oriented. If long-term permanent staff augmentation, classify as `CONTRACTOR_VACANCY`. |
| **`EMPLOYMENT`** | A permanent, salaried in-house employment position with employer benefits. | Mentions full-time, salary ($XX,000/yr), 401k, health insurance, paid time off, pension, "Festanstellung", "CDI", employee stock options. | Even if listed on remote boards, employment roles are not client projects. |
| **`CONTRACTOR_VACANCY`** | A talent network or enterprise recruitment for an individual 1099/B2B contractor (staff augmentation). | Talent network recruiting (Lemon.io, Toptal, Gun.io), 40 hrs/week dedicated staff augmentation, requires solo coding interview. | If the post allows dev agencies or B2B vendors, classify as `DIRECT_CLIENT_REQUEST` or `FREELANCE_CONTRACT`. |
| **`PUBLIC_TENDER`** | A formal public sector or governmental procurement notice governed by statutory public procurement law. | Sourced from EU TED, federal/state procurement portals, mentions CPV codes, ESPD, OJ S, formal submission deadlines. | Private company RFPs are `DIRECT_CLIENT_REQUEST`, not `PUBLIC_TENDER`. |
| **`SELF_PROMOTION`** | A developer, agency, or job-seeker advertising their own services. | `[FOR HIRE]`, "Hire me", "I am a full-stack developer", "Check out my portfolio", offering white-label services. | Not a client hiring demand. |
| **`GENERAL_DISCUSSION`** | A community discussion, question, portfolio critique, or poll. | "How do I fix...", "What tech stack should I choose?", "Review my website", advice-seeking threads. | Not a client hiring demand. |
| **`UNKNOWN`** | Intent cannot be established due to truncated text or missing description. | Obscured or truncated posts where intent is ambiguous. | |

---

## 4. Dimension C: Commercial Actionability

Dimension C answers: **Can our digital agency legally, operationally, and profitably pursue this opportunity?**

### Allowed Values & Criteria:

| Label | Definition | Trigger Conditions |
| :--- | :--- | :--- |
| **`ACTIONABLE`** | High-value, profitable, legally viable B2B client opportunity. Ready for immediate sales review or proposal drafting. | Service is `RELEVANT`, Intent is `DIRECT_CLIENT_REQUEST` or `FREELANCE_CONTRACT`, Budget is feasible ($\ge \$100$ USD or acceptable hourly), 100% remote delivery allowed, B2B entity accepted. |
| **`MICRO_BUDGET_INFEASIBLE`** | Relevant digital project, but budget is below agency overhead threshold ($<\$100$ USD gross value). | Fixed budget $<\$100$ (e.g. AUD 10–30, INR 600–1,500, \$25 flat). Cost of sales and proposal drafting exceeds potential revenue. |
| **`PROCUREMENT_BARRIERS`** | Public tender requiring formal legal certifications, balance-sheet guarantees, local EU registered entities, or ESPD compliance that an inbound agency team cannot readily satisfy. | All standard EU TED public procurement notices without automated consortia qualification. |
| **`INDIVIDUAL_ONLY`** | Engagement strictly requires an individual human contributor and prohibits agencies, dev shops, or subcontracting. | Talent networks (Lemon.io, etc.) that conduct solo whiteboard technical screens; roles requiring personal security clearance or W2 employment. |
| **`GEOGRAPHICALLY_RESTRICTED`** | Opportunity requires physical on-site presence or strict regional citizenship/residency. | Mandatory on-site meetings, local state residency, US-citizen-only defense contracts. |
| **`INSUFFICIENT_DETAILS`** | Cannot determine viability without external communication due to missing scope or budget. | Vague post with no scope or contact route. |
| **`CLOSED_OR_EXPIRED`** | Opportunity has passed its deadline or been awarded/archived upstream. | Dated closing timestamp has passed. |
| **`NEEDS_MANUAL_REVIEW`** | Borderline opportunity requiring senior agency partner review before proceeding. | High-budget opportunities with complex contractual requirements. |

---

## 5. Decision Rules & Disambiguation Matrix

```
┌───────────────────────────────────────┬───────────────────────────┬────────────────────────────────────────┐
│ Scenario                              │ Relevance                 │ Intent               │ Actionability   │
├───────────────────────────────────────┼───────────────────────────┼──────────────────────┼─────────────────┤
│ Build Shopify store ($2,500 fixed)    │ RELEVANT                  │ DIRECT_CLIENT_REQ    │ ACTIONABLE      │
│ Next.js frontend ($30/hr remote)      │ RELEVANT                  │ FREELANCE_CONTRACT   │ ACTIONABLE      │
│ WordPress logo & CSS fix (AUD 15)     │ RELEVANT                  │ DIRECT_CLIENT_REQ    │ MICRO_BUDGET    │
│ Senior React Engineer ($140k/yr)      │ RELEVANT                  │ EMPLOYMENT           │ INDIVIDUAL_ONLY │
│ Lemon.io Senior Python (talent pool)  │ RELEVANT                  │ CONTRACTOR_VACANCY   │ INDIVIDUAL_ONLY │
│ EU Municipal Portal Tender (€500k)    │ RELEVANT                  │ PUBLIC_TENDER        │ PROCUREMENT_BAR │
│ [FOR HIRE] Full-Stack Developer       │ RELEVANT                  │ SELF_PROMOTION       │ INDIVIDUAL_ONLY │
│ Document verification visit Amsterdam │ IRRELEVANT                │ DIRECT_CLIENT_REQ    │ GEOGRAPHIC_REST │
│ English to German translation ($200)  │ IRRELEVANT                │ DIRECT_CLIENT_REQ    │ MICRO_BUDGET    │
│ "Need programmer asap" (no text)      │ INSUFFICIENT_INFORMATION  │ UNKNOWN              │ INSUFFICIENT_DET│
└───────────────────────────────────────┴───────────────────────────┴──────────────────────┴─────────────────┘
```
