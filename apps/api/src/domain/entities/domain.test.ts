import { describe, it, expect } from "vitest";
import { BatchEntity } from "./BatchEntity";
import { ProductEntity } from "./ProductEntity";
import { BatchStatus } from "@prisma/client";

describe("BatchEntity Domain Logic", () => {
  const referenceDate = new Date("2026-11-26T12:00:00.000Z");

  it("correctly calculates days until expiry", () => {
    const expiry = new Date("2026-11-29T12:00:00.000Z");
    const batch = new BatchEntity(
      "b-1",
      "p-1",
      "B-101",
      expiry,
      20,
      15,
      4.5,
      0.0,
      BatchStatus.ACTIVE
    );

    expect(batch.daysUntilExpiry(referenceDate)).toBe(3);
    expect(batch.isExpired(referenceDate)).toBe(false);
  });

  it("identifies expired batches and marks them appropriately", () => {
    const pastExpiry = new Date("2026-11-24T12:00:00.000Z");
    const batch = new BatchEntity(
      "b-2",
      "p-1",
      "B-102",
      pastExpiry,
      10,
      5,
      4.5,
      0.0,
      BatchStatus.ACTIVE
    );

    expect(batch.isExpired(referenceDate)).toBe(true);
    batch.markExpired();
    expect(batch.status).toBe(BatchStatus.EXPIRED);
    expect(batch.currentPrice).toBe(0.0);
  });

  it("applies markdown discount accurately", () => {
    const futureExpiry = new Date("2026-11-30T12:00:00.000Z");
    const batch = new BatchEntity(
      "b-3",
      "p-1",
      "B-103",
      futureExpiry,
      10,
      10,
      6.0,
      0.0,
      BatchStatus.ACTIVE
    );

    batch.applyMarkdown(0.5, 3.0);
    expect(batch.activeDiscount).toBe(0.5);
    expect(batch.currentPrice).toBe(3.0);
    expect(batch.status).toBe(BatchStatus.DISCOUNTED);
  });

  it("safely decrements stock and sets status to SOLD_OUT when quantity reaches zero", () => {
    const batch = new BatchEntity(
      "b-4",
      "p-1",
      "B-104",
      new Date("2026-12-01"),
      10,
      5,
      6.0,
      0.0,
      BatchStatus.ACTIVE
    );

    batch.deductStock(3);
    expect(batch.currentQuantity).toBe(2);
    expect(batch.status).toBe(BatchStatus.ACTIVE);

    batch.deductStock(2);
    expect(batch.currentQuantity).toBe(0);
    expect(batch.status).toBe(BatchStatus.SOLD_OUT);

    expect(() => batch.deductStock(1)).toThrow(/Insufficient stock/);
  });
});

describe("ProductEntity FEFO Logic", () => {
  it("sorts batches according to First-Expired, First-Out (FEFO) excluding expired batches", () => {
    const product = new ProductEntity(
      "p-1",
      "SKU-1",
      "123456",
      "Sourdough Bread",
      null,
      6.0,
      "cat-1"
    );

    const bNear = new BatchEntity(
      "b-near",
      "p-1",
      "B-001",
      new Date("2026-11-27"),
      10,
      5,
      3.0,
      0.5,
      BatchStatus.DISCOUNTED
    );

    const bFresh = new BatchEntity(
      "b-fresh",
      "p-1",
      "B-002",
      new Date("2026-12-05"),
      20,
      20,
      6.0,
      0.0,
      BatchStatus.ACTIVE
    );

    const bExpired = new BatchEntity(
      "b-expired",
      "p-1",
      "B-000",
      new Date("2026-11-20"),
      5,
      2,
      0.0,
      1.0,
      BatchStatus.EXPIRED
    );

    product.addBatch(bFresh);
    product.addBatch(bNear);
    product.addBatch(bExpired);

    const fefo = product.getFEFOBatches();
    expect(fefo.length).toBe(2);
    expect(fefo[0].id).toBe("b-near"); // Expiring sooner must come first
    expect(fefo[1].id).toBe("b-fresh");
    expect(product.getTotalSalableQuantity()).toBe(25); // 5 + 20
  });
});
