import { IMarkdownStrategy } from "./IMarkdownStrategy";
import { TieredStepMarkdownStrategy } from "./TieredStepMarkdownStrategy";
import { LinearDecayMarkdownStrategy } from "./LinearDecayMarkdownStrategy";
import { ZeroMarkdownStrategy } from "./ZeroMarkdownStrategy";

export class PricingStrategyFactory {
  private static tieredStrategy = new TieredStepMarkdownStrategy();
  private static linearStrategy = new LinearDecayMarkdownStrategy();
  private static zeroStrategy = new ZeroMarkdownStrategy();

  public static getStrategy(strategyType: string, isDiscountable: boolean = true): IMarkdownStrategy {
    if (!isDiscountable || strategyType === "NONE" || strategyType === "ZERO") {
      return this.zeroStrategy;
    }

    switch (strategyType) {
      case "LINEAR_DECAY":
        return this.linearStrategy;
      case "TIERED_STEP":
      default:
        return this.tieredStrategy;
    }
  }
}
