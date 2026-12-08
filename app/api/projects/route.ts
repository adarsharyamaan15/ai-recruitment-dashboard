import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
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

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const mine = searchParams.get('mine');

    // Build where clause
    const whereClause: any = { clientId: session.user.id };
    if (status === 'ACTIVE') {
      whereClause.status = 'IN_PROGRESS';
    }

    // Fetch Projects table entries (new flow)
    const projects = await prisma.project.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: { 
        deliverables: true,
        provider: {
          select: {
            id: true,
            name: true,
            email: true,
            providerProfile: { select: { profileImageUrl: true } }
          }
        }
      },
    });

    // Also fetch legacy ClientProject entries (old flow) to keep backward compatibility
    const clientProjects = await prisma.clientProject.findMany({
      where: { clientId: session.user.id },
      orderBy: { createdAt: 'desc' },
    });

    // Build a quick lookup set to avoid returning duplicate entries
    // when a Project has a mirrored ClientProject with the same title/description.
    const clientProjectKeys = new Set(
      clientProjects.map((cp) => `${cp.title}::${cp.description || ''}`)
    );

    // Map to dashboard's expected shape (ClientProject-like),
    // skipping any Project that already has a corresponding ClientProject mirror.
    const mappedProjects = projects
      .filter((p) => !clientProjectKeys.has(`${p.title}::${p.description || ''}`))
      .map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      providerId: p.providerId,
      providerName: p.provider?.name || null,
      expertName: p.provider?.name || null, // Alias for compatibility
      status: p.status,
      // Intake-only fields not present on Project
      domain: "",
      companyStage: "",
      serviceType: "",
      primaryGoals: "",
      targetAudience: "",
      techStack: null as string | null,
      constraints: null as string | null,
      links: null as string | null,
      startDate: p.startDate?.toISOString?.() || null,
      endDate: p.endDate?.toISOString?.() || null,
      // Format numeric budget into a readable string for UI
      budget: typeof p.budget === 'number' ? `INR ${Math.round(p.budget)}` : null,
      budgetNum: typeof p.budget === 'number' ? p.budget : null,
      // Security deposit flags
      securityDepositRequired: p.securityDepositRequired,
      isSecurityDepositPaid: p.isSecurityDepositPaid,
      securityDepositAmount: p.securityDepositAmount,
      // Deliverables: show titles
      deliverables: Array.isArray(p.deliverables)
        ? p.deliverables.map(d => d.title).filter(Boolean)
        : [],
    }));

    // Combine and sort by createdAt desc
    const combined = [
      ...mappedProjects,
      ...clientProjects.map(cp => ({
        id: cp.id,
        title: cp.title,
        description: cp.description,
        createdAt: cp.createdAt.toISOString(),
        updatedAt: cp.updatedAt.toISOString(),
        domain: cp.domain || "",
        companyStage: cp.companyStage || "",
        serviceType: cp.serviceType || "",
        primaryGoals: cp.primaryGoals || "",
        targetAudience: cp.targetAudience || "",
        techStack: cp.techStack || null,
        constraints: cp.constraints || null,
        links: cp.links || null,
        startDate: cp.startDate ? cp.startDate.toISOString() : null,
        endDate: cp.endDate ? cp.endDate.toISOString() : null,
        budget: cp.budget || null,
        deliverables: cp.deliverables as any,
      }))
    ].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

    return NextResponse.json(combined);
  } catch (error) {
    console.error("Error fetching projects:", error);
    return NextResponse.json(
      { error: "Failed to fetch projects" },
      { status: 500 }
    );
  }
}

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
    const { 
      title, 
      description, 
      projectDetails 
    } = body;

    if (!title || !description) {
      return NextResponse.json(
        { error: "Title and description are required" },
        { status: 400 }
      );
    }

    // Create new project with all intake form fields
    const project = await prisma.clientProject.create({
      data: {
        clientId: session.user.id,
        title,
        description,
        // All intake form fields
        domain: projectDetails?.domain || null,
        companyStage: projectDetails?.companyStage || null,
        serviceType: projectDetails?.serviceType || null,
        primaryGoals: projectDetails?.primaryGoals || null,
        targetAudience: projectDetails?.targetAudience || null,
        techStack: projectDetails?.techStack || null,
        constraints: projectDetails?.constraints || null,
        links: projectDetails?.links || null,
        startDate: projectDetails?.startDate ? new Date(projectDetails.startDate) : null,
        endDate: projectDetails?.endDate ? new Date(projectDetails.endDate) : null,
        // Legacy fields (keep for backward compatibility)
        projectDescription: projectDetails?.projectDescription || null,
        deliverables: projectDetails?.deliverables || null,
        domains: projectDetails?.domains || [],
        roles: projectDetails?.roles || [],
        expertiseLevel: projectDetails?.expertiseLevel || null,
        duration: projectDetails?.duration || null,
        engagementModel: projectDetails?.engagementModel || null,
        budget: projectDetails?.budget || null,
        companyName: projectDetails?.companyName || null,
        companyWebsite: projectDetails?.companyWebsite || null,
        companyRole: projectDetails?.companyRole || null,
      },
    });

    return NextResponse.json(project, { status: 201 });
  } catch (error) {
    console.error("Error creating project:", error);
    return NextResponse.json(
      { error: "Failed to create project" },
      { status: 500 }
    );
  }
} 