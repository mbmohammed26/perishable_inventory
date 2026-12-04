import { PrismaClient, BatchStatus, AuditAction, Prisma } from "@prisma/client";
import {
  ExpiredProductException,
  InsufficientStockException,
  ProductNotFoundException,
  BatchNotFoundException,
} from "../domain/exceptions/PerishableExceptions";
import { SimulationClockService } from "./SimulationClockService";

export interface ScanResult {
  productId: string;
  productName: string;
  sku: string;
  barcode: string;
  batchId: string;
  batchCode: string;
  expiryDate: string;
  daysRemaining: number;
  basePrice: number;
  currentPrice: number;
  activeDiscount: number;
  discountSavedPerUnit: number;
  tierLabel: string;
  availableStock: number;
}

export interface CheckoutRequestItem {
  batchId: string;
  quantity: number;
}

export interface CheckoutReceipt {
  transactionId: string;
  receiptNumber: string;
  timestamp: string;
  totalGross: number;
  totalDiscount: number;
  totalNet: number;
  items: Array<{
    productName: string;
    batchCode: string;
    quantity: number;
    unitPrice: number;
    discountPaid: number;
    lineTotal: number;
  }>;
}

export class CheckoutService {
  private clockService: SimulationClockService;

  constructor(private prisma: PrismaClient) {
    this.clockService = new SimulationClockService(prisma);
  }

  /**
   * Scans a product barcode, SKU, or batch code, with automatic FEFO allocation.
   */
  public async scanItem(code: string): Promise<ScanResult> {
    const effectiveDate = await this.clockService.getEffectiveDate();

    let targetBatch: any = null;
    let targetProduct: any = null;

    // 1. Try finding by batch code
    const batchByCode = await this.prisma.batch.findFirst({
      where: { batchCode: code },
      include: { product: { include: { category: true } } },
    });

    if (batchByCode) {
      targetBatch = batchByCode;
      targetProduct = batchByCode.product;
    } else {
      // 2. If not found by batch code, find by barcode or SKU
      const foundProduct = await this.prisma.product.findFirst({
        where: {
          OR: [{ barcode: code }, { sku: code }],
        },
        include: {
          category: true,
          batches: {
            where: {
              currentQuantity: { gt: 0 },
              status: { notIn: [BatchStatus.DISPOSED, BatchStatus.SOLD_OUT, BatchStatus.EXPIRED] },
              expiryDate: { gt: effectiveDate },
            },
            orderBy: { expiryDate: "asc" }, // FEFO ordering
          },
        },
      });

      if (!foundProduct) {
        throw new ProductNotFoundException(code);
      }

      targetProduct = foundProduct;
      targetBatch = foundProduct.batches[0] || null;

      if (!targetBatch) {
        throw new InsufficientStockException("ALL_BATCHES", 0, 1);
      }
    }

    if (!targetProduct || !targetBatch) {
      throw new ProductNotFoundException(code);
    }

    const expiryTime = new Date(targetBatch.expiryDate).getTime();
    const currentTime = effectiveDate.getTime();
    const daysRemaining = Math.floor((expiryTime - currentTime) / (1000 * 60 * 60 * 24));

    // CHECKOUT HARD LOCK: Reject expired batch immediately
    if (expiryTime <= currentTime || targetBatch.status === BatchStatus.EXPIRED) {
      await this.prisma.auditLog.create({
        data: {
          batchId: targetBatch.id,
          action: AuditAction.CHECKOUT_LOCK_TRIGGERED,
          message: `Scanner rejected expired batch ${targetBatch.batchCode} of ${targetProduct.name} (Expired on ${targetBatch.expiryDate.toISOString().slice(0, 10)})`,
          metadata: {
            codeScanned: code,
            effectiveDate: effectiveDate.toISOString(),
          },
        },
      });

      throw new ExpiredProductException(targetBatch.batchCode, targetProduct.name, targetBatch.expiryDate);
    }

    const basePrice = Number(targetProduct.basePrice);
    const currentPrice = Number(targetBatch.currentPrice);
    const activeDiscount = Number(targetBatch.activeDiscount);
    const discountSavedPerUnit = Number((basePrice - currentPrice).toFixed(2));

    let tierLabel = "Standard Full Price";
    if (activeDiscount >= 0.8) {
      tierLabel = "80% Fire-Sale Markdown";
    } else if (activeDiscount >= 0.5) {
      tierLabel = "50% Near-Expiry Markdown";
    } else if (activeDiscount >= 0.2) {
      tierLabel = "20% Fresh Incentive";
    }

    return {
      productId: targetProduct.id,
      productName: targetProduct.name,
      sku: targetProduct.sku,
      barcode: targetProduct.barcode,
      batchId: targetBatch.id,
      batchCode: targetBatch.batchCode,
      expiryDate: targetBatch.expiryDate.toISOString(),
      daysRemaining: Math.max(0, daysRemaining),
      basePrice,
      currentPrice,
      activeDiscount,
      discountSavedPerUnit,
      tierLabel,
      availableStock: targetBatch.currentQuantity,
    };
  }

