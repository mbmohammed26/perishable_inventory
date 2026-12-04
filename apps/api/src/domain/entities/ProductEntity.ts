import { BatchEntity } from "./BatchEntity";
import { CategoryEntity } from "./CategoryEntity";

export class ProductEntity {
  constructor(
    public readonly id: string,
    public readonly sku: string,
    public readonly barcode: string,
    public readonly name: string,
    public readonly description: string | null,
    public readonly basePrice: number,
    public readonly categoryId: string,
    public readonly category?: CategoryEntity,
    private _batches: BatchEntity[] = []
  ) {}

  public get batches(): ReadonlyArray<BatchEntity> {
    return this._batches;
  }

  public addBatch(batch: BatchEntity): void {
    this._batches.push(batch);
  }

  /**
   * Sorts available batches according to FEFO (First-Expired, First-Out)
   */
  public getFEFOBatches(): BatchEntity[] {
    return [...this._batches]
      .filter((b) => b.currentQuantity > 0 && b.status !== "EXPIRED" && b.status !== "DISPOSED")
      .sort((a, b) => a.expiryDate.getTime() - b.expiryDate.getTime());
  }

  /**
   * Returns total available stock across active and non-expired batches.
   */
  public getTotalSalableQuantity(): number {
    return this.getFEFOBatches().reduce((acc, batch) => acc + batch.currentQuantity, 0);
  }
}
