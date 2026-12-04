import { PrismaClient } from "@prisma/client";
import { IProductRepository } from "../IProductRepository";
import { ProductEntity } from "../../domain/entities/ProductEntity";
import { BatchEntity } from "../../domain/entities/BatchEntity";
import { CategoryEntity } from "../../domain/entities/CategoryEntity";

export class PrismaProductRepository implements IProductRepository {
  constructor(private prisma: PrismaClient) {}

  private toDomain(record: any): ProductEntity {
    const category = record.category
      ? new CategoryEntity(
          record.category.id,
          record.category.name,
          record.category.strategyType,
          record.category.isDiscountable
        )
      : undefined;

    const batches = (record.batches || []).map(
      (b: any) =>
        new BatchEntity(
          b.id,
          b.productId,
          b.batchCode,
          b.expiryDate,
          b.initialQuantity,
          b.currentQuantity,
          Number(b.currentPrice),
          Number(b.activeDiscount),
          b.status
        )
    );

    return new ProductEntity(
      record.id,
      record.sku,
      record.barcode,
      record.name,
      record.description,
      Number(record.basePrice),
      record.categoryId,
      category,
      batches
    );
  }

  public async findById(id: string): Promise<ProductEntity | null> {
    const record = await this.prisma.product.findUnique({
      where: { id },
      include: { category: true, batches: true },
    });
    return record ? this.toDomain(record) : null;
  }

  public async findByBarcode(barcode: string): Promise<ProductEntity | null> {
    const record = await this.prisma.product.findUnique({
      where: { barcode },
      include: { category: true, batches: true },
    });
    return record ? this.toDomain(record) : null;
  }

  public async findBySku(sku: string): Promise<ProductEntity | null> {
    const record = await this.prisma.product.findUnique({
      where: { sku },
      include: { category: true, batches: true },
    });
    return record ? this.toDomain(record) : null;
  }

  public async findAllWithBatches(): Promise<ProductEntity[]> {
    const records = await this.prisma.product.findMany({
      include: {
        category: true,
        batches: {
          orderBy: { expiryDate: "asc" },
        },
      },
      orderBy: { name: "asc" },
    });
    return records.map((r) => this.toDomain(r));
  }

  public async save(product: ProductEntity): Promise<ProductEntity> {
    const record = await this.prisma.product.upsert({
      where: { id: product.id },
      update: {
        name: product.name,
        description: product.description,
        basePrice: product.basePrice,
        categoryId: product.categoryId,
      },
      create: {
        id: product.id,
        sku: product.sku,
        barcode: product.barcode,
        name: product.name,
        description: product.description,
        basePrice: product.basePrice,
        categoryId: product.categoryId,
      },
      include: { category: true, batches: true },
    });
    return this.toDomain(record);
  }
}