  /**
   * Executes atomic checkout with row-level pessimistic locking and serializable isolation.
   */
  public async processCheckout(items: CheckoutRequestItem[]): Promise<CheckoutReceipt> {
    if (!items || items.length === 0) {
      throw new Error("Cart cannot be empty for checkout.");
    }

    const effectiveDate = await this.clockService.getEffectiveDate();

    return await this.prisma.$transaction(
      async (tx) => {
        let totalGross = 0;
        let totalDiscount = 0;
        let totalNet = 0;
        const lineItemsData: Array<{
          batchId: string;
          productName: string;
          batchCode: string;
          quantity: number;
          unitPrice: number;
          discountPaid: number;
          lineTotal: number;
        }> = [];

        for (const item of items) {
          if (item.quantity <= 0) {
            throw new Error(`Item quantity must be greater than zero.`);
          }

          // Pessimistic Row Lock: Prevents race conditions / double-spending
          const rawBatch = await tx.$queryRaw<Array<any>>`
            SELECT b.*, p."name" as "productName", p."basePrice" as "productBasePrice"
            FROM "Batch" b
            JOIN "Product" p ON p."id" = b."productId"
            WHERE b."id" = ${item.batchId}
            FOR UPDATE
          `;

          const batch = rawBatch[0];
          if (!batch) {
            throw new BatchNotFoundException(item.batchId);
          }

          // Expiry Check in transactional lock
          const expiryDate = new Date(batch.expiryDate);
          if (expiryDate.getTime() <= effectiveDate.getTime() || batch.status === BatchStatus.EXPIRED) {
            await tx.auditLog.create({
              data: {
                batchId: batch.id,
                action: AuditAction.CHECKOUT_LOCK_TRIGGERED,
                message: `Transaction aborted: Attempted purchase of expired batch ${batch.batchCode} (${batch.productName}).`,
                metadata: {
                  requestedQuantity: item.quantity,
                  effectiveDate: effectiveDate.toISOString(),
                },
              },
            });
            throw new ExpiredProductException(batch.batchCode, batch.productName, expiryDate);
          }

          // Stock Sufficiency Check
          if (batch.currentQuantity < item.quantity) {
            throw new InsufficientStockException(batch.batchCode, batch.currentQuantity, item.quantity);
          }

          const basePrice = Number(batch.productBasePrice);
          const unitPrice = Number(batch.currentPrice);
          const discountPerUnit = Number((basePrice - unitPrice).toFixed(2));
          const lineGross = Number((basePrice * item.quantity).toFixed(2));
          const lineDiscount = Number((discountPerUnit * item.quantity).toFixed(2));
          const lineNet = Number((unitPrice * item.quantity).toFixed(2));

          totalGross += lineGross;
          totalDiscount += lineDiscount;
          totalNet += lineNet;

          const updatedQuantity = batch.currentQuantity - item.quantity;
          const updatedStatus = updatedQuantity === 0 ? BatchStatus.SOLD_OUT : batch.status;

          // Decrement stock in database
          await tx.batch.update({
            where: { id: batch.id },
            data: {
              currentQuantity: updatedQuantity,
              status: updatedStatus,
            },
          });

          if (updatedQuantity === 0) {
            await tx.auditLog.create({
              data: {
                batchId: batch.id,
                action: AuditAction.STOCK_DEPLETED,
                message: `Batch ${batch.batchCode} of ${batch.productName} has been completely sold out.`,
              },
            });
          }

          lineItemsData.push({
            batchId: batch.id,
            productName: batch.productName,
            batchCode: batch.batchCode,
            quantity: item.quantity,
            unitPrice,
            discountPaid: lineDiscount,
            lineTotal: lineNet,
          });
        }

        // Generate receipt number: REC-YYYYMMDD-RANDOM
        const datePrefix = effectiveDate.toISOString().slice(0, 10).replace(/-/g, "");
        const randSuffix = Math.floor(1000 + Math.random() * 9000);
        const receiptNumber = `REC-${datePrefix}-${randSuffix}`;

        const transaction = await tx.transaction.create({
          data: {
            receiptNumber,
            totalGross,
            totalDiscount,
            totalNet,
            createdAt: effectiveDate,
            items: {
              create: lineItemsData.map((li) => ({
                batchId: li.batchId,
                quantity: li.quantity,
                unitPrice: li.unitPrice,
                discountPaid: li.discountPaid,
                lineTotal: li.lineTotal,
              })),
            },
          },
        });

        return {
          transactionId: transaction.id,
          receiptNumber: transaction.receiptNumber,
          timestamp: transaction.createdAt.toISOString(),
          totalGross: Number(transaction.totalGross),
          totalDiscount: Number(transaction.totalDiscount),
          totalNet: Number(transaction.totalNet),
          items: lineItemsData,
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 10000,
      }
    );
  }
}
