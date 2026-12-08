import { afterEach, describe, expect, it, vi } from "vitest";
import { computePayout } from "@/lib/services/payouts";

describe("computePayout", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("applies the default 15% fee, 18% GST on the fee and 10% TDS", () => {
    // `undefined` removes the variable for this test so the built-in defaults apply.
    vi.stubEnv("PLATFORM_FEE_PERCENT", undefined);
    vi.stubEnv("PLATFORM_FEE_GST_PERCENT", undefined);
    vi.stubEnv("TDS_RATE_PERCENT", undefined);

    const result = computePayout(10_000, {});
    expect(result.platformFee).toBe(1500);
    expect(result.platformFeeGst).toBe(270);
    expect(result.baseForTds).toBe(8230);
    expect(result.tds).toBe(823);
    expect(result.netToExpert).toBe(7407);
  });

  it("respects fee settings from the environment", () => {
    vi.stubEnv("PLATFORM_FEE_PERCENT", "10");
    vi.stubEnv("PLATFORM_FEE_GST_PERCENT", "0");
    vi.stubEnv("TDS_RATE_PERCENT", "0");

    const result = computePayout(2_000, {});
    expect(result).toEqual({ platformFee: 200, platformFeeGst: 0, baseForTds: 1800, tds: 0, netToExpert: 1800 });
  });

  it("prefers an explicit TDS rate over the environment", () => {
    vi.stubEnv("TDS_RATE_PERCENT", "10");
    const result = computePayout(1_000, { tdsRate: 0.2 });
    expect(result.tds).toBeCloseTo(result.baseForTds * 0.2, 2);
  });

  it("rounds every component to two decimals", () => {
    const result = computePayout(333.33, { tdsRate: 0.1 });
    for (const value of Object.values(result)) {
      expect(Math.round(value * 100) / 100).toBe(value);
    }
  });
});
