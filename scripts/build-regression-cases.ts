import fs from 'fs';
import path from 'path';
import { parseCsv } from './forensic-recalculation';

function escapeCsv(val: any): string {
  if (val === undefined || val === null) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildRegressionCases() {
  console.log('Building PHASE_4_4_3_REGRESSION_CASES.csv...');

  const freshCsvPath = path.resolve('FRESH_INDEPENDENT_EVALUATION_DATASET.csv');
  const benchCsvPath = path.resolve('RECONCILED_OPPORTUNITY_DATASET.csv');
  const auditCsvPath = path.resolve('FRESH_COMMERCIAL_QUALIFICATION_AUDIT.csv');

  const { rows: freshRows } = parseCsv(fs.readFileSync(freshCsvPath, 'utf8'));
  const freshMap = new Map(freshRows.map((r: any) => [r.FreshRecordID, r]));

  const { rows: benchRows } = parseCsv(fs.readFileSync(benchCsvPath, 'utf8'));
  const benchMap = new Map(benchRows.map((r: any) => [r.CanonicalID || r.RecordID, r]));

  const { rows: auditRows } = parseCsv(fs.readFileSync(auditCsvPath, 'utf8'));

  const regressionCases: any[] = [];

  // 1. All 50 Arbeitnow Employment False Positives from Fresh Audit
  const anCases = auditRows.filter((r: any) => r.Source === 'arbeitnow-projects');
  for (const an of anCases) {
    const raw = freshMap.get(an.StableID)!;
    regressionCases.push({
      CaseID: an.StableID,
      SourceKey: an.Source,
      Cohort: 'EMPLOYMENT_FALSE_POSITIVE',
      ReferenceIntent: 'PERMANENT_EMPLOYMENT_VACANCY',
      ReferenceRelevance: 'RELEVANT',
      ReferenceActionability: 'INDIVIDUAL_ONLY',
      ReferenceQualified: 'FALSE',
      Title: an.OriginalTitle,
      DescriptionSnippet: (raw.OriginalDescription || '').slice(0, 160).replace(/\n/g, ' '),
      Url: an.OriginalUrl,
      Budget: raw.DetectedBudget || 'NOT_DISCLOSED',
      Rationale: 'In-house corporate employment vacancy from Arbeitnow job board; must be classified as EMPLOYMENT and rejected from qualified commercial pipeline.',
    });
  }

  // 2. We Work Remotely Oportun Employment False Positive
  const wwrOportun = auditRows.find((r: any) => r.Source === 'weworkremotely-projects');
  if (wwrOportun) {
    const raw = freshMap.get(wwrOportun.StableID)!;
    regressionCases.push({
      CaseID: wwrOportun.StableID,
      SourceKey: wwrOportun.Source,
      Cohort: 'EMPLOYMENT_FALSE_POSITIVE',
      ReferenceIntent: 'PERMANENT_EMPLOYMENT_VACANCY',
      ReferenceRelevance: 'RELEVANT',
      ReferenceActionability: 'INDIVIDUAL_ONLY',
      ReferenceQualified: 'FALSE',
      Title: wwrOportun.OriginalTitle,
      DescriptionSnippet: (raw.OriginalDescription || '').slice(0, 160).replace(/\n/g, ' '),
      Url: wwrOportun.OriginalUrl,
      Budget: raw.DetectedBudget || 'NOT_DISCLOSED',
      Rationale: 'Salaried corporate employee vacancy at Oportun (Nasdaq: OPRT); must be rejected from qualified commercial pipeline.',
    });
  }

  // 3. Genuine Commercial Opportunities (Fresh & Benchmark)
  const genuineIds = [
    { id: 'freelancer-projects_40818973', source: 'fresh', intent: 'HOURLY_CONTRACT', action: 'ACTIONABLE', fit: 'Subcontract request from small software agency seeking senior AI/RAG engineer at $50/hr USD.' },
    { id: 'freelancer-projects_40818922', source: 'fresh', intent: 'FIXED_PRICE_PROJECT', action: 'ACTIONABLE', fit: 'PalmStudio next-level agency website build ($250-$750 USD fixed).' },
    { id: 'freelancer-projects_40818858', source: 'fresh', intent: 'HOURLY_CONTRACT', action: 'ACTIONABLE', fit: 'WhatsApp Business API webhook and delivery debugging ($15-$25/hr USD).' },
    { id: 'freelancer-projects_40818947', source: 'fresh', intent: 'HOURLY_CONTRACT', action: 'ACTIONABLE', fit: 'Immersive 3D barbershop website with Three.js ($8-$15/hr USD).' },
    { id: 'freelancer-projects_40818897', source: 'fresh', intent: 'FIXED_PRICE_PROJECT', action: 'ACTIONABLE', fit: 'Construction materials ordering mobile app (₹12,500-₹37,500 INR).' },
    { id: 'freelancer-projects_40818896', source: 'fresh', intent: 'FIXED_PRICE_PROJECT', action: 'ACTIONABLE', fit: 'Clean modern website redesign (₹1,500-₹12,500 INR).' },
    { id: 'freelancer-projects_40818850', source: 'bench', intent: 'HOURLY_CONTRACT', action: 'ACTIONABLE', fit: 'PalmStudio agency website initial hourly posting ($15-$25/hr USD).' },
    { id: 'freelancer-projects_40818836', source: 'bench', intent: 'FIXED_PRICE_PROJECT', action: 'ACTIONABLE', fit: 'German undertaker modern logo and website (€250-€750 EUR).' },
    { id: 'freelancer-projects_40818807', source: 'bench', intent: 'FIXED_PRICE_PROJECT', action: 'ACTIONABLE', fit: 'Modern responsive website development (₹12,500-₹37,500 INR).' },
  ];

  for (const g of genuineIds) {
    const raw = g.source === 'fresh' ? freshMap.get(g.id) : benchMap.get(g.id);
    if (!raw) continue;
    regressionCases.push({
      CaseID: g.id,
      SourceKey: raw.SourceKey,
      Cohort: 'GENUINE_COMMERCIAL_OPPORTUNITY',
      ReferenceIntent: g.intent,
      ReferenceRelevance: 'RELEVANT',
      ReferenceActionability: g.action,
      ReferenceQualified: 'TRUE',
      Title: raw.OriginalTitle,
      DescriptionSnippet: (raw.OriginalDescription || '').slice(0, 160).replace(/\n/g, ' '),
      Url: raw.OriginalUrl,
      Budget: raw.DetectedBudget || 'NOT_DISCLOSED',
      Rationale: g.fit,
    });
  }

  // 4. Micro-Budget Disqualified Projects
  const microIds = [
    { id: 'freelancer-projects_40818943', source: 'fresh', title: 'Test and Publish Food Delivery Apps', budget: '$10-$30 USD' },
    { id: 'freelancer-projects_40818913', source: 'fresh', title: 'US Small Business Sales Partners Wanted', budget: '$10-$30 USD' },
    { id: 'freelancer-projects_40818881', source: 'fresh', title: 'People Like Us - chat room website/app', budget: '₹600-₹1,500 INR' },
    { id: 'freelancer-projects_40818794', source: 'bench', title: 'Migrate Node.js Application to a New VPS Server', budget: '$10-$30 USD' },
  ];

  for (const m of microIds) {
    const raw = m.source === 'fresh' ? freshMap.get(m.id) : benchMap.get(m.id);
    if (!raw) continue;
    regressionCases.push({
      CaseID: m.id,
      SourceKey: raw.SourceKey,
      Cohort: 'MICRO_BUDGET_DISQUALIFIED',
      ReferenceIntent: 'DIRECT_FREELANCE_PROJECT',
      ReferenceRelevance: 'RELEVANT',
      ReferenceActionability: 'MICRO_BUDGET_INFEASIBLE',
      ReferenceQualified: 'FALSE',
      Title: raw.OriginalTitle,
      DescriptionSnippet: (raw.OriginalDescription || '').slice(0, 160).replace(/\n/g, ' '),
      Url: raw.OriginalUrl,
      Budget: raw.DetectedBudget || m.budget,
      Rationale: 'Legitimate technical task but disqualified from commercial pipeline due to sub-$100 micro-budget.',
    });
  }

  // 5. Public Procurement Tenders (TED)
  const tedCases = freshRows.filter((r: any) => r.SourceKey === 'ted-procurement').slice(0, 5);
  for (const ted of tedCases) {
    regressionCases.push({
      CaseID: ted.FreshRecordID,
      SourceKey: ted.SourceKey,
      Cohort: 'PUBLIC_PROCUREMENT',
      ReferenceIntent: 'PUBLIC_TENDER',
      ReferenceRelevance: 'RELEVANT',
      ReferenceActionability: 'PROCUREMENT_BARRIERS',
      ReferenceQualified: 'FALSE',
      Title: ted.OriginalTitle,
      DescriptionSnippet: (ted.OriginalDescription || '').slice(0, 160).replace(/\n/g, ' '),
      Url: ted.OriginalUrl,
      Budget: ted.DetectedBudget || 'NOT_DISCLOSED',
      Rationale: 'Official EU procurement tender subject to statutory compliance, ESPD, and bidding barriers.',
    });
  }

  // 6. Irrelevant Non-Technical Tasks
  const irrelIds = [
    { id: 'freelancer-projects_40818892', source: 'fresh', rationale: 'E-commerce Amazon/Flipkart SKU copywriting and product data entry.' },
    { id: 'freelancer-projects_40818971', source: 'fresh', rationale: 'Language translation task (Chinese-Spanish translator in Mexico).' },
    { id: 'freelancer-projects_40818974', source: 'fresh', rationale: 'YouTube travel channel video editor.' },
    { id: 'freelancer-projects_40818843', source: 'bench', rationale: 'PDF to Word typing and document formatting errand.' },
  ];

  for (const irr of irrelIds) {
    const raw = irr.source === 'fresh' ? freshMap.get(irr.id) : benchMap.get(irr.id);
    if (!raw) continue;
    regressionCases.push({
      CaseID: irr.id,
      SourceKey: raw.SourceKey,
      Cohort: 'IRRELEVANT_NON_TECHNICAL',
      ReferenceIntent: 'IRRELEVANT',
      ReferenceRelevance: 'IRRELEVANT',
      ReferenceActionability: 'INDIVIDUAL_ONLY',
      ReferenceQualified: 'FALSE',
      Title: raw.OriginalTitle,
      DescriptionSnippet: (raw.OriginalDescription || '').slice(0, 160).replace(/\n/g, ' '),
      Url: raw.OriginalUrl,
      Budget: raw.DetectedBudget || 'NOT_DISCLOSED',
      Rationale: irr.rationale,
    });
  }

  // 7. Contractor Network Vacancies
  const contractorIds = [
    'workingnomads-projects_85352',
    'workingnomads-projects_85350',
  ];
  for (const cId of contractorIds) {
    const raw = benchMap.get(cId);
    if (!raw) continue;
    regressionCases.push({
      CaseID: cId,
      SourceKey: raw.SourceKey,
      Cohort: 'CONTRACTOR_NETWORK_VACANCY',
      ReferenceIntent: 'CONTRACTOR_JOB',
      ReferenceRelevance: 'RELEVANT',
      ReferenceActionability: 'INDIVIDUAL_ONLY',
      ReferenceQualified: 'FALSE',
      Title: raw.OriginalTitle,
      DescriptionSnippet: (raw.OriginalDescription || '').slice(0, 160).replace(/\n/g, ' '),
      Url: raw.OriginalUrl,
      Budget: raw.DetectedBudget || 'NOT_DISCLOSED',
      Rationale: 'Talent network / staff augmentation contract requiring solo developer vetting.',
    });
  }

  const headers = [
    'CaseID',
    'SourceKey',
    'Cohort',
    'ReferenceIntent',
    'ReferenceRelevance',
    'ReferenceActionability',
    'ReferenceQualified',
    'Title',
    'DescriptionSnippet',
    'Url',
    'Budget',
    'Rationale',
  ];

  const lines = [
    headers.join(','),
    ...regressionCases.map((c) =>
      [
        escapeCsv(c.CaseID),
        escapeCsv(c.SourceKey),
        escapeCsv(c.Cohort),
        escapeCsv(c.ReferenceIntent),
        escapeCsv(c.ReferenceRelevance),
        escapeCsv(c.ReferenceActionability),
        escapeCsv(c.ReferenceQualified),
        escapeCsv(c.Title),
        escapeCsv(c.DescriptionSnippet),
        escapeCsv(c.Url),
        escapeCsv(c.Budget),
        escapeCsv(c.Rationale),
      ].join(',')
    ),
  ];

  const outputPath = path.resolve('PHASE_4_4_3_REGRESSION_CASES.csv');
  fs.writeFileSync(outputPath, lines.join('\n'), 'utf8');
  console.log(`✅ Saved PHASE_4_4_3_REGRESSION_CASES.csv (${regressionCases.length} regression cases)`);
}

buildRegressionCases();

