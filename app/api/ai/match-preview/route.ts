import { NextResponse } from "next/server";
import { SimpleHybridMatchmaking } from "@/lib/simple-hybrid-matchmaking";
import { prisma } from "@/lib/prisma";
import {
  normalizeMatchmakingIntake,
  buildSimpleHybridRequirements,
} from "@/lib/matchmaking-intake";

// Public preview endpoint: computes top matches without requiring auth
// Does NOT persist matches or send notifications
export async function POST(req: Request) {
  try {
    const { formData, limit = 4 } = await req.json();
    if (!formData) {
      return NextResponse.json(
        { error: "Form data is required" },
        { status: 400 }
      );
    }

    // Only require domain, provide defaults for other fields
    if (!formData.domain) {
      return NextResponse.json(
        { error: "Domain is required" },
        { status: 400 }
      );
    }

    // Normalize and transform preview intake into requirements
    const intake = normalizeMatchmakingIntake(formData);
    const requirements = buildSimpleHybridRequirements(intake);

    // Use simple hybrid matchmaking system for reliable results
    // Request more matches to account for filtering during enrichment
    const requestedLimit = Math.max(limit * 2, 8); // Request at least 8 to ensure we get 4 after filtering
    const matches = await SimpleHybridMatchmaking.findMatches(
      "public-preview",
      requirements,
      requestedLimit
    );

    // Enrich with real provider profile details for display (public)
    const enriched = await Promise.all(matches.map(async (m) => {
      try {
        const profile = await prisma.providerProfile.findFirst({
          where: { userId: m.providerId, isApproved: true },
          include: { user: { select: { id: true, name: true, email: true } } },
        });
        if (!profile) return null; // Return null for matches without profiles so we can filter them out
        return {
          ...m,
          provider: {
            id: profile.userId,
            name: profile.user?.name || m.provider?.name || "Expert",
            email: profile.user?.email || m.provider?.email || "",
            profile: {
              coreCapability:
                (profile as any).coreCapability ||
                m.provider?.profile?.coreCapability ||
                "Expert",
              yearsOfExperience:
                profile.yearsOfExperience ||
                m.provider?.profile?.yearsOfExperience ||
                0,
              location:
                profile.location ||
                m.provider?.profile?.location ||
                "Remote",
              rateRange:
                (profile as any).rateRange ||
                m.provider?.profile?.rateRange || { min: 0, max: 0 },
              generalAvailability:
                profile.generalAvailability ||
                m.provider?.profile?.generalAvailability ||
                "Flexible",
              profileImageUrl: profile.profileImageUrl || null,
              positioningStatement:
                (profile as any).positioningStatement || null,
              rating: (profile as any).rating || null,
              reviewCount: (profile as any).reviewCount || null,
              subSpecialities: (profile as any).subSpecialities || [],
              industryExpertise: (profile as any).industryExpertise || [],
              languages: (profile as any).languages || [],
              engagementType: (profile as any).engagementType || null,
              experience: (profile as any).experience || null,
              topExperiences: (profile as any).topExperiences || [],
            },
          },
        };
      } catch {
        return null; // Return null for errors so we can filter them out
      }
    }));

    // Filter out null values (matches without valid profiles)
    const validMatches = enriched.filter(
      (m): m is NonNullable<typeof m> => m !== null
    );

    // If we still have fewer than the requested limit, top up with generic approved experts
    let finalMatches = validMatches.slice(0, limit);
    const existingProviderIds = new Set(
      finalMatches.map((m) => m.provider?.id).filter(Boolean) as string[]
    );

    const needed = Math.max(0, limit - finalMatches.length);
    if (needed > 0) {
      const fallbackPool = await prisma.providerProfile.findMany({
        where: {
          isApproved: true,
          userId: existingProviderIds.size
            ? { notIn: Array.from(existingProviderIds) }
            : undefined,
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: needed * 2,
      });

      const fallbackMatches = fallbackPool.map((profile) => ({
        // Minimal match structure compatible with the SimpleHybridMatchmaking result
        providerId: profile.userId,
        score: 0.4,
        // Provide full breakdown shape expected by the matcher types
        breakdown: {
          domain: 0.4,
          skills: 0.4,
          experience: 0.4,
          availability: 0.4,
          rate: 0.4,
          projectFit: 0.4,
          total: 0.4,
        },
        reasons: [
          "Strong general fit based on your domain and requirements.",
        ],
        provider: {
          id: profile.userId,
          name: profile.user?.name || "Expert",
          email: profile.user?.email || "",
          profile: {
            coreCapability:
              (profile as any).coreCapability ||
              (profile as any).mainDomain ||
              "Expert",
            yearsOfExperience: profile.yearsOfExperience || 0,
            location: profile.location || "Remote",
            rateRange:
              (profile as any).rateRange || { min: 0, max: 0, currency: "INR" },
            generalAvailability:
              profile.generalAvailability || "Flexible",
            profileImageUrl: profile.profileImageUrl || null,
            positioningStatement:
              (profile as any).positioningStatement || null,
            rating: (profile as any).rating || null,
            reviewCount: (profile as any).reviewCount || null,
            subSpecialities: (profile as any).subSpecialities || [],
            industryExpertise: (profile as any).industryExpertise || [],
            languages: (profile as any).languages || [],
            engagementType: (profile as any).engagementType || null,
            experience: (profile as any).experience || null,
            topExperiences: (profile as any).topExperiences || [],
          },
        },
      }));

      if (fallbackMatches.length > 0) {
        const toAdd = fallbackMatches.slice(0, needed);
        finalMatches = [...finalMatches, ...toAdd];
      }
    }

    // Return enriched matches (no DB side-effects)
    return NextResponse.json({ success: true, matches: finalMatches.slice(0, limit) });
  } catch (error) {
    console.error("match-preview error:", error);
    return NextResponse.json(
      { error: "Failed to compute matches" },
      { status: 500 }
    );
  }
}


