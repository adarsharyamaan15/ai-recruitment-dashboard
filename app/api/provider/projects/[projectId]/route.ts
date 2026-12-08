import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { projectId } = await params;
    const body = await request.json();
    const { progress, status, notes } = body;

    // Validate input
    if (typeof progress !== 'number' || progress < 0 || progress > 100) {
      return NextResponse.json({ error: "Progress must be a number between 0 and 100" }, { status: 400 });
    }

    if (!['IN_PROGRESS', 'COMPLETED', 'ON_HOLD'].includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    // Check if project exists and belongs to the provider
    const existingProject = await prisma.project.findFirst({
      where: {
        id: projectId,
        providerId: (session.user as any).id,
      },
    });

    if (!existingProject) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // Update the project
    const updatedProject = await prisma.project.update({
      where: { id: projectId },
      data: {
        progress,
        status,
        // Optionally store notes in description if needed
        ...(notes && { description: `${existingProject.description}\n\nProgress Update: ${notes}` }),
      },
      include: {
        client: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json(updatedProject);
  } catch (error) {
    console.error("Error updating project:", error);
    return NextResponse.json({ error: "Failed to update project" }, { status: 500 });
  }
} 