import { IMarkdownStrategy, MarkdownCalculationResult } from "./IMarkdownStrategy";

export class LinearDecayMarkdownStrategy implements IMarkdownStrategy {
  constructor(
    private totalShelfLifeDays: number = 14,
    private maxDiscountRatio: number = 0.8
  ) {}

  public calculate(
    basePrice: number,
    expiryDate: Date,
    currentDate: Date,
    isDiscountable: boolean = true
  ): MarkdownCalculationResult {
    const msDiff = expiryDate.getTime() - currentDate.getTime();
    const daysRemaining = Math.max(0, Math.floor(msDiff / (1000 * 60 * 60 * 24)));

    if (expiryDate.getTime() <= currentDate.getTime()) {
      return {
        discountRatio: 1.0,
        discountedPrice: 0.0,
        tierLabel: "EXPIRED (Cannot Sell)",
        isExpired: true,
      };
    }

    if (!isDiscountable) {
      return {
        discountRatio: 0.0,
        discountedPrice: basePrice,
        tierLabel: "Exempt from Dynamic Markdowns",
        isExpired: false,
      };
    }

    // Ratio of decay: when daysRemaining = totalShelfLifeDays -> 0 discount; when daysRemaining = 0 -> maxDiscountRatio
    const elapsedRatio = Math.min(1.0, Math.max(0.0, (this.totalShelfLifeDays - daysRemaining) / this.totalShelfLifeDays));
    const calculatedDiscount = Number((elapsedRatio * this.maxDiscountRatio).toFixed(2));
    const discounted = Number((basePrice * (1 - calculatedDiscount)).toFixed(2));

    return {
      discountRatio: calculatedDiscount,
      discountedPrice: discounted,
      tierLabel: `Linear Decay (${Math.round(calculatedDiscount * 100)}% off)`,
      isExpired: false,
    };
  }
}
