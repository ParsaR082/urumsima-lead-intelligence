# UrumSima V2 — German B2B Outreach Legal Compliance Architecture

**Publication Date:** 2026-11-14  
**Regulatory Jurisdiction:** Federal Republic of Germany (Bundesrepublik Deutschland) & European Union (EU)  
**Applicable Statutes:** 
- Act Against Unfair Competition (*Gesetz gegen den unlauteren Wettbewerb* — **UWG**)
- General Data Protection Regulation (Regulation (EU) 2016/679 — **GDPR / DSGVO**)
- Telecommunications-Telemedia Data Protection Act (**TTDSG**)
- Federal Data Protection Act (**BDSG**)

---

> [!CAUTION]
> **STATUTORY & LEGAL DISCLAIMER**
> The compliance controls, channel eligibility statuses, and governance gates implemented in UrumSima Opportunity Intelligence V2 are technical software risk-mitigation measures designed to assist human sales teams in complying with statutory requirements. 
> 
> **This software and its documentation DO NOT constitute formal legal advice.** 
> Antigravity and the UrumSima software DO NOT guarantee legal immunity or indemnification against statutory warnings (*Abmahnungen*), civil injunctions, or regulatory fines (*Bußgelder*). 
> 
> Sales organizations must consult qualified German legal counsel (*Rechtsanwalt*) before initiating cold outreach campaigns.

---

## 1. Executive Summary & Regulatory Reality

In German commercial jurisprudence, commercial prospecting and marketing communications are governed by strict statutory prohibitions with narrow exceptions. A fundamental error in many international CRM platforms is confusing **data-processing law (GDPR)** with **communication-channel permission (UWG)**.

UrumSima V2 strictly bifurcates these two domains:
1. **Data Processing & Intelligence Gathering:** Grounded in Article 6(1)(f) GDPR (Legitimate Interests for B2B intelligence).
2. **Channel-Specific Communication Outreach:** Governed by Section 7 UWG, which applies distinct, non-fungible legal standards across Email, Telephone, Postal Mail, and Manual Research.

```mermaid
flowchart TD
    A["Raw Commercial Opportunity"] --> B{"Data Quality State?"}
    B -- "REJECTED (Foreign / Malformed)" --> C["Exclude from All Outreach (NOT_ELIGIBLE)"]
    B -- "LOW_CONFIDENCE (Generic POI)" --> D["Exclude from High-Priority Sales"]
    B -- "VERIFIED / NEEDS_REVIEW" --> E["Channel-Specific Compliance Engine"]
    
    E --> F["Email Outreach (UWG §7(2)(2))"]
    E --> G["B2B Telephone (UWG §7(2)(1))"]
    E --> H["Addressed Postal Mail (UWG §7(1))"]
    E --> I["Manual Research (GDPR Art. 6(1)(f))"]
    
    F --> F1["CONSENT_REQUIRED<br/>(Prior Express Consent Mandatory)"]
    G --> G1["HUMAN_REVIEW_REQUIRED<br/>(Defensible Presumed Consent Test)"]
    H --> H1["ELIGIBLE / HUMAN_REVIEW<br/>(Permissible unless opted out)"]
    I --> I1["ELIGIBLE<br/>(Lawful public registry lookup)"]
```

---

## 2. Channel-Specific Legal Rules & Software Enforcement

### 2.1 Electronic Mail Outreach (UWG §7(2)(2))

#### The Statutory Rule:
Under **Section 7(2)(2) UWG**, direct marketing via electronic mail (which includes cold email, LinkedIn InMail, web contact form advertising, and automated direct messages) constitutes an unreasonable nuisance (*unzumutbare Belästigung*) and is **strictly unlawful without prior express consent** (*vorherige ausdrückliche Einwilligung*), even in a Business-to-Business (B2B) context.

#### Common Fallacies Refuted:
1. **"The email address is published in the company's Impressum or website:"**  
   *Judicial Grounding:* The German Federal Court of Justice (BGH) has repeatedly ruled that publishing an email address in an Impressum is a statutory obligation under Section 5 DDG (former TMG). It does **NOT** constitute consent to receive advertising.
2. **"We performed a personalized technical website audit:"**  
   *Judicial Grounding:* Sending an unsolicited analysis of a company's website is categorized as advertising for commercial services and remains governed by UWG §7(2)(2).
3. **"We have legitimate interest under GDPR Art. 6(1)(f):"**  
   *Judicial Grounding:* GDPR governs the *storage and processing* of personal data. Section 7 UWG is a *lex specialis* regarding electronic communications pursuant to the ePrivacy Directive (Directive 2002/58/EC). GDPR legitimate interest does **NOT** override UWG §7.

