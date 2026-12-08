import { prisma } from "@/lib/prisma";
import { ProviderStatus } from "@prisma/client";
import { Prisma } from "@prisma/client";

export interface MatchmakingFilters {
  domains: string[];
  subdomains: Record<string, string[]>;
  expertiseLevel: "JUNIOR" | "MID" | "SENIOR";
  budgetRange?: string;
  timeline?: string;
  location?: string; // City or country for location-based filtering
}

export interface MatchmakingConfig {
  primaryLimit?: number;      // How many providers in first pass (default: 50)
  secondaryLimit?: number;    // How many providers in second pass (default: 20)
  aiCandidateLimit?: number;  // How many candidates to send to AI (default: 15)
  cvTruncationLimit?: number; // How many chars to include from CV (default: 300)
  enableSecondPass?: boolean; // Whether to use second-pass filtering (default: true)
}

export const DEFAULT_MATCHMAKING_CONFIG: MatchmakingConfig = {
  primaryLimit: 50,
  secondaryLimit: 20,
  aiCandidateLimit: 15,
  cvTruncationLimit: 300,
  enableSecondPass: true
};

export interface ProviderScore {
  provider: any;
  score: number;
  reasons: string[];
}

/**
 * Database-level filtering to reduce candidate pool before AI analysis
 */
