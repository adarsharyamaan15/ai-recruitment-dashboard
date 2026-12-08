import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const expertise = searchParams.get('expertise') || '';
    const status = searchParams.get('status') || '';
    const location = searchParams.get('location') || '';
    const mainDomain = searchParams.get('mainDomain') || '';
    const industry = searchParams.get('industry') || '';
    const experienceLevel = searchParams.get('experienceLevel') || '';
    const rateRange = searchParams.get('rateRange') || '';
    const availability = searchParams.get('availability') || '';
    const languages = searchParams.get('languages') || '';
    const advisoryTypes = searchParams.get('advisoryTypes') || '';
    const engagementModels = searchParams.get('engagementModels') || '';
    const minRating = searchParams.get('minRating') || '';
    const maxRate = searchParams.get('maxRate') || '';
    const minExperience = searchParams.get('minExperience') || '';

    // Get all matches for the current user
    const matches = await prisma.match.findMany({
      where: {
        clientId: session.user.id,
      },
      include: {
        provider: {
          include: {
            providerProfile: true,
          },
        },
      },
    });

    // Transform matches to include all necessary data
    let experts = matches.map((match) => {
      const profile = match.provider.providerProfile;
      const experience = profile?.experience as any;
      const rateRangeData = profile?.rateRange as any;
      const industryData = profile?.industry as any;
      const languagesData = profile?.languages as any;
      const advisoryTypesData = profile?.advisoryTypes as any;
      const engagementModelsData = profile?.engagementModels as any;

      return {
        id: match.provider.id,
        userId: match.provider.id,
        name: match.provider.name || 'Unknown',
        email: match.provider.email,
        bio: profile?.bio || '',
        experience: profile?.yearsOfExperience?.toString() || '0',
        expertise: profile?.expertise || '',
        location: profile?.location || '',
        socials: profile?.socials || {},
        videoUrl: profile?.videoUrl || '',
        profileImage: '', // Add profile image logic if available
        status: profile?.status?.toLowerCase() || 'unknown',
        rating: 4.5, // Add rating logic if available
        reviewCount: 0, // Add review count logic if available
        matchScore: 85, // Add match score logic if available
        rateRange: rateRangeData ? `${rateRangeData.min || 0}-${rateRangeData.max || 0} ${rateRangeData.currency || 'USD'}` : '',
        availability: profile?.generalAvailability || '',
        mainDomain: profile?.mainDomain || '',
        industry: industryData || [],
        languages: languagesData || [],
        advisoryTypes: advisoryTypesData || [],
        engagementModels: engagementModelsData || [],
        coreCapability: profile?.coreCapability || '',
        positioningStatement: profile?.positioningStatement || '',
        subSpecialities: profile?.subSpecialities || [],
        industryExpertise: profile?.industryExpertise || [],
        timeCommitment: profile?.timeCommitment || '',
        engagementType: profile?.engagementType || '',
        travelWillingness: profile?.travelWillingness || '',
        createdAt: match.createdAt,
        updatedAt: match.updatedAt,
      };
    });

    // Apply filters
    if (search) {
      experts = experts.filter(expert =>
        expert.name.toLowerCase().includes(search.toLowerCase()) ||
        expert.expertise.toLowerCase().includes(search.toLowerCase()) ||
        expert.bio.toLowerCase().includes(search.toLowerCase()) ||
        expert.coreCapability?.toLowerCase().includes(search.toLowerCase()) ||
        expert.positioningStatement?.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (expertise && expertise !== 'all') {
      experts = experts.filter(expert =>
        expert.expertise.toLowerCase().includes(expertise.toLowerCase()) ||
        expert.mainDomain?.toLowerCase().includes(expertise.toLowerCase()) ||
        (expert.subSpecialities as any)?.some((spec: string) => 
          spec.toLowerCase().includes(expertise.toLowerCase())
        )
      );
    }

    if (status && status !== 'all') {
      experts = experts.filter(expert => expert.status === status);
    }

    if (location) {
      experts = experts.filter(expert =>
        expert.location.toLowerCase().includes(location.toLowerCase())
      );
    }

    if (mainDomain) {
      experts = experts.filter(expert =>
        expert.mainDomain?.toLowerCase().includes(mainDomain.toLowerCase())
      );
    }

    if (industry) {
      experts = experts.filter(expert =>
        (expert.industry as any)?.some((ind: string) => 
          ind.toLowerCase().includes(industry.toLowerCase())
        ) ||
        (expert.industryExpertise as any)?.some((ind: string) => 
          ind.toLowerCase().includes(industry.toLowerCase())
        )
      );
    }

    if (experienceLevel) {
      const minYears = parseInt(experienceLevel);
      experts = experts.filter(expert => 
        parseInt(expert.experience) >= minYears
      );
    }

    if (minExperience) {
      const minYears = parseInt(minExperience);
      experts = experts.filter(expert => 
        parseInt(expert.experience) >= minYears
      );
    }

    if (rateRange) {
      experts = experts.filter(expert => {
        if (!expert.rateRange) return false;
        const rate = expert.rateRange;
        return rate.toLowerCase().includes(rateRange.toLowerCase());
      });
    }

    if (maxRate) {
      const maxRateNum = parseInt(maxRate);
      experts = experts.filter(expert => {
        if (!expert.rateRange) return true;
        const rateMatch = expert.rateRange.match(/(\d+)/);
        if (rateMatch) {
          const rate = parseInt(rateMatch[1]);
          return rate <= maxRateNum;
        }
        return true;
      });
    }

    if (availability) {
      experts = experts.filter(expert =>
        expert.availability?.toLowerCase().includes(availability.toLowerCase()) ||
        expert.timeCommitment?.toLowerCase().includes(availability.toLowerCase())
      );
    }

    if (languages) {
      experts = experts.filter(expert =>
        (expert.languages as any)?.some((lang: string) => 
          lang.toLowerCase().includes(languages.toLowerCase())
        )
      );
    }

    if (advisoryTypes) {
      experts = experts.filter(expert =>
        (expert.advisoryTypes as any)?.some((type: string) => 
          type.toLowerCase().includes(advisoryTypes.toLowerCase())
        )
      );
    }

    if (engagementModels) {
      experts = experts.filter(expert =>
        (expert.engagementModels as any)?.some((model: string) => 
          model.toLowerCase().includes(engagementModels.toLowerCase())
        )
      );
    }

    if (minRating) {
      const minRatingNum = parseFloat(minRating);
      experts = experts.filter(expert => 
        (expert.rating || 0) >= minRatingNum
      );
    }

    return NextResponse.json({
      matches: experts,
      total: experts.length,
      filters: {
        search,
        expertise,
        status,
        location,
        mainDomain,
        industry,
        experienceLevel,
        rateRange,
        availability,
        languages,
        advisoryTypes,
        engagementModels,
        minRating,
        maxRate,
        minExperience,
      }
    });

  } catch (error) {
    console.error("Error fetching matches:", error);
    return NextResponse.json(
      { error: "Failed to fetch matches" },
      { status: 500 }
    );
  }
} 