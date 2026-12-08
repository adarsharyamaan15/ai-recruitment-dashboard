import type { MatchmakingDomainId } from "@/lib/inferMatchmakingDomain";

export interface QueryInsights {
  summary: string;
  detectedThemes: string[];
  /** Legacy field; kept for stored snapshots — not shown in UI */
  expectations: string[];
  similarQueries: string[];
  suggestedEngagement?: string;
  inferredDomain: MatchmakingDomainId;
  source: "openai" | "fallback";
  /**
   * Qualitative market / delivery context for the domain (no fabricated user-specific facts).
   */
  marketAnalysis?: string;
  /**
   * Short trend-style bullets relevant to the space (qualitative; avoid invented statistics).
   */
  marketTrends?: string[];
  /**
   * Concrete outputs / milestones suggested from the brief (illustrative until scoped with an expert).
   */
  suggestedDeliverables?: string[];
  /**
   * Phased timeline narrative (weeks/phases), grounded in the brief where possible.
   */
  suggestedTimeline?: string;
}

export interface PricingSummary {
  currency: string;
  expertCount: number;
  rateMin: number | null;
  rateMax: number | null;
  rateAvg: number | null;
  searchBandMin: number;
  searchBandMax: number;
  searchBandCurrency: string;
  disclaimer: string;
}

export interface MatchmakingMatchApi {
  providerId: string;
  score: number;
  breakdown: {
    domain: number;
    skills: number;
    experience: number;
    availability: number;
    rate: number;
    projectFit: number;
    total: number;
  };
  reasons: string[];
  matchId?: string;
  provider?: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
    profile?: {
      coreCapability: string;
      yearsOfExperience: number;
      location: string;
      rateRange: { min: number; max: number };
      generalAvailability: string;
      bio?: string;
      positioningStatement?: string;
      subSpecialities?: string[];
      industryExpertise?: string[];
      profileImageUrl?: string | null;
    };
  };
}

export interface AIMatchmakingPostResponse {
  success: boolean;
  matches: MatchmakingMatchApi[];
  totalFound: number;
  queryInsights?: QueryInsights;
  pricingSummary?: PricingSummary;
}
