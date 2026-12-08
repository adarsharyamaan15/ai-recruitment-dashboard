import { prisma } from '@/lib/prisma';
import type { MatchmakingDomainId } from '@/lib/inferMatchmakingDomain';
import { providerMatchesDomain } from '@/lib/provider-domain-match';
import { providerRateToInrForCompare } from '@/lib/rate-inr-normalize';

export interface ClientRequirements {
  projectType: string;
  projectDescription?: string;
  primaryGoals?: string;
  targetAudience?: string;
  expertise: string;
  skills: string[];
  specialities: string[];
  industry: string[];
  tools: string[];
  techStack?: string;
  budget: {
    min: number;
    max: number;
    currency: string;
  };
  timeline: string;
  location: string;
  timezone?: string;
  startDate?: string;
  companyStage?: string;
  serviceType?: string;
  constraints?: string;
  links?: string;
  priceRange?: string;
  priceSub?: string;
}

interface MatchScore {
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
  provider: {
    id: string;
    name: string;
    email: string;
    profile: {
      coreCapability: string;
      yearsOfExperience: number;
      location: string;
      rateRange: { min: number; max: number };
      generalAvailability: string;
      bio: string;
      positioningStatement: string;
      subSpecialities: string[];
      industryExpertise: string[];
    };
  };
}

export class SimpleHybridMatchmaking {
  private static readonly WEIGHTS = {
    domain: 0.18,
    skills: 0.14,
    experience: 0.09,
    availability: 0.06,
    rate: 0.08,
    projectFit: 0.45,
  };

  private static readonly DOMAIN_IDS: MatchmakingDomainId[] = [
    'tech',
    'strategy',
    'finance',
    'marketing',
    'entrepreneurship',
    'creative',
    'general',
  ];

  private static resolveDomain(expertise: string): MatchmakingDomainId {
    const e = expertise.toLowerCase().trim();
    return SimpleHybridMatchmaking.DOMAIN_IDS.includes(e as MatchmakingDomainId)
      ? (e as MatchmakingDomainId)
      : 'general';
  }

