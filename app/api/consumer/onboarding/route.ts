import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const onboardingSchema = z.object({
  lookingFor: z.string().optional(),
  projectDetails: z.string().optional(),
  timeline: z.string().optional(),
  budgetRange: z.string().optional(),
  expertiseLevel: z.enum(["JUNIOR", "MID", "SENIOR"]).optional(),
  startDate: z.string().optional(),
  domains: z.array(z.string()).optional(),
  subdomains: z.record(z.string(), z.array(z.string())).optional(),
  subdomainLevels: z.record(z.string(), z.record(z.string(), z.enum(["beginner", "intermediate", "advanced", ""]))).optional(),
  // Client intake form fields
  industry: z.string().optional(),
  talentTypes: z.array(z.string()).optional(),
  skills: z.array(z.string()).optional(),
  projectType: z.string().optional(),
  engagementStyle: z.string().optional(),
  duration: z.string().optional(),
  engagementModel: z.string().optional(),
  companyName: z.string().optional(),
  companyWebsite: z.string().optional(),
  companyRole: z.string().optional(),
  urgency: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized - Please sign in" },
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
    const validatedData = onboardingSchema.parse(body);

    // Save client requirements (intake form data)
    const clientRequirements = await prisma.clientRequirements.upsert({
      where: {
        userId: session.user.id,
      },
      update: {
        domains: validatedData.domains || [],
        subdomains: validatedData.subdomains || {},
        subdomainLevels: validatedData.subdomainLevels || {},
        industry: validatedData.industry || null,
        talentTypes: validatedData.talentTypes || [],
        skills: validatedData.skills || [],
        projectType: validatedData.projectType || null,
        engagementStyle: validatedData.engagementStyle || null,
        duration: validatedData.duration || null,
        engagementModel: validatedData.engagementModel || null,
        companyName: validatedData.companyName || null,
        companyWebsite: validatedData.companyWebsite || null,
        companyRole: validatedData.companyRole || null,
        urgency: validatedData.urgency || null,
      },
      create: {
        userId: session.user.id,
        domains: validatedData.domains || [],
        subdomains: validatedData.subdomains || {},
        subdomainLevels: validatedData.subdomainLevels || {},
        industry: validatedData.industry || null,
        talentTypes: validatedData.talentTypes || [],
        skills: validatedData.skills || [],
        projectType: validatedData.projectType || null,
        engagementStyle: validatedData.engagementStyle || null,
        duration: validatedData.duration || null,
        engagementModel: validatedData.engagementModel || null,
        companyName: validatedData.companyName || null,
        companyWebsite: validatedData.companyWebsite || null,
        companyRole: validatedData.companyRole || null,
        urgency: validatedData.urgency || null,
      },
    });

    // Create or update consumer profile
    const consumerProfile = await prisma.consumerProfile.upsert({
      where: {
        userId: session.user.id,
      },
      update: {
        onboarded: true,
      },
      create: {
        userId: session.user.id,
        onboarded: true,
      },
    });

    // Update user to mark as onboarded
    await prisma.user.update({
      where: {
        id: session.user.id,
      },
      data: {
        // Add any user-level onboarding flags if needed
      },
    });

    return NextResponse.json({
      success: true,
      clientRequirements,
      consumerProfile,
    });
  } catch (error) {
    console.error("Error saving onboarding data:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", errors: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 