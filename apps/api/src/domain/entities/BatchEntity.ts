import { BatchStatus } from "@prisma/client";

export class BatchEntity {
  constructor(
    public readonly id: string,
    public readonly productId: string,
    public readonly batchCode: string,
    public readonly expiryDate: Date,
    public readonly initialQuantity: number,
    private _currentQuantity: number,
    private _currentPrice: number,
    private _activeDiscount: number,
    private _status: BatchStatus
  ) {}

  public get currentQuantity(): number {
    return this._currentQuantity;
  }

  public get currentPrice(): number {
    return this._currentPrice;
  }

  public get activeDiscount(): number {
    return this._activeDiscount;
  }

  public get status(): BatchStatus {
    return this._status;
  }

  /**
   * Calculates calendar days remaining until expiry relative to reference date.
   */
  public daysUntilExpiry(currentDate: Date): number {
    const msDiff = this.expiryDate.getTime() - currentDate.getTime();
    return Math.floor(msDiff / (1000 * 60 * 60 * 24));
  }

  /**
   * Evaluates if the batch is expired relative to reference date.
   */
  public isExpired(currentDate: Date): boolean {
    return this.expiryDate.getTime() <= currentDate.getTime();
  }

  /**
   * Applies an automated dynamic markdown.
   */
  public applyMarkdown(discountRatio: number, newPrice: number): void {
    if (this.isExpired(new Date())) {
      throw new Error(`Cannot apply markdown to expired batch ${this.batchCode}`);
    }
    this._activeDiscount = Number(discountRatio.toFixed(2));
    this._currentPrice = Number(newPrice.toFixed(2));
    this._status = BatchStatus.DISCOUNTED;
  }

  /**
   * Transition batch state to EXPIRED.
   */
  public markExpired(): void {
    this._status = BatchStatus.EXPIRED;
    this._currentPrice = 0.0;
  }

  /**
   * Safely decrements stock during POS transaction.
   */
  public deductStock(quantity: number): void {
    if (quantity <= 0) {
      throw new Error("Deduction quantity must be greater than zero");
    }
    if (quantity > this._currentQuantity) {
      throw new Error(
        `Insufficient stock for batch ${this.batchCode}. Available: ${this._currentQuantity}, Requested: ${quantity}`
      );
    }
    this._currentQuantity -= quantity;
    if (this._currentQuantity === 0) {
      this._status = BatchStatus.SOLD_OUT;
    }
  }

  /**
   * Marks remaining stock as disposed.
   */
  public markDisposed(): void {
    this._status = BatchStatus.DISPOSED;
    this._currentQuantity = 0;
  }
}
