import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import dotenv from "dotenv";

dotenv.config();

const prisma = new PrismaClient();

const DEFAULT_INDUSTRIES = [
  { key: "clothing_shoes", name: "فروشگاه‌های کیف و کفش و پوشاک (Shoe & Clothing Stores)" },
  { key: "electronics_mobile", name: "فروشگاه‌های موبایل و لوازم الکترونیک (Mobile & Electronics)" },
  { key: "furniture_interior", name: "مبلمان و دکوراسیون داخلی (Furniture & Decor)" },
  { key: "industrial_mfg", name: "تولیدکنندگان صنعتی (Industrial Manufacturers)" },
  { key: "factories_workshops", name: "کارخانه‌ها و کارگاه‌های تولیدی (Factories & Workshops)" },
  { key: "construction_materials", name: "ساختمان و مصالح ساختمانی (Construction & Building Materials)" },
  { key: "automotive", name: "خودرو و وسایل نقلیه تجاری (Automotive & Commercial Vehicles)" },
  { key: "import_export", name: "بازرگانی، واردات و صادرات (Importers & Exporters)" },
  { key: "wholesale_distribution", name: "عمده‌فروشی و پخش (Wholesalers & Distributors)" },
  { key: "professional_services", name: "خدمات تخصصی و شرکتی (Professional Services)" },
  { key: "hospitality_tourism", name: "هتل‌ها، رستوران‌ها و گردشگری (Hotels & Hospitality)" },
  { key: "beauty_wellness", name: "زیبایی، سلامت و کلینیک‌ها (Beauty & Wellness)" },
  { key: "other_custom", name: "سایر کسب‌وکارها (Other / Custom)" },
];

const DEFAULT_PROVIDERS = [
  {
    key: "fixture",
    displayName: "Deterministic Fixture Provider (Local Test)",
    enabled: true,
    configurationStatus: "CONFIGURED",
    termsNotes: "Local deterministic test fixture provider for automated tests and offline simulation.",
  },
  {
    key: "overpass",
    displayName: "OpenStreetMap / Overpass API",
    enabled: true,
    configurationStatus: "CONFIGURED",
    termsNotes: "OpenStreetMap data licensed under ODbL. Rate limits and attribution required.",
  },
  {
    key: "google_places",
    displayName: "Google Places API (New)",
    enabled: false,
    configurationStatus: process.env.GOOGLE_PLACES_API_KEY ? "CONFIGURED" : "NOT_CONFIGURED",
    termsNotes: "Google Maps Platform Terms of Service apply. Server-side caching restrictions.",
  },
  {
    key: "web_search",
    displayName: "Web Search Provider Adapter",
    enabled: false,
    configurationStatus: process.env.SEARCH_PROVIDER_API_KEY ? "CONFIGURED" : "NOT_CONFIGURED",
    termsNotes: "Generic search engine API adapter for official business websites.",
  },
];

async function main() {
  console.log("Seeding UrumSima Lead Intelligence database...");

  // Seed Industries
  for (const ind of DEFAULT_INDUSTRIES) {
    await prisma.industry.upsert({
      where: { key: ind.key },
      update: { name: ind.name },
      create: ind,
    });
  }
  console.log(`Seeded ${DEFAULT_INDUSTRIES.length} industries.`);

  // Seed Providers
  for (const prov of DEFAULT_PROVIDERS) {
    await prisma.discoveryProvider.upsert({
      where: { key: prov.key },
      update: {
        displayName: prov.displayName,
        enabled: prov.enabled,
        configurationStatus: prov.configurationStatus,
        termsNotes: prov.termsNotes,
      },
      create: prov,
    });
  }
  console.log(`Seeded ${DEFAULT_PROVIDERS.length} discovery providers.`);

  // Seed Initial Admin User if configured
  const adminEmail = process.env.INITIAL_ADMIN_EMAIL || "admin@urumsima.local";
  const adminPassword = process.env.INITIAL_ADMIN_PASSWORD || "AdminUrumSima2026!";

  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail.toLowerCase() },
  });

  if (!existingAdmin) {
    const passwordHash = await hashPassword(adminPassword);
    const admin = await prisma.user.create({
      data: {
        email: adminEmail.toLowerCase(),
        passwordHash,
        name: "مدیر ارشد اوروم‌سیما (Admin)",
        role: "ADMIN",
      },
    });
    console.log(`Created initial admin user: ${admin.email}`);
  } else {
    console.log(`Admin user already exists: ${existingAdmin.email}`);
  }

  console.log("Database seeding completed successfully.");
}

main()
  .catch((e) => {
    console.error("Error during seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

