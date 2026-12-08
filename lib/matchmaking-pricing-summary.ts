import type { MatchmakingMatchApi, PricingSummary } from "@/types/ai-matchmaking";
import {
  convertUsdHourlyToInrDisplay,
  hourlyRatesLikelyUsd,
} from "@/lib/rate-inr-normalize";

const DISCLAIMER =
  "Amounts shown in INR (₹). Small profile numbers are treated as USD/hr and converted for display. Final quotes depend on scope.";

function toDisplayInrPair(min: number, max: number): { min: number; max: number } {
  if (hourlyRatesLikelyUsd(min, max)) {
    return convertUsdHourlyToInrDisplay(min, max);
  }
  return { min, max };
}

export function buildPricingSummaryFromMatches(
  matches: MatchmakingMatchApi[],
  searchBandMin: number,
  searchBandMax: number,
  searchBandCurrency: string
): PricingSummary {
  const lows: number[] = [];
  const highs: number[] = [];

  for (const m of matches) {
    const rr = m.provider?.profile?.rateRange;
    if (rr && typeof rr.min === "number" && typeof rr.max === "number") {
      if (rr.min > 0 || rr.max > 0) {
        const p = toDisplayInrPair(rr.min, rr.max);
        lows.push(p.min);
        highs.push(p.max);
      }
    }
  }

  let rateMin: number | null = null;
  let rateMax: number | null = null;
  let rateAvg: number | null = null;

  if (lows.length > 0) {
    rateMin = Math.min(...lows);
    rateMax = Math.max(...highs);
    const flat = lows.flatMap((lo, i) => [lo, highs[i] ?? lo]);
    rateAvg = Math.round(flat.reduce((a, b) => a + b, 0) / flat.length);
  }

  const bandInr =
    searchBandCurrency === "INR"
      ? { min: searchBandMin, max: searchBandMax }
      : convertUsdHourlyToInrDisplay(searchBandMin, searchBandMax);

  return {
    currency: "INR",
    expertCount: matches.length,
    rateMin,
    rateMax,
    rateAvg,
    searchBandMin: bandInr.min,
    searchBandMax: bandInr.max,
    searchBandCurrency: "INR",
    disclaimer: DISCLAIMER,
  };
}
