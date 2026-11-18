import prisma from "../lib/db/prisma";
import fs from "fs";
import path from "path";

function escapeCsvField(field: any): string {
  if (field === null || field === undefined) return '""';
  const str = String(field).replace(/"/g, '""').replace(/\r\n/g, " ").replace(/\n/g, " ");
  return `"${str}"`;
}

function getPlatformLabel(sourceKey?: string): string {
  if (!sourceKey) return "منبع اختصاصی / وب";
  const s = sourceKey.toLowerCase();
  if (s.includes("reddit")) return "ردیت (Reddit r/forhire & Dev)";
  if (s.includes("hackernews") || s.includes("hn")) return "هکرنیوز (Hacker News Freelance)";
  if (s.includes("freelancer")) return "فریلنسر دات کام (Freelancer.com)";
  if (s.includes("ted")) return "سامانه مناقصات اتحادیه اروپا (TED Europe)";
  if (s.includes("mastodon")) return "مستودون (Mastodon Fediverse)";
  if (s.includes("remotive")) return "رموتیو (Remotive Tech)";
  if (s.includes("weworkremotely")) return "وی‌ورک ریموتلی (WeWorkRemotely)";
  if (s.includes("remoteok")) return "ریموت اوکی (RemoteOK)";
  if (s.includes("working-nomads") || s.includes("workingnomads")) return "ورکینگ نومدز (Working Nomads)";
  if (s.includes("social-web-radar") || s.includes("social")) return "رادار وب و شبکه‌های اجتماعی (Social Web Radar)";
  if (s.includes("prj-f05")) return "پلتفرم پروژه‌های سازمانی (PRJ-F05)";
  return sourceKey;
}

function formatBudget(pl: any): string {
  if (!pl) return "نامشخص / توافقی";
  if (pl.budgetMin && pl.budgetMax) {
    return `${pl.budgetMin.toLocaleString()} - ${pl.budgetMax.toLocaleString()} ${pl.currency || "EUR"} ${pl.period ? `(${pl.period})` : ""}`.trim();
  }
  if (pl.budgetMin) {
    return `حداقل ${pl.budgetMin.toLocaleString()} ${pl.currency || "EUR"}`;
  }
  if (pl.budgetMax) {
    return `تا سقف ${pl.budgetMax.toLocaleString()} ${pl.currency || "EUR"}`;
  }
  if (pl.budgetType && pl.budgetType !== "NOT_DISCLOSED") {
    return String(pl.budgetType);
  }
  return "نامشخص / توافقی";
}

function resolveSkills(pl: any): string {
  if (!pl) return "";
  const skills: string[] = [];
  if (Array.isArray(pl.requiredSkills)) {
    skills.push(...pl.requiredSkills.filter(Boolean));
  }
  if (Array.isArray(pl.technologies)) {
    skills.push(...pl.technologies.filter(Boolean));
  }
  return Array.from(new Set(skills)).join(", ");
}

export async function generateMotorBExports(): Promise<{
  allCount: number;
  directCount: number;
  allFilePath: string;
  directFilePath: string;
}> {
  const exportDir = path.join(process.cwd(), "storage", "exports");
  if (!fs.existsSync(exportDir)) {
    fs.mkdirSync(exportDir, { recursive: true });
  }

  // 1. Fetch all real opportunities from Motor B (excluding archived & self-promotions)
  const opportunities = await prisma.opportunity.findMany({
    where: {
      status: { not: "ARCHIVED" },
      OR: [
        { type: "PROJECT_LISTING" },
        { projectListing: { isNot: null } },
      ],
      projectListing: {
        intentType: { not: "SELF_PROMOTION" },
      },
      // Exclude any leftover mock sources
      NOT: [
        { title: { startsWith: "High-Volume Software Request" } },
        { title: { startsWith: "Test Report Project" } },
        { title: { startsWith: "Mock " } },
        { projectListing: { sourcePlatform: { startsWith: "mock-" } } },
        { projectListing: { sourcePlatform: { startsWith: "test-" } } },
      ],
    },
    include: {
      projectListing: true,
      contacts: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const headers = [
    "ردیف",
    "شناسه فرصت",
    "عنوان پروژه / آگهی",
    "پلتفرم منبع",
    "دارای ارتباط مستقیم؟",
    "نوع ارتباط مستقیم",
    "روش تماس اصلی",
    "مقدار تماس اصلی",
    "تمامی راه‌های ارتباطی استخراج‌شده",
    "بودجه و دستمزد",
    "نام کارفرما / منتشرکننده",
    "لینک پروفایل کارفرما",
    "کشور / موقعیت جغرافیایی",
    "دسته‌بندی و حوزه",
    "مهارت‌ها و فناوری‌های مورد نیاز",
    "نوع پروژه / فوریت",
    "لینک اصلی آگهی",
    "امتیاز شانس و جذابیت (از ۱۰۰)",
    "اولویت",
    "وضعیت",
    "تاریخ ثبت",
    "خلاصه توضیحات پروژه",
  ];

  function buildRow(opp: any, index: number): string[] {
    const pl = opp.projectListing;
    const hasDirect = Boolean(
      opp.hasDirectContact ||
      pl?.hasDirectContact ||
      (opp.contacts && opp.contacts.length > 0) ||
      (opp.primaryContactValue && opp.primaryContactValue.trim() !== "")
    );

    // Determine contact type label
    let contactTypeDesc = "ندارد (فقط لینک صفحه آگهی)";
    const contactTypes = Array.from(new Set(opp.contacts.map((c: any) => c.type)));
    if (contactTypes.length > 0) {
      contactTypeDesc = contactTypes
        .map((t) => {
          if (t === "EMAIL") return "ایمیل";
          if (t === "PHONE") return "تلفن";
          if (t === "WHATSAPP") return "واتساپ";
          if (t === "TELEGRAM") return "تلگرام";
          if (t === "SOCIAL_PROFILE") return "پروفایل شبکه اجتماعی / ردیت";
          if (t === "WEBSITE_FORM") return "فرم اختصاصی / سایت رسمی";
          return String(t);
        })
        .join(" + ");
    } else if (opp.primaryContactMethod) {
      contactTypeDesc = opp.primaryContactMethod;
    } else if (pl?.clientProfileUrl) {
      contactTypeDesc = "پروفایل اختصاصی کارفرما";
    }

    const allContactsStr = opp.contacts && opp.contacts.length > 0
      ? opp.contacts.map((c: any) => `[${c.type}] ${c.value}`).join(" | ")
      : opp.primaryContactValue || "—";

    const budgetStr = formatBudget(pl);
    const skillsStr = resolveSkills(pl);
    const dateStr = opp.createdAt ? new Date(opp.createdAt).toISOString().slice(0, 19).replace("T", " ") : "";
    const descriptionSnippet = (pl?.fullDescription || opp.summary || opp.title || "").slice(0, 300);

    return [
      String(index + 1),
      opp.id,
      opp.title,
      getPlatformLabel(pl?.sourcePlatform || opp.sourceKey),
      hasDirect ? "بله" : "خیر",
      contactTypeDesc,
      opp.primaryContactMethod || "—",
      opp.primaryContactValue || "—",
      allContactsStr,
      budgetStr,
      pl?.clientDisplayName || "نامشخص",
      pl?.clientProfileUrl || "—",
      [opp.city, opp.countryName || opp.countryCode].filter(Boolean).join("، ") || "بین‌المللی / ریموت",
      pl?.category || "توسعه نرم‌افزار و وب",
      skillsStr || "عمومی / نامشخص",
      [pl?.projectType, pl?.urgency].filter(Boolean).join(" - ") || "پروژه‌ای / فریلنسری",
      pl?.originalUrl || pl?.canonicalUrl || opp.sourceUrl || "—",
      String(opp.scoreOverall ?? 0),
      opp.priority || "MEDIUM",
      opp.status || "NEW",
      dateStr,
      descriptionSnippet,
    ];
  }

  // File 1: All Motor B Listings
  const allRows = opportunities.map((opp, idx) => buildRow(opp, idx).map(escapeCsvField).join(","));
  const allCsvContent = "\uFEFF" + [headers.map(escapeCsvField).join(","), ...allRows].join("\r\n");
  const allFilePath = path.join(exportDir, "motor_b_all_listings.csv");
  fs.writeFileSync(allFilePath, allCsvContent, "utf8");

  // File 2: Only Motor B Listings with Direct Contact
  const directOpps = opportunities.filter((opp) => {
    const pl = opp.projectListing;
    return Boolean(
      opp.hasDirectContact ||
      pl?.hasDirectContact ||
      (opp.contacts && opp.contacts.length > 0) ||
      (opp.primaryContactValue && opp.primaryContactValue.trim() !== "")
    );
  });

  const directRows = directOpps.map((opp, idx) => buildRow(opp, idx).map(escapeCsvField).join(","));
  const directCsvContent = "\uFEFF" + [headers.map(escapeCsvField).join(","), ...directRows].join("\r\n");
  const directFilePath = path.join(exportDir, "motor_b_direct_contact_listings.csv");
  fs.writeFileSync(directFilePath, directCsvContent, "utf8");

  return {
    allCount: opportunities.length,
    directCount: directOpps.length,
    allFilePath,
    directFilePath,
  };
}

async function runCli() {
  console.log("Generating Motor B CSV exports...");
  const res = await generateMotorBExports();
  console.log("\n========================================================");
  console.log("  ✅ MOTOR B EXPORTS SUCCESSFULLY GENERATED");
  console.log("========================================================");
  console.log(`1. All Motor B Listings:`);
  console.log(`   - Count: ${res.allCount} listings`);
  console.log(`   - File:  ${res.allFilePath}`);
  console.log(`2. Direct Contact Only:`);
  console.log(`   - Count: ${res.directCount} listings`);
  console.log(`   - File:  ${res.directFilePath}`);
  console.log("========================================================\n");
}

runCli().catch(console.error).finally(() => prisma.$disconnect());
