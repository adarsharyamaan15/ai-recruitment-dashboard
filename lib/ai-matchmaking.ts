import { prisma } from '@/lib/prisma';

interface MatchScore {
  providerId: string;
  score: number;
  breakdown: {
    expertise: number;
    availability: number;
    location: number;
    rate: number;
    experience: number;
    specialities: number;
    industry: number;
    total: number;
  };
  reasons: string[];
  provider?: {
    id: string;
    name: string;
    email: string;
    profile?: {
      coreCapability: string;
      yearsOfExperience: number;
      location: string;
      rateRange: { min: number; max: number };
      generalAvailability: string;
    };
  };
}

interface ClientRequirements {
  projectType: string;
  projectDescription?: string;
  expertise: string;
  skills: string[];
  specialities: string[];
  industry: string[];
  tools: string[];
  budget: {
    min: number;
    max: number;
    currency: string;
  };
  timeline: string;
  location: string;
  timezone?: string;
  startDate?: string;
}

interface ProviderProfile {
  id: string;
  userId: string;
  coreCapability: string | null;
  expertise: string | null;
  rateRange: any | null;
  location: string | null;
  yearsOfExperience: number | null;
  subSpecialities: any | null;
  industryExpertise: any | null;
  generalAvailability: string | null;
  advisoryTypes: any | null;
  user: {
    id: string;
    name: string | null;
    email: string;
  };
}

export class AIMatchmaking {
  private static readonly WEIGHTS = {
    expertise: 0.25,
    availability: 0.20,
    rate: 0.15,
    experience: 0.15,
    specialities: 0.10,
    location: 0.10,
    industry: 0.05,
  };

