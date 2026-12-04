import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient, BatchStatus } from "@prisma/client";
import { SimulationClockService } from "./SimulationClockService";

describe("SimulationClockService & PricingEngine Integration", () => {
  const prisma = new PrismaClient();
  const clockService = new SimulationClockService(prisma);

  beforeAll(async () => {
    // Ensure we start from a clean baseline date of 2026-11-26
    const baseDate = new Date("2026-11-26T12:00:00.000Z");
    await clockService.setDate(baseDate);
  });

  afterAll(async () => {
    await clockService.resetToRealTime();
    await prisma.$disconnect();
  });

  it("retrieves current virtual clock status correctly", async () => {
    const status = await clockService.getStatus();
    expect(status.isSimulated).toBe(true);
    expect(status.effectiveDate).toContain("2026-11-26");
  });

  it("advances virtual clock by 2 days and transitions expiring batches", async () => {
    // Advancing 2 days from Nov 26 -> Nov 28
    const { clock, recalculation } = await clockService.advanceDays(2);

    expect(clock.isSimulated).toBe(true);
    expect(clock.effectiveDate).toContain("2026-11-28");
    expect(recalculation.batchesEvaluated).toBeGreaterThan(0);

    // Batch BRD-001 expired on 2026-11-27. On Nov 28, it MUST be EXPIRED
    const brd001 = await prisma.batch.findFirst({
      where: { batchCode: "BRD-001" },
    });

    expect(brd001).not.toBeNull();
    expect(brd001!.status).toBe(BatchStatus.EXPIRED);
    expect(Number(brd001!.currentPrice)).toBe(0.0);

    // Milk batch MLK-101 expires on 2026-11-29. On Nov 28, 1 day remains -> 80% markdown ($0.90)
    const mlk101 = await prisma.batch.findFirst({
      where: { batchCode: "MLK-101" },
    });

    expect(mlk101).not.toBeNull();
    expect(mlk101!.status).toBe(BatchStatus.DISCOUNTED);
    expect(Number(mlk101!.activeDiscount)).toBe(0.8);
    expect(Number(mlk101!.currentPrice)).toBe(0.9);
  });

  it("resets clock to real time and resynchronizes inventory pricing", async () => {
    const { clock } = await clockService.resetToRealTime();
    expect(clock.isSimulated).toBe(false);
  });
});