  /**
   * Simplified hybrid matching that's more reliable
   */
  static async findMatches(
    clientId: string,
    requirements: ClientRequirements,
    limit: number = 4
  ): Promise<MatchScore[]> {
    try {
      const domainTag = SimpleHybridMatchmaking.resolveDomain(requirements.expertise);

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
          yearsOfExperience: 'desc',
        },
        take: 100,
      });

      if (providers.length === 0) {
        return [];
      }

      const inDomainExperts =
        domainTag === 'general'
          ? providers
          : providers.filter((p) => providerMatchesDomain(p, domainTag));

      const pool =
        domainTag !== 'general' && inDomainExperts.length >= Math.max(limit, 2)
          ? inDomainExperts
          : providers;

      const scoredProviders = pool.map((provider) => {
        const inDomain =
          domainTag === 'general' || providerMatchesDomain(provider, domainTag);

        const breakdown = {
          domain: this.calculateDomainScore(provider, requirements, inDomain),
          skills: this.calculateSkillsScore(provider, requirements),
          experience: this.calculateExperienceScore(provider, requirements),
          availability: this.calculateAvailabilityScore(provider, requirements),
          rate: this.calculateRateScore(provider, requirements),
          projectFit: this.calculateProjectFitScore(provider, requirements),
        };

        let total = Object.entries(breakdown).reduce((sum, [key, score]) => {
          return sum + score * this.WEIGHTS[key as keyof typeof this.WEIGHTS];
        }, 0);

        if (domainTag !== 'general' && inDomain) {
          total = Math.min(1, total + 0.055);
        }
        if (domainTag !== 'general' && !inDomain) {
          total *= 0.78;
        }

        total = Math.round(total * 1000) / 1000;

        return {
          provider,
          score: total,
          breakdown: { ...breakdown, total },
        };
      });

      const topMatches = scoredProviders
        .sort((a, b) => b.score - a.score)
        .filter((match) => match.score > 0.38)
        .slice(0, limit);

      // Convert to MatchScore format with enriched provider data
      const matches: MatchScore[] = topMatches.map(match => ({
        providerId: match.provider.userId,
        score: match.score,
        breakdown: match.breakdown,
        reasons: this.generateMatchReasons(match.provider, requirements, match.breakdown),
        provider: {
          id: match.provider.userId,
          name: match.provider.user.name || 'Unknown',
          email: match.provider.user.email,
          image: match.provider.profileImageUrl || null,
          profile: {
            coreCapability: match.provider.coreCapability || 'Expert',
            yearsOfExperience: match.provider.yearsOfExperience || 0,
            location: match.provider.location || 'Remote',
            rateRange: this.parseRateRange(match.provider.rateRange),
            generalAvailability: match.provider.generalAvailability || 'Flexible',
            bio: match.provider.bio || '',
            positioningStatement: match.provider.positioningStatement || '',
            subSpecialities: Array.isArray(match.provider.subSpecialities) ? match.provider.subSpecialities as string[] : [],
            industryExpertise: Array.isArray(match.provider.industryExpertise) ? match.provider.industryExpertise as string[] : [],
            profileImageUrl: match.provider.profileImageUrl || null,
          },
        },
      }));

      return matches;
    } catch (error) {
      console.error('Error in simple hybrid matchmaking:', error);
      throw new Error('Failed to find matches');
    }
  }

  private static calculateDomainScore(
    provider: any,
    requirements: ClientRequirements,
    inDomainPool: boolean
  ): number {
    const requiredExpertise = (requirements.expertise || 'general').toLowerCase();

    if (inDomainPool && requiredExpertise !== 'general') {
      return 0.92;
    }

    if (!provider.coreCapability || !requirements.expertise) {
      return 0.35;
    }

    const providerCapability = provider.coreCapability.toLowerCase();

    if (providerCapability === requiredExpertise) {
      return 0.88;
    }

    if (
      providerCapability.includes(requiredExpertise) ||
      requiredExpertise.includes(providerCapability)
    ) {
      return 0.78;
    }

    const hasProjectDetails = !!(
      requirements.projectDescription ||
      requirements.primaryGoals ||
      requirements.techStack
    );

    if (hasProjectDetails) {
      return 0.52;
    }

    let bioMatchScore = 0;
    if (provider.bio) {
      const bioWords = provider.bio.toLowerCase().split(/\s+/);
      const expertiseWords = requiredExpertise.split(/\s+/);
      const matchCount = expertiseWords.filter((word) => bioWords.includes(word)).length;
      bioMatchScore = Math.min(matchCount / Math.max(expertiseWords.length, 1), 1.0);
    }

    return Math.max(0.35, bioMatchScore);
  }

  private static extractKeyTerms(text: string): string[] {
    // Extract meaningful terms from text, filtering out common words
    const commonWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
      'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
      'will', 'would', 'could', 'should', 'may', 'might', 'can', 'this', 'that', 'these', 'those'
    ]);
    
    return text
      .split(/\s+/)
      .map(word => word.replace(/[^\w]/g, '').toLowerCase())
      .filter(word => word.length > 2 && !commonWords.has(word))
      .filter((word, index, arr) => arr.indexOf(word) === index); // Remove duplicates
  }

  private static calculateSkillsScore(provider: any, requirements: ClientRequirements): number {
    if (!requirements.skills || requirements.skills.length === 0) return 0.5;
    if (!provider.subSpecialities) return 0.3;

    const providerSkills = Array.isArray(provider.subSpecialities) ? provider.subSpecialities : [];
    const requiredSkills = requirements.skills;

    // Basic skill matching
    const basicMatches = requiredSkills.filter(skill =>
      providerSkills.some((providerSkill: string) =>
        providerSkill.toLowerCase().includes(skill.toLowerCase()) ||
        skill.toLowerCase().includes(providerSkill.toLowerCase())
      )
    );

    const basicScore = basicMatches.length / requiredSkills.length;

    // Enhanced matching using project description and tech stack
    let projectSkillScore = 0;
    const projectText = [
      requirements.projectDescription || '',
      requirements.primaryGoals || '',
      requirements.techStack || '',
      requirements.constraints || ''
    ].join(' ').toLowerCase();

    if (projectText.trim()) {
      const projectTerms = this.extractKeyTerms(projectText);
      const providerText = [
        provider.bio || '',
        provider.positioningStatement || '',
        provider.coreCapability || '',
        ...providerSkills
      ].join(' ').toLowerCase();

      const providerTerms = this.extractKeyTerms(providerText);
      
      // Find technical terms and skills mentioned in project
      const technicalTerms = projectTerms.filter(term => 
        this.isTechnicalTerm(term) || this.isSkillTerm(term)
      );

      if (technicalTerms.length > 0) {
        const commonTechnicalTerms = technicalTerms.filter(term => 
          providerTerms.includes(term)
        );
        projectSkillScore = commonTechnicalTerms.length / technicalTerms.length;
      }
    }

    // Combine basic skill matching with project-specific skill matching
    const enhancedScore = Math.min(1.0, basicScore + (projectSkillScore * 0.4));
    
    return enhancedScore;
  }

  private static isTechnicalTerm(term: string): boolean {
    const technicalKeywords = [
      'javascript', 'python', 'react', 'node', 'vue', 'angular', 'typescript',
      'java', 'c++', 'c#', 'php', 'ruby', 'go', 'rust', 'swift', 'kotlin',
      'html', 'css', 'sass', 'scss', 'less', 'bootstrap', 'tailwind',
      'mongodb', 'mysql', 'postgresql', 'redis', 'elasticsearch',
      'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform',
      'api', 'rest', 'graphql', 'microservices', 'serverless',
      'machine', 'learning', 'ai', 'data', 'analytics', 'blockchain'
    ];
    
    return technicalKeywords.some(keyword => 
      term.includes(keyword) || keyword.includes(term)
    );
  }

  private static isSkillTerm(term: string): boolean {
    const skillKeywords = [
      'development', 'programming', 'coding', 'software', 'web', 'mobile',
      'frontend', 'backend', 'fullstack', 'devops', 'cloud', 'database',
      'design', 'ui', 'ux', 'product', 'management', 'marketing',
      'sales', 'business', 'strategy', 'consulting', 'analytics'
    ];
    
    return skillKeywords.some(keyword => 
      term.includes(keyword) || keyword.includes(term)
    );
  }

  private static calculateExperienceScore(provider: any, requirements: ClientRequirements): number {
    const years = provider.yearsOfExperience || 0;
    
    if (years >= 10) return 1.0;
    if (years >= 7) return 0.9;
    if (years >= 5) return 0.8;
    if (years >= 3) return 0.7;
    if (years >= 1) return 0.6;
    
    return 0.4;
  }

  private static calculateAvailabilityScore(provider: any, requirements: ClientRequirements): number {
    if (!provider.generalAvailability) return 0.5;

    const availability = provider.generalAvailability.toLowerCase();
    
    if (availability.includes('full-time') || availability.includes('immediately')) return 1.0;
    if (availability.includes('part-time') || availability.includes('flexible')) return 0.8;
    if (availability.includes('limited') || availability.includes('specific')) return 0.6;
    
    return 0.5;
  }

  private static calculateRateScore(provider: any, requirements: ClientRequirements): number {
    if (!provider.rateRange || !requirements.budget) return 0.55;

    const parsedRateRange = this.parseRateRange(provider.rateRange);
    let providerMin = parsedRateRange.min;
    let providerMax = parsedRateRange.max;
    const clientMin = requirements.budget.min;
    const clientMax = requirements.budget.max;

    if (requirements.budget.currency === 'INR') {
      const inr = providerRateToInrForCompare(providerMin, providerMax);
      providerMin = inr.min;
      providerMax = inr.max;
    }

    if (providerMin >= clientMin && providerMax <= clientMax) return 1.0;

    if (providerMin <= clientMax && providerMax >= clientMin) return 0.78;

    if (providerMin > clientMax) return 0.28;

    if (providerMax < clientMin * 0.5) return 0.45;

    return 0.55;
  }

  private static parseRateRange(rateRange: any): { min: number; max: number } {
    if (!rateRange) return { min: 0, max: 0 };
    
    if (typeof rateRange === 'object' && rateRange.min !== undefined && rateRange.max !== undefined) {
      return {
        min: typeof rateRange.min === 'number' ? rateRange.min : 0,
        max: typeof rateRange.max === 'number' ? rateRange.max : 0,
      };
    }
    
    return { min: 0, max: 0 };
  }

  private static calculateProjectFitScore(provider: any, requirements: ClientRequirements): number {
    // This method analyzes how well the provider matches the specific project requirements
    // Project details are now the PRIMARY factor in matching
    let totalScore = 0;
    let scoreCount = 0;
    let weightedScore = 0;
    let totalWeight = 0;

    // 1. Project Description Analysis (HIGHEST PRIORITY - 30% weight)
    if (requirements.projectDescription) {
      const projectTerms = this.extractKeyTerms(requirements.projectDescription.toLowerCase());
      const providerText = [
        provider.bio || '',
        provider.positioningStatement || '',
        provider.coreCapability || '',
        ...(Array.isArray(provider.subSpecialities) ? provider.subSpecialities : [])
      ].join(' ').toLowerCase();

      const providerTerms = this.extractKeyTerms(providerText);
      const commonTerms = projectTerms.filter(term => providerTerms.includes(term));
      const descriptionScore = projectTerms.length > 0 ? commonTerms.length / projectTerms.length : 0.3;
      
      // Enhanced scoring for exact matches
      const exactMatches = projectTerms.filter(term => 
        providerTerms.some(providerTerm => providerTerm === term)
      );
      const exactMatchBonus = exactMatches.length / Math.max(projectTerms.length, 1) * 0.3;
      
      const finalScore = Math.min(1.0, descriptionScore + exactMatchBonus);
      weightedScore += finalScore * 0.30;
      totalWeight += 0.30;
      scoreCount++;
    }

    // 2. Primary Goals Analysis (HIGH PRIORITY - 25% weight)
    if (requirements.primaryGoals) {
      const goalsTerms = this.extractKeyTerms(requirements.primaryGoals.toLowerCase());
      const providerText = [
        provider.bio || '',
        provider.positioningStatement || '',
        provider.coreCapability || ''
      ].join(' ').toLowerCase();

      const providerTerms = this.extractKeyTerms(providerText);
      const commonTerms = goalsTerms.filter(term => providerTerms.includes(term));
      const goalsScore = goalsTerms.length > 0 ? commonTerms.length / goalsTerms.length : 0.3;
      
      weightedScore += goalsScore * 0.25;
      totalWeight += 0.25;
      scoreCount++;
    }

    // 3. Tech Stack Analysis (HIGH PRIORITY - 20% weight)
    if (requirements.techStack) {
      const techTerms = this.extractKeyTerms(requirements.techStack.toLowerCase());
      const providerText = [
        provider.bio || '',
        provider.positioningStatement || '',
        ...(Array.isArray(provider.subSpecialities) ? provider.subSpecialities : [])
      ].join(' ').toLowerCase();

      const providerTerms = this.extractKeyTerms(providerText);
      const commonTerms = techTerms.filter(term => providerTerms.includes(term));
      const techScore = techTerms.length > 0 ? commonTerms.length / techTerms.length : 0.3;
      
      // Bonus for technical term matches
      const technicalMatches = techTerms.filter(term => 
        this.isTechnicalTerm(term) && providerTerms.includes(term)
      );
      const techBonus = technicalMatches.length / Math.max(techTerms.length, 1) * 0.2;
      
      const finalTechScore = Math.min(1.0, techScore + techBonus);
      weightedScore += finalTechScore * 0.20;
      totalWeight += 0.20;
      scoreCount++;
    }

    // 4. Target Audience Analysis (MEDIUM PRIORITY - 10% weight)
    if (requirements.targetAudience) {
      const audienceTerms = this.extractKeyTerms(requirements.targetAudience.toLowerCase());
      const providerText = [
        provider.bio || '',
        provider.positioningStatement || '',
        ...(Array.isArray(provider.industryExpertise) ? provider.industryExpertise : [])
      ].join(' ').toLowerCase();

      const providerTerms = this.extractKeyTerms(providerText);
      const commonTerms = audienceTerms.filter(term => providerTerms.includes(term));
      const audienceScore = audienceTerms.length > 0 ? commonTerms.length / audienceTerms.length : 0.3;
      
      weightedScore += audienceScore * 0.10;
      totalWeight += 0.10;
      scoreCount++;
    }

    // 5. Company Stage Analysis (MEDIUM PRIORITY - 8% weight)
    if (requirements.companyStage) {
      const stageScore = this.analyzeCompanyStageMatch(provider, requirements.companyStage);
      weightedScore += stageScore * 0.08;
      totalWeight += 0.08;
      scoreCount++;
    }

    // 6. Service Type Analysis (MEDIUM PRIORITY - 7% weight)
    if (requirements.serviceType) {
      const serviceScore = this.analyzeServiceTypeMatch(provider, requirements.serviceType);
      weightedScore += serviceScore * 0.07;
      totalWeight += 0.07;
      scoreCount++;
    }

    // Return weighted average score or default if no criteria available
    if (totalWeight > 0) {
      const base = Math.min(1.0, weightedScore / totalWeight);
      return Math.min(1, base * 1.04 + 0.03);
    }

    return 0.28;
  }

  private static analyzeCompanyStageMatch(provider: any, companyStage: string): number {
    const stage = companyStage.toLowerCase();
    const providerText = [
      provider.bio || '',
      provider.positioningStatement || '',
      provider.coreCapability || ''
    ].join(' ').toLowerCase();

    // Define stage-specific keywords
    const stageKeywords = {
      'startup': ['startup', 'early', 'stage', 'founding', 'launch', 'mvp', 'pilot'],
      'growth': ['growth', 'scaling', 'expansion', 'scale', 'growing'],
      'enterprise': ['enterprise', 'large', 'corporation', 'enterprise', 'fortune'],
      'established': ['established', 'mature', 'stable', 'proven']
    };

    const keywords = stageKeywords[stage as keyof typeof stageKeywords] || [];
    if (keywords.length === 0) return 0.5;

    const matches = keywords.filter(keyword => providerText.includes(keyword));
    return matches.length / keywords.length;
  }

  private static analyzeServiceTypeMatch(provider: any, serviceType: string): number {
    const service = serviceType.toLowerCase();
    const providerText = [
      provider.bio || '',
      provider.positioningStatement || '',
      provider.coreCapability || ''
    ].join(' ').toLowerCase();

    // Define service-specific keywords
    const serviceKeywords = {
      'consulting': ['consulting', 'advisor', 'strategy', 'guidance'],
      'development': ['development', 'coding', 'programming', 'software'],
      'design': ['design', 'ui', 'ux', 'visual', 'creative'],
      'marketing': ['marketing', 'promotion', 'branding', 'advertising'],
      'analytics': ['analytics', 'data', 'insights', 'metrics', 'analysis']
    };

    const keywords = serviceKeywords[service as keyof typeof serviceKeywords] || [];
    if (keywords.length === 0) return 0.5;

    const matches = keywords.filter(keyword => providerText.includes(keyword));
    return matches.length / keywords.length;
  }

  private static generateMatchReasons(
    provider: any,
    requirements: ClientRequirements,
    breakdown: {
      domain: number;
      skills: number;
      experience: number;
      availability: number;
      rate: number;
      projectFit: number;
      total: number;
    }
  ): string[] {
    const briefParts = [
      requirements.projectDescription,
      requirements.primaryGoals,
      requirements.techStack,
      requirements.targetAudience,
      requirements.constraints,
    ]
      .filter((s): s is string => typeof s === 'string' && s.trim().length > 0);
    const brief = briefParts.join(' \n ').toLowerCase();

    const providerChunks = [
      provider.bio,
      provider.positioningStatement,
      provider.coreCapability,
      ...(Array.isArray(provider.subSpecialities) ? provider.subSpecialities : []),
      ...(Array.isArray(provider.industryExpertise) ? provider.industryExpertise : []),
    ]
      .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      .join(' \n ')
      .toLowerCase();

    const briefTerms = this.extractKeyTerms(brief).filter((t) => t.length > 3);
    const overlap = briefTerms.filter((t) => providerChunks.includes(t));
    const reasons: string[] = [];

    if (overlap.length > 0) {
      const show = overlap.slice(0, 5).join('", "');
      reasons.push(
        `Your brief emphasizes "${show}" — their profile uses the same language in capabilities and background.`
      );
    }

    const subs = Array.isArray(provider.subSpecialities)
      ? (provider.subSpecialities as string[])
      : [];
    const subHits = subs.filter((s) => {
      const sl = s.toLowerCase();
      return briefTerms.some((t) => sl.includes(t) || t.includes(sl.slice(0, Math.min(6, sl.length))));
    });
    if (subHits.length > 0) {
      reasons.push(
        `Sub-specialities ${subHits.slice(0, 4).join(', ')} map to topics you raised.`
      );
    }

    if (provider.coreCapability) {
      reasons.push(
        `Primary focus "${provider.coreCapability}" sits in the ${requirements.expertise} lane you filtered for.`
      );
    }

    const pos = (provider.positioningStatement || '').trim();
    if (pos.length > 24) {
      const clip = pos.length > 200 ? `${pos.slice(0, 197)}…` : pos;
      reasons.push(`How they describe their work: "${clip}"`);
    }

    const industries = Array.isArray(provider.industryExpertise)
      ? (provider.industryExpertise as string[])
      : [];
    if (industries.length > 0) {
      reasons.push(`Sector exposure: ${industries.slice(0, 4).join(', ')}.`);
    }

    const y = provider.yearsOfExperience || 0;
    if (y >= 1) {
      reasons.push(
        `${y} years in role — useful for the depth you described in your request.`
      );
    }

    const avail = (provider.generalAvailability || '').trim();
    if (avail) {
      reasons.push(`Availability note: ${avail}.`);
    }

    const deduped = [...new Set(reasons)];
    return deduped.length > 0 ? deduped.slice(0, 7) : ['Profile aligns with your brief; review full bio for fit.'];
  }
}
