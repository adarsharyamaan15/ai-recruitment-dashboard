import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const additionalProfileSchema = z.object({
  bio: z.string().max(1000, "Bio must be less than 1000 characters").optional(),
  expertise: z.string().optional(),
  yearsOfExperience: z.number().min(0, "Years of experience must be 0 or greater").optional(),
  socials: z.array(z.object({
    platform: z.string(),
    url: z.string()
  })).optional(),
  experience: z.array(z.any()).optional(),
  careerHighlights: z.array(z.object({
    company: z.string(),
    position: z.string(),
    startDate: z.string(),
    endDate: z.string().optional(),
    description: z.string()
  })).optional(),
  projectDetails: z.array(z.object({
    projectName: z.string(),
    client: z.string(),
    startDate: z.string(),
    endDate: z.string().optional(),
    description: z.string(),
    technologies: z.string().optional(),
    outcomes: z.string().optional()
  })).optional(),
  certifications: z.array(z.object({
    name: z.string(),
    issuer: z.string(),
    dateObtained: z.string(),
    expiryDate: z.string().optional(),
    credentialId: z.string().optional(),
    description: z.string().optional()
  })).optional(),
  skills: z.array(z.string()).optional(),
  videoUrl: z.string().optional()
});

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if ((session.user as any).role !== "PROVIDER") {
      return NextResponse.json(
        { error: "Forbidden - User is not a provider" },
        { status: 403 }
      );
    }

    const providerProfile = await prisma.providerProfile.findUnique({
      where: { userId: session.user.id },
      select: {
        bio: true,
        expertise: true,
        yearsOfExperience: true,
        socials: true,
        experience: true,
        projectDetails: true,
        certifications: true,
        skills: true,
        videoUrl: true
      }
    });

    if (!providerProfile) {
      return NextResponse.json(
        { error: "Provider profile not found" },
        { status: 404 }
      );
    }

    const responseData = {
      bio: providerProfile.bio || "",
      expertise: providerProfile.expertise || "",
      yearsOfExperience: providerProfile.yearsOfExperience || 0,
      socials: Array.isArray(providerProfile.socials) ? providerProfile.socials : [],
      experience: Array.isArray(providerProfile.experience) ? providerProfile.experience : [],
      careerHighlights: Array.isArray(providerProfile.experience) ? providerProfile.experience : [],
      projectDetails: Array.isArray(providerProfile.projectDetails) ? providerProfile.projectDetails : [],
      certifications: Array.isArray(providerProfile.certifications) ? providerProfile.certifications : [],
      skills: Array.isArray(providerProfile.skills) ? providerProfile.skills : [],
      videoUrl: providerProfile.videoUrl || ""
    };

    console.log("Additional Profile API - Returning data:", {
      projectDetails: responseData.projectDetails,
      projectDetailsLength: Array.isArray(responseData.projectDetails) ? responseData.projectDetails.length : 'not an array',
      rawProjectDetails: providerProfile.projectDetails,
      certifications: responseData.certifications,
      certificationsLength: Array.isArray(responseData.certifications) ? responseData.certifications.length : 'not an array',
      rawCertifications: providerProfile.certifications
    });

    return NextResponse.json(responseData);

  } catch (error) {
    console.error("Error fetching additional profile data:", error);
    return NextResponse.json(
      { error: "Failed to fetch additional profile data" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if ((session.user as any).role !== "PROVIDER") {
      return NextResponse.json(
        { error: "Forbidden - User is not a provider" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validatedData = additionalProfileSchema.parse(body);
    
    console.log("API PUT - Received data:", {
      projectDetails: validatedData.projectDetails,
      projectDetailsType: typeof validatedData.projectDetails,
      projectDetailsLength: Array.isArray(validatedData.projectDetails) ? validatedData.projectDetails.length : 'not an array',
      certifications: validatedData.certifications,
      certificationsType: typeof validatedData.certifications,
      certificationsLength: Array.isArray(validatedData.certifications) ? validatedData.certifications.length : 'not an array',
      rawBody: body
    });

    const updatedProfile = await prisma.providerProfile.upsert({
      where: { userId: session.user.id },
      update: {
        ...(validatedData.bio !== undefined && { bio: validatedData.bio }),
        ...(validatedData.expertise !== undefined && { expertise: validatedData.expertise }),
        ...(validatedData.yearsOfExperience !== undefined && { yearsOfExperience: validatedData.yearsOfExperience }),
        ...(validatedData.socials !== undefined && { socials: validatedData.socials }),
        ...(validatedData.careerHighlights !== undefined && { experience: validatedData.careerHighlights }),
        ...(validatedData.experience !== undefined && !validatedData.careerHighlights && { experience: validatedData.experience }),
        ...(validatedData.projectDetails !== undefined && { projectDetails: validatedData.projectDetails }),
        ...(validatedData.certifications !== undefined && { certifications: validatedData.certifications }),
        ...(validatedData.skills !== undefined && { skills: validatedData.skills }),
        ...(validatedData.videoUrl !== undefined && { videoUrl: validatedData.videoUrl }),
        updatedAt: new Date()
      },
      create: {
        userId: session.user.id,
        bio: validatedData.bio || "",
        expertise: validatedData.expertise || "",
        yearsOfExperience: validatedData.yearsOfExperience || 0,
        socials: validatedData.socials || [],
        experience: validatedData.experience || validatedData.careerHighlights || [],
        projectDetails: validatedData.projectDetails || [],
        certifications: validatedData.certifications || [],
        skills: validatedData.skills || [],
        videoUrl: validatedData.videoUrl || "",
        // Initialize other required fields with defaults
        location: "",
        industry: [],
        subdomains: {},
        subdomainLevels: {},
        cvUrl: "",
        cvContent: "",
        cvFileName: "",
        cvFileSize: 0,
      }
    });

    console.log("API PUT - Database update result:", {
      projectDetails: updatedProfile.projectDetails,
      projectDetailsType: typeof updatedProfile.projectDetails,
      projectDetailsLength: Array.isArray(updatedProfile.projectDetails) ? updatedProfile.projectDetails.length : 'not an array',
      certifications: updatedProfile.certifications,
      certificationsType: typeof updatedProfile.certifications,
      certificationsLength: Array.isArray(updatedProfile.certifications) ? updatedProfile.certifications.length : 'not an array'
    });

    return NextResponse.json({
      success: true,
      message: "Additional profile information updated successfully",
      profile: updatedProfile
    });

  } catch (error) {
    console.error("Error updating additional profile data:", error);
    console.error("Error details:", {
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
      name: error instanceof Error ? error.name : undefined
    });
    
    if (error instanceof z.ZodError) {
      console.error("Validation errors:", error.errors);
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { 
        error: "Failed to update additional profile data",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
} 