/**
 * Shared domain / timeline / budget UI options for AI matchmaking
 * (marketing demo + consumer dashboard composer).
 */

export const MATCH_COMPOSER_DOMAINS = [
  {
    value: "tech" as const,
    label: "Technology",
    hint: "Engineering, product, infra",
  },
  {
    value: "strategy" as const,
    label: "Strategy",
    hint: "Growth, GTM, planning",
  },
  {
    value: "finance" as const,
    label: "Finance",
    hint: "FP&A, fundraising, ops",
  },
  {
    value: "marketing" as const,
    label: "Marketing",
    hint: "Brand, demand, content",
  },
  {
    value: "creative" as const,
    label: "Creative",
    hint: "Design, narrative, media",
  },
  {
    value: "general" as const,
    label: "General",
    hint: "Cross-functional support",
  },
] as const;

export type MatchComposerDomain = (typeof MATCH_COMPOSER_DOMAINS)[number]["value"];

export const MATCH_TIMELINE_OPTIONS = [
  "ASAP",
  "2–4 weeks",
  "1–3 months",
  "Flexible",
] as const;

export type MatchTimelineOption = (typeof MATCH_TIMELINE_OPTIONS)[number];

export const MATCH_BUDGET_OPTIONS = [
  "< ₹10k",
  "₹10k – ₹20k",
  "₹30k – ₹50k",
  "₹50k+",
] as const;

export type MatchBudgetOption = (typeof MATCH_BUDGET_OPTIONS)[number];

/** Synthetic INR band strings understood by `parsePriceRange` in matchmaking intake. */
export const BUDGET_BAND_TO_USD_HOURLY_RANGE: Record<MatchBudgetOption, string> = {
  "< ₹10k": "₹3,000–₹10,000",
  "₹10k – ₹20k": "₹10,000–₹20,000",
  "₹30k – ₹50k": "₹30,000–₹50,000",
  "₹50k+": "₹50,000–₹120,000",
};

export function budgetBandToSyntheticPriceRange(band: string): string | undefined {
  return BUDGET_BAND_TO_USD_HOURLY_RANGE[band as MatchBudgetOption];
}

export function isMatchComposerDomain(s: string): s is MatchComposerDomain {
  return MATCH_COMPOSER_DOMAINS.some((d) => d.value === s);
}

export const DEFAULT_MATCH_DOMAIN: MatchComposerDomain = "general";
export const DEFAULT_MATCH_TIMELINE: MatchTimelineOption = "2–4 weeks";
export const DEFAULT_MATCH_BUDGET: MatchBudgetOption = "₹10k – ₹20k";
