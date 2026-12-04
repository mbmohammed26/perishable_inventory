import { PrismaClient } from "@prisma/client";
import { PricingEngineService, RecalculationSummary } from "./PricingEngineService";

export interface ClockStatus {
  effectiveDate: string;
  isSimulated: boolean;
  simulatedTime: string;
  realServerTime: string;
}

export class SimulationClockService {
  private pricingEngine: PricingEngineService;

  constructor(private prisma: PrismaClient) {
    this.pricingEngine = new PricingEngineService(prisma);
  }

  public async getStatus(): Promise<ClockStatus> {
    const clock = await this.prisma.systemClock.findUnique({ where: { id: 1 } });
    const realNow = new Date();
    const effective = clock?.isSimulated && clock.simulatedTime ? clock.simulatedTime : realNow;

    return {
      effectiveDate: effective.toISOString(),
      isSimulated: !!clock?.isSimulated,
      simulatedTime: clock?.simulatedTime ? clock.simulatedTime.toISOString() : realNow.toISOString(),
      realServerTime: realNow.toISOString(),
    };
  }

  public async getEffectiveDate(): Promise<Date> {
    const clock = await this.prisma.systemClock.findUnique({ where: { id: 1 } });
    return clock?.isSimulated && clock.simulatedTime ? new Date(clock.simulatedTime) : new Date();
  }

  public async advanceDays(days: number): Promise<{ clock: ClockStatus; recalculation: RecalculationSummary }> {
    const currentEffective = await this.getEffectiveDate();
    const newDate = new Date(currentEffective.getTime() + days * 24 * 60 * 60 * 1000);

    await this.prisma.systemClock.upsert({
      where: { id: 1 },
      update: {
        simulatedTime: newDate,
        isSimulated: true,
      },
      create: {
        id: 1,
        simulatedTime: newDate,
        isSimulated: true,
      },
    });

    const recalculation = await this.pricingEngine.recalculateAllBatches(newDate);
    const clock = await this.getStatus();

    return { clock, recalculation };
  }

  public async setDate(targetDate: Date): Promise<{ clock: ClockStatus; recalculation: RecalculationSummary }> {
    await this.prisma.systemClock.upsert({
      where: { id: 1 },
      update: {
        simulatedTime: targetDate,
        isSimulated: true,
      },
      create: {
        id: 1,
        simulatedTime: targetDate,
        isSimulated: true,
      },
    });

    const recalculation = await this.pricingEngine.recalculateAllBatches(targetDate);
    const clock = await this.getStatus();

    return { clock, recalculation };
  }

  public async resetToRealTime(): Promise<{ clock: ClockStatus; recalculation: RecalculationSummary }> {
    const realNow = new Date();
    await this.prisma.systemClock.upsert({
      where: { id: 1 },
      update: {
        simulatedTime: realNow,
        isSimulated: false,
      },
      create: {
        id: 1,
        simulatedTime: realNow,
        isSimulated: false,
      },
    });

    const recalculation = await this.pricingEngine.recalculateAllBatches(realNow);
    const clock = await this.getStatus();

    return { clock, recalculation };
  }
}
