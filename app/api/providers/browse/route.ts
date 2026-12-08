import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProviderStatus, type Prisma } from "@prisma/client";

/**
 * Calculate Levenshtein distance between two strings for fuzzy matching
 */
function levenshteinDistance(str1: string, str2: string): number {
  const m = str1.length;
  const n = str2.length;
  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,     // deletion
          dp[i][j - 1] + 1,     // insertion
          dp[i - 1][j - 1] + 1  // substitution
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
  const similarity = 1 - (distance / longer.length);
  
  return similarity >= threshold;
}

/**
 * Apply vocabulary corrections to search query
 */
function applyVocabularyCorrections(query: string): string {
  const lower = query.toLowerCase();
  
  const spellingMap: Record<string, string> = {
    markting: "marketing",
    marketting: "marketing",
    strategey: "strategy",
    stratagy: "strategy",
    financal: "financial",
    finanace: "finance",
    entreprenur: "entrepreneur",
    entreprenuer: "entrepreneur",
    techology: "technology",
    develper: "developer",
    consultent: "consultant",
    consulant: "consultant",
  };
  
  const tokens = lower.split(/\s+/);
  const corrected = tokens.map(token => spellingMap[token] || token);
  return corrected.join(" ");
}

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const expertise = searchParams.get("expertise");
    const location = searchParams.get("location");
    const search = searchParams.get("search");

    const where: Prisma.ProviderProfileWhereInput = {
      status: ProviderStatus.APPROVED,
    };

    if (expertise) {
      where.expertise = {
        contains: expertise,
        mode: "insensitive",
      };
    }

    if (location) {
      where.location = {
        contains: location,
        mode: "insensitive",
      };
    }

    // Apply vocabulary corrections to search query
    const correctedSearch = search ? applyVocabularyCorrections(search) : search;
    const searchTerms = correctedSearch ? correctedSearch.split(/\s+/).filter(t => t.length > 0) : [];

    if (search && correctedSearch) {
      // Build OR conditions with both original and corrected terms
      const orConditions: Prisma.ProviderProfileWhereInput[] = [];
      
      // Add exact matches for corrected search
      orConditions.push(
        { bio: { contains: correctedSearch, mode: "insensitive" } },
        { expertise: { contains: correctedSearch, mode: "insensitive" } },
        { positioningStatement: { contains: correctedSearch, mode: "insensitive" } },
        { coreCapability: { contains: correctedSearch, mode: "insensitive" } },
        { mainDomain: { contains: correctedSearch, mode: "insensitive" } },
        { user: { name: { contains: correctedSearch, mode: "insensitive" } } }
      );
      
      // Also add original search if different
      if (search.toLowerCase() !== correctedSearch.toLowerCase()) {
        orConditions.push(
          { bio: { contains: search, mode: "insensitive" } },
          { expertise: { contains: search, mode: "insensitive" } },
          { positioningStatement: { contains: search, mode: "insensitive" } },
          { coreCapability: { contains: search, mode: "insensitive" } },
          { mainDomain: { contains: search, mode: "insensitive" } },
          { user: { name: { contains: search, mode: "insensitive" } } }
        );
      }
      
      // Add individual term matches for better coverage
      for (const term of searchTerms) {
        if (term.length >= 3) {
          orConditions.push(
            { bio: { contains: term, mode: "insensitive" } },
            { expertise: { contains: term, mode: "insensitive" } },
            { coreCapability: { contains: term, mode: "insensitive" } },
            { mainDomain: { contains: term, mode: "insensitive" } },
            { user: { name: { contains: term, mode: "insensitive" } } }
          );
        }
      }
      
      where.OR = orConditions;
    }

    let providers = await prisma.providerProfile.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 100, // Limit for fuzzy matching performance
    });

    // If we have a search query and few/no results, try fuzzy matching
    if (search && providers.length < 5) {
      // Fetch more providers for fuzzy matching
      const allProviders = await prisma.providerProfile.findMany({
        where: {
          status: ProviderStatus.APPROVED,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        take: 200, // Reasonable limit for fuzzy matching
      });

      // Score providers based on fuzzy matching
      const scored = allProviders.map(provider => {
        const searchLower = search.toLowerCase();
        const name = (provider.user?.name || "").toLowerCase();
        const bio = (provider.bio || "").toLowerCase();
        const expertise = (provider.expertise || "").toLowerCase();
        const coreCapability = (provider.coreCapability || "").toLowerCase();
        const mainDomain = (provider.mainDomain || "").toLowerCase();
        
        let score = 0;
        
        // Name fuzzy matching (highest priority)
        if (name) {
          if (name === searchLower) score += 100;
          else if (name.includes(searchLower) || searchLower.includes(name)) score += 50;
          else if (isSimilar(name, searchLower, 0.8)) score += 40;
          else if (isSimilar(name, searchLower, 0.7)) score += 30;
          
          // Check name parts
          const nameParts = name.split(/\s+/);
          for (const part of nameParts) {
            if (part === searchLower) score += 60;
            else if (isSimilar(part, searchLower, 0.8)) score += 35;
          }
        }
        
        // Other fields fuzzy matching
        const fields = [bio, expertise, coreCapability, mainDomain];
        for (const field of fields) {
          if (field.includes(searchLower)) score += 10;
          else if (isSimilar(field, searchLower, 0.75)) score += 5;
        }
        
        return { provider, score };
      });

      // Filter and sort by score
      const fuzzyMatched = scored
        .filter(item => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 20)
        .map(item => item.provider);

      // Merge with existing results, avoiding duplicates
      const existingIds = new Set(providers.map(p => p.id));
      const newProviders = fuzzyMatched.filter(p => !existingIds.has(p.id));
      providers = [...providers, ...newProviders].slice(0, 50);
    }

    const formattedProviders = providers.map((provider) => ({
      id: provider.id,
      userId: provider.userId,
      name: provider.user.name,
      email: provider.user.email,
      bio: provider.bio,
      experience: provider.experience,
      education: (provider as unknown as { education?: unknown }).education ?? null,
      expertise: provider.expertise,
      location: provider.location,
      socials: provider.socials,
      videoUrl: provider.videoUrl,
      profileImageUrl: provider.profileImageUrl ?? null,
      isApproved: provider.isApproved,
      coreCapability: provider.coreCapability ?? null,
      positioningStatement: provider.positioningStatement ?? null,
      subSpecialities: (provider.subSpecialities as unknown as string[]) ?? [],
      rateRange: (provider.rateRange as unknown) ?? null,
      mainDomain: provider.mainDomain ?? null,
      industry: (provider.industry as unknown as string[]) ?? [],
      rating: (provider as unknown as { rating?: number | null }).rating ?? null,
      reviewCount: (provider as unknown as { reviewCount?: number | null }).reviewCount ?? null,
      createdAt: provider.createdAt.toISOString(),
      updatedAt: provider.updatedAt.toISOString(),
    }));

    return NextResponse.json(formattedProviders);
  } catch (error) {
    console.error("Error fetching provider profiles:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}