import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ProviderStatus } from "@prisma/client";
import { getOpenAI } from "@/lib/openai";

// Format name as "FirstInitial. Lastname"
function formatDisplayName(name: string): string {
  if (!name || typeof name !== 'string') return 'Expert';
  const parts = name.trim().split(' ');
  if (parts.length < 2) return name;
  const firstInitial = parts[0][0].toUpperCase();
  const lastName = parts[parts.length - 1];
  return `${firstInitial}. ${lastName}`;
}

// Check if email indicates a test/dummy user
function isTestOrDummyUser(email: string | null | undefined): boolean {
  if (!email) return true; // No email = likely dummy
  const emailLower = email.toLowerCase();
  const testPatterns = [
    'test@',
    'dummy@',
    'fake@',
    'sample@',
    'example@',
    'demo@',
    'temp@',
    'temporary@',
    '@test.',
    '@example.',
    '@dummy.',
  ];
  return testPatterns.some(pattern => emailLower.includes(pattern));
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("query") || "").trim();

    console.log(`Landing search called with query: "${query}"`);

    // Get only approved experts from database, excluding test/dummy users
    const experts = await prisma.providerProfile.findMany({
      where: {
        status: ProviderStatus.APPROVED,
        isApproved: true,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    // Additional filter to remove test/dummy users by email pattern
    const realExperts = experts.filter(expert => {
      // Must have a user
      if (!expert.user) return false;
      // Must not be a test/dummy user
      if (isTestOrDummyUser(expert.user.email)) return false;
      // Must have a real profile image (exclude profiles without uploaded image)
      if (!expert.profileImageUrl || !expert.profileImageUrl.trim()) return false;
      return true;
    });

    console.log(`Found ${realExperts.length} approved real experts in database (filtered from ${experts.length} total)`);

    // Always return at least some experts - never return empty
    if (realExperts.length === 0) {
      console.log('No approved real experts found in database');
      return NextResponse.json({ experts: [] });
    }

    let topExperts: typeof realExperts = [];
    
    if (!query || query.trim() === '') {
      // If no query, return 4 random experts
      const shuffled = realExperts.sort(() => 0.5 - Math.random());
      topExperts = shuffled.slice(0, Math.min(4, realExperts.length));
      console.log('No query provided, returning random experts');
    } else {
      // Score experts based on query relevance
      const queryLower = query.toLowerCase();
      const queryWords = queryLower.split(/\s+/).filter(w => w.length > 2); // Filter out short words
      
      const scoredExperts = realExperts.map(expert => {
        let score = 0;
        const expertText = [
          expert.coreCapability || '',
          expert.positioningStatement || '',
          expert.bio || '',
          expert.expertise || '',
          Array.isArray(expert.subSpecialities) ? expert.subSpecialities.join(' ') : '',
          Array.isArray(expert.industryExpertise) ? expert.industryExpertise.join(' ') : '',
        ].join(' ').toLowerCase();

        // Count keyword matches
        queryWords.forEach(word => {
          if (expertText.includes(word)) {
            score += 10;
          }
        });

        // Boost score for exact domain match
        const expertDomain = expert.coreCapability?.toLowerCase();
        if (expertDomain && queryLower.includes(expertDomain)) {
          score += 50;
        }
        if (expertDomain && expertDomain.includes(queryLower)) {
          score += 30;
        }

        // Boost for positioning statement match
        if (expert.positioningStatement?.toLowerCase().includes(queryLower)) {
          score += 20;
        }

        // Boost for bio match
        if (expert.bio?.toLowerCase().includes(queryLower)) {
          score += 15;
        }

        return { expert, score };
      });

      // Sort by score (highest first)
      scoredExperts.sort((a, b) => b.score - a.score);

      // Try AI classification for better domain matching
      let domainExperts = [] as typeof realExperts;
      // Optional AI domain classification; keyword scoring above is the fallback.
      const openai = getOpenAI();
      if (openai) {
      try {
        const completion = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `You are a domain classifier. Classify the user's search query into exactly one of these 6 domains: tech, finance, marketing, creative, entrepreneurship, strategy.

Examples:
- "artificial intelligence", "software development", "coding" → tech
- "financial planning", "investment", "accounting" → finance  
- "digital marketing", "social media", "advertising" → marketing
- "design", "branding", "creative writing" → creative
- "startup", "business development", "scaling" → entrepreneurship
- "business strategy", "consulting", "management" → strategy

Return only the domain name, nothing else.`
            },
            {
              role: "user", 
              content: query
            }
          ],
          max_tokens: 10,
          temperature: 0.1,
        });

        const classifiedDomain = completion.choices[0]?.message?.content?.trim().toLowerCase();
        console.log(`Query "${query}" classified as domain: "${classifiedDomain}"`);

        // Get experts from the classified domain (flexible matching)
        domainExperts = realExperts.filter(expert => {
          const expertDomain = expert.coreCapability?.toLowerCase();
          if (!expertDomain) return false;
          
          // Exact match
          if (expertDomain === classifiedDomain) return true;
          
          // Flexible matching for common variations
          if (classifiedDomain === 'finance' && expertDomain === 'finances') return true;
          if (classifiedDomain === 'finances' && expertDomain === 'finance') return true;
          if (classifiedDomain === 'marketing' && expertDomain === 'marketing') return true;
          if (classifiedDomain === 'strategy' && expertDomain === 'strategy') return true;
          if (classifiedDomain === 'tech' && expertDomain === 'tech') return true;
          if (classifiedDomain === 'creative' && expertDomain === 'creative') return true;
          if (classifiedDomain === 'entrepreneurship' && expertDomain === 'entrepreneurship') return true;
          
          return false;
        });

        console.log(`Found ${domainExperts.length} experts in classified domain "${classifiedDomain}"`);
      } catch (error) {
        console.error('Error classifying query with ChatGPT:', error);
      }
      }

      // Prioritize domain experts if found, otherwise use scored experts
      if (domainExperts.length > 0) {
        // Score domain experts and take top matches
        const scoredDomainExperts = domainExperts.map(expert => {
          const match = scoredExperts.find(s => s.expert.userId === expert.userId);
          return { expert, score: match?.score || 0 };
        });
        scoredDomainExperts.sort((a, b) => b.score - a.score);
        topExperts = scoredDomainExperts.slice(0, Math.min(4, scoredDomainExperts.length)).map(s => s.expert);
        
        // If we need more, fill with other high-scoring experts
        if (topExperts.length < 4) {
          const remaining = scoredExperts
            .filter(s => !topExperts.some((t: typeof realExperts[0]) => t.userId === s.expert.userId))
            .slice(0, 4 - topExperts.length)
            .map(s => s.expert);
          topExperts = [...topExperts, ...remaining];
        }
      } else {
        // Use top-scored experts
        topExperts = scoredExperts
          .slice(0, Math.min(4, scoredExperts.length))
          .map(s => s.expert);
      }

      // If still no experts (shouldn't happen), return random ones
      if (topExperts.length === 0) {
        const shuffled = realExperts.sort(() => 0.5 - Math.random());
        topExperts = shuffled.slice(0, Math.min(4, realExperts.length));
        console.log('Fallback: returning random experts');
      } else {
        console.log(`Returning ${topExperts.length} closest matching experts for query: "${query}"`);
      }
    }

    console.log(`Selected ${topExperts.length} experts for query: "${query}"`);

    // Format experts for API response
    const formattedExperts = topExperts.map((expert, idx) => {
      const baseScore = Math.max(75, 100 - (idx * 5)); // 75-100 range
      const match = Math.min(99, baseScore);

      // Safely parse JSON fields
      const topExperiences = Array.isArray(expert.topExperiences) ? expert.topExperiences : [];
      const subSpecialities = Array.isArray(expert.subSpecialities) ? expert.subSpecialities : [];
      const industryExpertise = Array.isArray(expert.industryExpertise) ? expert.industryExpertise : [];
      const languages = Array.isArray(expert.languages) ? expert.languages : [];
      const experience = expert.experience || null;
      const bioText = typeof expert.bio === "string" ? expert.bio.trim() : "";

      return {
        id: expert.userId,
        name: formatDisplayName(expert.user?.name || 'Expert'),
        title: expert.coreCapability || expert.positioningStatement || 'Consultant',
        // Prefer AI-generated bullet-point bio for landing cards; fall back to positioningStatement
        description: bioText || expert.positioningStatement || 'Experienced professional with proven track record',
        positioningStatement: expert.positioningStatement || null,
        achievements: topExperiences,
        imageUrl: (expert.profileImageUrl && expert.profileImageUrl.trim()) || '/images/person1.png',
        match,
        // Enriched provider fields
        coreCapability: expert.coreCapability,
        subSpecialities: subSpecialities,
        industryExpertise: industryExpertise,
        yearsOfExperience: expert.yearsOfExperience,
        languages: languages,
        engagementType: expert.engagementType,
        generalAvailability: expert.generalAvailability,
        experience: experience,
        topExperiences: topExperiences,
      };
    });

    console.log(`Returning ${formattedExperts.length} formatted experts`);
    return NextResponse.json({ experts: formattedExperts });
  } catch (error) {
    console.error('Landing search error:', error);
    // On error, try to return at least some experts from database
    try {
      const fallbackExperts = await prisma.providerProfile.findMany({
        where: {
          status: ProviderStatus.APPROVED,
          isApproved: true,
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
        take: 4,
        orderBy: { updatedAt: 'desc' },
      });
      
      const filtered = fallbackExperts.filter(expert => 
        expert.user &&
        !isTestOrDummyUser(expert.user.email) &&
        expert.profileImageUrl &&
        expert.profileImageUrl.trim()
      );
      
      if (filtered.length > 0) {
        const formatted = filtered.slice(0, 4).map((expert, idx) => ({
          id: expert.userId,
          name: formatDisplayName(expert.user?.name || 'Expert'),
          title: expert.coreCapability || expert.positioningStatement || 'Consultant',
          description: expert.positioningStatement || 'Experienced professional with proven track record',
          achievements: Array.isArray(expert.topExperiences) ? expert.topExperiences : [],
          imageUrl: (expert.profileImageUrl && expert.profileImageUrl.trim()) || '/images/person1.png',
          match: Math.max(75, 100 - (idx * 5)),
          coreCapability: expert.coreCapability,
          subSpecialities: Array.isArray(expert.subSpecialities) ? expert.subSpecialities : [],
          industryExpertise: Array.isArray(expert.industryExpertise) ? expert.industryExpertise : [],
          yearsOfExperience: expert.yearsOfExperience,
          languages: Array.isArray(expert.languages) ? expert.languages : [],
          engagementType: expert.engagementType,
          generalAvailability: expert.generalAvailability,
          experience: expert.experience || null,
          topExperiences: Array.isArray(expert.topExperiences) ? expert.topExperiences : [],
        }));
        return NextResponse.json({ experts: formatted });
      }
    } catch (fallbackError) {
      console.error('Fallback expert fetch also failed:', fallbackError);
    }
    // Last resort: return empty array (but UI should handle this gracefully)
    return NextResponse.json({ experts: [] });
  }
}



