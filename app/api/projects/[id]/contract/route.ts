import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Fetch project with all related data
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        client: {
          select: { id: true, name: true, email: true },
        },
        provider: {
          select: { id: true, name: true, email: true },
        },
        deliverables: {
          orderBy: { order: "asc" },
        },
      },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // Verify the user is either the client or the provider
    if (project.clientId !== session.user.id && project.providerId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Find the related proposal
    // Only search for proposal if providerId exists
    let proposal = null;
    if (project.providerId) {
      proposal = await prisma.projectProposal.findFirst({
        where: {
          clientId: project.clientId,
          providerId: project.providerId,
          status: "ACCEPTED",
        },
        orderBy: { createdAt: "desc" },
      });
    }

    return NextResponse.json({
      contractData: {
        projectId: project.id,
        proposalId: proposal?.id || "",
        projectTitle: project.title,
        projectDescription: project.description,
        expertName: project.provider?.name || "Expert",
        expertEmail: project.provider?.email || "",
        clientName: project.client?.name || "Client",
        budget: project.budget,
        startDate: project.startDate?.toISOString() || "",
        endDate: project.endDate?.toISOString() || "",
        contractSignedByClient: project.contractSignedByClient || false,
        contractSignedByProvider: project.contractSignedByProvider || false,
        deliverables: project.deliverables.map((d) => ({
          id: d.id,
          title: d.title,
          description: d.description,
          amount: d.amount,
          order: d.order,
          status: d.status,
        })),
      },
    });
  } catch (error) {
    console.error("Error fetching contract data:", error);
    return NextResponse.json(
      { error: "Failed to fetch contract data" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Verify project exists and user is either the client or the provider
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        client: { select: { id: true } },
        provider: { select: { id: true } },
      },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    if (project.clientId !== session.user.id && project.providerId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Update project to mark contract as signed by the appropriate party
    const isClient = project.clientId === session.user.id;
    const isProvider = project.providerId === session.user.id;

    const updateData: any = {};
    if (isClient) {
      updateData.contractSignedByClient = true;
    }
    if (isProvider) {
      updateData.contractSignedByProvider = true;
    }

    await prisma.project.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      message: "Contract signed successfully",
      contractSigned: true,
    });
  } catch (error) {
    console.error("Error signing contract:", error);
    return NextResponse.json(
      { error: "Failed to sign contract" },
      { status: 500 }
    );
  }
}