#### Existing Customer Exemption (UWG §7(3)):
Cold email outreach is permissible without prior consent **only** when all four cumulative statutory conditions are met:
1. The entrepreneur obtained the customer's electronic mail address in connection with the sale of a good or service;
2. The entrepreneur uses the address for direct advertising of its own similar goods or services;
3. The customer has not objected to this use; and
4. The customer was clearly and unequivocally advised, both upon collection and upon each use, that they may object at any time without incurring costs other than transmission costs.

#### Software Enforcement in UrumSima V2:
- An email address alone **NEVER** changes email eligibility to `ELIGIBLE`.
- For all discovered German business leads, email outreach eligibility is set to:
  - **`CONSENT_REQUIRED`** (if an email address exists).
  - **`NOT_ELIGIBLE`** (if no email exists or record is rejected).
- Automated email sending is completely disabled. Outreach drafts generated by Gemini AI remain strictly in **DRAFT** status for compliance review.

---

### 2.2 B2B Telephone Outreach (UWG §7(2)(1))

#### The Statutory Rule:
Under **Section 7(2)(1) UWG**, telephone advertising to consumers requires prior explicit consent. 
For calls to other market participants (B2B / *sonstige Marktteilnehmer*), calls are permissible if **presumed consent** (*mutmaßliche Einwilligung*) can be justified.

#### The High Threshold of "Presumed Consent":
Presumed consent cannot be founded on a generic commercial assumption that a business might want a new website, better SEO, or IT development. 
The caller must prove that:
1. Based on concrete, objective circumstances known prior to the call, the recipient has a specific, current operational interest in the exact offering;
2. The call directly relates to the recipient's active business operations; and
3. A reasonable person in the recipient's position would expect and welcome the telephone contact.

*Supreme Court Precedent (BGH GRUR 2001, 1181; BGH GRUR 2007, 607):* Cold calls offering general business services (such as website design, directory entries, or general advertising) do not satisfy presumed consent because almost every company could theoretically benefit from them.

#### Software Enforcement & Approval Gate in UrumSima V2:
- An OpenStreetMap telephone number alone **NEVER** changes telephone eligibility to `ELIGIBLE`.
- For all discovered German business leads with valid telephone numbers (`+49` prefix), telephone outreach eligibility defaults strictly to:
  - **`HUMAN_REVIEW_REQUIRED`**.
- **Active Approval Gate (`POST /api/opportunities/[id]/compliance-review`):**
  To convert a record to `ELIGIBLE`, a human reviewer must formally document:
  1. *Concrete Reason:* Minimum 15 characters documenting recipient-specific operational necessity. Generic claims ("needs website", "found in OSM", "could use SEO") are programmatically rejected with HTTP 400.
  2. *Presumed Consent Evidence:* Minimum 15 characters documenting factual verification.
  3. *Intended Subject:* Minimum 5 characters specifying the exact call agenda.
  4. *Reviewer Identity & Timestamp:* Recorded in PostgreSQL `Activity` audit logs.
  Merely opening a detail page never converts a record to `ELIGIBLE`.

---

### 2.3 Addressed Postal Direct Mail (UWG §7(1) & GDPR Art. 6(1)(f))

#### The Statutory Rule:
Addressed physical postal mail (*Briefwerbung*) is not subject to the prior-opt-in requirement of UWG §7(2)(2). However, when the recipient's identity constitutes personal data under GDPR, direct mail is strictly subject to European data protection law.

#### Why a Postal Address Alone Never Equals `ELIGIBLE`:
A physical address discovered in open cartographic data (e.g. OpenStreetMap) does not establish:
1. Whether the recipient is a legal corporate entity or an identifiable natural person;
2. Whether an applicable lawful basis (Legitimate Interest Assessment) has been established; or
3. Whether the recipient has registered an objection on the DDV-Robinsonliste or internal suppression lists.

#### Corporate Entity vs Sole Proprietor Distinction:
- **Corporate Entities (*Juristische Personen* — GmbH, AG, UG, eG):** Trade names do not constitute personal data under GDPR Art. 4(1). Direct mail is permissible under UWG §7(1) provided the entity has not opted out.
- **Sole Proprietors & Natural Persons (*Einzelunternehmer, GbR, Freiberufler*):** The business name identifies a natural person. Data processing is governed by GDPR Art. 6(1)(f), requiring a documented Legitimate Interest Assessment (LIA) demonstrating that:
  - The sender has a legitimate commercial purpose (Recital 47);
  - The mailing is reasonably expected by the recipient in connection with their commercial activity; and
  - The recipient's fundamental privacy rights do not override the marketing interest.

#### Robinson List, Suppression & GDPR Article 21:
- Direct mail must respect suppression registries (DDV-Robinsonliste) and internal opt-out lists.
- **GDPR Art. 21(2) & 21(3):** Once a data subject objects to processing for direct marketing, their personal data **must immediately cease to be processed for such purposes**. Setting `isDoNotContact = true` halts all direct marketing processing across all channels (`NOT_ELIGIBLE`).

