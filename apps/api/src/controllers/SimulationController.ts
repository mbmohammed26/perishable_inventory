import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { SimulationClockService } from "../services/SimulationClockService";
import { z } from "zod";

const prisma = new PrismaClient();
const clockService = new SimulationClockService(prisma);

const AdvanceSchema = z.object({
  days: z.number().int().min(1).max(365),
});

const SetDateSchema = z.object({
  date: z.string().datetime(),
});

export class SimulationController {
  public static async getClock(_req: Request, res: Response): Promise<void> {
    try {
      const status = await clockService.getStatus();
      res.status(200).json({ success: true, data: status });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  public static async advanceClock(req: Request, res: Response): Promise<void> {
    try {
      const parsed = AdvanceSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, errors: parsed.error.format() });
        return;
      }

      const result = await clockService.advanceDays(parsed.data.days);
      res.status(200).json({
        success: true,
        message: `Advanced virtual clock by ${parsed.data.days} day(s).`,
        data: result,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  public static async setDate(req: Request, res: Response): Promise<void> {
    try {
      const parsed = SetDateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, errors: parsed.error.format() });
        return;
      }

      const target = new Date(parsed.data.date);
      const result = await clockService.setDate(target);
      res.status(200).json({
        success: true,
        message: `Set virtual clock to ${parsed.data.date}.`,
        data: result,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  public static async resetClock(_req: Request, res: Response): Promise<void> {
    try {
      const result = await clockService.resetToRealTime();
      res.status(200).json({
        success: true,
        message: "Reset virtual clock to real calendar time.",
        data: result,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
}
