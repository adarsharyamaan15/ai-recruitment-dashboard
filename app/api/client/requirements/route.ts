import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const requirementsSchema = z.object({
  domains: z.array(z.string()).min(1, "Please select at least one domain").max(2, "You can select up to 2 domains"),
  subdomains: z.record(z.string(), z.array(z.string())),
  subdomainLevels: z.record(z.string(), z.record(z.string(), z.enum(["beginner", "intermediate", "advanced", ""]))),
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

    if ((session.user as any).role !== "CLIENT") {
      return NextResponse.json(
        { error: "Forbidden - User is not a client" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validatedData = requirementsSchema.parse(body);

    // Update or create client requirements
    const requirements = await prisma.clientRequirements.upsert({
      where: {
        userId: session.user.id,
      },
      update: {
        domains: validatedData.domains,
        subdomains: validatedData.subdomains,
        subdomainLevels: validatedData.subdomainLevels,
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
      },
      create: {
        userId: session.user.id,
        domains: validatedData.domains,
        subdomains: validatedData.subdomains,
        subdomainLevels: validatedData.subdomainLevels,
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
      },
    });

    return NextResponse.json(requirements);
  } catch (error) {
    console.error("Error saving requirements:", error);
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

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized - Please sign in" },
        { status: 401 }
      );
    }

    if ((session.user as any).role !== "CLIENT") {
      return NextResponse.json(
        { error: "Forbidden - User is not a client" },
        { status: 403 }
      );
    }

    const requirements = await prisma.clientRequirements.findUnique({
      where: {
        userId: session.user.id,
      },
    });

    return NextResponse.json(requirements || { domains: [], subdomains: {}, subdomainLevels: {} });
  } catch (error) {
    console.error("Error fetching requirements:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 