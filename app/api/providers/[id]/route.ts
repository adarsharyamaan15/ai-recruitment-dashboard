import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await context.params;
    // Fetch the provider profile by id (provider profile id)
    const provider = await prisma.providerProfile.findFirst({
      where: {
        id: id,
        isApproved: true,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    if (!provider) {
      return new NextResponse("Provider not found", { status: 404 });
    }

    // Format the response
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
      cvContent: (provider as any).cvContent ?? null
    };

    return NextResponse.json(formattedProvider);
  } catch (error) {
    console.error("Error fetching provider profile:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
} 