import { describe, it, expect } from "vitest";
import { TieredStepMarkdownStrategy } from "../domain/strategies/TieredStepMarkdownStrategy";
import { LinearDecayMarkdownStrategy } from "../domain/strategies/LinearDecayMarkdownStrategy";
import { ZeroMarkdownStrategy } from "../domain/strategies/ZeroMarkdownStrategy";
import { PricingStrategyFactory } from "../domain/strategies/PricingStrategyFactory";

describe("TieredStepMarkdownStrategy", () => {
  const strategy = new TieredStepMarkdownStrategy();
  const basePrice = 10.0;
  const now = new Date("2026-11-26T12:00:00.000Z");

  it("returns regular full price when expiry is more than 7 days away", () => {
    const expiry = new Date("2026-12-10T12:00:00.000Z"); // 14 days away
    const result = strategy.calculate(basePrice, expiry, now);

    expect(result.isExpired).toBe(false);
    expect(result.discountRatio).toBe(0.0);
    expect(result.discountedPrice).toBe(10.0);
    expect(result.tierLabel).toBe("Standard Full Price");
  });

  it("applies 20% markdown when expiry is between 4 and 7 days away", () => {
    const expiry = new Date("2026-12-01T12:00:00.000Z"); // 5 days away
    const result = strategy.calculate(basePrice, expiry, now);

    expect(result.isExpired).toBe(false);
    expect(result.discountRatio).toBe(0.2);
    expect(result.discountedPrice).toBe(8.0);
    expect(result.tierLabel).toBe("7-Day Freshness Markdown");
  });

  it("applies 50% markdown when expiry is 3 days away", () => {
    const expiry = new Date("2026-11-29T12:00:00.000Z"); // 3 days away
    const result = strategy.calculate(basePrice, expiry, now);

    expect(result.isExpired).toBe(false);
    expect(result.discountRatio).toBe(0.5);
    expect(result.discountedPrice).toBe(5.0);
    expect(result.tierLabel).toBe("3-Day Near-Expiry Markdown");
  });

  it("applies 80% fire-sale markdown when expiry is 1 day away", () => {
    const expiry = new Date("2026-11-27T12:00:00.000Z"); // 1 day away
    const result = strategy.calculate(basePrice, expiry, now);

    expect(result.isExpired).toBe(false);
    expect(result.discountRatio).toBe(0.8);
    expect(result.discountedPrice).toBe(2.0);
    expect(result.tierLabel).toBe("1-Day Critical Markdown");
  });

  it("applies 80% fire-sale markdown on the day of expiry", () => {
    const expiry = new Date("2026-11-26T23:59:59.000Z"); // Today!
    const result = strategy.calculate(basePrice, expiry, now);

    expect(result.isExpired).toBe(false);
    expect(result.discountRatio).toBe(0.8);
    expect(result.discountedPrice).toBe(2.0);
  });

  it("locks and marks item as EXPIRED when expiry date has passed", () => {
    const pastExpiry = new Date("2026-11-25T12:00:00.000Z"); // Yesterday
    const result = strategy.calculate(basePrice, pastExpiry, now);

    expect(result.isExpired).toBe(true);
    expect(result.discountRatio).toBe(1.0);
    expect(result.discountedPrice).toBe(0.0);
    expect(result.tierLabel).toMatch(/EXPIRED/);
  });

  it("strictly maintains full price if isDiscountable is false (regulatory protection)", () => {
    const nearExpiry = new Date("2026-11-27T12:00:00.000Z"); // 1 day away
    const result = strategy.calculate(basePrice, nearExpiry, now, false);

    expect(result.isExpired).toBe(false);
    expect(result.discountRatio).toBe(0.0);
    expect(result.discountedPrice).toBe(10.0);
    expect(result.tierLabel).toMatch(/Exempt from Dynamic Markdowns/);
  });
});

describe("LinearDecayMarkdownStrategy", () => {
  const strategy = new LinearDecayMarkdownStrategy(10, 0.8); // 10 days shelf life, 80% max discount
  const basePrice = 20.0;
  const now = new Date("2026-11-26T12:00:00.000Z");

  it("decays smoothly over the shelf life", () => {
    const expiry = new Date("2026-12-01T12:00:00.000Z"); // 5 days remaining (half shelf life)
    const result = strategy.calculate(basePrice, expiry, now);

    expect(result.isExpired).toBe(false);
    // elapsed ratio = (10 - 5) / 10 = 0.5; discount = 0.5 * 0.8 = 0.4 (40%)
    expect(result.discountRatio).toBe(0.4);
    expect(result.discountedPrice).toBe(12.0);
  });
});

describe("PricingStrategyFactory", () => {
  it("resolves ZeroMarkdownStrategy for non-discountable items", () => {
    const strategy = PricingStrategyFactory.getStrategy("TIERED_STEP", false);
    expect(strategy).toBeInstanceOf(ZeroMarkdownStrategy);
  });

  it("resolves TieredStepMarkdownStrategy by default", () => {
    const strategy = PricingStrategyFactory.getStrategy("TIERED_STEP", true);
    expect(strategy).toBeInstanceOf(TieredStepMarkdownStrategy);
  });

  it("resolves LinearDecayMarkdownStrategy when specified", () => {
    const strategy = PricingStrategyFactory.getStrategy("LINEAR_DECAY", true);
    expect(strategy).toBeInstanceOf(LinearDecayMarkdownStrategy);
  });
});
