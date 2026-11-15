import fs from 'fs';
import path from 'path';

// RFC 4180 CSV parser
export function parseCsv(text: string): { headers: string[]; rows: Record<string, string>[] } {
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
  const rows: Record<string, string>[] = [];

  for (let r = 1; r < lines.length; r++) {
    const line = lines[r];
    if (line.length === 1 && line[0].trim() === '') continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = line[c] !== undefined ? line[c].trim() : '';
    }
    rows.push(obj);
  }

  return { headers, rows };
}

function main() {
  const targetIds = [
    '40818850',
    '40818836',
    '40818828',
    '40818807',
    '40818764'
  ];

  console.log('=== FORENSIC DEEP-DIVE: THE 5 COMMERCIAL OPPORTUNITIES ===\n');

  // A. Check in storage/live-verification/live_sources_verification.json
  const liveVerifPath = path.resolve('storage/live-verification/live_sources_verification.json');
  let liveVerifData: any = null;
  if (fs.existsSync(liveVerifPath)) {
    liveVerifData = JSON.parse(fs.readFileSync(liveVerifPath, 'utf8'));
    const flSource = liveVerifData.sources?.find((s: any) => s.sourceKey === 'freelancer-projects');
    console.log(`[live_sources_verification.json] Freelancer sampleItems: ${flSource?.sampleItems?.length ?? 'none'}`);
    if (flSource?.sampleItems) {
      for (const item of flSource.sampleItems) {
        if (targetIds.some(id => (item.externalId && item.externalId.includes(id)) || (item.originalUrl && item.originalUrl.includes(id)))) {
          console.log(`\nFound in live_sources_verification.json: externalId=${item.externalId}`);
          console.log(JSON.stringify(item, null, 2));
        }
      }
    }
  }

  // B. Check in OPPORTUNITY_REVIEW_DATASET.csv (Phase 4 snapshot)
  const oppReviewPath = path.resolve('OPPORTUNITY_REVIEW_DATASET.csv');
  let oppReviewRows: Record<string, string>[] = [];
  if (fs.existsSync(oppReviewPath)) {
    const parsed = parseCsv(fs.readFileSync(oppReviewPath, 'utf8'));
    oppReviewRows = parsed.rows;
    console.log(`\n[OPPORTUNITY_REVIEW_DATASET.csv] Loaded ${oppReviewRows.length} rows.`);
    for (const id of targetIds) {
      const row = oppReviewRows.find(r => r.RecordID && r.RecordID.includes(id));
      if (row) {
        console.log(`\n--- OPPORTUNITY_REVIEW_DATASET.csv for ${id} ---`);
        console.log(`RecordID: ${row.RecordID}`);
        console.log(`SourceKey: ${row.SourceKey}`);
        console.log(`OriginalTitle: ${row.OriginalTitle}`);
        console.log(`OriginalUrl: ${row.OriginalUrl}`);
        console.log(`DetectedBudget: ${row.DetectedBudget}`);
        console.log(`Currency: ${row.Currency}`);
        console.log(`BudgetType: ${row.BudgetType}`);
        console.log(`BudgetMin: ${row.BudgetMin}`);
        console.log(`BudgetMax: ${row.BudgetMax}`);
        console.log(`PublishedAt: ${row.PublishedAt}`);
        console.log(`RetrievedAt: ${row.RetrievedAt}`);
        console.log(`MachineIntent: ${row.MachineIntent}`);
        console.log(`MachineScore: ${row.MachineScore}`);
        console.log(`HumanLabel: ${row.HumanLabel}`);
      } else {
        console.log(`ID ${id} NOT found in OPPORTUNITY_REVIEW_DATASET.csv`);
      }
    }
  }

  // C. Check in RECONCILED_OPPORTUNITY_DATASET.csv (Phase 4.2 snapshot)
  const recPath = path.resolve('RECONCILED_OPPORTUNITY_DATASET.csv');
  if (fs.existsSync(recPath)) {
    const parsed = parseCsv(fs.readFileSync(recPath, 'utf8'));
    console.log(`\n[RECONCILED_OPPORTUNITY_DATASET.csv] Loaded ${parsed.rows.length} rows.`);
    for (const id of targetIds) {
      const row = parsed.rows.find(r => r.RecordID && r.RecordID.includes(id));
      if (row) {
        console.log(`\n--- RECONCILED_OPPORTUNITY_DATASET.csv for ${id} ---`);
        console.log(`RecordID: ${row.RecordID}`);
        console.log(`DetectedBudget: ${row.DetectedBudget}`);
        console.log(`Currency: ${row.Currency}`);
        console.log(`BudgetType: ${row.BudgetType}`);
        console.log(`BudgetMin: ${row.BudgetMin}`);
        console.log(`BudgetMax: ${row.BudgetMax}`);
        console.log(`ReferenceLabel: ${row.ReferenceLabel}`);
        console.log(`CommercialQualification: ${row.CommercialQualification}`);
        console.log(`IsTrulyActionable: ${row.IsTrulyActionable}`);
        console.log(`ActionabilityExplanation: ${row.ActionabilityExplanation}`);
      }
    }
  }
}

main();
