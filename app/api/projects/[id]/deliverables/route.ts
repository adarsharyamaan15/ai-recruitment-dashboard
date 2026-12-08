import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: projectId } = await params;

    // Verify user has access to this project (either client or provider)
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        OR: [
          { clientId: session.user.id },
          { providerId: session.user.id },
        ],
      },
    });

    if (!project) {
      return NextResponse.json(
        { error: "Project not found or access denied" },
        { status: 404 }
      );
    }

    // Fetch deliverables
    const deliverables = await prisma.projectDeliverable.findMany({
      where: {
        projectId: projectId,
      },
      orderBy: {
        order: "asc",
      },
      select: {
        id: true,
        title: true,
        description: true,
        amount: true,
        order: true,
        status: true,
        dueDate: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      deliverables: deliverables.map((d) => {
        // Prefer the explicit dueDate field; fall back to parsing from description (e.g. "Due: 2025-12-25")
        let effectiveDueDate: Date | null = d.dueDate ?? null;

        if (!effectiveDueDate && d.description) {
          const match = d.description.match(/^Due:\s*(.+)$/i);
          if (match && match[1]) {
            const parsed = new Date(match[1]);
            if (!Number.isNaN(parsed.getTime())) {
              effectiveDueDate = parsed;
            }
          }
        }

        return {
          ...d,
          dueDate: effectiveDueDate ? effectiveDueDate.toISOString() : null,
          createdAt: d.createdAt.toISOString(),
          updatedAt: d.updatedAt.toISOString(),
        };
      }),
    });
  } catch (error: any) {
    console.error("Error fetching deliverables:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch deliverables" },
      { status: 500 }
    );
  }
}