  /**
   * Find the best matches for a client based on their requirements
   */
  static async findMatches(
    clientId: string,
    requirements: ClientRequirements,
    limit: number = 3
  ): Promise<MatchScore[]> {
    try {
      // Get approved providers
      const providers = await prisma.providerProfile.findMany({
        where: {
          status: 'APPROVED',
          isApproved: true,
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
        orderBy: {
          createdAt: 'desc',
        },
      });

      if (providers.length === 0) {
        return [];
      }

      // Calculate match scores for each provider
      const matchScores: MatchScore[] = providers.map(provider => {
        const score = this.calculateMatchScore(provider, requirements);
        return {
          providerId: provider.userId,
          ...score,
          provider: {
            id: provider.userId,
            name: provider.user.name || 'Unknown',
            email: provider.user.email,
            profile: {
              coreCapability: provider.coreCapability || 'Expert',
              yearsOfExperience: provider.yearsOfExperience || 0,
              location: provider.location || 'Remote',
              rateRange: this.parseRateRange(provider.rateRange),
              generalAvailability: provider.generalAvailability || 'Flexible',
            },
          },
        };
      });

      // Sort by total score (descending) and return top matches
      return matchScores
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .filter(match => match.score > 0.4); // Only return matches with >40% compatibility
    } catch (error) {
      console.error('Error in AI matchmaking:', error);
      throw new Error('Failed to find matches');
    }
  }

  /**
   * Calculate match score between a provider and client requirements
   */
  private static calculateMatchScore(
    provider: ProviderProfile,
    requirements: ClientRequirements
  ): Omit<MatchScore, 'providerId'> {
    const breakdown = {
      expertise: this.calculateExpertiseScore(provider, requirements),
      availability: this.calculateAvailabilityScore(provider, requirements),
      rate: this.calculateRateScore(provider, requirements),
      experience: this.calculateExperienceScore(provider, requirements),
      specialities: this.calculateSpecialitiesScore(provider, requirements),
      location: this.calculateLocationScore(provider, requirements),
      industry: this.calculateIndustryScore(provider, requirements),
    };

    const total = Object.entries(breakdown).reduce((sum, [key, score]) => {
      return sum + (score * this.WEIGHTS[key as keyof typeof this.WEIGHTS]);
    }, 0);

    const breakdownWithTotal = {
      ...breakdown,
      total,
    };

    const reasons = this.generateMatchReasons(provider, requirements, breakdownWithTotal);

    return {
      score: Math.round(total * 100) / 100,
      breakdown: breakdownWithTotal,
      reasons,
    };
  }

  /**
   * Parse rate range from provider profile
   */
  private static parseRateRange(rateRange: any): { min: number; max: number } {
    if (!rateRange) {
      return { min: 0, max: 0 };
    }
    
    if (typeof rateRange === 'object' && rateRange.min !== undefined && rateRange.max !== undefined) {
      return {
        min: typeof rateRange.min === 'number' ? rateRange.min : 0,
        max: typeof rateRange.max === 'number' ? rateRange.max : 0,
      };
    }
    
    return { min: 0, max: 0 };
  }

  /**
   * Calculate expertise compatibility score
   */
  private static calculateExpertiseScore(
    provider: ProviderProfile,
    requirements: ClientRequirements
  ): number {
    if (!provider.coreCapability || !requirements.expertise) {
      return 0.5; // Neutral score if missing data
    }

    const providerExpertise = provider.coreCapability.toLowerCase();
    const requiredExpertise = requirements.expertise.toLowerCase();
    
    // Direct expertise level match
    if (providerExpertise.includes(requiredExpertise) || requiredExpertise.includes(providerExpertise)) {
      return 1.0; // Perfect match
    }

    // Check for skill matches if provider has subSpecialities
    if (provider.subSpecialities && requirements.skills.length > 0) {
      const providerSkills = Array.isArray(provider.subSpecialities) ? provider.subSpecialities : [];
      const skillMatch = requirements.skills.some(skill =>
        providerSkills.some(providerSkill =>
          providerSkill.toLowerCase().includes(skill.toLowerCase()) ||
          skill.toLowerCase().includes(providerSkill.toLowerCase())
        )
      );

      if (skillMatch) {
        return 0.9; // Strong skill match
      }
    }

    // Check for project type relevance
    if (requirements.projectType) {
      const projectType = requirements.projectType.toLowerCase();
      const projectKeywords = {
        'strategy': ['strategic', 'planning', 'consulting', 'advisory', 'business'],
        'development': ['software', 'digital', 'it', 'technology', 'programming'],
        'marketing': ['marketing', 'branding', 'advertising', 'growth', 'promotion'],
        'finance': ['financial', 'accounting', 'investment', 'banking', 'funding'],
        'design': ['creative', 'design', 'visual', 'ui', 'ux', 'branding'],
        'consulting': ['consulting', 'advisory', 'strategy', 'business', 'management'],
      };

      for (const [category, keywords] of Object.entries(projectKeywords)) {
        if (keywords.some(keyword => projectType.includes(keyword)) &&
            keywords.some(keyword => providerExpertise.includes(keyword))) {
          return 0.8;
        }
      }
    }

    return 0.4; // Moderate score for general compatibility
  }

  /**
   * Calculate availability compatibility score
   */
  private static calculateAvailabilityScore(
    provider: ProviderProfile,
    requirements: ClientRequirements
  ): number {
    if (!provider.generalAvailability) {
      return 0.5;
    }

    const availability = provider.generalAvailability.toLowerCase();
    
    // High availability gets higher score
    if (availability.includes('full-time') || availability.includes('immediately')) {
      return 1.0;
    }
    
    if (availability.includes('part-time') || availability.includes('flexible')) {
      return 0.8;
    }
    
    if (availability.includes('limited') || availability.includes('specific')) {
      return 0.6;
    }

    return 0.5;
  }

  /**
   * Calculate rate compatibility score
   */
  private static calculateRateScore(
    provider: ProviderProfile,
    requirements: ClientRequirements
  ): number {
    if (!provider.rateRange || !requirements.budget) {
      return 0.5;
    }

    const parsedRateRange = this.parseRateRange(provider.rateRange);
    const providerMin = parsedRateRange.min;
    const providerMax = parsedRateRange.max;
    const clientMin = requirements.budget.min;
    const clientMax = requirements.budget.max;

    // Handle currency conversion if needed (simplified for now)
    // In a real implementation, you'd want to convert currencies
    const providerCurrency = (provider.rateRange as any)?.currency || 'USD';
    const clientCurrency = requirements.budget.currency || 'USD';
    
    // For now, assume same currency or use a simple conversion
    let conversionRate = 1;
    if (providerCurrency !== clientCurrency) {
      // Simple conversion rates (in production, use a real currency API)
      const rates: { [key: string]: number } = {
        'INR': 83.5,
        'USD': 1,
        'EUR': 0.85,
        'GBP': 0.73,
      };
      conversionRate = (rates[clientCurrency] || 1) / (rates[providerCurrency] || 1);
    }

    const adjustedProviderMin = providerMin * conversionRate;
    const adjustedProviderMax = providerMax * conversionRate;

    // Perfect match: provider rate within client budget
    if (adjustedProviderMin >= clientMin && adjustedProviderMax <= clientMax) {
      return 1.0;
    }

    // Partial match: some overlap
    if ((adjustedProviderMin <= clientMax && adjustedProviderMax >= clientMin) ||
        (clientMin <= adjustedProviderMax && clientMax >= adjustedProviderMin)) {
      return 0.7;
    }

    // Provider too expensive
    if (adjustedProviderMin > clientMax) {
      return 0.2;
    }

    // Provider too cheap (might indicate quality concerns)
    if (adjustedProviderMax < clientMin * 0.5) {
      return 0.4;
    }

    return 0.5;
  }

  /**
   * Calculate experience compatibility score
   */
  private static calculateExperienceScore(
    provider: ProviderProfile,
    requirements: ClientRequirements
  ): number {
    const years = provider.yearsOfExperience || 0;

    // More experience generally better, but with diminishing returns
    if (years >= 10) return 1.0;
    if (years >= 7) return 0.9;
    if (years >= 5) return 0.8;
    if (years >= 3) return 0.7;
    if (years >= 1) return 0.6;
    
    return 0.4; // No experience
  }

  /**
   * Calculate specialities compatibility score
   */
  private static calculateSpecialitiesScore(
    provider: ProviderProfile,
    requirements: ClientRequirements
  ): number {
    if (!provider.subSpecialities || !requirements.specialities) {
      return 0.5;
    }

    const providerSpecialities = Array.isArray(provider.subSpecialities) 
      ? provider.subSpecialities 
      : [];
    const requiredSpecialities = requirements.specialities;

    if (providerSpecialities.length === 0 || requiredSpecialities.length === 0) {
      return 0.5;
    }

    // Count matching specialities
    const matches = requiredSpecialities.filter(reqSpec =>
      providerSpecialities.some(provSpec =>
        provSpec.toLowerCase().includes(reqSpec.toLowerCase()) ||
        reqSpec.toLowerCase().includes(provSpec.toLowerCase())
      )
    );

    const matchRatio = matches.length / requiredSpecialities.length;
    return Math.min(matchRatio, 1.0);
  }

  /**
   * Calculate location compatibility score
   */
  private static calculateLocationScore(
    provider: ProviderProfile,
    requirements: ClientRequirements
  ): number {
    if (!provider.location || !requirements.location) {
      return 0.5;
    }

    const providerLocation = provider.location.toLowerCase();
    const clientLocation = requirements.location.toLowerCase();

    // Exact match
    if (providerLocation === clientLocation) {
      return 1.0;
    }

    // Same country/region
    if (providerLocation.includes(clientLocation) || 
        clientLocation.includes(providerLocation)) {
      return 0.8;
    }

    // Remote work compatibility
    if (providerLocation.includes('remote') || 
        clientLocation.includes('remote')) {
      return 0.9;
    }

    return 0.3; // Different locations
  }

  /**
   * Calculate industry compatibility score
   */
  private static calculateIndustryScore(
    provider: ProviderProfile,
    requirements: ClientRequirements
  ): number {
    if (!provider.industryExpertise || !requirements.industry) {
      return 0.5;
    }

    const providerIndustries = Array.isArray(provider.industryExpertise) 
      ? provider.industryExpertise 
      : [];
    const requiredIndustries = requirements.industry;

    if (providerIndustries.length === 0 || requiredIndustries.length === 0) {
      return 0.5;
    }

    // Count matching industries
    const matches = requiredIndustries.filter(reqIndustry =>
      providerIndustries.some(provIndustry =>
        provIndustry.toLowerCase().includes(reqIndustry.toLowerCase()) ||
        reqIndustry.toLowerCase().includes(provIndustry.toLowerCase())
      )
    );

    const matchRatio = matches.length / requiredIndustries.length;
    return Math.min(matchRatio, 1.0);
  }

  /**
   * Generate human-readable reasons for the match
   */
  private static generateMatchReasons(
    provider: ProviderProfile,
    requirements: ClientRequirements,
    breakdown: MatchScore['breakdown']
  ): string[] {
    const reasons: string[] = [];

    if (breakdown.expertise >= 0.8) {
      reasons.push(`Strong expertise in ${provider.coreCapability || 'your domain'}`);
    }

    if (breakdown.availability >= 0.8) {
      reasons.push('High availability for your project timeline');
    }

    if (breakdown.rate >= 0.8) {
      reasons.push('Rate fits well within your budget range');
    }

    if (breakdown.experience >= 0.8) {
      reasons.push(`Experienced professional with ${provider.yearsOfExperience || 0} years`);
    }

    if (breakdown.specialities >= 0.7) {
      reasons.push('Specialized skills match your requirements');
    }

    if (breakdown.location >= 0.8) {
      reasons.push('Location compatible with your needs');
    }

    if (breakdown.industry >= 0.7) {
      reasons.push('Industry experience relevant to your project');
    }

    // Add skill match if available
    if (provider.subSpecialities && requirements.skills.length > 0) {
      const providerSkills = Array.isArray(provider.subSpecialities) ? provider.subSpecialities : [];
      const matchedSkill = requirements.skills.find(skill =>
        providerSkills.some(providerSkill =>
          providerSkill.toLowerCase().includes(skill.toLowerCase())
        )
      );
      if (matchedSkill) {
        reasons.push(`Has expertise in ${matchedSkill}`);
      }
    }

    // Add specific advisory type match if available
    if (provider.advisoryTypes && Array.isArray(provider.advisoryTypes) && provider.advisoryTypes.length > 0) {
      reasons.push(`Offers ${provider.advisoryTypes[0]} advisory services`);
    }

    return reasons;
  }

  /**
   * Create a match between client and provider
   */
  static async createMatch(
    clientId: string,
    providerId: string,
    score: number,
    reasons: string[]
  ) {
    try {
      const match = await prisma.match.create({
        data: {
          clientId,
          providerId,
          status: 'PENDING',
          matchScore: score,
          matchReasons: reasons,
        },
      });

      // Create notification for provider
      await this.createMatchNotification(providerId, clientId, score);

      return match;
    } catch (error) {
      console.error('Error creating match:', error);
      throw new Error('Failed to create match');
    }
  }

  /**
   * Create notification for new match
   */
  private static async createMatchNotification(
    providerId: string,
    clientId: string,
    score: number
  ) {
    try {
      const client = await prisma.user.findUnique({
        where: { id: clientId },
        select: { name: true, email: true },
      });

      const notification = await prisma.notification.create({
        data: {
          userId: providerId,
          type: 'match',
          title: 'New Client Match',
          message: `You have a new potential client match (${Math.round(score * 100)}% compatibility)${client?.name ? ` with ${client.name}` : ''}. Review the match to start collaborating.`,
          data: {
            clientId,
            matchScore: score,
            clientName: client?.name,
            clientEmail: client?.email,
          },
        },
      });

      // Trigger real-time notification
      const { pusherServer } = await import('@/lib/pusher');
      const channelName = `private-user-${providerId}`;
      await pusherServer.trigger(channelName, 'new-notification', notification);

    } catch (error) {
      console.error('Error creating match notification:', error);
    }
  }

  /**
   * Get match recommendations for a provider
   */
  static async getProviderRecommendations(
    providerId: string,
    limit: number = 5
  ) {
    try {
      // Get clients who might be interested in this provider's expertise
      const provider = await prisma.providerProfile.findUnique({
        where: { userId: providerId },
        include: {
          user: {
            select: { id: true, name: true, email: true },
          },
        },
      });

      if (!provider) {
        throw new Error('Provider not found');
      }

      // Find clients with matching requirements
      const clients = await prisma.clientRequirements.findMany({
        where: {
          // Add filters based on provider expertise
        },
        include: {
          user: {
            select: { id: true, name: true, email: true },
          },
        },
        take: limit,
      });

      return clients.map(client => ({
        clientId: client.userId,
        clientName: client.user.name,
        clientEmail: client.user.email,
        requirements: client,
        potentialScore: this.calculatePotentialMatchScore(provider as any, client),
      }));
    } catch (error) {
      console.error('Error getting provider recommendations:', error);
      throw new Error('Failed to get recommendations');
    }
  }

  /**
   * Calculate potential match score for recommendations
   */
  private static calculatePotentialMatchScore(
    provider: ProviderProfile,
    requirements: any
  ): number {
    // Simplified scoring for recommendations
    let score = 0.5;

    if (provider.coreCapability && requirements.projectType) {
      if (provider.coreCapability.toLowerCase().includes(requirements.projectType.toLowerCase())) {
        score += 0.3;
      }
    }

    if (provider.yearsOfExperience && provider.yearsOfExperience >= 5) {
      score += 0.2;
    }

    return Math.min(score, 1.0);
  }
}
