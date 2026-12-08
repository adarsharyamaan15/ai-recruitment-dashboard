import type { ClientRequirements } from "@/lib/simple-hybrid-matchmaking";

/**
 * Canonical intake shape for all AI matchmaking entry points.
 * This is intentionally tolerant of partial data – downstream
 * transformers apply sensible defaults where needed.
 */
export interface MatchmakingIntake {
  domain: string;
  companyStage?: string;
  serviceType?: string;
  projectDescription?: string;
  primaryGoals?: string;
  targetAudience?: string;
  companyName?: string;
  techStack?: string;
  constraints?: string;
  links?: string;
  startDate?: string;
  endDate?: string;
  /**
   * Free‑form budget text (e.g. "₹ 250000").
   * Often comes from dashboard flows.
   */
  budgetText?: string;
  /**
   * Raw budget in INR from intake forms.
   */
  budgetInr?: string;
  /**
   * Price band label from service‑type plans
   * (e.g. "$1,800–$2,500").
   */
  priceRange?: string;
  /**
   * Secondary price descriptor (e.g. "per sprint").
   */
  priceSub?: string;
  /**
   * Work style / engagement style selection, when present.
   */
  workStyle?: string;
  /**
   * Client-stated timeline label (e.g. from dashboard composer).
   */
  timeline?: string;
}

/**
 * Normalize any raw form payload into the canonical
 * `MatchmakingIntake` shape. This is deliberately forgiving
 * and only relies on real, provided fields – no fake data.
 */
export function normalizeMatchmakingIntake(raw: unknown): MatchmakingIntake {
  if (!raw || typeof raw !== "object") {
    throw new Error("Invalid matchmaking intake payload");
  }

  const data = raw as Record<string, unknown>;

  const domain =
    typeof data.domain === "string" && data.domain.trim().length > 0
      ? data.domain.trim()
      : Array.isArray(data.domains) && data.domains.length > 0
      ? String(data.domains[0]).trim()
      : "general";

  const getString = (key: string): string | undefined => {
    const value = data[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
    return undefined;
  };

  return {
    domain,
    companyStage: getString("companyStage"),
    serviceType: getString("serviceType"),
    projectDescription:
      getString("projectDescription") ?? getString("description"),
    primaryGoals: getString("primaryGoals"),
    targetAudience: getString("targetAudience"),
    companyName: getString("companyName"),
    techStack: getString("techStack"),
    constraints: getString("constraints"),
    links: getString("links"),
    startDate: getString("startDate"),
    endDate: getString("endDate"),
    budgetText: getString("budget") ?? getString("budgetText"),
    budgetInr: getString("budgetInr"),
    priceRange: getString("priceRange"),
    priceSub: getString("priceSub"),
    workStyle: getString("workStyle"),
    timeline: getString("timeline"),
  };
}

type ParsedBudget = {
  min: number;
  max: number;
  currency: string;
};

/**
 * Parse a price band string like "$250–$400" or "$1,800–$2,500"
 * into a numeric range. Falls back to a broad, safe default.
 */
/** Default client search band when no price is given (INR, wide). */
const DEFAULT_BUDGET_INR: ParsedBudget = {
  min: 5_000,
  max: 400_000,
  currency: "INR",
};

function parsePriceRange(priceRange?: string | null): ParsedBudget {
  if (!priceRange) {
    return DEFAULT_BUDGET_INR;
  }

  const trimmed = priceRange.trim();

  const inrRange = trimmed.match(
    /₹\s*([0-9,]+)\s*[–-]\s*₹?\s*([0-9,]+)/i
  );
  if (inrRange) {
    const min = Number.parseInt(inrRange[1].replace(/,/g, ""), 10);
    const max = Number.parseInt(inrRange[2].replace(/,/g, ""), 10);
    if (Number.isFinite(min) && Number.isFinite(max) && min > 0 && max >= min) {
      return { min, max, currency: "INR" };
    }
  }

  const inrSingle = trimmed.match(/₹\s*([0-9,]+)/i);
  if (inrSingle) {
    const value = Number.parseInt(inrSingle[1].replace(/,/g, ""), 10);
    if (Number.isFinite(value) && value > 0) {
      return {
        min: Math.round(value * 0.75),
        max: Math.round(value * 1.25),
        currency: "INR",
      };
    }
  }

  const rangeMatch = trimmed.match(/\$([0-9,]+)–\$([0-9,]+)/);
  if (rangeMatch) {
    const min = Number.parseInt(rangeMatch[1].replace(/,/g, ""), 10);
    const max = Number.parseInt(rangeMatch[2].replace(/,/g, ""), 10);
    if (Number.isFinite(min) && Number.isFinite(max) && min > 0 && max >= min) {
      return { min, max, currency: "USD" };
    }
  }

  const singleMatch = trimmed.match(/\$([0-9,]+)/);
  if (singleMatch) {
    const value = Number.parseInt(singleMatch[1].replace(/,/g, ""), 10);
    if (Number.isFinite(value) && value > 0) {
      return {
        min: Math.round(value * 0.8),
        max: Math.round(value * 1.2),
        currency: "USD",
      };
    }
  }

  return DEFAULT_BUDGET_INR;
}

/**
 * Build the `ClientRequirements` structure expected by the
 * simple hybrid matchmaking algorithm from a normalized intake.
 */
export function buildSimpleHybridRequirements(
  intake: MatchmakingIntake
): ClientRequirements {
  const techStack =
    typeof intake.techStack === "string" ? intake.techStack : "";

  const skills =
    techStack.trim().length > 0
      ? techStack.split(",").map((s) => s.trim()).filter(Boolean)
      : [];

  const budgetSource =
    intake.priceRange?.trim() ||
    intake.budgetText?.trim() ||
    intake.budgetInr?.trim() ||
    null;
  const budget = parsePriceRange(budgetSource);

  return {
    projectType: intake.domain,
    projectDescription:
      intake.projectDescription ??
      intake.primaryGoals ??
      "Project consultation",
    primaryGoals: intake.primaryGoals,
    targetAudience: intake.targetAudience,
    expertise: intake.domain,
    skills,
    specialities: [intake.domain],
    industry: [intake.domain],
    tools: skills,
    techStack: techStack || undefined,
    budget,
    timeline: intake.timeline?.trim() || intake.endDate || "flexible",
    location: "remote",
    timezone: "UTC",
    startDate: intake.startDate,
    companyStage: intake.companyStage,
    serviceType: intake.serviceType,
    constraints: intake.constraints,
    links: intake.links,
    priceRange: intake.priceRange,
    priceSub: intake.priceSub,
  };
}


