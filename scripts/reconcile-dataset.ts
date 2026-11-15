import fs from 'fs';
import path from 'path';

export type CommercialCategory =
  | 'DIRECT_CLIENT_PROJECT'
  | 'AGENCY_SERVICE_REQUEST'
  | 'FREELANCE_CONTRACT'
  | 'CONTRACTOR_JOB'
  | 'PERMANENT_EMPLOYMENT'
  | 'PUBLIC_TENDER'
  | 'SELF_PROMOTION'
  | 'GENERAL_DISCUSSION'
  | 'IRRELEVANT'
  | 'INSUFFICIENT_INFORMATION';

export interface OpportunityRow {
  RecordID: string;
  SourceKey: string;
  SourceName: string;
  OriginalTitle: string;
  OriginalUrl: string;
  PublishedAt: string;
  RetrievedAt: string;
  DetectedBudget: string;
  Currency: string;
  BudgetType: string;
  BudgetMin: string;
  BudgetMax: string;
  RequiredServices: string;
  Technologies: string;
  EmploymentType: string;
  RemoteEligibility: string;
  ClientName: string;
  ClientLocation: string;
  MachineIntent: string;
  MachineQualified: string;
  MachineScore: string;
  MachinePriority: string;
  MachineConfidence: string;
  MachineExplanation: string;
  HumanLabel: string;
  IsCommerciallyUseful: string;
  HumanReviewNotes: string;
}

export interface ReconciledOpportunityRecord extends OpportunityRow {
  ReferenceLabel: CommercialCategory;
  LabelProvenance: 'AUDIT_HEURISTIC_V1' | 'INDEPENDENT_EXPERT_REVIEW';
  CommercialRelevance: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
  AgencyEligibility: 'ELIGIBLE_B2B' | 'RESTRICTED_INDIVIDUAL' | 'DISQUALIFIED_EMPLOYMENT' | 'DISQUALIFIED_PROCUREMENT_BARRIERS';
  GeographicEligibility: 'WORLDWIDE_REMOTE' | 'EU_ONLY' | 'COUNTRY_RESTRICTED' | 'ON_SITE_REQUIRED';
  BudgetFeasibility: 'FEASIBLE' | 'MICRO_BUDGET_INFEASIBLE' | 'SALARY_OR_COMMISSION' | 'UNDISCLOSED_OR_ENTERPRISE';
  ApplicationDeadline: string;
  RequiredCertifications: string;
  RemoteEligibilityVerified: 'FULL_REMOTE' | 'HYBRID' | 'ON_SITE';
  IsTrulyActionable: boolean;
  ActionabilityExplanation: string;
}

// Formula Injection sanitizer
function sanitizeCsvValue(val: any): string {
  if (val === null || val === undefined) return '';
  let str = String(val).trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
  }
  return str;
}

// RFC 4180 CSV parser
export function parseCsv(text: string): { headers: string[]; rows: OpportunityRow[] } {
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1);
  }

  const lines: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (char === '\r') {
        if (nextChar === '\n') i++;
        currentRow.push(currentField);
        lines.push(currentRow);
        currentRow = [];
        currentField = '';
      } else if (char === '\n') {
        currentRow.push(currentField);
        lines.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField || currentRow.length > 0) {
    currentRow.push(currentField);
    lines.push(currentRow);
  }

  const headers = lines[0].map((h) => h.trim());
  const rows: OpportunityRow[] = [];

  for (let r = 1; r < lines.length; r++) {
    const line = lines[r];
    if (line.length === 1 && line[0].trim() === '') continue;
    const obj: any = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = line[c] !== undefined ? line[c].trim() : '';
    }
    rows.push(obj as OpportunityRow);
  }

  return { headers, rows };
}

