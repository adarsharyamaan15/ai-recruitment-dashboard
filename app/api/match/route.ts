import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
    const { expertId, projectId, message, clientId } = body;

    if (!expertId || !projectId || !message) {
      return NextResponse.json(
        { error: "Expert ID, project ID, and message are required" },
        { status: 400 }
      );
    }

    // Verify the project belongs to the client
    const project = await prisma.clientProject.findFirst({
      where: {
        id: projectId,
        clientId: session.user.id,
      },
    });

    if (!project) {
      return NextResponse.json(
        { error: "Project not found or access denied" },
        { status: 404 }
      );
    }

    // Verify the expert exists
    const expert = await prisma.user.findFirst({
      where: {
        id: expertId,
        role: "PROVIDER",
      },
      include: {
        providerProfile: true,
      },
    });

    if (!expert) {
      return NextResponse.json(
        { error: "Expert not found" },
        { status: 404 }
      );
    }

    // Create a match record
    const match = await prisma.match.create({
      data: {
        clientId: session.user.id,
        providerId: expertId,
        status: "PENDING",
      },
    });

    // Create the initial message with project proposal
    const proposalMessage = await prisma.message.create({
      data: {
        senderId: session.user.id,
        receiverId: expertId,
        content: `Project Proposal: ${project.title}\n\n${project.description}\n\n${message}`,
      },
    });

    // Create notification for the expert
    await prisma.notification.create({
      data: {
        userId: expertId,
        message: `${session.user.name || 'A client'} has sent you a project proposal: ${project.title}`,
      },
    });

    return NextResponse.json({
      success: true,
      matchId: match.id,
      messageId: proposalMessage.id,
      expertId,
    });
  } catch (error) {
    console.error("Error creating match:", error);
    return NextResponse.json(
      { error: "Failed to create match" },
      { status: 500 }
    );
  }
} 