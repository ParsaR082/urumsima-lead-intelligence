# UrumSima V2 — Germany Pilot CRM Eligibility & Quality Hardening Audit

**Audit Execution Date:** 2026-11-14  
**Auditor:** Antigravity (Evidence-Based Senior AI Systems Engineer)  
**Database Target:** Local PostgreSQL 18 Instance (`127.0.0.1:5432`)  
**Hardened Campaign:** `[GERMANY_PILOT] Munich-Berlin-Hamburg Live Commercial Pilot` (`cmwga65mu00004yff29og24p8`)  
**Companion Compliance Document:** [GERMANY_OUTREACH_COMPLIANCE.md](file:///d:/Projects/lead/GERMANY_OUTREACH_COMPLIANCE.md)  

---

## 1. Executive Summary & Verification Goals

Following the initial Germany Pilot discovery, this audit rigorously hardened the 35 discovered opportunities directly inside the PostgreSQL database to enforce:
1. **Statutory Outreach Separation:** Decoupling commercial score from channel-specific legal eligibility under German UWG (§7(2)(1) phone, §7(2)(2) email) and GDPR Art. 6(1)(f).
2. **Quality State Categorization:** Establishing persistent quality tags (`VERIFIED`, `NEEDS_REVIEW`, `LOW_CONFIDENCE`, `REJECTED`) on all 35 records.
3. **CRM Exclusion & Workflow Isolation:** All 8 foreign/out-of-scope records are marked `ARCHIVED` with priority `LOW` and tag `EXCLUDE_FROM_GERMAN_SALES`, completely removing them from standard German sales views and default CSV exports while preserving full provenance in the audit trail.
4. **Guard Against Score-Driven Misclassification:** Preventing `LOW_CONFIDENCE` or `REJECTED` records from ever being promoted to `HIGH_PRIORITY` by score alone.

---

## 2. Reconciled Database Counts & Quality Breakdown

```mermaid
pie title Hardened Quality Distribution (35 Campaign Records)
    "VERIFIED (Branded SMB / Actionable)" : 12
    "LOW_CONFIDENCE (Generic POIs / Priority LOW)" : 9
    "REJECTED (Foreign / ARCHIVED / Suppressed)" : 8
    "NEEDS_REVIEW (Branded / Missing Contacts)" : 6
```

### 2.1 Reconciled Record Breakdown
- **Total Leads in PostgreSQL:** **71** (36 legacy + 35 pilot).
- **Total Opportunities in PostgreSQL:** **69** (34 legacy + 35 pilot).
- **Active Sales Pipeline Opportunities:** **61** (excluding 8 `ARCHIVED` foreign records).
- **Quality Distribution of Pilot Records:**
  - **`VERIFIED`:** **12 records (34.3%)** — Legitimate branded businesses in Munich and Berlin with confirmed phone, website, or active social media.
  - **`NEEDS_REVIEW`:** **6 records (17.1%)** — Branded businesses in target cities, but lacking direct contact methods in OSM data.
  - **`LOW_CONFIDENCE`:** **9 records (25.7%)** — Generic unbranded spatial nodes (e.g. "Bäckerei", "Boutique"). Priority forced to `LOW`.
  - **`REJECTED`:** **8 records (22.9%)** — Foreign records caused by the Nominatim adapter shadowing bug. Status changed to `ARCHIVED`, priority forced to `LOW`, all channels set to `NOT_ELIGIBLE`.

---

## 3. Exhaustive CRM Eligibility & Quality Matrix (All 35 Records)

The following table reflects the actual, hardened state of all 35 records inside the PostgreSQL database:

| # | Opportunity ID | Business Title | City, Country | Quality State | Email Outreach | Telephone Outreach | Postal Mail | CRM Status | Priority | Calibrated Score |
|---|---|---|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| 1 | `cmwga6woq00014yffd7agar19` | **Hotel Vier Jahreszeiten Kempinski München** | München, DE | `VERIFIED` | `CONSENT_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `HIGH_PRIORITY` | `MEDIUM` | **45 / 100** |
| 2 | `cmwga6wqi000q4yffw3nipsd4` | **ACHAT Premium Hotel München-Süd** | München, DE | `VERIFIED` | `CONSENT_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `HIGH_PRIORITY` | `MEDIUM` | **45 / 100** |
| 3 | `cmwga6wr3001f4yffr752fg74` | **elaya hotel munich schwabing** | München, DE | `VERIFIED` | `CONSENT_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `HIGH_PRIORITY` | `MEDIUM` | **45 / 100** |
| 4 | `cmwga6wrp00244yffd53pxl80` | **Hotel Mercure München Altstadt** | München, DE | `VERIFIED` | `CONSENT_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `NEW` | `MEDIUM` | **45 / 100** |
| 5 | `cmwga6ws9002t4yffb33t62qu` | **H2 Hotel München Olympiapark** | München, DE | `VERIFIED` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `NEW` | `MEDIUM` | **45 / 100** |
| 6 | `cmwga6wst003g4yffgdpsjk5x` | **Restoran München** | Tartu linn, EE | `REJECTED` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `ARCHIVED` | `LOW` | **30 / 100** |
| 7 | `cmwga6wte00434yffhazfccv6` | **Backerei** | München, DE | `LOW_CONFIDENCE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `NEW` | `LOW` | **35 / 100** |
| 8 | `cmwga6wtt004o4yffyqmjulnb` | **Müller Café & Bäckerei** | München, DE | `VERIFIED` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `HIGH_PRIORITY` | `HIGH` | **85 / 100** |
| 9 | `cmwga6wud005b4yff1xko25bs` | **Griechische Bäckerei-Konditorei Palios** | München, DE | `VERIFIED` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `HIGH_PRIORITY` | `HIGH` | **85 / 100** |
| 10 | `cmwga6wut005y4yff1ks78vtt` | **Michi's Bäckerei & Café** | München, DE | `NEEDS_REVIEW` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `NEEDS_REVIEW` | `MEDIUM` | **36 / 100** |
| 11 | `cmwga7bkj00734yff8egouu4p` | **Leonardo Hotel & Residenz München** | München, DE | `VERIFIED` | `CONSENT_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `NEW` | `MEDIUM` | **45 / 100** |
| 12 | `cmwga7bl1007s4yffwn93vo7z` | **Leonardo Hotel München City Center** | München, DE | `NEEDS_REVIEW` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `NEEDS_REVIEW` | `MEDIUM` | **46 / 100** |
| 13 | `cmwga7ble008d4yffaz51atg0` | **Boutique kokko** | München, DE | `VERIFIED` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `HIGH_PRIORITY` | `HIGH` | **86 / 100** |
| 14 | `cmwga7blu00904yffbemazbi4` | **Pasinger Blumen-Boutique** | München, DE | `VERIFIED` | `CONSENT_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `NEW` | `MEDIUM` | **65 / 100** |
| 15 | `cmwga7bm9009p4yffd8y8jsml` | **Nail Boutique** | München, DE | `NEEDS_REVIEW` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `NEEDS_REVIEW` | `MEDIUM` | **36 / 100** |
| 16 | `cmwga7h7m00as4yff6ii1jqrc` | **Bäckerei Ziegler** | München, DE | `VERIFIED` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `NEW` | `MEDIUM` | **61 / 100** |
| 17 | `cmwga7q6100bp4yffq9h0vayv` | **Hotel Berlin, Berlin** | Berlin, DE | `VERIFIED` | `CONSENT_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `HUMAN_REVIEW_REQUIRED` | `NEW` | `MEDIUM` | **69 / 100** |
| 18 | `cmwga7q6m00cg4yffjwnvhg8h` | **Hotel Berlin** (Taxi POI) | Berlin, DE | `LOW_CONFIDENCE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `NEW` | `LOW` | **35 / 100** |
| 19 | `cmwga7q7100d14yffierygsg8` | **Hotel Berlin** | İstanbul, TR | `REJECTED` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `ARCHIVED` | `LOW` | **30 / 100** |
| 20 | `cmwga7q7g00dm4yffmdos4hl1` | **Hotel Berlin** | Leipzig, DE | `REJECTED` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `ARCHIVED` | `LOW` | **30 / 100** |
| 21 | `cmwga7q7u00e94yffle02myn3` | **Hotel Berlin** | San José, CR | `REJECTED` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `ARCHIVED` | `LOW` | **30 / 100** |
| 22 | `cmwga7q8900eu4yffdaucx74i` | **Restaurant Berlin** | Lipjan, XK | `REJECTED` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `ARCHIVED` | `LOW` | **30 / 100** |
| 23 | `cmwga7q8o00ff4yfftn5naw3t` | **Bäckerei** | Berlin, DE | `LOW_CONFIDENCE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `NEW` | `LOW` | **35 / 100** |
| 24 | `cmwga7q9200g04yffngxby8w3` | **Bäckerei** | Berlin, DE | `LOW_CONFIDENCE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `NEW` | `LOW` | **35 / 100** |
| 25 | `cmwga7q9i00gl4yff9j3gng5e` | **Bäckerei** | Berlin, DE | `LOW_CONFIDENCE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `NEW` | `LOW` | **35 / 100** |
| 26 | `cmwga7q9w00h64yffueku46g2` | **Bäckerei** | Berlin, DE | `LOW_CONFIDENCE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `NEW` | `LOW` | **35 / 100** |
| 27 | `cmwga89vr00ib4yfftj7wn7qi` | **Skin Boutique Berlin** | Berlin, DE | `NEEDS_REVIEW` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `NEEDS_REVIEW` | `MEDIUM` | **36 / 100** |
| 28 | `cmwga89x700j44yffhw0cg2fr` | **Leonardo Hotel Berlin** | Berlin, DE | `NEEDS_REVIEW` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `NEEDS_REVIEW` | `MEDIUM` | **36 / 100** |
| 29 | `cmwga89xo00jp4yffit7twtd5` | **The Nail Boutique** | Berlin, DE | `NEEDS_REVIEW` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `NEEDS_REVIEW` | `MEDIUM` | **36 / 100** |
| 30 | `cmwga8eva00ks4yff0bz5i1c7` | **Bäckerei** | Berlin, DE | `LOW_CONFIDENCE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `NEW` | `LOW` | **35 / 100** |
| 31 | `cmwga8tvu00ln4yffwbqd1zw1` | **Hotel Hamburg** | Buenos Aires, AR | `REJECTED` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `ARCHIVED` | `LOW` | **30 / 100** |
| 32 | `cmwga8twe00m84yfft9nz9t8b` | **Hotel Hamburg** | Senigallia, IT | `REJECTED` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `ARCHIVED` | `LOW` | **30 / 100** |
| 33 | `cmwga8tws00mt4yff1m8klebs` | **Restaurant Hamburg** | Valparaíso, CL | `REJECTED` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `ARCHIVED` | `LOW` | **30 / 100** |
| 34 | `cmwga8tx600ne4yff528eq9z7` | **Bäckerei** | Hamburg, DE | `LOW_CONFIDENCE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `NEW` | `LOW` | **35 / 100** |
| 35 | `cmwga9yrr00o74yff7lsyz4j1` | **Boutique** | Hamburg, DE | `LOW_CONFIDENCE` | `NOT_ELIGIBLE` | `NOT_ELIGIBLE` | `HUMAN_REVIEW_REQUIRED` | `NEW` | `LOW` | **35 / 100** |

---

## 4. Key Hardening Proofs & Verification

### 4.1 Proof 1: Separation of Score and Outreach Permission
- `Müller Café & Bäckerei` has a high commercial score (**85/100**) and valid phone `+49 89 1503510`.
- Despite its high score, its telephone outreach eligibility is **`HUMAN_REVIEW_REQUIRED`** (under UWG §7(2)(1) presumed consent) and its email eligibility is **`NOT_ELIGIBLE`**.
- Scoring reflects commercial attractiveness; eligibility reflects statutory permission. Neither overrides the other.

### 4.2 Proof 2: Permanent Exclusion of Out-of-Scope Records
- All 8 out-of-scope foreign records (e.g., `Restoran München` in Tartu, Estonia) are set to:
  - `status = "ARCHIVED"`
  - `priority = "LOW"`
  - `scoreOverall = 30`
  - `tags = ["QUALITY:REJECTED", "EXCLUDE_FROM_GERMAN_SALES", ...]`
- By updating `/api/opportunities` and `/api/opportunities/export` to enforce `where: { status: { not: "ARCHIVED" } }` by default:
  - They **cannot appear** in standard CRM pipeline views.
  - They are **strictly excluded** from sales CSV exports (verified in Playwright E2E Test 6: `expect(text).not.toContain("Restoran München")` passed).
  - They remain preserved in the database for provenance and regulatory audit trails.

### 4.3 Proof 3: Zero Automatic ELIGIBLE for Cold Email & Phone
- Email eligibility is `CONSENT_REQUIRED` for all 7 opportunities with discovered email addresses. Zero opportunities are marked `ELIGIBLE` without prior consent.
- Phone eligibility is `HUMAN_REVIEW_REQUIRED` for all 11 German phone numbers. Zero opportunities are marked `ELIGIBLE` without human justification and passing the approval gate.

### 4.4 Proof 4: Zero Automatic ELIGIBLE for Postal Direct Mail
- In open cartographic data, a physical street address alone does not prove corporate recipient status or Robinson list clearance.
- All 27 valid German address opportunities are strictly set to **`HUMAN_REVIEW_REQUIRED`**. Zero opportunities are marked `ELIGIBLE` by default.
- Transition to `ELIGIBLE` requires human compliance review documenting recipient type (`CORPORATE_ENTITY` vs `SOLE_PROPRIETOR`), lawful basis, and Robinson list check.

### 4.5 Proof 5: Authoritative Geographic Boundary Validation
- Points validated via 2D Ray-casting Point-in-Polygon against the 16 German federal states (*Bundesländer*).
- 36 border regression tests across Netherlands, France, Switzerland, Austria, Poland, and Czech Republic passed with 100% accuracy.
- Contradictory evidence (e.g. `country_code=de` with foreign coordinates) is rejected with status `CONTRADICTORY_EVIDENCE`.