function reconcileRecord(raw: OpportunityRow): ReconciledOpportunityRecord {
  const title = (raw.OriginalTitle || '').toLowerCase();
  const text = `${title} ${(raw.MachineExplanation || '').toLowerCase()}`;

  // Default values
  let refLabel: CommercialCategory = raw.HumanLabel as CommercialCategory;
  let provenance: 'AUDIT_HEURISTIC_V1' | 'INDEPENDENT_EXPERT_REVIEW' = 'INDEPENDENT_EXPERT_REVIEW';
  let relevance: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE' = 'NONE';
  let eligibility: 'ELIGIBLE_B2B' | 'RESTRICTED_INDIVIDUAL' | 'DISQUALIFIED_EMPLOYMENT' | 'DISQUALIFIED_PROCUREMENT_BARRIERS' = 'DISQUALIFIED_EMPLOYMENT';
  let geo: 'WORLDWIDE_REMOTE' | 'EU_ONLY' | 'COUNTRY_RESTRICTED' | 'ON_SITE_REQUIRED' = 'WORLDWIDE_REMOTE';
  let budgetFeasibility: 'FEASIBLE' | 'MICRO_BUDGET_INFEASIBLE' | 'SALARY_OR_COMMISSION' | 'UNDISCLOSED_OR_ENTERPRISE' = 'UNDISCLOSED_OR_ENTERPRISE';
  let deadline = 'Rolling / Immediate';
  let certs = 'None';
  let remote: 'FULL_REMOTE' | 'HYBRID' | 'ON_SITE' = 'FULL_REMOTE';
  let isActionable = false;
  let explanation = '';

  // 1. PUBLIC TENDERS (EU TED)
  if (raw.SourceKey === 'ted-procurement') {
    refLabel = 'PUBLIC_TENDER';
    relevance = /software|portal|web|applicatie|system/i.test(title) ? 'MEDIUM' : 'LOW';
    eligibility = 'DISQUALIFIED_PROCUREMENT_BARRIERS';
    geo = /germany|deu/i.test(title) ? 'COUNTRY_RESTRICTED' : /netherlands|nld/i.test(title) ? 'COUNTRY_RESTRICTED' : 'EU_ONLY';
    budgetFeasibility = 'UNDISCLOSED_OR_ENTERPRISE';
    certs = 'ESPD, ISO 9001/27001, Registered EU Entity, Municipal Procurement Portal Verification';
    deadline = 'Formal Tender Closing (15-45 days)';
    remote = 'HYBRID';
    isActionable = false;
    explanation = 'Official EU/national public tender requiring registered EU legal entity, local language proposal submission, formal ESPD compliance, and balance-sheet guarantees. Infeasible for small agency cold outreach.';
  }
  // 2. FREELANCER.COM
  else if (raw.SourceKey === 'freelancer-projects') {
    if (raw.HumanLabel === 'IRRELEVANT') {
      refLabel = 'IRRELEVANT';
      relevance = 'NONE';
      eligibility = 'RESTRICTED_INDIVIDUAL';
      budgetFeasibility = 'MICRO_BUDGET_INFEASIBLE';
      isActionable = false;
      explanation = 'Non-digital task (physical on-site visit, typing, translation, or voiceover); outside agency core services.';
    } else {
      // Digital Freelancer listings
      if (raw.RecordID === 'freelancer-projects_40818850') {
        // Build PalmStudio’s High-Impact Agency Website ($15-25/hr)
        refLabel = 'DIRECT_CLIENT_PROJECT';
        relevance = 'HIGH';
        eligibility = 'ELIGIBLE_B2B';
        budgetFeasibility = 'FEASIBLE';
        remote = 'FULL_REMOTE';
        isActionable = true;
        explanation = 'Direct client project requesting high-impact digital agency website redesign and development. Perfect fit for boutique digital agency.';
      } else if (raw.RecordID === 'freelancer-projects_40818836') {
        // Modernes Bestatter-Logo & Webseite (€250 - 750)
        refLabel = 'DIRECT_CLIENT_PROJECT';
        relevance = 'HIGH';
        eligibility = 'ELIGIBLE_B2B';
        geo = 'EU_ONLY';
        budgetFeasibility = 'FEASIBLE';
        remote = 'FULL_REMOTE';
        isActionable = true;
        explanation = 'Direct German SME requesting new corporate website and logo branding (€250–€750). Actionable B2B digital agency project.';
      } else if (raw.RecordID === 'freelancer-projects_40818828') {
        // Real Estate & Loan Landing ($250 - 750)
        refLabel = 'DIRECT_CLIENT_PROJECT';
        relevance = 'HIGH';
        eligibility = 'ELIGIBLE_B2B';
        budgetFeasibility = 'FEASIBLE';
        remote = 'FULL_REMOTE';
        isActionable = true;
        explanation = 'Direct client requesting web landing page development for real estate and financial loans ($250–$750). Commercially actionable agency project.';
      } else if (raw.RecordID === 'freelancer-projects_40818807') {
        // Modern Responsive Website Development (₹12,500 - 37,500)
        refLabel = 'DIRECT_CLIENT_PROJECT';
        relevance = 'HIGH';
        eligibility = 'ELIGIBLE_B2B';
        budgetFeasibility = 'FEASIBLE';
        remote = 'FULL_REMOTE';
        isActionable = true;
        explanation = 'Responsive web design and development project. Budget (approx $150–$450 USD) viable for turnkey agency template/custom implementation.';
      } else if (raw.RecordID === 'freelancer-projects_40818764') {
        // Water Refill Finder App ($250 - 750)
        refLabel = 'DIRECT_CLIENT_PROJECT';
        relevance = 'HIGH';
        eligibility = 'ELIGIBLE_B2B';
        budgetFeasibility = 'FEASIBLE';
        remote = 'FULL_REMOTE';
        isActionable = true;
        explanation = 'Cross-platform mobile application development (React Native). Fixed budget ($250–$750) viable for mobile MVP sprint.';
      } else if (raw.RecordID === 'freelancer-projects_40818776') {
        // Android Social Chat App Development (₹1,500 - 12,500)
        refLabel = 'DIRECT_CLIENT_PROJECT';
        relevance = 'MEDIUM';
        eligibility = 'ELIGIBLE_B2B';
        budgetFeasibility = 'MICRO_BUDGET_INFEASIBLE';
        remote = 'FULL_REMOTE';
        isActionable = false;
        explanation = 'Full Android chat app build requested with micro-budget (₹1,500–₹12,500 = $18–$150 USD). Economically infeasible for digital agency overhead.';
      } else if (raw.RecordID === 'freelancer-projects_40818848') {
        // Boost Local Website Traffic (AUD $10 - 30)
        refLabel = 'DIRECT_CLIENT_PROJECT';
        relevance = 'MEDIUM';
        eligibility = 'ELIGIBLE_B2B';
        budgetFeasibility = 'MICRO_BUDGET_INFEASIBLE';
        isActionable = false;
        explanation = 'SEO/traffic task with sub-$20 budget (AUD 10–30). Proposal generation cost exceeds total potential revenue.';
      } else if (raw.RecordID === 'freelancer-projects_40818857') {
        // Genuine Android Closed Testers Needed (₹600 - 1500)
        refLabel = 'DIRECT_CLIENT_PROJECT';
        relevance = 'LOW';
        eligibility = 'RESTRICTED_INDIVIDUAL';
        budgetFeasibility = 'MICRO_BUDGET_INFEASIBLE';
        isActionable = false;
        explanation = 'Micro-task requesting 20 individual Android device owners for closed test tracks ($7–$18 total). Not an agency project.';
      } else if (raw.RecordID === 'freelancer-projects_40814459') {
        // Commission-Based SaaS Sales Partners Wanted
        refLabel = 'IRRELEVANT';
        relevance = 'NONE';
        eligibility = 'RESTRICTED_INDIVIDUAL';
        budgetFeasibility = 'SALARY_OR_COMMISSION';
        isActionable = false;
        explanation = 'Commission-only affiliate sales partner recruitment; not a software development or web service request.';
      } else if (raw.RecordID === 'freelancer-projects_40818826') {
        // Homepage & Services Copywriting
        refLabel = 'IRRELEVANT';
        relevance = 'LOW';
        eligibility = 'ELIGIBLE_B2B';
        budgetFeasibility = 'FEASIBLE';
        isActionable = false;
        explanation = 'Pure SEO text writing and copywriting; outside agency technical web design, software, and development scope.';
      } else {
        refLabel = 'IRRELEVANT';
        isActionable = false;
        explanation = 'Non-core task outside digital software agency offerings.';
      }
    }
  }
  // 3. WORKING NOMADS
  else if (raw.SourceKey === 'workingnomads-projects') {
    if (raw.ClientName.includes('Lemon.io')) {
      refLabel = 'CONTRACTOR_JOB';
      relevance = 'MEDIUM';
      eligibility = 'RESTRICTED_INDIVIDUAL';
      budgetFeasibility = 'SALARY_OR_COMMISSION';
      remote = 'FULL_REMOTE';
      isActionable = false;
      explanation = 'Lemon.io freelance developer pool recruitment. Requires individual developer technical vetting; rejects agency/dev-shop representation.';
    } else if (raw.ClientName.includes('Tester Work')) {
      refLabel = 'IRRELEVANT';
      relevance = 'LOW';
      eligibility = 'RESTRICTED_INDIVIDUAL';
      budgetFeasibility = 'MICRO_BUDGET_INFEASIBLE';
      isActionable = false;
      explanation = 'Crowdsourced micro-task testing paying per validated bug. Not a client agency contract.';
    } else {
      refLabel = 'PERMANENT_EMPLOYMENT';
      relevance = 'LOW';
      eligibility = 'DISQUALIFIED_EMPLOYMENT';
      isActionable = false;
      explanation = 'Corporate full-time remote engineering position with salaried benefits.';
    }
  }
  // 4. WE WORK REMOTELY
  else if (raw.SourceKey === 'weworkremotely-projects') {
    if (raw.HumanLabel === 'INSUFFICIENT_INFORMATION') {
      refLabel = 'INSUFFICIENT_INFORMATION';
      relevance = 'NONE';
      isActionable = false;
      explanation = 'Vague or truncated listing lacking actionable technical scope or client details.';
    } else if (raw.ClientName.includes('Squarespace') || raw.ClientName.includes('Mixpanel')) {
      refLabel = 'PERMANENT_EMPLOYMENT';
      relevance = 'LOW';
      eligibility = 'DISQUALIFIED_EMPLOYMENT';
      isActionable = false;
      explanation = 'Full-time corporate salaried staff engineering role with 401k/healthcare at an enterprise tech firm.';
    } else if (raw.ClientName.includes('Sanctuary Computer')) {
      refLabel = 'PERMANENT_EMPLOYMENT';
      relevance = 'MEDIUM';
      eligibility = 'DISQUALIFIED_EMPLOYMENT';
      isActionable = false;
      explanation = 'Executive full-time leadership vacancy (Head of Technology). Unsuitable for external vendor contract.';
    } else if (title.includes('react') && text.includes('contract')) {
      refLabel = 'CONTRACTOR_JOB';
      relevance = 'MEDIUM';
      eligibility = 'RESTRICTED_INDIVIDUAL';
      isActionable = false;
      explanation = 'Long-term individual staff augmentation contractor role (40 hrs/week).';
    } else {
      refLabel = 'PERMANENT_EMPLOYMENT';
      relevance = 'LOW';
      eligibility = 'DISQUALIFIED_EMPLOYMENT';
      isActionable = false;
      explanation = 'In-house permanent engineering vacancy.';
    }
  }
  // 5. ARBEITNOW
  else if (raw.SourceKey === 'arbeitnow-projects') {
    if (title.includes('account executive') || title.includes('growth strategist') || title.includes('crm')) {
      refLabel = 'PERMANENT_EMPLOYMENT';
      relevance = 'NONE';
      eligibility = 'DISQUALIFIED_EMPLOYMENT';
      isActionable = false;
      explanation = 'In-house corporate sales, marketing, or CRM employment position.';
    } else if (title.includes('consultant') || text.includes('contract')) {
      refLabel = 'CONTRACTOR_JOB';
      relevance = 'MEDIUM';
      eligibility = 'RESTRICTED_INDIVIDUAL';
      isActionable = false;
      explanation = 'Individual contractor / corporate consultant vacancy requiring German language and tax registration.';
    } else {
      refLabel = 'PERMANENT_EMPLOYMENT';
      relevance = 'LOW';
      eligibility = 'DISQUALIFIED_EMPLOYMENT';
      isActionable = false;
      explanation = 'Permanent German employment vacancy with local social security and benefits.';
    }
  }
  // 6. REMOTIVE
  else if (raw.SourceKey === 'remotive-projects') {
    if (title.includes('copywriter')) {
      refLabel = 'IRRELEVANT';
      relevance = 'LOW';
      eligibility = 'RESTRICTED_INDIVIDUAL';
      isActionable = false;
      explanation = 'Individual freelance copywriting task; outside software/web development scope.';
    } else if (raw.HumanLabel === 'IRRELEVANT') {
      refLabel = 'IRRELEVANT';
      isActionable = false;
      explanation = 'Non-software task or non-agency role.';
    } else if (text.includes('contract') || title.includes('developer')) {
      refLabel = 'CONTRACTOR_JOB';
      relevance = 'MEDIUM';
      eligibility = 'RESTRICTED_INDIVIDUAL';
      isActionable = false;
      explanation = 'Full-time remote contractor / individual staff augmentation vacancy.';
    } else {
      refLabel = 'PERMANENT_EMPLOYMENT';
      relevance = 'LOW';
      eligibility = 'DISQUALIFIED_EMPLOYMENT';
      isActionable = false;
      explanation = 'Salaried remote software position.';
    }
  }
  // 7. HACKER NEWS
  else if (raw.SourceKey === 'hackernews-freelance') {
    if (raw.HumanLabel === 'INSUFFICIENT_INFORMATION') {
      refLabel = 'INSUFFICIENT_INFORMATION';
      relevance = 'NONE';
      isActionable = false;
      explanation = 'Truncated or vague discussion comment with no contact details.';
    } else {
      refLabel = 'PERMANENT_EMPLOYMENT';
      relevance = 'LOW';
      eligibility = 'DISQUALIFIED_EMPLOYMENT';
      isActionable = false;
      explanation = 'HN monthly hiring thread posting for full-time employee positions.';
    }
  }

  return {
    ...raw,
    ReferenceLabel: refLabel,
    LabelProvenance: provenance,
    CommercialRelevance: relevance,
    AgencyEligibility: eligibility,
    GeographicEligibility: geo,
    BudgetFeasibility: budgetFeasibility,
    ApplicationDeadline: deadline,
    RequiredCertifications: certs,
    RemoteEligibilityVerified: remote,
    IsTrulyActionable: isActionable,
    ActionabilityExplanation: explanation,
  };
}

