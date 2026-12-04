import { IMarkdownStrategy, MarkdownCalculationResult } from "./IMarkdownStrategy";

export interface MarkdownTier {
  daysThreshold: number; // Days remaining to trigger tier
  discountRatio: number; // e.g., 0.50 for 50%
  label: string;
}

export class TieredStepMarkdownStrategy implements IMarkdownStrategy {
  private tiers: MarkdownTier[];

  constructor(
    customTiers: MarkdownTier[] = [
      { daysThreshold: 0, discountRatio: 0.8, label: "Day of Expiry Fire-Sale" },
      { daysThreshold: 1, discountRatio: 0.8, label: "1-Day Critical Markdown" },
      { daysThreshold: 3, discountRatio: 0.5, label: "3-Day Near-Expiry Markdown" },
      { daysThreshold: 7, discountRatio: 0.2, label: "7-Day Freshness Markdown" },
    ]
  ) {
    // Sort ascending by daysThreshold so we evaluate tightest deadline first
    this.tiers = [...customTiers].sort((a, b) => a.daysThreshold - b.daysThreshold);
  }

  public calculate(
    basePrice: number,
    expiryDate: Date,
    currentDate: Date,
    isDiscountable: boolean = true
  ): MarkdownCalculationResult {
    const msDiff = expiryDate.getTime() - currentDate.getTime();
    const daysRemaining = Math.floor(msDiff / (1000 * 60 * 60 * 24));

    // Expiry check (exact timestamp or negative days)
    if (daysRemaining < 0 || expiryDate.getTime() <= currentDate.getTime()) {
      return {
        discountRatio: 1.0,
        discountedPrice: 0.0,
        tierLabel: "EXPIRED (Cannot Sell)",
        isExpired: true,
      };
    }

    // Regulatory or category-level exemption check
    if (!isDiscountable) {
      return {
        discountRatio: 0.0,
        discountedPrice: basePrice,
        tierLabel: "Exempt from Dynamic Markdowns (Full Price)",
        isExpired: false,
      };
    }

    // Evaluate tiers in ascending order of daysThreshold
    for (const tier of this.tiers) {
      if (daysRemaining <= tier.daysThreshold) {
        const discounted = Number((basePrice * (1 - tier.discountRatio)).toFixed(2));
        return {
          discountRatio: tier.discountRatio,
          discountedPrice: discounted,
          tierLabel: tier.label,
          isExpired: false,
        };
      }
    }

    return {
      discountRatio: 0.0,
      discountedPrice: basePrice,
      tierLabel: "Standard Full Price",
      isExpired: false,
    };
  }
}
