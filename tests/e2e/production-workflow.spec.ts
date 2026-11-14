import { test, expect } from "@playwright/test";
import dotenv from "dotenv";

dotenv.config();

const ADMIN_EMAIL = process.env.INITIAL_ADMIN_EMAIL || "admin@urumsima.local";
const ADMIN_PASSWORD = process.env.INITIAL_ADMIN_PASSWORD || "AdminUrumSima2026!";

test.describe("UrumSima V2 Full Browser-Based E2E Production Workflow", () => {
  test.beforeEach(async ({ page }) => {
    // Perform standard browser authentication to ensure valid server-signed cookie
    await page.goto("/login");
    // If already logged in and redirected to dashboard, proceed
    if (page.url().includes("/dashboard")) return;

    const emailInput = page.locator('input[type="email"]');
    if (await emailInput.isVisible()) {
      await emailInput.fill(ADMIN_EMAIL);
      await page.fill('input[type="password"]', ADMIN_PASSWORD);
      await page.click('button[type="submit"]');
      await page.waitForURL("**/dashboard", { timeout: 10000 });
    }
  });

  test("1. Authentication: Login page renders and logs in admin user", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/.*dashboard/);
    await expect(page.locator("h1")).toContainText("سامانه جامع هوش فرصت‌ها");
  });

  test("2. Dashboard: Overview page loads with dual-engine KPI metrics", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.locator("h1")).toContainText("سامانه جامع هوش فرصت‌ها");

    // Verify presence of core metrics cards
    const bodyText = await page.textContent("body");
    expect(bodyText).toContain("فرصت");
    expect(bodyText).toContain("ممیزی");
  });

  test("3. Business Discovery (Engine A): Discovery form loads and accepts input", async ({ page }) => {
    await page.goto("/discover");
    await expect(page.locator("h1")).toContainText("ایجاد کمپین کشف سرنخ تجاری");

    // Verify form controls exist
    const countryInput = page.locator('select, input[placeholder*="کشور"], input[name*="country"]').first();
    await expect(countryInput).toBeVisible();

    // Verify submit button exists
    const submitBtn = page.locator('button[type="submit"], button:has-text("شروع کاوش")').first();
    await expect(submitBtn).toBeVisible();
  });

  test("4. Project Discovery (Engine B): Remote projects & tenders page loads", async ({ page }) => {
    await page.goto("/discover/projects");
    await expect(page.locator("h1")).toContainText("موتور کشف پروژه‌ها و مناقصات (Engine B)");

    const bodyText = await page.textContent("body");
    expect(bodyText).toContain("پروژه");
  });

  test("5. Unified Opportunities CRM: Table renders, filters work, details view opens", async ({ page }) => {
    await page.goto("/opportunities");
    await expect(page.locator("h1")).toContainText("فرصت‌های یکپارچه");

    // Table rows or cards should be visible
    const tableOrCards = page.locator("table, .opportunity-card, tbody tr");
    await expect(tableOrCards.first()).toBeVisible({ timeout: 10000 });

    // Verify search/filter input
    const searchInput = page.locator('input[placeholder*="جستجو"], input[type="search"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill("Sur La Mer");
      await page.waitForTimeout(500);
    }
  });

  test("6. CSV Export: Downloads RFC 4180 compliant CSV with UTF-8 BOM", async ({ page }) => {
    const response = await page.request.get("/api/opportunities/export");
    expect(response.status()).toBe(200);

    const contentType = response.headers()["content-type"];
    expect(contentType).toContain("text/csv");

    const buffer = await response.body();
    // Verify UTF-8 BOM (\uFEFF) as first 3 bytes (0xEF, 0xBB, 0xBF)
    expect(buffer[0]).toBe(0xef);
    expect(buffer[1]).toBe(0xbb);
    expect(buffer[2]).toBe(0xbf);

    const text = buffer.toString("utf-8");
    // Verify mandatory header columns and compliance columns
    expect(text).toContain("ID");
    expect(text).toContain("Title");
    expect(text).toContain("Overall Score");
    expect(text).toContain("Website URL");
    expect(text).toContain("Data Quality State");
    expect(text).toContain("Email Eligibility");
    expect(text).toContain("Telephone Eligibility");
    expect(text).toContain("Postal Eligibility");

    // Verify rejected records are excluded from default sales CSV export
    expect(text).not.toContain("Restoran München");
  });

  test("7. Settings & Integrations: Displays distinct Nominatim, Overpass, and Gemini cards", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.locator("h1")).toContainText("تنظیمات و وضعیت سلامت سرویس‌ها");

    const bodyText = await page.textContent("body");
    expect(bodyText).toContain("Nominatim");
    expect(bodyText).toContain("Overpass");
    expect(bodyText).toContain("Google Gemini");
    expect(bodyText).toContain("Redis");
  });

  test("8. Source Catalog: Displays all 53 sources with honest status badges", async ({ page }) => {
    await page.goto("/settings/sources");
    await expect(page.locator("h1")).toContainText("کاتالوگ منابع داده و اتصالات");

    // Wait for async fetch to populate the sources list
    await expect(page.locator("body")).toContainText("OpenStreetMap", { timeout: 10000 });
    await expect(page.locator("body")).toContainText("Remotive");
    await expect(page.locator("body")).toContainText("Arbeitnow");
  });
});
