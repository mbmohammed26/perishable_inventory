/**
 * @file e2e/03-manager-hub.spec.ts
 * @description E2E Suite 3: Store Overview, Stock & Expiry, and Store Activity
 */

import { test, expect } from "@playwright/test";

test.describe("Store Overview & Stock Management", () => {
  test("renders the four KPI cards and charts on Store Overview", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Saved from Waste")).toBeVisible();
    await expect(page.getByText("Sell-Through Rate")).toBeVisible();
    await expect(page.getByText("Expiring in 3 Days")).toBeVisible();
    await expect(page.getByText("Expired Loss")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Shelf Stock Overview" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Shelf Health" })).toBeVisible();
  });

  test("switches chart view between By Days Left and By Department", async ({ page }) => {
    await page.goto("/");
    const byDeptBtn = page.getByRole("button", { name: "By Department" });
    await expect(byDeptBtn).toBeVisible();
    await byDeptBtn.click();
    await expect(page.getByRole("button", { name: "By Days Left" })).toBeVisible();
  });

  test("renders Stock & Expiry table with columns and filter tabs", async ({ page }) => {
    await page.goto("/inventory");
    await expect(page.getByRole("heading", { name: "Stock & Expiry" })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Item & Lot #" })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Sell-By Date" })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Shelf Price" })).toBeVisible();

    await page.getByRole("button", { name: "Expiring Soon" }).click();
    await page.getByRole("button", { name: "On Markdown" }).click();
    await page.getByRole("button", { name: "Expired" }).click();
  });

  test("filters stock table via inline search", async ({ page }) => {
    await page.goto("/inventory");
    const searchInput = page.getByPlaceholder("Filter items or lot #...");
    await searchInput.fill("Milk");
    await expect(page.locator("table")).toBeVisible();
  });

  test("renders Savings & Waste page with Automatic Markdown Schedule", async ({ page }) => {
    await page.goto("/analytics");
    await expect(page.getByRole("heading", { name: "Savings & Waste" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Automatic Markdown Schedule" })).toBeVisible();
    await expect(page.getByText("50% Off")).toBeVisible();
  });

  test("renders Store Activity page with filterable log", async ({ page }) => {
    await page.goto("/audit");
    await expect(page.getByRole("heading", { name: "Store Activity" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Blocked Scans" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Price Markdowns" })).toBeVisible();
  });
});
