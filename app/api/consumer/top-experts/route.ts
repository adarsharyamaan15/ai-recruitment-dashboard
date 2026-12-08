import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProviderStatus } from "@prisma/client";

// Disable Next.js caching for this route
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get top-rated providers with their profiles (only approved ones)
    const topProviders = await prisma.user.findMany({
      where: {
        role: 'PROVIDER',
        providerProfile: {
          isNot: null,
        },
      },
      include: {
        providerProfile: true,
        providerBookings: {
          where: {
            status: 'COMPLETED',
          },
        },
        // Include feedback for rating calculation
        expertFeedback: {
          select: {
            rating: true,
          },
        },
      },
      orderBy: [
        {
          providerProfile: {
            yearsOfExperience: 'desc',
          },
        },
        {
          providerBookings: {
            _count: 'desc',
          },
        },
      ],
      take: 10, // Get more to filter for the best 3
    }) as any;

    // Filter only approved providers
    const approvedProviders = topProviders.filter((provider: any) => 
      provider.providerProfile?.isApproved === true
    );

    // Utility to safely parse rateRange JSON
    const parseRateRange = (rateRangeJson: any): { min: number | null; max: number | null; currency: string } => {
      if (!rateRangeJson || typeof rateRangeJson !== "object") {
        return { min: null, max: null, currency: "INR" };
      }

      const min = typeof rateRangeJson.min === "number" ? rateRangeJson.min : null;
      const max = typeof rateRangeJson.max === "number" ? rateRangeJson.max : null;
      const currency = typeof rateRangeJson.currency === "string" && rateRangeJson.currency.trim() !== ""
        ? rateRangeJson.currency
        : "INR";

      return { min, max, currency };
    };

    // Format the experts data with real ratings
    const experts = approvedProviders.map((provider: any) => {
      // Calculate average rating from feedback
      const ratings = provider.expertFeedback?.map((f: any) => f.rating) || [];
      const averageRating = ratings.length > 0 
        ? ratings.reduce((sum: number, rating: number) => sum + rating, 0) / ratings.length 
        : 4.5; // Default rating if no feedback

      // Calculate completed projects
      const completedProjects = provider.providerBookings.length;

      // Get data from provider profile
      const { min: rateMin, max: rateMax, currency: rateCurrency } = parseRateRange(
        provider.providerProfile?.rateRange
      );
      const engagementType = provider.providerProfile?.engagementType || "hourly";

      // Backward-compatible single rate – use max, then min, then fallback
      const hourlyRate = rateMax ?? rateMin ?? 75;
      const location = provider.providerProfile?.location || 'Remote';
      const yearsOfExperience = provider.providerProfile?.yearsOfExperience || 5;

      return {
        id: provider.id,
        name: provider.name,
        expertise: provider.providerProfile?.expertise || 'General Expert',
        rating: parseFloat(averageRating.toFixed(1)),
        profileImage: provider.providerProfile?.profileImageUrl || provider.image || null,
        profileImageUrl: provider.providerProfile?.profileImageUrl || provider.image || null,
        hourlyRate,
        engagementType,
        rateMin,
        rateMax,
        rateCurrency,
        location,
        completedProjects,
        yearsOfExperience,
        bio: provider.providerProfile?.bio || 'Experienced professional with a proven track record.',
        industry: provider.providerProfile?.industry || ['Technology', 'Business'],
        experience: `${yearsOfExperience}+ years`,
        // Calculate a score for better sorting
        score: (averageRating * 0.4) + (yearsOfExperience * 0.3) + (completedProjects * 0.3),
      };
    });

    // Sort by score and take top 3
    let top3Experts = experts
      .sort((a: any, b: any) => b.score - a.score)
      .slice(0, 3)
      .map(({ score, ...expert }: any) => expert); // Remove score from final response

    // If we have fewer than 3 experts, fill with random approved providers
    if (top3Experts.length < 3) {
      // Get all approved providers that aren't already in top3Experts
      const existingIds = new Set<string>(top3Experts.map((e: any) => e.id as string));
      
      // Fetch all approved providers (not just the initial 10) if we need more
      let allApprovedProviders = approvedProviders;
      if (approvedProviders.length < 3) {
        // Fetch more providers and filter for approved ones in JavaScript
        const additionalProviders = await prisma.user.findMany({
          where: {
            role: 'PROVIDER',
            providerProfile: {
              isNot: null,
            },
            id: {
              notIn: Array.from(existingIds) as string[],
            },
          },
          include: {
            providerProfile: true,
            providerBookings: {
              where: {
                status: 'COMPLETED',
              },
            },
            expertFeedback: {
              select: {
                rating: true,
              },
            },
          },
          take: 50, // Get enough to ensure we can find approved ones
        }) as any;
        
        // Filter for approved providers
        const additionalApproved = additionalProviders.filter(
          (p: any) => p.providerProfile?.isApproved === true
        );
        allApprovedProviders = [...approvedProviders, ...additionalApproved];
      }
      
      const remainingApproved = allApprovedProviders
        .filter((p: any) => !existingIds.has(p.id))
        .map((provider: any) => {
          const ratings = provider.expertFeedback?.map((f: any) => f.rating) || [];
          const averageRating = ratings.length > 0 
            ? ratings.reduce((sum: number, rating: number) => sum + rating, 0) / ratings.length 
            : 4.5;

          const completedProjects = provider.providerBookings.length;
          const { min: rateMin, max: rateMax, currency: rateCurrency } = parseRateRange(
            provider.providerProfile?.rateRange
          );
          const engagementType = provider.providerProfile?.engagementType || "hourly";
          const hourlyRate = rateMax ?? rateMin ?? 75;
          const location = provider.providerProfile?.location || 'Remote';
          const yearsOfExperience = provider.providerProfile?.yearsOfExperience || 5;

          return {
            id: provider.id,
            name: provider.name,
            expertise: provider.providerProfile?.expertise || 'General Expert',
            rating: parseFloat(averageRating.toFixed(1)),
            profileImage: provider.providerProfile?.profileImageUrl || provider.image || null,
            profileImageUrl: provider.providerProfile?.profileImageUrl || provider.image || null,
            hourlyRate,
            engagementType,
            rateMin,
            rateMax,
            rateCurrency,
            location,
            completedProjects,
            yearsOfExperience,
            bio: provider.providerProfile?.bio || 'Experienced professional with a proven track record.',
            industry: provider.providerProfile?.industry || ['Technology', 'Business'],
            experience: `${yearsOfExperience}+ years`,
          };
        });

      // Shuffle and take random ones to fill to 3
      const shuffled = remainingApproved.sort(() => Math.random() - 0.5);
      const needed = 3 - top3Experts.length;
      top3Experts = [...top3Experts, ...shuffled.slice(0, needed)];
    }

    // If we still don't have 3, get any providers with profiles (even if not approved)
    if (top3Experts.length < 3) {
      const existingIds = new Set<string>(top3Experts.map((e: any) => e.id as string));
      const allProviders = await prisma.user.findMany({
        where: {
          role: 'PROVIDER',
          providerProfile: {
            isNot: null,
          },
          id: {
            notIn: Array.from(existingIds) as string[],
          },
        },
        include: {
          providerProfile: true,
          providerBookings: {
            where: {
              status: 'COMPLETED',
            },
          },
          expertFeedback: {
            select: {
              rating: true,
            },
          },
        },
        take: 10 - top3Experts.length, // Get enough to fill to 3
      }) as any;

      const additionalExperts = allProviders.map((provider: any) => {
        const ratings = provider.expertFeedback?.map((f: any) => f.rating) || [];
        const averageRating = ratings.length > 0 
          ? ratings.reduce((sum: number, rating: number) => sum + rating, 0) / ratings.length 
          : 4.5;

        const completedProjects = provider.providerBookings.length;
        const { min: rateMin, max: rateMax, currency: rateCurrency } = parseRateRange(
          provider.providerProfile?.rateRange
        );
        const engagementType = provider.providerProfile?.engagementType || "hourly";
        const hourlyRate = rateMax ?? rateMin ?? 75;
        const location = provider.providerProfile?.location || 'Remote';
        const yearsOfExperience = provider.providerProfile?.yearsOfExperience || 5;

        return {
          id: provider.id,
          name: provider.name,
          expertise: provider.providerProfile?.expertise || 'General Expert',
          rating: parseFloat(averageRating.toFixed(1)),
          profileImage: provider.providerProfile?.profileImageUrl || provider.image || null,
          profileImageUrl: provider.providerProfile?.profileImageUrl || provider.image || null,
          hourlyRate,
          engagementType,
          rateMin,
          rateMax,
          rateCurrency,
          location,
          completedProjects,
          yearsOfExperience,
          bio: provider.providerProfile?.bio || 'Experienced professional with a proven track record.',
          industry: provider.providerProfile?.industry || ['Technology', 'Business'],
          experience: `${yearsOfExperience}+ years`,
        };
      });

      // Shuffle and take random ones to fill to 3
      const shuffled = additionalExperts.sort(() => Math.random() - 0.5);
      const needed = 3 - top3Experts.length;
      top3Experts = [...top3Experts, ...shuffled.slice(0, needed)];
    }

    // Ensure we always return exactly 3 (or as many as available if less than 3 total)
    const finalExperts = top3Experts.slice(0, 3);

    console.log('Top experts API - Found providers:', topProviders.length);
    console.log('Top experts API - Approved providers:', approvedProviders.length);
    console.log('Top experts API - Final experts:', finalExperts.length);

    const response = NextResponse.json({
      experts: finalExperts,
      count: finalExperts.length,
    });

    // Disable caching to ensure fresh data
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');

    return response;
  } catch (error) {
    console.error("Error fetching top experts:", error);
    return NextResponse.json(
      { error: "Failed to fetch top experts" },
      { status: 500 }
    );
  }
} 