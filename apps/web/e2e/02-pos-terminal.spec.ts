/**
 * @file e2e/02-pos-terminal.spec.ts
 * @description E2E Suite 2: Grocery Checkout Register (/pos)
 */

import { test, expect } from "@playwright/test";

test.describe("Checkout Register (/pos)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/pos");
  });

  test("renders Checkout Register heading and barcode input", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Checkout Register" })).toBeVisible();
    await expect(page.getByPlaceholder(/Scan barcode or type code/i)).toBeVisible();
  });

  test("shows empty order prompt initially", async ({ page }) => {
    await expect(page.getByText("No items scanned yet")).toBeVisible();
  });

  test("scans a valid barcode and adds the item to the order", async ({ page }) => {
    const barcodeInput = page.getByPlaceholder(/Scan barcode or type code/i);
    await barcodeInput.fill("793573189002");
    await barcodeInput.press("Enter");

    await expect(page.getByText("Current Order (1)")).toBeVisible({ timeout: 5000 });
    await expect(page.getByText("Total Due")).toBeVisible();
  });

  test("shows Quick-Pick Items shelf populated from store catalog", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Quick-Pick Items" })).toBeVisible();
    await expect(page.getByText(/Milk/i).first()).toBeVisible({ timeout: 5000 });
  });
});
