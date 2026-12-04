import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { PricingEngineService } from "../services/PricingEngineService";
import { SimulationClockService } from "../services/SimulationClockService";

const prisma = new PrismaClient();
const pricingEngine = new PricingEngineService(prisma);
const clockService = new SimulationClockService(prisma);

export class PricingController {
  public static async recalculate(_req: Request, res: Response): Promise<void> {
    try {
      const effectiveDate = await clockService.getEffectiveDate();
      const summary = await pricingEngine.recalculateAllBatches(effectiveDate);
      res.status(200).json({
        success: true,
        message: "Dynamic pricing evaluation completed successfully.",
        data: summary,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
}
