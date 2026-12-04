import { Queue, Worker, QueueEvents } from "bullmq";
import { PrismaClient } from "@prisma/client";
import { PricingEngineService } from "./PricingEngineService";
import { SimulationClockService } from "./SimulationClockService";

export class SchedulerService {
  private queue: Queue | null = null;
  private worker: Worker | null = null;
  private intervalTimer: NodeJS.Timeout | null = null;
  private pricingEngine: PricingEngineService;
  private clockService: SimulationClockService;

  constructor(private prisma: PrismaClient) {
    this.pricingEngine = new PricingEngineService(prisma);
    this.clockService = new SimulationClockService(prisma);
  }

  public async start(): Promise<void> {
    const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

    try {
      const url = new URL(redisUrl);
      const connection = {
        host: url.hostname,
        port: parseInt(url.port || "6379", 10),
        username: url.username ? decodeURIComponent(url.username) : undefined,
        password: url.password ? decodeURIComponent(url.password) : undefined,
        family: 0, // Support IPv4 & IPv6 (required for Railway *.railway.internal)
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
      };

      this.queue = new Queue("pricing-recalculation", { connection });
      this.queue.on("error", (err) => {
        console.warn("[Scheduler] Redis queue error:", err.message);
      });

      // Daily repeat job at midnight
      await this.queue.add(
        "nightly-pricing-eval",
        {},
        {
          repeat: {
            pattern: "0 0 * * *", // Every midnight
          },
        }
      );

      this.worker = new Worker(
        "pricing-recalculation",
        async (job) => {
          console.log(`[Scheduler] Processing pricing recalculation job: ${job.id}`);
          const effectiveDate = await this.clockService.getEffectiveDate();
          const summary = await this.pricingEngine.recalculateAllBatches(effectiveDate);
          console.log(
            `[Scheduler] Pricing evaluation complete: ${summary.batchesUpdated} batches updated, ${summary.batchesExpired} expired.`
          );
          return summary;
        },
        { connection }
      );

      this.worker.on("error", (err) => {
        console.warn("[Scheduler] Redis worker error:", err.message);
      });

      this.worker.on("failed", (job, err) => {
        console.error(`[Scheduler] Job ${job?.id} failed with error:`, err);
      });

      console.log("⚡ BullMQ dynamic pricing background scheduler active.");
    } catch (err) {
      console.warn("⚠️ Redis unavailable for BullMQ; falling back to in-process scheduler.", err);
      // Fallback: hourly in-memory check
      this.intervalTimer = setInterval(async () => {
        try {
          const effectiveDate = await this.clockService.getEffectiveDate();
          await this.pricingEngine.recalculateAllBatches(effectiveDate);
        } catch (error) {
          console.error("[Scheduler Fallback] Error running hourly recalculation:", error);
        }
      }, 60 * 60 * 1000);
    }
  }

  public async stop(): Promise<void> {
    if (this.worker) await this.worker.close();
    if (this.queue) await this.queue.close();
    if (this.intervalTimer) clearInterval(this.intervalTimer);
  }
}
