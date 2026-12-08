import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;
    const body = await request.json();
    const { title, description, projectDetails } = body as any;

    if (!title || !description) {
      return NextResponse.json(
        { error: "Title and description are required" },
        { status: 400 }
      );
    }

    // Try update ClientProject first
    const cp = await prisma.clientProject.findFirst({
      where: { id, clientId: session.user.id },
    });
    if (cp) {
      const updatedClientProject = await prisma.clientProject.update({
        where: { id },
        data: {
          title,
          description,
          domain: projectDetails?.domain ?? undefined,
          companyStage: projectDetails?.companyStage ?? undefined,
          serviceType: projectDetails?.serviceType ?? undefined,
          primaryGoals: projectDetails?.primaryGoals ?? undefined,
          targetAudience: projectDetails?.targetAudience ?? undefined,
          techStack: projectDetails?.techStack ?? undefined,
          constraints: projectDetails?.constraints ?? undefined,
          links: projectDetails?.links ?? undefined,
          startDate: projectDetails?.startDate ? new Date(projectDetails.startDate) : undefined,
          endDate: projectDetails?.endDate ? new Date(projectDetails.endDate) : undefined,
          projectDescription: projectDetails?.projectDescription ?? undefined,
          deliverables: projectDetails?.deliverables ?? undefined,
          domains: projectDetails?.domains ?? undefined,
          roles: projectDetails?.roles ?? undefined,
          expertiseLevel: projectDetails?.expertiseLevel ?? undefined,
          duration: projectDetails?.duration ?? undefined,
          engagementModel: projectDetails?.engagementModel ?? undefined,
          budget: projectDetails?.budget ?? undefined,
          companyName: projectDetails?.companyName ?? undefined,
          companyWebsite: projectDetails?.companyWebsite ?? undefined,
          companyRole: projectDetails?.companyRole ?? undefined,
          updatedAt: new Date(),
        },
      });
      return NextResponse.json(updatedClientProject);
    }

    // Fallback: update Project minimal fields
    const p = await prisma.project.findFirst({
      where: { id, clientId: session.user.id },
    });
    if (!p) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    const updatedProject = await prisma.project.update({
      where: { id },
      data: {
        title,
        description,
        // Accept start/end date if provided
        startDate: projectDetails?.startDate ? new Date(projectDetails.startDate) : undefined,
        endDate: projectDetails?.endDate ? new Date(projectDetails.endDate) : undefined,
        updatedAt: new Date(),
      },
    });
    return NextResponse.json(updatedProject);
  } catch (error) {
    console.error("Error updating project:", error);
    return NextResponse.json(
      { error: "Failed to update project" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;

    // Try delete ClientProject first
    const cp = await prisma.clientProject.findFirst({
      where: { id, clientId: session.user.id },
    });
    if (cp) {
      await prisma.clientProject.delete({ where: { id } });
      return NextResponse.json({ message: "Project deleted successfully" });
    }

    // Fallback: delete Project
    const p = await prisma.project.findFirst({
      where: { id, clientId: session.user.id },
    });
    if (!p) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    await prisma.project.delete({ where: { id } });
    return NextResponse.json({ message: "Project deleted successfully" });
  } catch (error) {
    console.error("Error deleting project:", error);
    return NextResponse.json(
      { error: "Failed to delete project" },
      { status: 500 }
    );
  }
} 