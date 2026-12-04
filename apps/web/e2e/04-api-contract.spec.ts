/**
 * @file e2e/04-api-contract.spec.ts
 * @description Phase 6 E2E Suite 4: API Contract & Integration Tests
 *
 * Tests the REST API directly (bypassing the UI) to verify endpoint contracts,
 * response shapes, error handling, and business logic enforcement.
 *
 * Run conditions: Requires API running on port 4000 with seeded PostgreSQL.
 */

import { test, expect } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

test.describe("API Contract Tests", () => {
  test("GET /health returns 200 with correct service identifier", async ({ request }) => {
    const response = await request.get(`${API_URL}/health`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.status).toBe("ok");
    expect(body.service).toBe("Smart Perishable Inventory Engine API");
    expect(body.timestamp).toBeTruthy();
  });

  test("GET /api/inventory/products returns non-empty array of products", async ({ request }) => {
    const response = await request.get(`${API_URL}/api/inventory/products`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    const products = body.data;
    expect(Array.isArray(products)).toBe(true);
    expect(products.length).toBeGreaterThan(0);

    const first = products[0];
    expect(first).toHaveProperty("id");
    expect(first).toHaveProperty("name");
    expect(first).toHaveProperty("barcode");
    expect(first).toHaveProperty("basePrice");
    expect(first).toHaveProperty("category");
  });

  test("GET /api/inventory/batches returns batches with health diagnostics", async ({ request }) => {
    const response = await request.get(`${API_URL}/api/inventory/batches`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    const batches = body.data;
    expect(Array.isArray(batches)).toBe(true);
    expect(batches.length).toBeGreaterThan(0);

    const batch = batches[0];
    expect(batch).toHaveProperty("id");
    expect(batch).toHaveProperty("batchCode");
    expect(batch).toHaveProperty("productName");
    expect(batch).toHaveProperty("currentPrice");
    expect(batch).toHaveProperty("activeDiscount");
    expect(batch).toHaveProperty("daysRemaining");
    expect(["FRESH", "ATTENTION", "EXPIRING_SOON", "CRITICAL", "EXPIRED"]).toContain(batch.health);
  });

  test("GET /api/simulation/clock returns clock state with isSimulated boolean", async ({ request }) => {
    const response = await request.get(`${API_URL}/api/simulation/clock`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    const clock = body.data;
    expect(clock).toHaveProperty("effectiveDate");
    expect(typeof clock.isSimulated).toBe("boolean");
  });

  test("GET /api/analytics/salvage-report returns a valid salvage report", async ({ request }) => {
    const response = await request.get(`${API_URL}/api/analytics/salvage-report`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    const report = body.data;
    expect(report).toHaveProperty("totalSalvagedRevenue");
    expect(report).toHaveProperty("totalSpoilageLoss");
    expect(report).toHaveProperty("salvageRatePercentage");
    expect(report).toHaveProperty("batchesExpiringWithin3DaysCount");
    expect(typeof report.totalSalvagedRevenue).toBe("number");
  });

  test("GET /api/analytics/audit-logs returns audit log array", async ({ request }) => {
    const response = await request.get(`${API_URL}/api/analytics/audit-logs?limit=10`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    const logs = body.data;
    expect(Array.isArray(logs)).toBe(true);

    if (logs.length > 0) {
      const log = logs[0];
      expect(log).toHaveProperty("id");
      expect(log).toHaveProperty("action");
      expect(log).toHaveProperty("message");
      expect(log).toHaveProperty("timestamp");
    }
  });

  test("POST /api/pos/scan — valid barcode returns FEFO-resolved scan result", async ({ request }) => {
    const response = await request.post(`${API_URL}/api/pos/scan`, {
      data: { code: "793573189002" },
    });

    if (response.status() === 200) {
      const body = await response.json();
      expect(body.success).toBe(true);
      const scan = body.data;
      expect(scan).toHaveProperty("batchId");
      expect(scan).toHaveProperty("productName");
      expect(scan).toHaveProperty("currentPrice");
      expect(scan).toHaveProperty("activeDiscount");
      expect(scan).toHaveProperty("daysRemaining");
      expect(scan.productName).toContain("Milk");
    } else if (response.status() === 422) {
      const body = await response.json();
      expect(["EXPIRED_PRODUCT", "EXPIRED_PRODUCT_LOCK"]).toContain(body.code || body.error);
    } else {
      expect(response.status()).toBe(200);
    }
  });

  test("POST /api/pos/scan — invalid barcode returns 404", async ({ request }) => {
    const response = await request.post(`${API_URL}/api/pos/scan`, {
      data: { code: "INVALID-BARCODE-999" },
    });
    expect(response.status()).toBe(404);
  });

  test("POST /api/pos/checkout — empty cart returns 400 validation error", async ({ request }) => {
    const response = await request.post(`${API_URL}/api/pos/checkout`, {
      data: { items: [] },
    });
    expect(response.status()).toBe(400);
  });

  test("POST /api/pricing/recalculate — triggers engine and returns update stats", async ({ request }) => {
    const response = await request.post(`${API_URL}/api/pricing/recalculate`, {
      data: {},
    });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    const result = body.data;
    expect(result).toHaveProperty("batchesUpdated");
    expect(result).toHaveProperty("batchesExpired");
    expect(typeof result.batchesUpdated).toBe("number");
  });

  test("POST /api/inventory/inward — missing fields returns 400", async ({ request }) => {
    const response = await request.post(`${API_URL}/api/inventory/inward`, {
      data: { quantity: 10 },
    });
    expect([400, 422]).toContain(response.status());
  });

  test("GET /api-docs — Swagger UI is accessible", async ({ request }) => {
    const response = await request.get(`${API_URL}/api-docs/`);
    expect([200, 301, 302]).toContain(response.status());
  });
});
