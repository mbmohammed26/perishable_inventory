import { PrismaClient, BatchStatus } from "@prisma/client";
import { IBatchRepository } from "../IBatchRepository";
import { BatchEntity } from "../../domain/entities/BatchEntity";

export class PrismaBatchRepository implements IBatchRepository {
  constructor(private prisma: PrismaClient) {}

  private toDomain(record: any): BatchEntity {
    return new BatchEntity(
      record.id,
      record.productId,
      record.batchCode,
      record.expiryDate,
      record.initialQuantity,
      record.currentQuantity,
      Number(record.currentPrice),
      Number(record.activeDiscount),
      record.status
    );
  }

  public async findById(id: string): Promise<BatchEntity | null> {
    const record = await this.prisma.batch.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  public async findByProductAndCode(productId: string, batchCode: string): Promise<BatchEntity | null> {
    const record = await this.prisma.batch.findUnique({
      where: {
        productId_batchCode: { productId, batchCode },
      },
    });
    return record ? this.toDomain(record) : null;
  }

  public async findActiveBatches(): Promise<BatchEntity[]> {
    const records = await this.prisma.batch.findMany({
      where: {
        status: { in: [BatchStatus.ACTIVE, BatchStatus.DISCOUNTED] },
        currentQuantity: { gt: 0 },
      },
      orderBy: { expiryDate: "asc" },
    });
    return records.map((r) => this.toDomain(r));
  }

  public async findBatchesByProductId(productId: string): Promise<BatchEntity[]> {
    const records = await this.prisma.batch.findMany({
      where: { productId },
      orderBy: { expiryDate: "asc" },
    });
    return records.map((r) => this.toDomain(r));
  }

  public async save(batch: BatchEntity): Promise<BatchEntity> {
    const record = await this.prisma.batch.upsert({
      where: { id: batch.id },
      update: {
        currentQuantity: batch.currentQuantity,
        currentPrice: batch.currentPrice,
        activeDiscount: batch.activeDiscount,
        status: batch.status,
      },
      create: {
        id: batch.id,
        productId: batch.productId,
        batchCode: batch.batchCode,
        expiryDate: batch.expiryDate,
        initialQuantity: batch.initialQuantity,
        currentQuantity: batch.currentQuantity,
        currentPrice: batch.currentPrice,
        activeDiscount: batch.activeDiscount,
        status: batch.status,
      },
    });
    return this.toDomain(record);
  }

  public async updatePricingAndStatus(
    id: string,
    currentPrice: number,
    activeDiscount: number,
    status: BatchStatus
  ): Promise<void> {
    await this.prisma.batch.update({
      where: { id },
      data: {
        currentPrice,
        activeDiscount,
        status,
      },
    });
  }

  public async updateQuantity(id: string, newQuantity: number, status: BatchStatus): Promise<void> {
    await this.prisma.batch.update({
      where: { id },
      data: {
        currentQuantity: newQuantity,
        status,
      },
    });
  }
}
