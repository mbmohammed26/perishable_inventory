import { IMarkdownStrategy, MarkdownCalculationResult } from "./IMarkdownStrategy";

export class ZeroMarkdownStrategy implements IMarkdownStrategy {
  public calculate(
    basePrice: number,
    expiryDate: Date,
    currentDate: Date
  ): MarkdownCalculationResult {
    if (expiryDate.getTime() <= currentDate.getTime()) {
      return {
        discountRatio: 1.0,
        discountedPrice: 0.0,
        tierLabel: "EXPIRED (Cannot Sell)",
        isExpired: true,
      };
    }

    return {
      discountRatio: 0.0,
      discountedPrice: basePrice,
      tierLabel: "Protected Category (Zero Markdown Allowed)",
      isExpired: false,
    };
  }
}
