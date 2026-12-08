/**
 * Best-effort domain label for hybrid matchmaking from free text.
 * Values align with intake selects: tech, strategy, finance, marketing, entrepreneurship, creative.
 */
export type MatchmakingDomainId =
  | "tech"
  | "strategy"
  | "finance"
  | "marketing"
  | "entrepreneurship"
  | "creative"
  | "general";

/** Exported for domain-scoped expert filtering (same vocabulary as inference). */
export const DOMAIN_KEYWORDS: Record<Exclude<MatchmakingDomainId, "general">, string[]> = {
  tech: [
    "software",
    "developer",
    "engineering",
    "code",
    "api",
    "cloud",
    "aws",
    "azure",
    "gcp",
    "devops",
    "kubernetes",
    "database",
    "frontend",
    "backend",
    "full stack",
    "mobile",
    "ios",
    "android",
    "react",
    "node",
    "python",
    "typescript",
    "javascript",
    "security",
    "cyber",
    "saas",
    "infrastructure",
    "ml",
    "ai model",
    "machine learning",
    "data pipeline",
    "etl",
  ],
  strategy: [
    "strategy",
    "gtm",
    "go to market",
    "growth strategy",
    "business model",
    "positioning",
    "roadmap",
    "scaling",
    "expansion",
    "competitive",
    "market entry",
    "transformation",
    "okr",
    "planning",
  ],
  finance: [
    "finance",
    "financial",
    "fundraising",
    "investor",
    "valuation",
    "cap table",
    "accounting",
    "cfo",
    "budget",
    "forecast",
    "revenue",
    "unit economics",
    "due diligence",
    "audit",
    "tax",
  ],
  marketing: [
    "marketing",
    "brand",
    "seo",
    "sem",
    "ads",
    "advertising",
    "content",
    "social media",
    "campaign",
    "conversion",
    "crm",
    "email marketing",
    "pr ",
    "public relations",
    "copywriting",
  ],
  entrepreneurship: [
    "startup",
    "founder",
    "co-founder",
    "pitch deck",
    "accelerator",
    "incubator",
    "mvp",
    "early stage",
    "venture",
    "angel",
    "bootstrap",
  ],
  creative: [
    "design",
    "ux",
    "ui",
    "visual",
    "brand identity",
    "illustration",
    "video",
    "photography",
    "creative direction",
    "figma",
  ],
};

export function inferMatchmakingDomain(text: string): MatchmakingDomainId {
  const normalized = text.toLowerCase().replace(/\s+/g, " ").trim();
  if (!normalized) return "general";

  let best: MatchmakingDomainId = "general";
  let bestScore = 0;

  (Object.entries(DOMAIN_KEYWORDS) as [Exclude<MatchmakingDomainId, "general">, string[]][]).forEach(
    ([domain, keywords]) => {
      let score = 0;
      for (const kw of keywords) {
        if (normalized.includes(kw)) {
          score += kw.length >= 6 ? 3 : 2;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        best = domain;
      }
    }
  );

  return bestScore > 0 ? best : "general";
}
