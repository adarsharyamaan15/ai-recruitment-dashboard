import type { MatchmakingDomainId } from "@/lib/inferMatchmakingDomain";
import { DOMAIN_KEYWORDS } from "@/lib/inferMatchmakingDomain";

const DOMAIN_LABELS_IN_PROFILE: Record<Exclude<MatchmakingDomainId, "general">, string[]> = {
  tech: ["technology", "tech", "software", "engineering", "developer", "programming", "devops", "cloud"],
  strategy: ["strategy", "consulting", "advisory", "growth", "gtm", "business"],
  finance: ["finance", "financial", "accounting", "cfo", "fundraising", "investment"],
  marketing: ["marketing", "brand", "growth marketing", "performance", "content", "seo"],
  entrepreneurship: ["startup", "founder", "venture", "entrepreneur"],
  creative: ["creative", "design", "ux", "ui", "brand design", "visual"],
};

function normalizeBlob(provider: {
  coreCapability?: string | null;
  bio?: string | null;
  positioningStatement?: string | null;
  subSpecialities?: unknown;
  industryExpertise?: unknown;
}): string {
  const subs = Array.isArray(provider.subSpecialities)
    ? (provider.subSpecialities as string[]).join(" ")
    : "";
  const ind = Array.isArray(provider.industryExpertise)
    ? (provider.industryExpertise as string[]).join(" ")
    : "";
  return [
    provider.coreCapability,
    provider.bio,
    provider.positioningStatement,
    subs,
    ind,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

/**
 * Whether this provider should be considered part of the requested matchmaking domain.
 * `general` includes all approved providers.
 */
export function providerMatchesDomain(
  provider: {
    coreCapability?: string | null;
    bio?: string | null;
    positioningStatement?: string | null;
    subSpecialities?: unknown;
    industryExpertise?: unknown;
  },
  domain: MatchmakingDomainId
): boolean {
  if (domain === "general") return true;

  const blob = normalizeBlob(provider);
  if (!blob.trim()) return false;

  const keywords = DOMAIN_KEYWORDS[domain];
  for (const kw of keywords) {
    if (blob.includes(kw)) return true;
  }

  const labels = DOMAIN_LABELS_IN_PROFILE[domain];
  for (const label of labels) {
    if (blob.includes(label)) return true;
  }

  const cap = (provider.coreCapability || "").toLowerCase().trim();
  if (cap === domain) return true;

  return false;
}
