import fs from "node:fs";
import path from "node:path";
import prisma from "@/lib/db/prisma";

function sanitizeCsv(val: any): string {
  if (val === null || val === undefined) return "";
  let str = String(val).trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function main() {
  const opps = await prisma.opportunity.findMany({
    where: {
      status: { not: "ARCHIVED" },
    },
    include: { projectListing: true },
    orderBy: { scoreOverall: "desc" },
  });

  const headers = [
    "ردیف (Row)",
    "Direct Contact (ارتباط مستقیم)",
    "Contact Method (روش ارتباط)",
    "Contact Value (اطلاعات تماس)",
    "Contact Source URL (URL منبع تماس)",
    "Contact Verification Status (وضعیت اعتبارسنجی)",
    "منبع پایش (Source)",
    "عنوان پروژه (Title)",
    "عنوان فارسی (TitleFa)",
    "خلاصه فارسی (SummaryFa)",
    "لینک پروژه (Url)",
    "بودجه اعلامی (Budget)",
    "نوع قصد (Intent)",
    "امتیاز کل (ScoreOverall)",
    "سطح اولویت (Priority)",
    "فناوری‌ها (Technologies)",
    "توضیحات امتیازدهی (Explanation)",
  ];

  const lines = [headers.map(sanitizeCsv).join(",")];
  let counter = 1;

  for (const o of opps) {
    const pl = o.projectListing;
    lines.push([
      sanitizeCsv(counter++),
      sanitizeCsv(o.hasDirectContact ? "بله (Yes)" : "خیر (No)"),
      sanitizeCsv(o.primaryContactMethod || "ندارد (None)"),
      sanitizeCsv(o.primaryContactValue || "ندارد (None)"),
      sanitizeCsv(o.primaryContactUrl || "ندارد (None)"),
      sanitizeCsv(o.primaryContactVerificationStatus || (o.hasDirectContact ? "EXTRACTED_PUBLIC" : "UNVERIFIED")),
      sanitizeCsv(pl?.sourcePlatform || "global"),
      sanitizeCsv(o.title),
      sanitizeCsv(o.titleFa || o.title),
      sanitizeCsv(o.summaryFa || o.summary || ""),
      sanitizeCsv(pl?.canonicalUrl || pl?.originalUrl || ""),
      sanitizeCsv(pl?.budgetMin ? `${pl.budgetMin} - ${pl.budgetMax || ""} ${pl.currency}` : "توافقی / نامشخص"),
      sanitizeCsv(pl?.intentType || o.type),
      sanitizeCsv(o.scoreOverall),
      sanitizeCsv(o.priority),
      sanitizeCsv((pl?.technologies as string[] || []).join(", ")),
      sanitizeCsv(o.scoreExplanation || ""),
    ].join(","));
  }

  const csvContent = "\uFEFF" + lines.join("\r\n");
  const targetDir = path.resolve(process.cwd(), "storage", "live-test-runs");
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const filePath = path.join(targetDir, "QUALIFIED_REMOTE_PROJECTS_LATEST.csv");
  fs.writeFileSync(filePath, csvContent, "utf8");

  console.log(`Saved ${opps.length} qualified remote projects to: ${filePath}`);
}

main().catch(console.error).finally(() => prisma.$disconnect());

