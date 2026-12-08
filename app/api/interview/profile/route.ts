import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized - Please sign in" },
        { status: 401 }
      );
    }

    if ((session.user as any).role !== "PROVIDER") {
      return NextResponse.json(
        { error: "Forbidden - User is not a provider/expert" },
        { status: 403 }
      );
    }

    const provider = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        providerProfile: true,
      },
    });

    if (!provider || !provider.providerProfile) {
      return NextResponse.json(
        { error: "Provider profile not found" },
        { status: 404 }
      );
    }

    const profile = provider.providerProfile;

    // Extract CV content if available
    let cvText = "";
    if (profile.cvContent) {
      // If cvContent is a string, use it directly
      // If it's an object or has structure, extract text
      if (typeof profile.cvContent === "string") {
        cvText = profile.cvContent;
      } else {
        // Try to extract text from structured CV data
        cvText = JSON.stringify(profile.cvContent);
      }
    }
    
    // If no CV content, use bio and other profile info as context
    if (!cvText && profile.bio) {
      cvText = profile.bio;
    }

    // Helper function to safely parse JSON fields
    const safeParseJson = (value: any, defaultValue: any = []): any => {
      if (Array.isArray(value)) return value;
      if (!value) return defaultValue;
      if (typeof value === "string") {
        try {
          return JSON.parse(value);
        } catch {
          return defaultValue;
        }
      }
      return value;
    };

    // Build comprehensive profile data for interview
    const interviewData = {
      name: provider.name || "Expert",
      email: provider.email,
      cvText: cvText,
      coreCapability: profile.coreCapability || "",
      positioningStatement: profile.positioningStatement || "",
      mainDomain: profile.mainDomain || "",
      subdomains: safeParseJson(profile.subdomains, {}),
      subdomainLevels: safeParseJson(profile.subdomainLevels, {}),
      subSpecialities: safeParseJson(profile.subSpecialities, []),
      industryExpertise: safeParseJson(profile.industryExpertise, []),
      topExperiences: safeParseJson(profile.topExperiences, []),
      experience: safeParseJson(profile.experience, []),
      education: safeParseJson(profile.education, []),
      yearsOfExperience: profile.yearsOfExperience || 0,
      bio: profile.bio || "",
      expertise: profile.expertise || "",
      skills: safeParseJson(profile.skills, []),
      certifications: safeParseJson(profile.certifications, []),
      languages: safeParseJson(profile.languages, []),
      advisoryTypes: safeParseJson(profile.advisoryTypes, []),
      engagementModels: safeParseJson(profile.engagementModels, []),
      engagementType: profile.engagementType || "",
      timeCommitment: profile.timeCommitment || "",
      travelWillingness: profile.travelWillingness || "",
      generalAvailability: profile.generalAvailability || "",
      rateRange: safeParseJson(profile.rateRange, {}),
      tonePreference: profile.tonePreference || "",
      industry: safeParseJson(profile.industry, []),
      projectDetails: safeParseJson(profile.projectDetails, {}),
      location: profile.location || "",
    };

    return NextResponse.json({ interviewData });
  } catch (error) {
    console.error("Error fetching interview profile:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

