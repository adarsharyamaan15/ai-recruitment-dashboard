import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { 
      originalProposalId, 
      title, 
      description, 
      timeline, 
      budget,
      counterMessage,
      techStack,
      hoursPerWeek,
      preferredStartDate,
      availabilityNote,
      deliverables,
    } = await request.json();

    if (!originalProposalId || !title) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Get the original proposal
    const originalProposal = await prisma.projectProposal.findUnique({
      where: { id: originalProposalId },
      include: {
        client: { select: { id: true, name: true, email: true } },
        provider: { select: { id: true, name: true, email: true } },
      },
    });

    if (!originalProposal) {
      return NextResponse.json({ error: "Original proposal not found" }, { status: 404 });
    }

    // Check if the current user is the provider
    if (session.user.id !== originalProposal.providerId) {
      return NextResponse.json({ error: "Unauthorized to counter this proposal" }, { status: 403 });
    }

    // Create a counter proposal
    const counterProposal = await prisma.projectProposal.create({
      data: {
        clientId: originalProposal.clientId,
        providerId: originalProposal.providerId,
        title,
        description: description || `Counter proposal for: ${originalProposal.title}`,
        timeline: timeline || null,
        budget: budget || null,
        status: 'PENDING',
      },
      include: {
        client: { select: { id: true, name: true, email: true } },
        provider: { select: { id: true, name: true, email: true } },
      },
    });

    // Create a message to notify the client
    const conversationId = [originalProposal.clientId, originalProposal.providerId].sort().join('-');
    
    const messageContent = JSON.stringify({
      proposalId: counterProposal.id,
      title: counterProposal.title,
      description: counterProposal.description,
      timeline: counterProposal.timeline,
      budget: counterProposal.budget,
      isCounterProposal: true,
      counterMessage: counterMessage || "I'd like to propose some modifications to your project requirements.",
      original: {
        title: originalProposal.title,
        description: originalProposal.description,
        timeline: originalProposal.timeline,
        budget: originalProposal.budget,
        domains: (originalProposal as any).domains || undefined,
        roles: (originalProposal as any).roles || undefined,
        deliverables: (originalProposal as any).deliverables || undefined,
        projectDescription: (originalProposal as any).projectDescription || undefined,
      },
      counter: {
        description,
        timeline,
        budget,
        techStack,
        deliverables: Array.isArray(deliverables) ? deliverables : undefined,
      },
      availability: {
        hoursPerWeek: hoursPerWeek || undefined,
        preferredStartDate: preferredStartDate || undefined,
        availabilityNote: availabilityNote || undefined,
      }
    });

    await prisma.message.create({
      data: {
        conversationId,
        senderId: session.user.id,
        receiverId: originalProposal.clientId,
        content: messageContent,
        type: 'project_proposal',
      },
    });

    return NextResponse.json({ 
      success: true, 
      proposal: counterProposal,
      message: "Counter proposal sent successfully" 
    });

  } catch (error) {
    console.error("Error creating counter proposal:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
