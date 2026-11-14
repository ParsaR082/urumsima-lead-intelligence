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

#### Software Enforcement in UrumSima V2:
- An OpenStreetMap telephone number alone **NEVER** changes telephone eligibility to `ELIGIBLE`.
- For all discovered German business leads with valid telephone numbers (`+49` prefix), telephone outreach eligibility is set to:
  - **`HUMAN_REVIEW_REQUIRED`**.
- A human sales representative must inspect the opportunity, document concrete objective evidence establishing presumed consent (e.g. an existing inquiry, an active tender, or a specific broken critical system), and record their review decision before placing a call.

---

### 2.3 Addressed Postal Direct Mail (UWG §7(1))

#### The Statutory Rule:
Addressed physical postal mail (*Briefwerbung*) to business recipients is generally permissible under German law without prior explicit consent, provided:
1. The business has not expressed a contrary intention (e.g., objection, Robinson list, or explicit "Keine Werbung" notice);
2. The sender's identity and commercial nature are clearly disclosed; and
3. The mailing does not constitute aggressive or deceptive commercial practice.

#### Software Enforcement in UrumSima V2:
- For leads with a verified, structured German street address and postal code, postal eligibility is set to:
  - **`ELIGIBLE`** (or `HUMAN_REVIEW_REQUIRED` if address details are incomplete).
- Direct mail represents the most compliant initial outreach channel for German B2B client acquisition.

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
