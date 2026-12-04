import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { CheckoutService } from "../services/CheckoutService";
import { z } from "zod";

const prisma = new PrismaClient();
const checkoutService = new CheckoutService(prisma);

const ScanSchema = z.object({
  code: z.string().min(1, "Barcode or batch code is required"),
});

const CheckoutSchema = z.object({
  items: z
    .array(
      z.object({
        batchId: z.string().uuid("Invalid Batch UUID"),
        quantity: z.number().int().min(1, "Quantity must be at least 1"),
      })
    )
    .min(1, "Cart cannot be empty"),
});

export class CheckoutController {
  public static async scan(req: Request, res: Response): Promise<void> {
    try {
      const parsed = ScanSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, errors: parsed.error.format() });
        return;
      }

      const scanResult = await checkoutService.scanItem(parsed.data.code);
      res.status(200).json({ success: true, data: scanResult });
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      res.status(statusCode).json({
        success: false,
        code: error.code || "SCAN_ERROR",
        message: error.message,
        details: {
          batchCode: error.batchCode,
          productName: error.productName,
          expiryDate: error.expiryDate,
        },
      });
    }
  }

  public static async checkout(req: Request, res: Response): Promise<void> {
    try {
      const parsed = CheckoutSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, errors: parsed.error.format() });
        return;
      }

      const receipt = await checkoutService.processCheckout(parsed.data.items);
      res.status(201).json({
        success: true,
        message: "Transaction completed successfully.",
        data: receipt,
      });
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      res.status(statusCode).json({
        success: false,
        code: error.code || "CHECKOUT_ERROR",
        message: error.message,
        details: {
          batchCode: error.batchCode,
          productName: error.productName,
          expiryDate: error.expiryDate,
        },
      });
    }
  }
}
