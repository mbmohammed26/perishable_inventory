import { PrismaClient, BatchStatus, AuditAction } from "@prisma/client";
import { BatchNotFoundException, ProductNotFoundException } from "../domain/exceptions/PerishableExceptions";
import { SimulationClockService } from "./SimulationClockService";
import { PricingStrategyFactory } from "../domain/strategies/PricingStrategyFactory";

export type ExpiryHealth = "EXPIRED" | "CRITICAL" | "EXPIRING_SOON" | "ATTENTION" | "FRESH";

export interface BatchHealthRecord {
  id: string;
  batchCode: string;
  productId: string;
  productName: string;
  sku: string;
  barcode: string;
  categoryName: string;
  isDiscountable: boolean;
  expiryDate: string;
  daysRemaining: number;
  initialQuantity: number;
  currentQuantity: number;
  basePrice: number;
  currentPrice: number;
  activeDiscount: number;
  status: BatchStatus;
  health: ExpiryHealth;
  totalBatchValue: number;
}

export interface InwardBatchRequest {
  productId: string;
  batchCode: string;
  expiryDate: string;
  quantity: number;
}

export interface SalvageReport {
  totalGrossRevenue: number;
  totalSalvagedRevenue: number;
  totalNetRevenue: number;
  totalSpoilageLoss: number;
  salvageRatePercentage: number;
  totalUnitsSoldAtMarkdown: number;
  totalTransactionsCount: number;
  batchesExpiringWithin3DaysCount: number;
}

export class InventoryService {
  private clockService: SimulationClockService;

  constructor(private prisma: PrismaClient) {
    this.clockService = new SimulationClockService(prisma);
  }

  public async getBatchesWithHealth(): Promise<BatchHealthRecord[]> {
    const effectiveDate = await this.clockService.getEffectiveDate();

    const batches = await this.prisma.batch.findMany({
      include: {
        product: {
          include: { category: true },
        },
      },
      orderBy: { expiryDate: "asc" },
    });

    const currentTime = effectiveDate.getTime();

    return batches.map((batch) => {
      const expiryTime = new Date(batch.expiryDate).getTime();
      const msDiff = expiryTime - currentTime;
      const daysRemaining = Math.floor(msDiff / (1000 * 60 * 60 * 24));

      let health: ExpiryHealth = "FRESH";
      if (daysRemaining <= 0 || batch.status === BatchStatus.EXPIRED) {
        health = "EXPIRED";
      } else if (daysRemaining <= 1) {
        health = "CRITICAL";
      } else if (daysRemaining <= 3) {
        health = "EXPIRING_SOON";
      } else if (daysRemaining <= 7) {
        health = "ATTENTION";
      }

      const basePrice = Number(batch.product.basePrice);
      const currentPrice = Number(batch.currentPrice);
      const totalBatchValue = Number((currentPrice * batch.currentQuantity).toFixed(2));

      return {
        id: batch.id,
        batchCode: batch.batchCode,
        productId: batch.product.id,
        productName: batch.product.name,
        sku: batch.product.sku,
        barcode: batch.product.barcode,
        categoryName: batch.product.category.name,
        isDiscountable: batch.product.category.isDiscountable,
        expiryDate: batch.expiryDate.toISOString(),
        daysRemaining,
        initialQuantity: batch.initialQuantity,
        currentQuantity: batch.currentQuantity,
        basePrice,
        currentPrice,
        activeDiscount: Number(batch.activeDiscount),
        status: batch.status,
        health,
        totalBatchValue,
      };
    });
  }

