import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const providers = await prisma.providerProfile.findMany({
      where: {
        isApproved: true, // Only show approved providers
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

    // Transform the data to match the frontend interface and provide rich profile data
    const formattedProviders = providers.map(provider => ({
      id: provider.id,
      userId: provider.userId,
      name: provider.user.name,
      email: provider.user.email,
      bio: provider.bio,
      experience: provider.experience,
      expertise: provider.expertise,
      location: provider.location,
      socials: provider.socials,
      videoUrl: provider.videoUrl,
      // Ensure browse cards and detail views can render the uploaded profile picture
      profileImageUrl: provider.profileImageUrl ?? null,
      image: null,
      // Extra fields so fallback cards still have a \"full\" profile available
      coreCapability: (provider as any).coreCapability ?? null,
      mainDomain: (provider as any).mainDomain ?? null,
      subSpecialities: (provider as any).subSpecialities ?? [],
      industryExpertise: (provider as any).industryExpertise ?? [],
      positioningStatement: (provider as any).positioningStatement ?? null,
      rateRange: (provider as any).rateRange ?? null,
      yearsOfExperience: (provider as any).yearsOfExperience ?? null,
      industry: (provider as any).industry ?? [],
      skills: (provider as any).skills ?? [],
      languages: (provider as any).languages ?? [],
      rating: (provider as any).rating ?? null,
      reviewCount: (provider as any).reviewCount ?? null,
      generalAvailability: (provider as any).generalAvailability ?? null,
      timeCommitment: (provider as any).timeCommitment ?? null,
      engagementType: (provider as any).engagementType ?? null,
      education: (provider as any).education ?? null,
      certifications: (provider as any).certifications ?? [],
      projectDetails: (provider as any).projectDetails ?? [],
      topExperiences: (provider as any).topExperiences ?? [],
    }));

    return NextResponse.json(formattedProviders);
  } catch (error) {
    console.error("Error fetching providers:", error);
    return NextResponse.json(
      { error: "Failed to fetch providers" },
      { status: 500 }
    );
  }
} 