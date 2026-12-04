import { PrismaClient, BatchStatus, AuditAction } from "@prisma/client";
import { PricingStrategyFactory } from "../domain/strategies/PricingStrategyFactory";

export interface RecalculationSummary {
  effectiveDate: string;
  batchesEvaluated: number;
  batchesUpdated: number;
  batchesExpired: number;
  details: Array<{
    batchCode: string;
    productName: string;
    oldPrice: number;
    newPrice: number;
    discountPercent: number;
    status: BatchStatus;
    actionTaken: string;
  }>;
}

export class PricingEngineService {
  constructor(private prisma: PrismaClient) { }

  public async recalculateAllBatches(effectiveDate: Date): Promise<RecalculationSummary> {
    const batches = await this.prisma.batch.findMany({
      where: {
        status: { in: [BatchStatus.ACTIVE, BatchStatus.DISCOUNTED, BatchStatus.EXPIRED] },
        currentQuantity: { gt: 0 },
      },
      include: {
        product: {
          include: { category: true },
        },
      },
    });

    let batchesUpdated = 0;
    let batchesExpired = 0;
    const details: RecalculationSummary["details"] = [];

    for (const batch of batches) {
      const product = batch.product;
      const category = product.category;
      const basePrice = Number(product.basePrice);
      const currentPrice = Number(batch.currentPrice);

      const strategy = PricingStrategyFactory.getStrategy(
        category.strategyType,
        category.isDiscountable
      );

      const result = strategy.calculate(
        basePrice,
        batch.expiryDate,
        effectiveDate,
        category.isDiscountable
      );

      if (result.isExpired) {
        await this.prisma.batch.update({
          where: { id: batch.id },
          data: {
            currentPrice: 0.0,
            activeDiscount: 1.0,
            status: BatchStatus.EXPIRED,
          },
        });

        await this.prisma.auditLog.create({
          data: {
            batchId: batch.id,
            action: AuditAction.CHECKOUT_LOCK_TRIGGERED,
            message: `Batch ${batch.batchCode} (${product.name}) expired on ${batch.expiryDate.toISOString().slice(0, 10)}. Checkout systematically locked.`,
            metadata: {
              productSku: product.sku,
              effectiveDate: effectiveDate.toISOString(),
              unitsAffected: batch.currentQuantity,
            },
          },
        });

        batchesExpired++;
        batchesUpdated++;

        details.push({
          batchCode: batch.batchCode,
          productName: product.name,
          oldPrice: currentPrice,
          newPrice: 0.0,
          discountPercent: 100,
          status: BatchStatus.EXPIRED,
          actionTaken: "EXPIRED_LOCK_ENGAGED",
        });
      } else {
        const hasPriceChanged = Math.abs(currentPrice - result.discountedPrice) > 0.001;
        const targetStatus = result.discountRatio > 0 ? BatchStatus.DISCOUNTED : BatchStatus.ACTIVE;
        const hasStatusChanged = batch.status !== targetStatus;

        if (hasPriceChanged || hasStatusChanged) {
          await this.prisma.batch.update({
            where: { id: batch.id },
            data: {
              currentPrice: result.discountedPrice,
              activeDiscount: result.discountRatio,
              status: targetStatus,
            },
          });

          if (result.discountRatio > 0) {
            await this.prisma.auditLog.create({
              data: {
                batchId: batch.id,
                action: AuditAction.AUTO_MARKDOWN_APPLIED,
                message: `Dynamic markdown tier applied to ${batch.batchCode} (${product.name}): ${result.tierLabel}. New price: $${result.discountedPrice.toFixed(2)} (${Math.round(result.discountRatio * 100)}% off).`,
                metadata: {
                  productSku: product.sku,
                  basePrice,
                  discountedPrice: result.discountedPrice,
                  discountRatio: result.discountRatio,
                  effectiveDate: effectiveDate.toISOString(),
                },
              },
            });
          }

          batchesUpdated++;

          details.push({
            batchCode: batch.batchCode,
            productName: product.name,
            oldPrice: currentPrice,
            newPrice: result.discountedPrice,
            discountPercent: Math.round(result.discountRatio * 100),
            status: targetStatus,
            actionTaken: result.discountRatio > 0 ? "DYNAMIC_MARKDOWN_APPLIED" : "STATUS_SYNCHRONIZED",
          });
        }
      }
    }

    return {
      effectiveDate: effectiveDate.toISOString(),
      batchesEvaluated: batches.length,
      batchesUpdated,
      batchesExpired,
      details,
    };
  }
}
