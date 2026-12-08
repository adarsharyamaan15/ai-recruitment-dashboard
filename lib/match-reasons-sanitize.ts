const PRICING_LINE =
  /\$|₹|rs\.?\s*\d|inr\b|usd\b|\/\s*hr|per\s*hour|hourly\s*rate|budget\s*band|profile\s*rate|quotes?\s*vary/i;

/** Remove bullets that disclose or compare expert pricing (UI policy). */
export function stripPricingFromMatchReasons(reasons: string[]): string[] {
  const out = reasons.filter((r) => typeof r === "string" && r.trim() && !PRICING_LINE.test(r));
  if (out.length > 0) return out;
  return [
    "Fit is based on your brief and their focus areas—open their profile for full background.",
  ];
}
