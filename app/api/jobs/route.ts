import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { logJobDraftSaved, logJobPosted } from "@/lib/activity-logger";
import { sendNewJobAlert } from "@/lib/support-alerts";

// Note: Intentionally permissive create handler (no strict validation)

// Enum coercion function to provide safe defaults for draft saves
function coerceEnumValue<T extends string>(
  value: any,
  validValues: readonly T[],
  defaultValue: T
): T {
  if (value && validValues.includes(value as T)) {
    return value as T;
  }
  return defaultValue;
}

// Safe enum defaults for draft saves
const ENUM_DEFAULTS = {
  projectType: "ONE_TIME",
  seniority: "MID",
  scopeSize: "SMALL",
  engagementModel: "FIXED",
  billingCadence: null,
  status: "DRAFT",
  visibility: "PUBLIC",
};

// Valid enum values
const VALID_ENUMS = {
  projectType: ["ONE_TIME", "ONGOING", "CONSULTATION"] as const,
  seniority: ["JUNIOR", "MID", "SENIOR", "PRINCIPAL"] as const,
  scopeSize: ["SMALL", "MEDIUM", "LARGE"] as const,
  engagementModel: ["FIXED", "HOURLY"] as const,
  billingCadence: ["MILESTONE", "WEEKLY", "MONTHLY"] as const,
  status: ["DRAFT", "ACTIVE", "CLOSED"] as const,
  visibility: ["PUBLIC", "INVITE_ONLY"] as const,
} as const;

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(request.url);
    const mine = searchParams.get("mine");
    const status = searchParams.get("status") as
      | "DRAFT"
      | "ACTIVE"
      | "CLOSED"
      | null;
    const visibility = searchParams.get("visibility") as "PUBLIC" | "INVITE_ONLY" | null;
    const category = searchParams.get("category");

    const where: any = {};
    if (status) where.status = status;
    if (visibility) where.visibility = visibility;
    if (category) where.category = category;

    // If mine=true, require auth and list client-owned jobs
    if (mine === "true") {
      if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      where.clientId = session.user.id;
    } else {
      // Public explore: only ACTIVE jobs; INVITE_ONLY are excluded unless client is owner
      where.status = "ACTIVE";
      where.visibility = "PUBLIC";
    }

    const jobs = await prisma.job.findMany({
      where,
      orderBy: [{ postedAt: "desc" }, { createdAt: "desc" }],
    });
    return NextResponse.json(jobs, { status: 200 });
  } catch (error) {
    console.error("Failed to list jobs", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const data = await request.json();
    
    // Coerce enum values - only set legacy fields if provided, otherwise leave as null
    const projectType = data?.projectType 
      ? coerceEnumValue(data.projectType, VALID_ENUMS.projectType, ENUM_DEFAULTS.projectType)
      : null;
    
    const seniority = data?.seniority
      ? coerceEnumValue(data.seniority, VALID_ENUMS.seniority, ENUM_DEFAULTS.seniority)
      : null;
    
    const scopeSize = data?.scopeSize
      ? coerceEnumValue(data.scopeSize, VALID_ENUMS.scopeSize, ENUM_DEFAULTS.scopeSize)
      : null;
    
    const engagementModel = data?.engagementModel
      ? coerceEnumValue(data.engagementModel, VALID_ENUMS.engagementModel, ENUM_DEFAULTS.engagementModel)
      : null;
    
    const billingCadence = data?.billingCadence 
      ? coerceEnumValue(data.billingCadence, VALID_ENUMS.billingCadence, "MILESTONE")
      : null;
    
    const status = coerceEnumValue(
      data?.status,
      VALID_ENUMS.status,
      ENUM_DEFAULTS.status
    );
    
    const visibility = coerceEnumValue(
      data?.visibility || "PUBLIC", // Default to PUBLIC if not provided
      VALID_ENUMS.visibility,
      ENUM_DEFAULTS.visibility
    );

    const isFixed = engagementModel === "FIXED";
    const isHourly = engagementModel === "HOURLY";

    // Build the data object, only including optional enum fields if they have values
    const jobData: any = {
      clientId: session.user.id,
      title: data?.title ?? "",
      category: data?.category ?? "",
      subcategory: data?.subcategory ?? "", // Required field
      // New fields
      description: data?.description ?? "",
      preferredSkills: Array.isArray(data?.preferredSkills) ? data.preferredSkills : [],
      compensationMin: data?.compensationMin ? Number(data.compensationMin) : null,
      compensationMax: data?.compensationMax ? Number(data.compensationMax) : null,
      location: data?.location ?? null,
      aboutCompany: data?.aboutCompany ?? null,
      yearsOfExperience: data?.yearsOfExperience ? Number(data.yearsOfExperience) : null,
      // Legacy fields (only include if provided)
      ...(projectType && { projectType: projectType as any }),
      ...(Array.isArray(data?.deliverables) && { deliverables: data.deliverables }),
      ...(seniority && { seniority: seniority as any }),
      skills: Array.isArray(data?.preferredSkills) ? data.preferredSkills : (Array.isArray(data?.skills) ? data.skills : null),
      ...(scopeSize && { scopeSize: scopeSize as any }),
      ...(Array.isArray(data?.collaborationModes) && { collaborationModes: data.collaborationModes }),
      ...(engagementModel && { engagementModel: engagementModel as any }),
      budgetFixedAmount: isFixed ? Number(data?.budget?.amount ?? 0) : null,
      hourlyMinRate: isHourly ? Number(data?.budget?.min ?? 0) : null,
      hourlyMaxRate: isHourly ? Number(data?.budget?.max ?? 0) : null,
      ...(billingCadence && { billingCadence: billingCadence as any }),
      ...(data?.startDate && { startDate: new Date(data.startDate) }),
      ...(data?.expectedDuration && { expectedDuration: data.expectedDuration }),
      ...(data?.timeZonePref && { timeZonePref: data.timeZonePref }),
      ...(typeof data?.overlapPercent === 'number' && { overlapPercent: data.overlapPercent }),
      ...(Array.isArray(data?.screeningQuestions) && { screeningQuestions: data.screeningQuestions }),
      requireCvPortfolio: !!data?.requireCvPortfolio,
      ...(Array.isArray(data?.attachments) && { attachments: data.attachments }),
      ndaRequired: !!data?.ndaRequired,
      ...(data?.companyName && { companyName: data.companyName }),
      visibility: visibility as any,
      status: status as any,
    };

    const created = await prisma.job.create({
      data: jobData,
    });

    // Log activity based on job status
    if (status === "DRAFT") {
      await logJobDraftSaved(session.user.id, created.title);
    } else if (status === "ACTIVE") {
      await logJobPosted(session.user.id, created.title, created.id);
      
      // Send support alert for new job postings
      try {
        await sendNewJobAlert({
          jobTitle: created.title,
          jobId: created.id,
          clientName: session.user.name || "Unknown Client",
          clientEmail: session.user.email || "unknown@example.com",
          category: created.category || "Uncategorized",
          location: created.location,
          postedDate: created.postedAt || created.createdAt,
        });
      } catch (alertError) {
        // Don't fail the job creation if alert fails
        console.error("Failed to send new job alert:", alertError);
      }
    }

    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    console.error("Failed to create job", error);
    console.error("Error details:", {
      message: error?.message,
      code: error?.code,
      meta: error?.meta,
      stack: error?.stack
    });
    return NextResponse.json({ 
      error: "Internal server error",
      details: process.env.NODE_ENV === 'development' ? error?.message : undefined
    }, { status: 500 });
  }
}


