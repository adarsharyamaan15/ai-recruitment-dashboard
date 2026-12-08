import { describe, expect, it } from "vitest";
import { matchPercentForDisplay } from "@/lib/match-display-percent";
import { stripPricingFromMatchReasons } from "@/lib/match-reasons-sanitize";
import {
  convertUsdHourlyToInrDisplay,
  hourlyRatesLikelyUsd,
  providerRateToInrForCompare,
} from "@/lib/rate-inr-normalize";

describe("matchPercentForDisplay", () => {
  it("maps scores into the 90-99 display band and clamps out-of-range input", () => {
    expect(matchPercentForDisplay(0)).toBe(90);
    expect(matchPercentForDisplay(1)).toBe(99);
    expect(matchPercentForDisplay(-5)).toBe(90);
    expect(matchPercentForDisplay(42)).toBe(99);
  });

  it("is monotonic", () => {
    let previous = 0;
    for (let s = 0; s <= 1; s += 0.05) {
      const value = matchPercentForDisplay(s);
      expect(value).toBeGreaterThanOrEqual(previous);
      previous = value;
    }
  });
});

describe("stripPricingFromMatchReasons", () => {
  it("removes bullets that mention prices or rates", () => {
    const reasons = ["Built three B2B data platforms", "Charges $120/hr", "Rate around ₹9000 per hour"];
    expect(stripPricingFromMatchReasons(reasons)).toEqual(["Built three B2B data platforms"]);
  });

  it("falls back to a neutral reason when everything is filtered", () => {
    expect(stripPricingFromMatchReasons(["Hourly rate fits budget band"])).toHaveLength(1);
  });
});

describe("hourly rate normalisation", () => {
  it("treats typical USD-looking ranges as USD", () => {
    expect(hourlyRatesLikelyUsd(40, 120)).toBe(true);
    expect(hourlyRatesLikelyUsd(1500, 4000)).toBe(false);
    expect(hourlyRatesLikelyUsd(0, 0)).toBe(false);
  });

  it("converts USD rates to INR for comparison and leaves INR untouched", () => {
    expect(convertUsdHourlyToInrDisplay(10, 20)).toEqual({ min: 830, max: 1660 });
    expect(providerRateToInrForCompare(50, 100)).toEqual({ min: 4150, max: 8300 });
    expect(providerRateToInrForCompare(2000, 5000)).toEqual({ min: 2000, max: 5000 });
  });
});
