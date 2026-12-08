import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const data = await request.json();
    
    // Validate required fields for page 1
    if (!data.coreCapability || !data.subSpecialities || !data.industryExpertise || !data.positioningStatement) {
      return NextResponse.json({ error: "Missing required fields for page 1" }, { status: 400 });
    }

    // Update or create provider profile with page 1 data
    const updatedProfile = await prisma.providerProfile.upsert({
      where: {
        userId: session.user.id,
      },
      update: {
        coreCapability: data.coreCapability,
        subSpecialities: data.subSpecialities,
        industryExpertise: data.industryExpertise,
        positioningStatement: data.positioningStatement,
        // Preserve CV fields if provided
        cvUrl: data.cvUrl || "",
        cvContent: data.cvContent || "",
        cvFileName: data.cvFileName || "",
        cvFileSize: data.cvFileSize || 0,
        // Set vetting step to indicate progress
        vettingStep: 1,
        updatedAt: new Date(),
      },
      create: {
        userId: session.user.id,
        coreCapability: data.coreCapability,
        subSpecialities: data.subSpecialities,
        industryExpertise: data.industryExpertise,
        positioningStatement: data.positioningStatement,
        vettingStep: 1,
        // Initialize other required fields with defaults
        bio: "",
        experience: [],
        industry: [],
        yearsOfExperience: 0,
        expertise: "",
        subdomains: {},
        subdomainLevels: {},
        location: "",
        socials: [],
        videoUrl: "",
        cvUrl: "",
        cvContent: "",
        cvFileName: "",
        cvFileSize: 0,
      },
    });

    return NextResponse.json({ 
      success: true, 
      message: "Page 1 data saved successfully",
      profile: updatedProfile 
    });

  } catch (error) {
    console.error("Error saving page 1 data:", error);
    return NextResponse.json({ error: "Failed to save page 1 data" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await prisma.providerProfile.findUnique({
      where: {
        userId: session.user.id,
      },
      select: {
        coreCapability: true,
        subSpecialities: true,
        industryExpertise: true,
        positioningStatement: true,
        vettingStep: true,
        cvUrl: true,
        cvContent: true,
        cvFileName: true,
        cvFileSize: true,
      },
    });

    return NextResponse.json({ profile });

  } catch (error) {
    console.error("Error fetching page 1 data:", error);
    return NextResponse.json({ error: "Failed to fetch page 1 data" }, { status: 500 });
  }
} 