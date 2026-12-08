/**
 * Heuristic: values in the ~$25–400/hr range are often stored as USD in mixed datasets.
 * Values ≥ ₹500/hr are treated as INR and not converted.
 */
export function hourlyRatesLikelyUsd(min: number, max: number): boolean {
  if (min <= 0 && max <= 0) return false;
  const hi = Math.max(min, max);
  const lo = Math.min(min, max);
  if (hi >= 500) return false;
  return hi <= 400 && lo >= 12;
}

const USD_TO_INR = 83;

export function convertUsdHourlyToInrDisplay(min: number, max: number): { min: number; max: number } {
  return {
    min: Math.round(min * USD_TO_INR),
    max: Math.round(max * USD_TO_INR),
  };
}

/** Normalize provider rate to INR for comparison against client budget in INR. */
export function providerRateToInrForCompare(min: number, max: number): { min: number; max: number } {
  if (hourlyRatesLikelyUsd(min, max)) {
    return convertUsdHourlyToInrDisplay(min, max);
  }
  return { min, max };
}
