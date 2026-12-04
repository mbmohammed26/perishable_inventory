import { BatchEntity } from "../domain/entities/BatchEntity";
import { BatchStatus } from "@prisma/client";

export interface IBatchRepository {
  findById(id: string): Promise<BatchEntity | null>;
  findByProductAndCode(productId: string, batchCode: string): Promise<BatchEntity | null>;
  findActiveBatches(): Promise<BatchEntity[]>;
  findBatchesByProductId(productId: string): Promise<BatchEntity[]>;
  save(batch: BatchEntity): Promise<BatchEntity>;
  updatePricingAndStatus(
    id: string,
    currentPrice: number,
    activeDiscount: number,
    status: BatchStatus
  ): Promise<void>;
  updateQuantity(id: string, newQuantity: number, status: BatchStatus): Promise<void>;
}
