export class ExpiredProductException extends Error {
  public readonly statusCode = 422;
  public readonly code = "EXPIRED_PRODUCT_LOCK";

  constructor(
    public readonly batchCode: string,
    public readonly productName: string,
    public readonly expiryDate: Date,
    message?: string
  ) {
    const formattedDate = expiryDate.toISOString().slice(0, 10);
    super(
      message ||
      `🛑 CANNOT SELL — EXPIRED ITEM: Batch ${batchCode} of "${productName}" expired on ${formattedDate}. Please remove this unit from the sales floor immediately.`
    );
    this.name = "ExpiredProductException";
    Object.setPrototypeOf(this, ExpiredProductException.prototype);
  }
}

export class InsufficientStockException extends Error {
  public readonly statusCode = 409;
  public readonly code = "INSUFFICIENT_STOCK";

  constructor(
    public readonly batchCode: string,
    public readonly available: number,
    public readonly requested: number
  ) {
    super(
      `Insufficient inventory for batch ${batchCode}. Available: ${available}, Requested: ${requested}.`
    );
    this.name = "InsufficientStockException";
    Object.setPrototypeOf(this, InsufficientStockException.prototype);
  }
}

export class ProductNotFoundException extends Error {
  public readonly statusCode = 404;
  public readonly code = "PRODUCT_NOT_FOUND";

  constructor(identifier: string) {
    super(`Product with identifier "${identifier}" was not found in the catalog.`);
    this.name = "ProductNotFoundException";
    Object.setPrototypeOf(this, ProductNotFoundException.prototype);
  }
}

export class BatchNotFoundException extends Error {
  public readonly statusCode = 404;
  public readonly code = "BATCH_NOT_FOUND";

  constructor(batchId: string) {
    super(`Batch with ID "${batchId}" was not found.`);
    this.name = "BatchNotFoundException";
    Object.setPrototypeOf(this, BatchNotFoundException.prototype);
  }
}

