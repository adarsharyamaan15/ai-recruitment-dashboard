import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Suggestion = {
  text: string;
  type: "capability" | "domain" | "skill";
  score?: number;
};

/**
 * Calculate Levenshtein distance between two strings
 */
function levenshteinDistance(str1: string, str2: string): number {
  const m = str1.length;
  const n = str2.length;
  const dp: number[][] = Array(m + 1)
    .fill(null)
    .map(() => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1, // deletion
          dp[i][j - 1] + 1, // insertion
          dp[i - 1][j - 1] + 1 // substitution
        );
      }
    }
  }

  return dp[m][n];
}

/**
 * Check if two strings are similar (fuzzy match)
 */
function isSimilar(str1: string, str2: string, threshold: number = 0.7): boolean {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;

  if (longer.length === 0) return true;

  const distance = levenshteinDistance(longer.toLowerCase(), shorter.toLowerCase());
  const similarity = 1 - distance / longer.length;

  return similarity >= threshold;
}

/**
 * Score a suggestion based on how well it matches the query
 */
function scoreSuggestion(text: string, query: string): number {
  const textLower = text.toLowerCase();
  const queryLower = query.toLowerCase();

  // Exact match
  if (textLower === queryLower) return 100;

  // Starts with query
  if (textLower.startsWith(queryLower)) return 80;

  // Contains query
  if (textLower.includes(queryLower)) return 60;

  // Fuzzy match
  if (isSimilar(textLower, queryLower, 0.8)) return 40;
  if (isSimilar(textLower, queryLower, 0.7)) return 30;
  if (isSimilar(textLower, queryLower, 0.6)) return 20;

  // Word boundary match
  const words = textLower.split(/\s+/);
  for (const word of words) {
    if (word.startsWith(queryLower)) return 50;
    if (word.includes(queryLower)) return 35;
    if (isSimilar(word, queryLower, 0.75)) return 25;
  }

  return 0;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") || "").trim().toLowerCase();

    if (!query) {
      return NextResponse.json({ suggestions: [] });
    }

    const suggestions: Suggestion[] = [];

    // Fetch providers for capability / domain / skills suggestions
    const providers = await prisma.providerProfile.findMany({
      where: { isApproved: true },
      select: {
        id: true,
        coreCapability: true,
        mainDomain: true,
        subSpecialities: true,
        industryExpertise: true,
        expertise: true,
        positioningStatement: true,
      },
      take: 200,
    });

    // Extract unique capabilities, domains, and skills
    const capabilities = new Map<string, number>();
    const domains = new Map<string, number>();
    const skills = new Map<string, number>();

    providers.forEach((provider) => {
      // Capabilities
      if (provider.coreCapability) {
        const score = scoreSuggestion(provider.coreCapability, query);
        if (score > 0) {
          const existing = capabilities.get(provider.coreCapability) || 0;
          capabilities.set(provider.coreCapability, Math.max(existing, score));
        }
      }

      // Domains
      if (provider.mainDomain) {
        const score = scoreSuggestion(provider.mainDomain, query);
        if (score > 0) {
          const existing = domains.get(provider.mainDomain) || 0;
          domains.set(provider.mainDomain, Math.max(existing, score));
        }
      }

      // Skills from subSpecialities
      if (Array.isArray(provider.subSpecialities)) {
        provider.subSpecialities.forEach((s) => {
          if (s && typeof s === "string") {
            const score = scoreSuggestion(s, query);
            if (score > 0) {
              const existing = skills.get(s) || 0;
              skills.set(s, Math.max(existing, score));
            }
          }
        });
      }

      // Skills from industryExpertise
      if (Array.isArray(provider.industryExpertise)) {
        provider.industryExpertise.forEach((i) => {
          if (i && typeof i === "string") {
            const score = scoreSuggestion(i, query);
            if (score > 0) {
              const existing = skills.get(i) || 0;
              skills.set(i, Math.max(existing, score));
            }
          }
        });
      }

      // Skills from expertise
      if (provider.expertise) {
        const expertiseParts = provider.expertise.split(/[,\s]+/).filter(Boolean);
        expertiseParts.forEach((e) => {
          const trimmed = e.trim();
          if (trimmed) {
            const score = scoreSuggestion(trimmed, query);
            if (score > 0) {
              const existing = skills.get(trimmed) || 0;
              skills.set(trimmed, Math.max(existing, score));
            }
          }
        });
      }
    });

    // Add capabilities
    capabilities.forEach((score, text) => {
      suggestions.push({
        text,
        type: "capability",
        score,
      });
    });

    // Add domains
    domains.forEach((score, text) => {
      suggestions.push({
        text,
        type: "domain",
        score,
      });
    });

    // Add skills
    skills.forEach((score, text) => {
      suggestions.push({
        text,
        type: "skill",
        score,
      });
    });

    // Remove duplicates, sort by score, and limit results
    const uniqueSuggestions = Array.from(
      new Map(suggestions.map((s) => [s.text.toLowerCase(), s])).values()
    )
      .sort((a, b) => {
        // Sort by score (higher first), then by type priority, then by length
        const scoreDiff = (b.score || 0) - (a.score || 0);
        if (scoreDiff !== 0) return scoreDiff;

        // Type priority: capability > domain > skill
        const typePriority: Record<string, number> = {
          capability: 3,
          domain: 2,
          skill: 1,
        };
        const typeDiff = typePriority[b.type] - typePriority[a.type];
        if (typeDiff !== 0) return typeDiff;

        return a.text.length - b.text.length;
      })
      .slice(0, 8);

    return NextResponse.json({ suggestions: uniqueSuggestions });
  } catch (error) {
    console.error("Error fetching search suggestions:", error);
    return NextResponse.json({ suggestions: [] }, { status: 500 });
  }
}

