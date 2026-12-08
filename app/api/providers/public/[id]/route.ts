import { NextRequest, NextResponse } from 'next/server';
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    console.log("Fetching provider profile for ID:", id);
    
    // Fetch the provider profile by either id (provider profile ID) or userId
    // First try to find by provider profile ID, then by userId
    let provider = await prisma.providerProfile.findFirst({
      where: {
        id: id,
        isApproved: true,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    // If not found by profile ID, try by userId
    if (!provider) {
      provider = await prisma.providerProfile.findFirst({
        where: {
          userId: id,
          isApproved: true,
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      });
    }

    if (!provider) {
      console.log("Provider not found for ID:", id);
      return NextResponse.json({ error: "Provider not found" }, { status: 404 });
    }

    // Format the response (public version - no sensitive data)
    const formattedProvider = {
      id: provider.id,
      userId: provider.userId,
      name: provider.user.name,
      email: provider.user.email,
      // Profile fields
      bio: provider.bio,
      experience: provider.experience,
      education: (provider as any).education ?? null,
      expertise: provider.expertise,
      location: provider.location,
      socials: provider.socials,
      videoUrl: provider.videoUrl,
      profileImageUrl: provider.profileImageUrl ?? null,
      image: null,
      // Enhanced vetting fields used by the browse cards
      coreCapability: (provider as any).coreCapability ?? null,
      mainDomain: (provider as any).mainDomain ?? null,
      subSpecialities: (provider as any).subSpecialities ?? [],
      industryExpertise: (provider as any).industryExpertise ?? [],
      positioningStatement: (provider as any).positioningStatement ?? null,
      rateRange: (provider as any).rateRange ?? null,
      yearsOfExperience: (provider as any).yearsOfExperience ?? null,
      rating: (provider as any).rating ?? null,
      reviewCount: (provider as any).reviewCount ?? null,
      isApproved: provider.isApproved,
      createdAt: provider.createdAt.toISOString(),
      updatedAt: provider.updatedAt.toISOString(),
      // Additional comprehensive fields for rich profiles
      industry: (provider as any).industry ?? [],
      skills: (provider as any).skills ?? [],
      languages: (provider as any).languages ?? [],
      topExperiences: (provider as any).topExperiences ?? [],
      certifications: (provider as any).certifications ?? [],
      projectDetails: (provider as any).projectDetails ?? [],
      generalAvailability: (provider as any).generalAvailability ?? null,
      timeCommitment: (provider as any).timeCommitment ?? null,
      engagementType: (provider as any).engagementType ?? null,
      travelWillingness: (provider as any).travelWillingness ?? null,
      mobileNumber: (provider as any).mobileNumber ?? null,
      ndaAccepted: (provider as any).ndaAccepted ?? false,
      infoAccuracyAccepted: (provider as any).infoAccuracyAccepted ?? false,
      advisoryTypes: (provider as any).advisoryTypes ?? [],
      tonePreference: (provider as any).tonePreference ?? null,
      engagementModels: (provider as any).engagementModels ?? [],
      cvUrl: (provider as any).cvUrl ?? null,
      cvFileName: (provider as any).cvFileName ?? null,
      cvFileSize: (provider as any).cvFileSize ?? null,
      cvUploadedAt: (provider as any).cvUploadedAt ?? null,
      cvContent: (provider as any).cvContent ?? null,
    };

    return NextResponse.json(formattedProvider);
  } catch (error: any) {
    console.error("Error fetching provider profile:", error);
    console.error("Error details:", {
      message: error.message,
      stack: error.stack,
      code: error.code
    });
    return NextResponse.json(
      { 
        error: "Failed to fetch provider profile",
        details: error.message 
      },
      { status: 500 }
    );
  }
}
