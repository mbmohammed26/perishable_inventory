import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient, BatchStatus } from "@prisma/client";
import { CheckoutService } from "./CheckoutService";
import { InventoryService } from "./InventoryService";
import { SimulationClockService } from "./SimulationClockService";
import { ExpiredProductException, InsufficientStockException } from "../domain/exceptions/PerishableExceptions";

describe("Phase 4: Checkout, Concurrency Guards & Inventory Service", () => {
  const prisma = new PrismaClient();
  const checkoutService = new CheckoutService(prisma);
  const inventoryService = new InventoryService(prisma);
  const clockService = new SimulationClockService(prisma);

  beforeAll(async () => {
    // Lock simulation baseline to Nov 26, 2026
    await clockService.setDate(new Date("2026-11-26T12:00:00.000Z"));
  });

  afterAll(async () => {
    await clockService.resetToRealTime();
    await prisma.$disconnect();
  });

  it("scans an active product and resolves to the nearest-expiry batch (FEFO)", async () => {
    // Milk barcode: 793573189002
    const result = await checkoutService.scanItem("793573189002");

    expect(result.productName).toBe("Organic Whole Milk 1L");
    expect(result.barcode).toBe("793573189002");
    // MLK-101 expires in 3 days (Nov 29), before MLK-102 (Dec 8), so FEFO must prioritize it
    expect(result.batchCode).toBe("MLK-101");
    expect(result.activeDiscount).toBe(0.5); // 50% near-expiry markdown (<= 3 days)
    expect(result.currentPrice).toBe(2.25);
  });

  it("strictly enforces hard lock when scanning an expired batch", async () => {
    // STR-201 expired 2 days ago on 2026-11-24
    await expect(checkoutService.scanItem("STR-201")).rejects.toThrow(ExpiredProductException);
  });

  it("strictly rolls back checkout transaction if cart contains an expired item", async () => {
    const expiredBatch = await prisma.batch.findFirst({
      where: { batchCode: "STR-201" },
    });

    expect(expiredBatch).not.toBeNull();

    await expect(
      checkoutService.processCheckout([{ batchId: expiredBatch!.id, quantity: 1 }])
    ).rejects.toThrow(ExpiredProductException);
  });

  it("successfully processes checkout for valid items, decrements inventory, and creates receipt", async () => {
    const milkBatch = await prisma.batch.findFirst({
      where: { batchCode: "MLK-101" },
    });

    expect(milkBatch).not.toBeNull();
    const initialQty = milkBatch!.currentQuantity;

    const receipt = await checkoutService.processCheckout([
      { batchId: milkBatch!.id, quantity: 2 },
    ]);

    expect(receipt.receiptNumber).toMatch(/^REC-/);
    expect(receipt.items.length).toBe(1);
    expect(receipt.items[0].quantity).toBe(2);

    const updatedBatch = await prisma.batch.findUnique({
      where: { id: milkBatch!.id },
    });

    expect(updatedBatch!.currentQuantity).toBe(initialQty - 2);
  });

  it("guards against race conditions: concurrent checkouts do not oversell inventory", async () => {
    // Create an isolated test batch with exactly 2 units
    const product = await prisma.product.findFirst();
    const raceBatch = await prisma.batch.create({
      data: {
        productId: product!.id,
        batchCode: "RACE-001",
        expiryDate: new Date("2026-12-20T23:59:59.000Z"),
        initialQuantity: 2,
        currentQuantity: 2,
        currentPrice: 5.0,
        status: BatchStatus.ACTIVE,
      },
    });

    // Fire TWO concurrent checkout requests simultaneously, each demanding 2 units
    const [res1, res2] = await Promise.allSettled([
      checkoutService.processCheckout([{ batchId: raceBatch.id, quantity: 2 }]),
      checkoutService.processCheckout([{ batchId: raceBatch.id, quantity: 2 }]),
    ]);

    // One must succeed, one must fail with InsufficientStockException
    const fulfilled = [res1, res2].filter((r) => r.status === "fulfilled");
    const rejected = [res1, res2].filter((r) => r.status === "rejected");

    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);

    const finalBatch = await prisma.batch.findUnique({
      where: { id: raceBatch.id },
    });

    expect(finalBatch!.currentQuantity).toBe(0);
    expect(finalBatch!.status).toBe(BatchStatus.SOLD_OUT);

    // Clean up race batch
    await prisma.transactionItem.deleteMany({ where: { batchId: raceBatch.id } });
    await prisma.auditLog.deleteMany({ where: { batchId: raceBatch.id } });
    await prisma.batch.delete({ where: { id: raceBatch.id } });
  });

  it("generates an accurate salvage report and batch health diagnostics", async () => {
    const healthRecords = await inventoryService.getBatchesWithHealth();
    expect(healthRecords.length).toBeGreaterThan(0);

    const expiredItem = healthRecords.find((b) => b.batchCode === "STR-201");
    expect(expiredItem?.health).toBe("EXPIRED");

    const report = await inventoryService.getSalvageReport();
    expect(report.totalTransactionsCount).toBeGreaterThan(0);
    expect(report.totalNetRevenue).toBeGreaterThan(0);
  });
});