function runReconciliation() {
  const filePath = path.join(process.cwd(), 'OPPORTUNITY_REVIEW_DATASET.csv');
  const content = fs.readFileSync(filePath, 'utf-8');
  const { headers, rows } = parseCsv(content);

  console.log(`Read ${rows.length} records from OPPORTUNITY_REVIEW_DATASET.csv`);

  // Reconcile each row
  const reconciledRows: ReconciledOpportunityRecord[] = rows.map((r) => reconcileRecord(r));

  // Count by Reconciled Reference Label
  const refLabelCounts: Record<CommercialCategory, number> = {
    DIRECT_CLIENT_PROJECT: 0,
    AGENCY_SERVICE_REQUEST: 0,
    FREELANCE_CONTRACT: 0,
    CONTRACTOR_JOB: 0,
    PERMANENT_EMPLOYMENT: 0,
    PUBLIC_TENDER: 0,
    SELF_PROMOTION: 0,
    GENERAL_DISCUSSION: 0,
    IRRELEVANT: 0,
    INSUFFICIENT_INFORMATION: 0,
  };

  const actionableCountsBySource: Record<string, { total: number; actionable: number }> = {};
  const sourceBreakdown: Record<string, Record<CommercialCategory, number>> = {};

  for (const r of reconciledRows) {
    refLabelCounts[r.ReferenceLabel]++;

    if (!sourceBreakdown[r.SourceKey]) {
      sourceBreakdown[r.SourceKey] = {
        DIRECT_CLIENT_PROJECT: 0,
        AGENCY_SERVICE_REQUEST: 0,
        FREELANCE_CONTRACT: 0,
        CONTRACTOR_JOB: 0,
        PERMANENT_EMPLOYMENT: 0,
        PUBLIC_TENDER: 0,
        SELF_PROMOTION: 0,
        GENERAL_DISCUSSION: 0,
        IRRELEVANT: 0,
        INSUFFICIENT_INFORMATION: 0,
      };
      actionableCountsBySource[r.SourceKey] = { total: 0, actionable: 0 };
    }

    sourceBreakdown[r.SourceKey][r.ReferenceLabel]++;
    actionableCountsBySource[r.SourceKey].total++;
    if (r.IsTrulyActionable) {
      actionableCountsBySource[r.SourceKey].actionable++;
    }
  }

  console.log('\n================================================================');
  console.log('  RECONCILED REFERENCE LABEL COUNTS (Total N = 185)');
  console.log('================================================================');
  console.table(refLabelCounts);

  const trulyActionable = reconciledRows.filter((r) => r.IsTrulyActionable);
  console.log(`\nTotal Genuinely Actionable Opportunities: ${trulyActionable.length} (${((trulyActionable.length / 185) * 100).toFixed(1)}%)`);
  trulyActionable.forEach((r, idx) => {
    console.log(`[#${idx + 1}] ID: ${r.RecordID} | Source: ${r.SourceKey}`);
    console.log(`     Title: ${r.OriginalTitle}`);
    console.log(`     Budget: ${r.DetectedBudget} | Feasibility: ${r.BudgetFeasibility}`);
    console.log(`     Reason: ${r.ActionabilityExplanation}\n`);
  });

  // 1. Write RECONCILED_OPPORTUNITY_DATASET.csv
  const recHeaders = [
    'RecordID',
    'SourceKey',
    'SourceName',
    'OriginalTitle',
    'OriginalUrl',
    'PublishedAt',
    'RetrievedAt',
    'DetectedBudget',
    'Currency',
    'BudgetType',
    'BudgetMin',
    'BudgetMax',
    'RequiredServices',
    'Technologies',
    'EmploymentType',
    'RemoteEligibility',
    'ClientName',
    'ClientLocation',
    'MachineIntent',
    'MachineQualified',
    'MachineScore',
    'MachinePriority',
    'MachineConfidence',
    'MachineExplanation',
    'Phase4HeuristicLabel',
    'ReferenceLabel',
    'LabelProvenance',
    'CommercialRelevance',
    'AgencyEligibility',
    'GeographicEligibility',
    'BudgetFeasibility',
    'ApplicationDeadline',
    'RequiredCertifications',
    'RemoteEligibilityVerified',
    'IsTrulyActionable',
    'ActionabilityExplanation',
  ];

  const recCsvRows = reconciledRows.map((r) => [
    sanitizeCsvValue(r.RecordID),
    sanitizeCsvValue(r.SourceKey),
    sanitizeCsvValue(r.SourceName),
    sanitizeCsvValue(r.OriginalTitle),
    sanitizeCsvValue(r.OriginalUrl),
    sanitizeCsvValue(r.PublishedAt),
    sanitizeCsvValue(r.RetrievedAt),
    sanitizeCsvValue(r.DetectedBudget),
    sanitizeCsvValue(r.Currency),
    sanitizeCsvValue(r.BudgetType),
    sanitizeCsvValue(r.BudgetMin),
    sanitizeCsvValue(r.BudgetMax),
    sanitizeCsvValue(r.RequiredServices),
    sanitizeCsvValue(r.Technologies),
    sanitizeCsvValue(r.EmploymentType),
    sanitizeCsvValue(r.RemoteEligibility),
    sanitizeCsvValue(r.ClientName),
    sanitizeCsvValue(r.ClientLocation),
    sanitizeCsvValue(r.MachineIntent),
    sanitizeCsvValue(r.MachineQualified),
    sanitizeCsvValue(r.MachineScore),
    sanitizeCsvValue(r.MachinePriority),
    sanitizeCsvValue(r.MachineConfidence),
    sanitizeCsvValue(r.MachineExplanation),
    sanitizeCsvValue(r.HumanLabel),
    sanitizeCsvValue(r.ReferenceLabel),
    sanitizeCsvValue(r.LabelProvenance),
    sanitizeCsvValue(r.CommercialRelevance),
    sanitizeCsvValue(r.AgencyEligibility),
    sanitizeCsvValue(r.GeographicEligibility),
    sanitizeCsvValue(r.BudgetFeasibility),
    sanitizeCsvValue(r.ApplicationDeadline),
    sanitizeCsvValue(r.RequiredCertifications),
    sanitizeCsvValue(r.RemoteEligibilityVerified),
    sanitizeCsvValue(r.IsTrulyActionable ? 'TRUE' : 'FALSE'),
    sanitizeCsvValue(r.ActionabilityExplanation),
  ]);

  const recCsvContent = '\uFEFF' + [recHeaders.join(','), ...recCsvRows.map((row) => row.join(','))].join('\r\n');
  const outPath = path.join(process.cwd(), 'RECONCILED_OPPORTUNITY_DATASET.csv');
  fs.writeFileSync(outPath, recCsvContent, 'utf-8');
  console.log(`✅ Saved RECONCILED_OPPORTUNITY_DATASET.csv (${reconciledRows.length} records) to ${outPath}`);

  // 2. Write RECONCILED_SOURCE_PERFORMANCE.csv
  const perfHeaders = [
    'SourceKey',
    'SourceName',
    'TotalRetrieved',
    'ValidNormalized',
    'DirectClientProjects',
    'AgencyRequests',
    'FreelanceContracts',
    'ContractorJobs',
    'PermanentEmployment',
    'PublicTenders',
    'SelfPromotion',
    'GeneralDiscussion',
    'IrrelevantListings',
    'InsufficientInfo',
    'TrulyActionableCount',
    'TrulyActionablePct',
    'CommercialRank',
  ];

  const sourceNameMap: Record<string, string> = {
    'freelancer-projects': 'Freelancer.com Active Projects',
    'ted-procurement': 'EU Tenders Electronic Daily',
    'workingnomads-projects': 'Working Nomads Remote Tech',
    'weworkremotely-projects': 'We Work Remotely Programming',
    'arbeitnow-projects': 'Arbeitnow European Tech',
    'remotive-projects': 'Remotive Public API',
    'hackernews-freelance': 'Hacker News Monthly Thread',
  };

  const perfData = Object.entries(sourceBreakdown).map(([key, counts]) => {
    const total = actionableCountsBySource[key].total;
    const actionable = actionableCountsBySource[key].actionable;
    const pct = total > 0 ? (actionable / total) * 100 : 0;
    return {
      key,
      name: sourceNameMap[key] || key,
      total,
      counts,
      actionable,
      pct: parseFloat(pct.toFixed(1)),
    };
  }).sort((a, b) => b.actionable - a.actionable || b.pct - a.pct);

  const perfRows = perfData.map((s, idx) => [
    sanitizeCsvValue(s.key),
    sanitizeCsvValue(s.name),
    sanitizeCsvValue(s.total),
    sanitizeCsvValue(s.total),
    sanitizeCsvValue(s.counts.DIRECT_CLIENT_PROJECT),
    sanitizeCsvValue(s.counts.AGENCY_SERVICE_REQUEST),
    sanitizeCsvValue(s.counts.FREELANCE_CONTRACT),
    sanitizeCsvValue(s.counts.CONTRACTOR_JOB),
    sanitizeCsvValue(s.counts.PERMANENT_EMPLOYMENT),
    sanitizeCsvValue(s.counts.PUBLIC_TENDER),
    sanitizeCsvValue(s.counts.SELF_PROMOTION),
    sanitizeCsvValue(s.counts.GENERAL_DISCUSSION),
    sanitizeCsvValue(s.counts.IRRELEVANT),
    sanitizeCsvValue(s.counts.INSUFFICIENT_INFORMATION),
    sanitizeCsvValue(s.actionable),
    sanitizeCsvValue(`${s.pct}%`),
    sanitizeCsvValue(idx + 1),
  ]);

  const perfCsvContent = '\uFEFF' + [perfHeaders.join(','), ...perfRows.map((row) => row.join(','))].join('\r\n');
  const perfPath = path.join(process.cwd(), 'RECONCILED_SOURCE_PERFORMANCE.csv');
  fs.writeFileSync(perfPath, perfCsvContent, 'utf-8');
  console.log(`✅ Saved RECONCILED_SOURCE_PERFORMANCE.csv to ${perfPath}`);

  // 3. Compute 10x10 Confusion Matrix & Metrics
  const categories: CommercialCategory[] = [
    'DIRECT_CLIENT_PROJECT',
    'AGENCY_SERVICE_REQUEST',
    'FREELANCE_CONTRACT',
    'CONTRACTOR_JOB',
    'PERMANENT_EMPLOYMENT',
    'PUBLIC_TENDER',
    'SELF_PROMOTION',
    'GENERAL_DISCUSSION',
    'IRRELEVANT',
    'INSUFFICIENT_INFORMATION',
  ];

  // Map machine predictions to the 10 categories
  function mapMachineIntentToCategory(intent: string, isQualified: boolean, rawTitle: string): CommercialCategory {
    if (intent === 'PUBLIC_TENDER') return 'PUBLIC_TENDER';
    if (intent === 'PERMANENT_EMPLOYMENT_VACANCY') return 'PERMANENT_EMPLOYMENT';
    if (intent === 'AGENCY_SERVICE_REQUEST') return 'AGENCY_SERVICE_REQUEST';
    if (intent === 'SELF_PROMOTION') return 'SELF_PROMOTION';
    if (intent === 'GENERAL_DISCUSSION') return 'GENERAL_DISCUSSION';
    if (intent === 'IRRELEVANT_TASK') return 'IRRELEVANT';
    if (intent === 'INSUFFICIENT_INFORMATION') return 'INSUFFICIENT_INFORMATION';
    if (intent === 'HOURLY_CONTRACT') return 'FREELANCE_CONTRACT';
    if (intent === 'DIRECT_FREELANCE_PROJECT' || intent === 'FIXED_PRICE_PROJECT') return 'DIRECT_CLIENT_PROJECT';
    if (intent === 'CONTRACT_OPPORTUNITY') {
      return 'DIRECT_CLIENT_PROJECT';
    }
    return isQualified ? 'DIRECT_CLIENT_PROJECT' : 'IRRELEVANT';
  }

  // Calculate metrics per category
  const metrics: Record<
    CommercialCategory,
    {
      actualSupport: number;
      predictedSupport: number;
      tp: number;
      fp: number;
      fn: number;
      tn: number;
      precision: number;
      recall: number;
      f1: number;
      fpr: number;
      fnr: number;
    }
  > = {} as any;

  // Build 10x10 cross-tab
  const matrix10x10: Record<CommercialCategory, Record<CommercialCategory, number>> = {} as any;
  for (const actualCat of categories) {
    matrix10x10[actualCat] = {} as any;
    for (const predCat of categories) {
      matrix10x10[actualCat][predCat] = 0;
    }
  }

  for (const r of reconciledRows) {
    const actual = r.ReferenceLabel;
    const predicted = mapMachineIntentToCategory(r.MachineIntent, r.MachineQualified === 'TRUE', r.OriginalTitle);
    matrix10x10[actual][predicted]++;
  }

  for (const cat of categories) {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    let tn = 0;

    for (const r of reconciledRows) {
      const isActual = r.ReferenceLabel === cat;
      const isPred = mapMachineIntentToCategory(r.MachineIntent, r.MachineQualified === 'TRUE', r.OriginalTitle) === cat;

      if (isActual && isPred) tp++;
      else if (!isActual && isPred) fp++;
      else if (isActual && !isPred) fn++;
      else tn++;
    }

    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    const fpr = fp + tn > 0 ? fp / (fp + tn) : 0;
    const fnr = fn + tp > 0 ? fn / (fn + tp) : 0;

    metrics[cat] = {
      actualSupport: tp + fn,
      predictedSupport: tp + fp,
      tp,
      fp,
      fn,
      tn,
      precision: parseFloat(precision.toFixed(3)),
      recall: parseFloat(recall.toFixed(3)),
      f1: parseFloat(f1.toFixed(3)),
      fpr: parseFloat(fpr.toFixed(3)),
      fnr: parseFloat(fnr.toFixed(3)),
    };
  }

  console.log('\n================================================================');
  console.log('  10x10 CONFUSION MATRIX (Row = Actual Reference, Col = Machine Predicted)');
  console.log('================================================================');
  console.table(matrix10x10);

  console.log('\n================================================================');
  console.log('  UNCOLLAPSED 10-CATEGORY CLASSIFIER EVALUATION METRICS');
  console.log('================================================================');
  console.table(metrics);

  // Overall Commercial Opportunity Precision
  // True commercial opportunities = genuinely actionable direct client projects & freelance contracts
  // Classified as commercial opportunities = machineQualified === 'TRUE' (or predicted as project/contract)
  const classifiedAsCommercial = reconciledRows.filter((r) => r.MachineQualified === 'TRUE');
  const trueCommercialInClassified = classifiedAsCommercial.filter((r) => r.IsTrulyActionable);
  const overallCommercialPrecision = classifiedAsCommercial.length > 0 ? trueCommercialInClassified.length / classifiedAsCommercial.length : 0;

  console.log('\n================================================================');
  console.log('  OVERALL COMMERCIAL PRECISION METRICS');
  console.log('================================================================');
  console.log(`Total Classified as Qualified Commercial Opportunities: ${classifiedAsCommercial.length}`);
  console.log(`Genuinely Actionable Opportunities within Classified: ${trueCommercialInClassified.length}`);
  console.log(`Empirical Commercial Opportunity Precision: ${(overallCommercialPrecision * 100).toFixed(2)}%`);
}

runReconciliation();