#### Software Enforcement in UrumSima V2:
- An address discovered in open data **NEVER automatically produces `ELIGIBLE`**.
- Default eligibility for all German address records is strictly **`HUMAN_REVIEW_REQUIRED`**.
- Transition to **`ELIGIBLE`** requires a documented postal compliance review recording:
  - Verified address source (e.g. *Handelsregister*, company *Impressum*);
  - Recipient type (`CORPORATE_ENTITY` vs `SOLE_PROPRIETOR`);
  - Lawful basis documented;
  - Robinson list clearance confirmed (`objectionsChecked: true`, `hasActiveObjection: false`);
  - Reviewer identity and timestamp.

---

### 2.4 Manual Research & Commercial Intelligence (GDPR Art. 6(1)(f))

#### The Statutory Rule:
Under **Article 6(1)(f) GDPR**, an agency has a legitimate commercial interest in identifying prospective clients, analyzing public digital presences, and recording public registry details (commercial register, open street map, public websites).

Provided that:
1. Only public B2B contact coordinates are processed;
2. Appropriate balancing of fundamental rights is maintained;
3. Data subjects' rights under Articles 15 to 21 GDPR (access, rectification, erasure, objection) are respected; and
4. Data is deleted upon objection (*Widerspruch* gemäß Art. 21 DSGVO).

#### Software Enforcement in UrumSima V2:
- Manual research is always set to **`ELIGIBLE`** for team members.
- If a data subject requests Do-Not-Contact, `isDoNotContact` is set to `true`, instantly suppressing all outreach across all channels.

---

### 2.5 Authoritative Geographic Boundary Validation

#### The Legal & Cartographic Requirement:
Cross-border false positives undermine compliance: an outreach action intended for Germany that targets a recipient in another jurisdiction risks breaching local electronic communications legislation. Simple rectangular coordinate boxes are inadequate near complex frontiers.

#### Multi-Tier Boundary Engine in UrumSima V2:
1. **Tier 1 — Preliminary Bounding Box Filter ($O(1)$):**  
   Fast rejection of points outside $[47.0..55.2^\circ\text{N}, 5.8..15.2^\circ\text{E}]$.
2. **Tier 2 — Point-in-Polygon Ray Casting ($O(N)$):**  
   Evaluates geographic coordinates against authoritative polygon rings of the 16 German federal states (*Bundesländer*).
3. **Tier 3 — Contradictory Evidence Rejection:**  
   If a record reports `country_code=de` but its coordinates fall outside Germany, it is rejected with status `CONTRADICTORY_EVIDENCE`.
4. **Tier 4 — City-Name Matching Prohibition:**  
   A city name alone is never accepted as proof of country membership.
5. **Border Regression Verification:**  
   Tested and verified across 36 border pairs spanning the Netherlands, France, Switzerland, Austria, Poland, and Czech Republic with 100% precision.

---

## 3. CRM Channel Eligibility State Taxonomy

UrumSima Opportunity Intelligence V2 enforces five canonical channel eligibility states across all 69 CRM opportunities:

| Eligibility State | Definition & Operational Meaning | Permitted Action |
|---|---|---|
| **`ELIGIBLE`** | All legal and factual prerequisites for this specific channel are verified. | Outreach draft may be reviewed and executed manually by human staff. |
| **`CONSENT_REQUIRED`** | Statutory rules mandate prior express consent (e.g. UWG §7(2)(2) for cold email). | **No outreach permitted** without verified prior written/electronic consent on record. |
| **`HUMAN_REVIEW_REQUIRED`** | Requires a human agent to review specific circumstances (e.g. presumed consent under UWG §7(2)(1) for phone). | Dialing or contact blocked until human reviewer documents concrete legal justification. |
| **`NOT_ELIGIBLE`** | Missing required contact data (e.g. no phone, no email) or entity is marked Do-Not-Contact / REJECTED. | Channel disabled permanently. |
| **`UNKNOWN`** | Contact information has not been verified or evaluated by compliance engine. | Channel disabled pending automated or manual compliance check. |

---

## 4. Compliance Audit Trail Schema

Every compliance decision recorded in UrumSima V2 contains structured provenance:

```typescript
interface ChannelOutreachDecision {
  channel: "email" | "telephone" | "postal" | "manual_research";
  state: "ELIGIBLE" | "CONSENT_REQUIRED" | "HUMAN_REVIEW_REQUIRED" | "NOT_ELIGIBLE" | "UNKNOWN";
  decisionTimestamp: string; // ISO 8601
  evidence: string;          // e.g. "Discovered German phone: +49 89 1503510"
  reason: string;            // Detailed statutory explanation
  applicableLegalRule: string; // e.g. "UWG_7_2_1_PHONE_PRESUMED_CONSENT"
  reviewer: string;          // e.g. "ComplianceEngineV2" or User ID
}
```

This structure ensures that every outreach decision is fully explainable during regulatory audits or inquiries by supervisory authorities (*Landesdatenschutzbeauftragte*).