  public async inwardBatch(data: InwardBatchRequest): Promise<BatchHealthRecord> {
    const product = await this.prisma.product.findUnique({
      where: { id: data.productId },
      include: { category: true },
    });

    if (!product) {
      throw new ProductNotFoundException(data.productId);
    }

    const effectiveDate = await this.clockService.getEffectiveDate();
    const expiryDate = new Date(data.expiryDate);

    // Initial pricing evaluation
    const strategy = PricingStrategyFactory.getStrategy(
      product.category.strategyType,
      product.category.isDiscountable
    );

    const priceResult = strategy.calculate(
      Number(product.basePrice),
      expiryDate,
      effectiveDate,
      product.category.isDiscountable
    );

    const initialStatus = priceResult.isExpired
      ? BatchStatus.EXPIRED
      : priceResult.discountRatio > 0
        ? BatchStatus.DISCOUNTED
        : BatchStatus.ACTIVE;

    const batch = await this.prisma.batch.create({
      data: {
        productId: product.id,
        batchCode: data.batchCode,
        expiryDate,
        initialQuantity: data.quantity,
        currentQuantity: data.quantity,
        currentPrice: priceResult.discountedPrice,
        activeDiscount: priceResult.discountRatio,
        status: initialStatus,
      },
      include: {
        product: { include: { category: true } },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        batchId: batch.id,
        action: AuditAction.BATCH_CREATED,
        message: `New inventory intake: Batch ${batch.batchCode} of ${product.name} (Qty: ${data.quantity}, Expiry: ${data.expiryDate.slice(0, 10)})`,
        metadata: {
          initialPrice: priceResult.discountedPrice,
          initialDiscount: priceResult.discountRatio,
        },
      },
    });

    const msDiff = expiryDate.getTime() - effectiveDate.getTime();
    const daysRemaining = Math.floor(msDiff / (1000 * 60 * 60 * 24));

    return {
      id: batch.id,
      batchCode: batch.batchCode,
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      barcode: product.barcode,
      categoryName: product.category.name,
      isDiscountable: product.category.isDiscountable,
      expiryDate: batch.expiryDate.toISOString(),
      daysRemaining,
      initialQuantity: batch.initialQuantity,
      currentQuantity: batch.currentQuantity,
      basePrice: Number(product.basePrice),
      currentPrice: Number(batch.currentPrice),
      activeDiscount: Number(batch.activeDiscount),
      status: batch.status,
      health: daysRemaining <= 0 ? "EXPIRED" : daysRemaining <= 3 ? "EXPIRING_SOON" : "FRESH",
      totalBatchValue: Number((Number(batch.currentPrice) * batch.currentQuantity).toFixed(2)),
    };
  }

  public async disposeBatch(batchId: string, reason: string = "Spoilage / Expiry Disposal"): Promise<void> {
    const batch = await this.prisma.batch.findUnique({
      where: { id: batchId },
      include: { product: true },
    });

    if (!batch) {
      throw new BatchNotFoundException(batchId);
    }

    const lostUnits = batch.currentQuantity;
    const basePrice = Number(batch.product.basePrice);
    const lostValue = Number((lostUnits * basePrice).toFixed(2));

    await this.prisma.batch.update({
      where: { id: batchId },
      data: {
        currentQuantity: 0,
        status: BatchStatus.DISPOSED,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        batchId: batch.id,
        action: AuditAction.STOCK_DISPOSED,
        message: `Batch ${batch.batchCode} (${batch.product.name}) safely disposed: ${lostUnits} units removed. Reason: ${reason}. Lost value: $${lostValue}.`,
        metadata: { lostUnits, lostValue, reason },
      },
    });
  }

  public async getSalvageReport(): Promise<SalvageReport> {
    const effectiveDate = await this.clockService.getEffectiveDate();

    // 1. Transaction aggregations
    const txAgg = await this.prisma.transaction.aggregate({
      _sum: {
        totalGross: true,
        totalDiscount: true,
        totalNet: true,
      },
      _count: {
        id: true,
      },
    });

    // 2. Units sold at markdown
    const discountedItemsAgg = await this.prisma.transactionItem.aggregate({
      _sum: {
        quantity: true,
      },
      where: {
        discountPaid: { gt: 0 },
      },
    });

    // 3. Spoilage losses from expired or disposed batches
    const expiredBatches = await this.prisma.batch.findMany({
      where: {
        status: { in: [BatchStatus.EXPIRED, BatchStatus.DISPOSED] },
      },
      include: { product: true },
    });

    const totalSpoilageLoss = expiredBatches.reduce((acc, b) => {
      return acc + b.currentQuantity * Number(b.product.basePrice);
    }, 0);

    const totalGross = Number(txAgg._sum.totalGross || 0);
    const totalSalvagedRevenue = Number(txAgg._sum.totalDiscount || 0);
    const totalNet = Number(txAgg._sum.totalNet || 0);

    // Salvage Rate: How much discount revenue was realized vs lost to complete spoilage
    const potentialWaste = totalSalvagedRevenue + totalSpoilageLoss;
    const salvageRatePercentage =
      potentialWaste > 0 ? Number(((totalSalvagedRevenue / potentialWaste) * 100).toFixed(1)) : 100.0;

    // 4. Batches expiring soon
    const upcomingThreshold = new Date(effectiveDate.getTime() + 3 * 24 * 60 * 60 * 1000);
    const expiringSoonCount = await this.prisma.batch.count({
      where: {
        expiryDate: { lte: upcomingThreshold, gt: effectiveDate },
        status: { in: [BatchStatus.ACTIVE, BatchStatus.DISCOUNTED] },
        currentQuantity: { gt: 0 },
      },
    });

    return {
      totalGrossRevenue: totalGross,
      totalSalvagedRevenue,
      totalNetRevenue: totalNet,
      totalSpoilageLoss: Number(totalSpoilageLoss.toFixed(2)),
      salvageRatePercentage,
      totalUnitsSoldAtMarkdown: Number(discountedItemsAgg._sum.quantity || 0),
      totalTransactionsCount: txAgg._count.id,
      batchesExpiringWithin3DaysCount: expiringSoonCount,
    };
  }
}

