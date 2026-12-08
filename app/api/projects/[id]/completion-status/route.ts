import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Simple helper to let the client check whether a project is completed and if feedback exists
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const project = await prisma.project.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        clientId: true,
        providerId: true,
      },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // Only client or provider (or admin) can query this
    const isClient = project.clientId === session.user.id;
    const isProvider = project.providerId === session.user.id;
    const isAdmin = (session.user as any).role === "ADMIN";

    if (!isClient && !isProvider && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const hasFeedback = await prisma.feedback.findFirst({
      where: {
        clientId: project.clientId,
        expertId: project.providerId ?? "",
        projectId: project.id,
      },
      select: { id: true },
    });

    return NextResponse.json({
      status: project.status,
      isCompleted: project.status === "COMPLETED",
      hasFeedback: !!hasFeedback,
    });
  } catch (error) {
    console.error("Error checking project completion status:", error);
    return NextResponse.json(
      { error: "Failed to check project completion status" },
      { status: 500 }
    );
  }
}


