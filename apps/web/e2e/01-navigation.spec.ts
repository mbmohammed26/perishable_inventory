/**
 * @file e2e/01-navigation.spec.ts
 * @description E2E Suite 1: App Shell, Obsidian Sidebar & Multi-Page Navigation
 */

import { test, expect } from "@playwright/test";

test.describe("App Shell & Navigation", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("renders the FreshStock brand identity in the sidebar", async ({ page }) => {
    await expect(page.getByText("FreshStock", { exact: true })).toBeVisible();
    await expect(page.getByText("Grocery Manager")).toBeVisible();
  });

  test("renders all primary grocery store navigation links", async ({ page }) => {
    const sidebar = page.locator("aside");
    await expect(sidebar.getByRole("link", { name: "Store Overview" })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Savings & Waste" })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: /Checkout Register/i })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: /Stock & Expiry/i })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Store Activity" })).toBeVisible();
  });

  test("defaults to Store Overview on initial load", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Store Overview" })).toBeVisible();
  });

  test("navigates across all five pages cleanly", async ({ page }) => {
    const sidebar = page.locator("aside");
    await sidebar.getByRole("link", { name: /Checkout Register/i }).click();
    await expect(page.getByRole("heading", { name: "Checkout Register" })).toBeVisible();

    await sidebar.getByRole("link", { name: /Stock & Expiry/i }).click();
    await expect(page.getByRole("heading", { name: "Stock & Expiry" })).toBeVisible();

    await sidebar.getByRole("link", { name: "Savings & Waste" }).click();
    await expect(page.getByRole("heading", { name: "Savings & Waste" })).toBeVisible();

    await sidebar.getByRole("link", { name: "Store Activity" }).click();
    await expect(page.getByRole("heading", { name: "Store Activity" })).toBeVisible();
  });

  test("displays Auto-Markdowns On status indicator", async ({ page }) => {
    await expect(page.getByText("Auto-Markdowns On")).toBeVisible();
  });

  test("opens the Preview Upcoming Days date popover from the top bar", async ({ page }) => {
    const dateBtn = page.getByTitle("Test future dates to preview upcoming markdowns");
    await expect(dateBtn).toBeVisible();
    await dateBtn.click();

    await expect(page.getByText("Preview Upcoming Days")).toBeVisible();
    await expect(page.getByRole("button", { name: "+1 Day" })).toBeVisible();
    await expect(page.getByRole("button", { name: "+3 Days" })).toBeVisible();
  });

  test("opens Receive New Delivery modal from the top bar Add Delivery CTA", async ({ page }) => {
    await page.getByRole("button", { name: /Add Delivery/i }).click();
    await expect(page.getByRole("heading", { name: "Receive New Delivery" })).toBeVisible();
  });
});
