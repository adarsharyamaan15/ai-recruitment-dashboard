import { SimpleHybridMatchmaking } from "@/lib/simple-hybrid-matchmaking";
import { AIMatchmaking } from "@/lib/ai-matchmaking";
import { logAIMatchmakingRun } from "@/lib/activity-logger";
import {
  normalizeMatchmakingIntake,
  buildSimpleHybridRequirements,
} from "@/lib/matchmaking-intake";
import {
  inferMatchmakingDomain,
  type MatchmakingDomainId,
} from "@/lib/inferMatchmakingDomain";
import {
  buildFallbackQueryInsights,
  fetchOpenAIQueryInsights,
} from "@/lib/ai-match-query-insights";
import { buildPricingSummaryFromMatches } from "@/lib/matchmaking-pricing-summary";
import { generateSpecificMatchReasonsBatch } from "@/lib/ai-match-specific-reasons";
import { stripPricingFromMatchReasons } from "@/lib/match-reasons-sanitize";
import type {
  MatchmakingMatchApi,
  PricingSummary,
  QueryInsights,
} from "@/types/ai-matchmaking";

const KNOWN_DOMAINS: MatchmakingDomainId[] = [
  "tech",
  "strategy",
  "finance",
  "marketing",
  "entrepreneurship",
  "creative",
  "general",
];

function mergeIntakeWithInferredDomain(
  formData: Record<string, unknown>,
  intake: ReturnType<typeof normalizeMatchmakingIntake>,
  paragraph: string
) {
  const inferred = inferMatchmakingDomain(paragraph);
  const rawDomain = formData.domain;
  const explicitNonGeneral =
    typeof rawDomain === "string" &&
    rawDomain.trim().length > 0 &&
    rawDomain.trim() !== "general";

  const domain =
    explicitNonGeneral
      ? intake.domain
      : inferred !== "general"
        ? inferred
        : intake.domain;

  return { mergedIntake: { ...intake, domain }, inferred };
}

export type ConsumerAiMatchmakingSuccess = {
  success: true;
  matches: MatchmakingMatchApi[];
  totalFound: number;
  queryInsights: QueryInsights;
  pricingSummary: PricingSummary;
};

export type ConsumerAiMatchmakingFailure = {
  success: false;
  error: string;
  details?: string;
};

export type ConsumerAiMatchmakingResult =
  | ConsumerAiMatchmakingSuccess
  | ConsumerAiMatchmakingFailure;

/**
 * Full consumer AI matchmaking pipeline (hybrid scores, DB matches, insights, pricing, AI reasons).
 */
export async function runConsumerAiMatchmaking(
  userId: string,
  formData: Record<string, unknown>,
  limit = 3
): Promise<ConsumerAiMatchmakingResult> {
  try {
    const intake = normalizeMatchmakingIntake(formData);
    const paragraph = [
      intake.projectDescription,
      intake.primaryGoals,
    ]
      .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
      .join("\n\n");

    const { mergedIntake, inferred } = mergeIntakeWithInferredDomain(
      formData,
      intake,
      paragraph || intake.projectDescription || ""
    );

    const requirements = buildSimpleHybridRequirements(mergedIntake);

    const domainForInsights: MatchmakingDomainId = KNOWN_DOMAINS.includes(
      mergedIntake.domain as MatchmakingDomainId
    )
      ? (mergedIntake.domain as MatchmakingDomainId)
      : inferred;

    const insightsPromise = fetchOpenAIQueryInsights(
      paragraph || mergedIntake.projectDescription || "Consulting support",
      domainForInsights
    );

    let matches;
    try {
      matches = await SimpleHybridMatchmaking.findMatches(
        userId,
        requirements,
        limit
      );
    } catch (error) {
      console.error("Error in simple hybrid matchmaking:", error);
      return {
        success: false,
        error: "Failed to find matches",
        details: error instanceof Error ? error.message : "Unknown error",
      };
    }

    const createdMatches: MatchmakingMatchApi[] = [];
    for (const match of matches) {
      try {
        const createdMatch = await AIMatchmaking.createMatch(
          userId,
          match.providerId,
          match.score,
          match.reasons
        );
        createdMatches.push({
          ...match,
          matchId: createdMatch.id,
        });
      } catch (error) {
        console.error("Error creating match:", error);
      }
    }

    await logAIMatchmakingRun(userId, matches.length);

    const openaiInsights = await insightsPromise;
    const queryInsightsRaw =
      openaiInsights ??
      buildFallbackQueryInsights(
        paragraph || mergedIntake.projectDescription || "",
        domainForInsights
      );
    const queryInsights: QueryInsights = {
      ...queryInsightsRaw,
      inferredDomain: domainForInsights,
    };

    const pricingSummary = buildPricingSummaryFromMatches(
      createdMatches,
      requirements.budget.min,
      requirements.budget.max,
      requirements.budget.currency
    );

    const briefForReasons =
      paragraph || mergedIntake.projectDescription || "";
    const refinedReasons = await generateSpecificMatchReasonsBatch(
      briefForReasons,
      createdMatches
    );
    const matchesForResponse = (
      refinedReasons == null
        ? createdMatches
        : createdMatches.map((m, i) => {
            const row = refinedReasons[i];
            return row && row.length >= 3 ? { ...m, reasons: row } : m;
          })
    ).map((m) => ({
      ...m,
      reasons: stripPricingFromMatchReasons(m.reasons ?? []),
    }));

    return {
      success: true,
      matches: matchesForResponse,
      totalFound: matches.length,
      queryInsights,
      pricingSummary,
    };
  } catch (error) {
    console.error("runConsumerAiMatchmaking:", error);
    return {
      success: false,
      error: "Failed to find matches",
      details: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
