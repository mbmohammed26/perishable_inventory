export interface MarkdownCalculationResult {
  discountRatio: number;      // e.g. 0.20 for 20% off
  discountedPrice: number;    // Rounded to 2 decimal places
  tierLabel: string;          // Human-readable rationale, e.g. "7-Day Freshness Markdown"
  isExpired: boolean;         // True if item has crossed expiry threshold
}

export interface IMarkdownStrategy {
  calculate(
    basePrice: number,
    expiryDate: Date,
    currentDate: Date,
    isDiscountable?: boolean
  ): MarkdownCalculationResult;
}
