import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    
    const { 
      providerId, 
      title, 
      description, 
      timeline, 
      budget,
      deliverables,
      // Intake form fields
      domain,
      companyStage,
      serviceType,
      primaryGoals,
      targetAudience,
      techStack,
      constraints,
      links,
      startDate,
      endDate,
      priceRange,
      priceSub,
      intakeData
    } = body;

    if (!providerId || !title || !description) {
      console.error("Missing required fields:", { providerId, title, description });
      return NextResponse.json(
        { error: "Missing required fields: providerId, title, or description" },
        { status: 400 }
      );
    }

    // Check if there's already a pending proposal between this client and provider
    const existingPendingProposal = await prisma.projectProposal.findFirst({
      where: {
        clientId: session.user.id,
        providerId: providerId,
        status: 'PENDING',
      },
      select: {
        id: true,
        title: true,
        status: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (existingPendingProposal) {
      return NextResponse.json(
        { 
          error: "You already have a pending project proposal with this expert",
          message: `You already have a pending project proposal "${existingPendingProposal.title}" with this expert. Please wait for a response before sending another proposal.`,
          existingProposal: {
            id: existingPendingProposal.id,
            title: existingPendingProposal.title,
            createdAt: existingPendingProposal.createdAt,
          }
        },
        { status: 409 }
      );
    }

    // Check if there's already an active project between this client and provider
    const existingActiveProject = await prisma.project.findFirst({
      where: {
        clientId: session.user.id,
        providerId: providerId,
        status: 'IN_PROGRESS',
      },
      select: {
        id: true,
        title: true,
        status: true,
      },
    });

    if (existingActiveProject) {
      return NextResponse.json(
        { 
          error: "You already have an active project with this expert",
          message: `You already have an active project "${existingActiveProject.title}" with this expert. Please complete or cancel the existing project before sending a new proposal.`,
          existingProject: {
            id: existingActiveProject.id,
            title: existingActiveProject.title,
          }
        },
        { status: 409 }
      );
    }

    // Create project proposal with intake form fields
    const proposal = await prisma.projectProposal.create({
      data: {
        clientId: session.user.id,
        providerId,
        title,
        description: `${description}\n\nProject Details:\nDomain: ${domain}\nCompany Stage: ${companyStage}\nService Type: ${serviceType}\nPrimary Goals: ${primaryGoals}\nTarget Audience: ${targetAudience}\nTech Stack: ${techStack}\nConstraints: ${constraints}\nLinks: ${links}\nStart Date: ${startDate}\nEnd Date: ${endDate}\nPrice Range: ${priceRange}\nPrice Sub: ${priceSub}`,
        timeline: timeline || null,
        budget: budget || null,
        deliverables: Array.isArray(deliverables) ? deliverables : Prisma.JsonNull,
      },
      include: {
        client: {
          select: { id: true, name: true, email: true },
        },
        provider: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    // Create conversation ID
    const conversationId = [session.user.id, providerId].sort().join('-');
    
    // Ensure conversation exists before creating message
    await prisma.conversation.upsert({
      where: { id: conversationId },
      update: {},
      create: {
        id: conversationId,
        clientId: session.user.id,
        expertId: providerId,
        projectId: null,
        lastMessageAt: null,
      },
    });
    
    // Create a message to notify the provider
    const message = await prisma.message.create({
      data: {
        content: JSON.stringify({
          type: "project_proposal",
          proposalId: proposal.id,
          title: proposal.title,
          description: proposal.description,
          timeline: proposal.timeline,
          budget: proposal.budget,
          deliverables: Array.isArray(deliverables) ? deliverables : undefined,
          // Include intake form fields in message
          domain,
          companyStage,
          serviceType,
          primaryGoals,
          targetAudience,
          techStack,
          constraints,
          links,
          startDate,
          endDate,
          priceRange,
          priceSub,
          intakeData
        }),
        senderId: session.user.id,
        receiverId: providerId,
        type: "project_proposal",
        conversationId: conversationId,
      },
      include: {
        sender: {
          select: { id: true, name: true, email: true },
        },
        receiver: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    // Create notification for the provider (expert) about the new proposal
    await prisma.notification.create({
      data: {
        userId: providerId,
        type: 'PROPOSAL',
        title: 'New Project Proposal Received',
        message: `You have received a new project proposal: "${proposal.title}"`,
        data: {
          proposalId: proposal.id,
          proposalTitle: proposal.title,
          clientId: session.user.id,
          clientName: proposal.client.name,
          messageId: message.id
        },
        isRead: false,
      },
    });

    // Trigger Pusher notification for real-time updates
    const { pusherServer } = await import('@/lib/pusher');
    const channelName = `private-user-${providerId}`;
    
    await pusherServer.trigger(channelName, 'new-notification', {
      id: `notification-${Date.now()}`,
      type: 'PROPOSAL',
      title: 'New Project Proposal Received',
      message: `You have received a new project proposal: "${proposal.title}"`,
      isRead: false,
      createdAt: new Date().toISOString(),
      data: {
        proposalId: proposal.id,
        proposalTitle: proposal.title,
        clientId: session.user.id,
        clientName: proposal.client.name,
        messageId: message.id
      }
    });

    // Also broadcast the proposal as a chat message so expert chatboxes update in real time
    const chatChannelName = `private-chat-${conversationId}`;
    await pusherServer.trigger(chatChannelName, 'new-message', message);

    return NextResponse.json({
      success: true,
      proposal,
      message,
    });
  } catch (error: any) {
    console.error("Error creating project proposal:", error);
    console.error("Error details:", {
      message: error.message,
      stack: error.stack,
      code: error.code,
      meta: error.meta
    });
    
    // Handle specific Prisma errors
    if (error.code === 'P2002') {
      return NextResponse.json(
        { 
          error: "A proposal already exists for this client and provider",
          details: "Duplicate proposal detected"
        },
        { status: 409 }
      );
    }
    
    if (error.code === 'P2003') {
      return NextResponse.json(
        { 
          error: "Database constraint violation",
          details: "Failed to create related records"
        },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { 
        error: "Failed to create project proposal",
        details: error.message 
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const role = searchParams.get("role"); // "client" or "provider"

    let proposals;

    if (role === "provider") {
      proposals = await prisma.projectProposal.findMany({
        where: { providerId: session.user.id },
        include: {
          client: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });
    } else {
      proposals = await prisma.projectProposal.findMany({
        where: { clientId: session.user.id },
        include: {
          provider: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });
    }

    return NextResponse.json({ proposals });
  } catch (error) {
    console.error("Error fetching project proposals:", error);
    return NextResponse.json(
      { error: "Failed to fetch project proposals" },
      { status: 500 }
    );
  }
}
