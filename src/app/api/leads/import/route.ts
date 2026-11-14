import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { processAndSaveDiscoveredLead } from "@/modules/lead-management/lead-service";

export async function POST(request: Request) {
  try {
    await requireAuth();
    const body = await request.json();
    const { csvText, campaignId } = body;

    if (!csvText || typeof csvText !== "string") {
      return NextResponse.json({ error: "محتوای فایل CSV معتبر نیست." }, { status: 400 });
    }

    const lines = csvText.trim().split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      return NextResponse.json({ error: "فایل CSV باید حداقل شامل یک سطر عنوان و یک سطر داده باشد." }, { status: 400 });
    }

    const header = lines[0].split(",").map((h) => h.replace(/^["']|["']$/g, "").trim().toLowerCase());
    
    // Find column indexes
    const nameIdx = header.findIndex((h) => h.includes("name") || h.includes("نام"));
    const countryIdx = header.findIndex((h) => h.includes("country") || h.includes("کشور"));
    const cityIdx = header.findIndex((h) => h.includes("city") || h.includes("شهر"));
    const websiteIdx = header.findIndex((h) => h.includes("website") || h.includes("url") || h.includes("سایت"));
    const phoneIdx = header.findIndex((h) => h.includes("phone") || h.includes("تلفن") || h.includes("تماس"));
    const emailIdx = header.findIndex((h) => h.includes("email") || h.includes("ایمیل"));
    const addressIdx = header.findIndex((h) => h.includes("address") || h.includes("آدرس"));

    if (nameIdx === -1) {
      return NextResponse.json({ error: "ستون نام کسب‌وکار (name) در فایل CSV یافت نشد." }, { status: 400 });
    }

    let importedCount = 0;
    let duplicateCount = 0;
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      // Basic CSV split respecting quotes
      const values = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(",");
      const cleanVals = values.map((v) => v.replace(/^["']|["']$/g, "").trim());

      const name = cleanVals[nameIdx];
      if (!name) continue;

      const country = countryIdx !== -1 ? cleanVals[countryIdx] : "Germany";
      const city = cityIdx !== -1 ? cleanVals[cityIdx] : "Berlin";
      const website = websiteIdx !== -1 ? cleanVals[websiteIdx] : undefined;
      const phone = phoneIdx !== -1 ? cleanVals[phoneIdx] : undefined;
      const email = emailIdx !== -1 ? cleanVals[emailIdx] : undefined;
      const address = addressIdx !== -1 ? cleanVals[addressIdx] : undefined;

      try {
        const result = await processAndSaveDiscoveredLead(
          {
            providerId: "csv_import",
            externalId: `csv_${Date.now()}_${i}`,
            name,
            countryCode: country.slice(0, 2).toUpperCase(),
            countryName: country,
            city,
            address,
            websiteUrl: website || null,
            phone: phone || null,
            email: email || null,
            retrievedAt: new Date(),
            fieldProvenance: { source: "csv_import" },
            rawMetadata: { rowNumber: i },
          },
          campaignId
        );

        if (result.isNew) {
          importedCount++;
        } else {
          duplicateCount++;
        }
      } catch (err: any) {
        errors.push(`سطر ${i}: ${err.message}`);
      }
    }

    return NextResponse.json({
      success: true,
      importedCount,
      duplicateCount,
      errors: errors.slice(0, 5),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

