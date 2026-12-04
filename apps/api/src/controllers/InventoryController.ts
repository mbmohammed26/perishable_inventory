import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { InventoryService } from "../services/InventoryService";
import { z } from "zod";

const prisma = new PrismaClient();
const inventoryService = new InventoryService(prisma);

const InwardSchema = z.object({
  productId: z.string().uuid("Invalid Product UUID"),
  batchCode: z.string().min(1, "Batch code is required"),
  expiryDate: z.string().datetime("Expiry date must be a valid ISO-8601 string"),
  quantity: z.number().int().min(1, "Quantity must be at least 1"),
});

const DisposeSchema = z.object({
  reason: z.string().optional(),
});

export class InventoryController {
  public static async getBatches(_req: Request, res: Response): Promise<void> {
    try {
      const batches = await inventoryService.getBatchesWithHealth();
      res.status(200).json({ success: true, data: batches });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  public static async getProducts(_req: Request, res: Response): Promise<void> {
    try {
      const products = await prisma.product.findMany({
        include: { category: true },
        orderBy: { name: "asc" },
      });
      res.status(200).json({ success: true, data: products });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  public static async inwardBatch(req: Request, res: Response): Promise<void> {
    try {
      const parsed = InwardSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, errors: parsed.error.format() });
        return;
      }

      const batch = await inventoryService.inwardBatch(parsed.data);
      res.status(201).json({
        success: true,
        message: `Batch ${batch.batchCode} added successfully.`,
        data: batch,
      });
    } catch (error: any) {
      const status = error.statusCode || 500;
      res.status(status).json({ success: false, error: error.message });
    }
  }

  public static async disposeBatch(req: Request, res: Response): Promise<void> {
    try {
      const batchId = req.params.id;
      const parsed = DisposeSchema.safeParse(req.body);
      const reason = parsed.success && parsed.data.reason ? parsed.data.reason : "Floor Spoilage Write-Off";

      await inventoryService.disposeBatch(batchId, reason);
      res.status(200).json({
        success: true,
        message: "Batch safely disposed and written off inventory.",
      });
    } catch (error: any) {
      const status = error.statusCode || 500;
      res.status(status).json({ success: false, error: error.message });
    }
  }

  public static async getSalvageReport(_req: Request, res: Response): Promise<void> {
    try {
      const report = await inventoryService.getSalvageReport();
      res.status(200).json({ success: true, data: report });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  public static async getAuditLogs(req: Request, res: Response): Promise<void> {
    try {
      const limit = parseInt(req.query.limit as string, 10) || 50;
      const logs = await prisma.auditLog.findMany({
        take: limit,
        orderBy: { timestamp: "desc" },
        include: {
          batch: {
            include: { product: true },
          },
        },
      });
      res.status(200).json({ success: true, data: logs });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
}
