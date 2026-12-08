/**
 * User-selected info panel section for scoped follow-up (matches can stay fixed).
 */
export type RefinementFocus = {
  /** Stable id for API routing */
  id: string;
  /** Human label shown in the composer chip */
  label: string;
};

/** Ids handled by POST .../message (keep in sync with QueryInsightPanel) */
export const REFINEMENT_SCOPE_IDS = {
  workingBrief: "working_brief",
  howWeRead: "how_we_read",
  themes: "themes",
  deliverables: "deliverables",
  timeline: "timeline",
  marketAnalysis: "market_analysis",
  industryTrends: "industry_trends",
  similarSearches: "similar_searches",
  suggestedEngagement: "suggested_engagement",
  pricing: "pricing",
} as const;

export type RefinementScopeId =
  (typeof REFINEMENT_SCOPE_IDS)[keyof typeof REFINEMENT_SCOPE_IDS];
