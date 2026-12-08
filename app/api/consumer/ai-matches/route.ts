import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { z } from "zod";
import { ProviderStatus } from "@prisma/client";

const matchmakingSchema = z.object({
  projectDescription: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  domains: z.array(z.string()).optional(),
  roles: z.array(z.string()).optional(),
  expertiseLevel: z.string().optional(),
  duration: z.string().optional(),
  engagementModel: z.string().optional(),
  companyName: z.string().optional(),
  companyWebsite: z.string().optional(),
  talentTypes: z.array(z.string()).optional(),
  skills: z.array(z.string()).optional(),
  industry: z.string().optional(),
  projectType: z.string().optional(),
  engagementStyle: z.string().optional(),
  requirements: z.string().optional(),
  projectDetails: z.string().optional(),
  timeline: z.string().optional(),
  budgetRange: z.string().optional(),
  sector: z.string().optional(),
  subdomains: z.record(z.string(), z.array(z.string())).optional(),
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if ((session.user as any).role !== "CONSUMER") {
      return NextResponse.json(
        { error: "Forbidden - User is not a consumer" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validatedData = matchmakingSchema.parse(body);

    // Create a matchmaking request
    const matchmakingRequest = await prisma.matchmakingRequest.create({
      data: {
        userId: session.user.id,
        requirements: validatedData.requirements || validatedData.projectDescription || "",
        projectDetails: validatedData.projectDetails || "",
        domains: validatedData.domains || [],
        subdomains: validatedData.subdomains || {},
        subdomainLevels: {},
        expertiseLevel: validatedData.expertiseLevel || "MID",
        timeline: validatedData.timeline || "",
        budgetRange: validatedData.budgetRange || "",
        startDate: validatedData.startDate ? new Date(validatedData.startDate) : null,
        matchedProviders: [],
      },
    });

    // For now, return a success response with empty matches
    // The actual AI matching logic would be implemented here
    return NextResponse.json({
      success: true,
      matches: [],
      message: "Matchmaking request created successfully. AI matching will be processed.",
      requestId: matchmakingRequest.id,
    });

  } catch (error) {
    console.error("Error in AI matchmaking:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", errors: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to process AI matchmaking" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if ((session.user as any).role !== "CONSUMER") {
      return NextResponse.json(
        { error: "Forbidden - User is not a consumer" },
        { status: 403 }
      );
    }

    // Get the most recent matchmaking request for this user
    const latestMatchmakingRequest = await prisma.matchmakingRequest.findFirst({
      where: {
        userId: session.user.id,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!latestMatchmakingRequest) {
      return NextResponse.json({
        matches: [],
        message: "No AI matches found. Please complete the AI matchmaking process first.",
      });
    }

    // Get the matched providers from the latest request
    const matchedProviderIds = latestMatchmakingRequest.matchedProviders;
    
    if (!matchedProviderIds || matchedProviderIds.length === 0) {
      return NextResponse.json({
        matches: [],
        message: "No AI matches found. Please complete the AI matchmaking process first.",
      });
    }

    // Fetch the provider profiles for the matched providers
    const matchedProviders = await prisma.providerProfile.findMany({
      where: {
        userId: {
          in: matchedProviderIds,
        },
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
    });

    // Transform the data to match the expected format
    const matches = matchedProviders.map((provider, index) => ({
      providerId: provider.userId,
      provider: {
        id: provider.id,
        userId: provider.userId,
        name: provider.user.name,
        email: provider.user.email,
        bio: provider.bio,
        experience: provider.experience,
        expertise: provider.expertise,
        location: provider.location,
        industry: provider.industry,
        yearsOfExperience: provider.yearsOfExperience,
        profileImage: undefined, // No image field in current schema
      },
      matchScore: Math.max(85, 100 - (index * 5)), // Generate scores based on order
      reasoning: "", // Removed reasoning text as requested
      strengths: [provider.expertise.split(',')[0]?.trim(), provider.industry, `${provider.yearsOfExperience} years experience`].filter(Boolean),
      potentialConcerns: [],
    }));

    return NextResponse.json({
      matches: matches.slice(0, 3), // Return top 3 matches
      lastUpdated: latestMatchmakingRequest.createdAt,
    });

  } catch (error) {
    console.error("Error fetching AI matches:", error);
    return NextResponse.json(
      { error: "Failed to fetch AI matches" },
      { status: 500 }
    );
  }
} 