export async function getFilteredProviders(filters: MatchmakingFilters, limit: number = 50) {
  const requiredDomains = filters.domains;
  const requiredSubdomains = Object.values(filters.subdomains).flat();
  
  // Create broader search terms to catch more potential matches
  const searchTerms = [
    ...requiredDomains,
    ...requiredSubdomains,
    // Add common variations and synonyms
    ...requiredSubdomains.map(term => term.toLowerCase()),
    ...requiredSubdomains.map(term => term.replace(/\s+/g, '')),
    // Add common skill variations
    ...requiredSubdomains.flatMap(term => {
      const variations = [];
      if (term.toLowerCase().includes('react')) variations.push('react', 'reactjs', 'react.js');
      if (term.toLowerCase().includes('node')) variations.push('node', 'nodejs', 'node.js');
      if (term.toLowerCase().includes('python')) variations.push('python', 'py');
      if (term.toLowerCase().includes('javascript')) variations.push('javascript', 'js', 'ecmascript');
      return variations;
    })
  ];

  // Remove duplicates and empty strings
  const uniqueSearchTerms = [...new Set(searchTerms.filter(term => term.length > 0))];
  
  // Build comprehensive search conditions
  const searchConditions = uniqueSearchTerms.map(term => ({
    OR: [
      {
        expertise: {
          contains: term
        }
      },
      {
        bio: {
          contains: term
        }
      },
      // Updated: search in experience JSON array fields
      {
        experience: {
          path: ['description'],
          string_contains: term,
        }
      },
      {
        experience: {
          path: ['company'],
          string_contains: term,
        }
      },
      {
        experience: {
          path: ['years'],
          string_contains: term,
        }
      },
      {
        industry: {
          array_contains: [term]
        }
      },
      {
        cvContent: {
          contains: term
        }
      }
    ]
  }));

  // Add location filter if provided
  let locationCondition = undefined;
  if (filters.location) {
    locationCondition = {
      location: {
        contains: filters.location,
        mode: Prisma.QueryMode.insensitive,
      },
    };
  }

  return await prisma.providerProfile.findMany({
    where: {
      AND: [
        { status: ProviderStatus.APPROVED },
        ...(locationCondition ? [locationCondition] : []),
        {
          OR: [
            // Primary: Direct domain/expertise match
            {
              expertise: {
                contains: requiredDomains.join(' ')
              }
            },
            // Secondary: Any of the search terms in any field
            ...searchConditions,
            // Tertiary: Broader domain matching
            {
              OR: requiredDomains.map(domain => ({
                bio: {
                  contains: domain
                }
              }))
            }
          ]
        }
      ],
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
    take: limit,
    orderBy: [
      { yearsOfExperience: 'desc' }, // Prioritize experience
      { cvContent: 'desc' } // Then prioritize complete profiles
    ]
  });
}

/**
 * Score and rank providers based on multiple criteria
 */
export function scoreProviders(providers: any[], filters: MatchmakingFilters): ProviderScore[] {
  return providers.map(provider => {
    let score = 0;
    const reasons: string[] = [];
    
    // Domain match scoring (40% of total score)
    const providerSubdomains = provider.subdomains || {};
    const clientSubdomains = filters.subdomains || {};
    
    for (const [domain, subdomains] of Object.entries(clientSubdomains)) {
      if (providerSubdomains[domain]) {
        const matchingSubdomains = (subdomains as string[]).filter(
          sub => providerSubdomains[domain].includes(sub)
        );
        const domainScore = matchingSubdomains.length * 10;
        score += domainScore;
        if (domainScore > 0) {
          reasons.push(`Matches ${matchingSubdomains.length} subdomains in ${domain}`);
        }
      }
    }
    
    // Experience level scoring (25% of total score)
    const experienceLevels = {
      "JUNIOR": 1,
      "MID": 2, 
      "SENIOR": 3
    };
    
    const clientLevel = experienceLevels[filters.expertiseLevel] || 2;
    const providerLevel = provider.yearsOfExperience ? 
      (provider.yearsOfExperience < 2 ? 1 : provider.yearsOfExperience < 5 ? 2 : 3) : 1;
    
    const experienceScore = Math.max(0, 25 - Math.abs(clientLevel - providerLevel) * 8);
    score += experienceScore;
    if (experienceScore > 0) {
      reasons.push(`Experience level compatible (${provider.yearsOfExperience || 'Unknown'} years)`);
    }
    
    // Profile completeness scoring (20% of total score)
    let completenessScore = 0;
    if (provider.cvContent) completenessScore += 10;
    if (provider.bio) completenessScore += 5;
    if (provider.experience) completenessScore += 5;
    // Socials bonus: up to 2 points for 2+ socials
    if (Array.isArray(provider.socials) && provider.socials.length > 0) {
      completenessScore += Math.min(2, provider.socials.length);
    }
    score += completenessScore;
    if (completenessScore > 0) {
      reasons.push(`Complete profile (${completenessScore} points)`);
    }

    // Industry match scoring (10% of total score)
    if (Array.isArray(provider.industry) && filters.domains && filters.domains.length > 0) {
      const matchingIndustries = provider.industry.filter((ind: string) => filters.domains.includes(ind));
      if (matchingIndustries.length > 0) {
        score += 10;
        reasons.push(`Industry match: ${matchingIndustries.join(', ')}`);
      }
    }
    
    // Location scoring (10% of total score) - if location is specified
    if (filters.location && provider.location) {
      const locationMatch = provider.location.toLowerCase().includes(filters.location.toLowerCase());
      if (locationMatch) {
        score += 10;
        reasons.push(`Location match: ${provider.location}`);
      }
    }
    
    // Budget compatibility (5% of total score) - basic heuristic
    if (filters.budgetRange && provider.yearsOfExperience) {
      const budgetLevel = filters.budgetRange.toLowerCase();
      const isSenior = provider.yearsOfExperience >= 5;
      const isMid = provider.yearsOfExperience >= 2 && provider.yearsOfExperience < 5;
      
      if ((budgetLevel.includes('high') && isSenior) || 
          (budgetLevel.includes('medium') && isMid) ||
          (budgetLevel.includes('low') && !isSenior)) {
        score += 5;
        reasons.push(`Budget level compatible`);
      }
    }
    
    return { provider, score, reasons };
  });
}

/**
 * Get top candidates for AI analysis
 */
export function getTopCandidates(scoredProviders: ProviderScore[], limit: number = 15): any[] {
  return scoredProviders
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(item => ({ ...item.provider, score: item.score, scoreReasons: item.reasons }));
}

/**
 * Create optimized prompt for AI analysis
 */
export function createOptimizedPrompt(clientData: any, candidates: any[]): string {
  // Truncate CV content to save tokens
  const truncatedCandidates = candidates.map(candidate => ({
    ...candidate,
    cvContent: candidate.cvContent ? 
      candidate.cvContent.substring(0, 300) + '...' : 
      'No CV content available'
  }));

  return `You are an expert talent matching AI. Analyze the client requirements and find the top 3 best matches from the pre-filtered talent pool.

CLIENT REQUIREMENTS:
- Project Description: ${clientData.requirements}
- Detailed Requirements: ${clientData.projectDetails}
- Timeline: ${clientData.timeline}
- Budget Range: ${clientData.budgetRange}
- Preferred Domains: ${clientData.domains.join(', ')}
- Required Subdomains: ${JSON.stringify(clientData.subdomains)}
- Experience Levels: ${JSON.stringify(clientData.subdomainLevels || {})}
- Expertise Level: ${clientData.expertiseLevel}
- Start Date: ${clientData.startDate || 'Not specified'}
- Industry: ${clientData.industry || 'Not specified'}
- Talent Types: ${(clientData.talentTypes || []).join(', ') || 'Not specified'}
- Skills: ${(clientData.skills || []).join(', ') || 'Not specified'}
- Project Type: ${clientData.projectType || 'Not specified'}
- Engagement Style: ${clientData.engagementStyle || 'Not specified'}
- Duration: ${clientData.duration || 'Not specified'}
- Engagement Model: ${clientData.engagementModel || 'Not specified'}
- Company Details: ${clientData.companyName ? `Company: ${clientData.companyName}` : 'Not specified'}
- Company Website: ${clientData.companyWebsite || 'Not specified'}
- Company Role: ${clientData.companyRole || 'Not specified'}
- Preferred Location: ${clientData.location || 'Not specified'}
- Project Urgency: ${clientData.urgency || 'Not specified'}

PRE-FILTERED TALENTS (${candidates.length} candidates, already scored for relevance):
${candidates.map((provider, index) => `
TALENT ${index + 1} (Score: ${provider.score}):
- ID: ${provider.userId}
- Name: ${provider.name}
- Bio: ${provider.bio || 'No bio'}
- Experience: ${provider.experience || 'No experience listed'}
- Expertise: ${provider.expertise || 'No expertise listed'}
- Subdomains: ${JSON.stringify(provider.subdomains || {})}
- Industry: ${provider.industry || 'Not specified'}
- Years of Experience: ${provider.yearsOfExperience || 'Not specified'}
- Location: ${provider.location || 'Not specified'}
- CV Content: ${provider.cvContent}
- Score Reasons: ${provider.scoreReasons?.join(', ') || 'No specific reasons'}
`).join('\n')}

TASK:
Analyze the client requirements and find the top 3 best matches from this pre-filtered talent pool. Consider:
1. Domain alignment and subdomain expertise match
2. Experience level compatibility
3. Project requirements alignment
4. Timeline and budget considerations
5. CV content analysis for relevant skills and projects
6. Overall profile quality and completeness
7. Location match if specified
8. Project urgency and availability

RESPONSE FORMAT:
Return ONLY a JSON array with exactly 3 objects, each containing:
{
  "providerId": "user_id_of_matched_talent",
  "matchScore": 85,
  "reasoning": "",
  "strengths": ["strength1", "strength2", "strength3"],
  "potentialConcerns": ["concern1", "concern2"]
}

The matchScore should be 0-100, where 100 is a perfect match. Only return the JSON array, no other text.`;
}

/**
 * Process AI response and enrich with provider data
 */
export function processAIResponse(aiResponse: string, providers: any[]): any[] {
  try {
    // Clean the response and parse JSON
    const cleanedResponse = aiResponse.trim();
    const matches = JSON.parse(cleanedResponse);

    if (!Array.isArray(matches) || matches.length === 0) {
      throw new Error('Invalid AI response format');
    }

    // Validate and enrich the matches with provider data
    return matches.slice(0, 3).map(match => {
      const provider = providers.find(p => p.userId === match.providerId);
      if (!provider) {
        throw new Error(`Provider not found: ${match.providerId}`);
      }

      return {
        ...match,
        provider: {
          id: provider.id,
          userId: provider.userId,
          name: provider.name,
          email: provider.email,
          bio: provider.bio,
          experience: provider.experience,
          expertise: provider.expertise,
          subdomains: provider.subdomains,
          subdomainLevels: provider.subdomainLevels,
          industry: provider.industry,
          yearsOfExperience: provider.yearsOfExperience,
          location: provider.location,
        },
      };
    });
  } catch (error) {
    console.error('Error processing AI response:', error);
    // Fallback: return top 3 providers based on basic criteria
    return providers.slice(0, 3).map((provider, index) => ({
      providerId: provider.userId,
      matchScore: 80 - (index * 10),
      reasoning: "",
      strengths: ['Available', 'Approved provider', 'Domain expertise'],
      potentialConcerns: ['Limited matching data'],
      provider: {
        id: provider.id,
        userId: provider.userId,
        name: provider.name,
        email: provider.email,
        bio: provider.bio,
        experience: provider.experience,
        expertise: provider.expertise,
        subdomains: provider.subdomains,
        subdomainLevels: provider.subdomainLevels,
        industry: provider.industry,
        yearsOfExperience: provider.yearsOfExperience,
        location: provider.location,
      },
    }));
  }
}

/**
 * Second-pass filtering to catch providers who might have been missed
 * This looks for providers with incomplete profiles but potential matches
 */
export async function getSecondPassProviders(filters: MatchmakingFilters, excludeIds: string[], limit: number = 20) {
  const requiredDomains = filters.domains;

  // Build OR conditions for the second pass
  const orConditions: any[] = [
    // Providers with some relevant experience but incomplete profiles
    {
      AND: [
        { yearsOfExperience: { gte: 2 } },
        {
          NOT: [
            { bio: "" },
            { experience: { equals: "" } },
            { cvContent: "" }
          ]
        }
      ]
    }
  ];

  // Only add industry filter if requiredDomains is not empty
  if (requiredDomains && requiredDomains.length > 0) {
    orConditions.push({
      industry: {
        in: requiredDomains
      }
    });
  }

  // Look for providers who might be good matches but have incomplete profiles
  return await prisma.providerProfile.findMany({
    where: {
      AND: [
        { status: ProviderStatus.APPROVED },
        { id: { notIn: excludeIds } },
        { OR: orConditions }
      ]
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
    take: limit,
    orderBy: [
      { yearsOfExperience: 'desc' },
      { createdAt: 'desc' } // Newer providers might have more relevant skills
    ]
  });
}

/**
 * Enhanced provider filtering with second pass
 */
export async function getEnhancedFilteredProviders(filters: MatchmakingFilters, primaryLimit: number = 50, secondaryLimit: number = 20) {
  // First pass: Get primary matches
  const primaryProviders = await getFilteredProviders(filters, primaryLimit);
  
  // Second pass: Get additional potential matches
  const excludeIds = primaryProviders.map(p => p.id);
  const secondaryProviders = await getSecondPassProviders(filters, excludeIds, secondaryLimit);
  
  // Combine and deduplicate
  const allProviders = [...primaryProviders, ...secondaryProviders];
  const uniqueProviders = allProviders.filter((provider, index, self) => 
    index === self.findIndex(p => p.id === provider.id)
  );
  
  return uniqueProviders;
} 