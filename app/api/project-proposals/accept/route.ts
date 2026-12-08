import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateProviderBillingDetails } from "@/lib/services/billing-validation";
import { ensureUserUniqueId } from "@/lib/utils/unique-id";
import { sendProjectAcceptanceEmail } from "@/lib/project-acceptance-email";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { proposalId } = await request.json();

    if (!proposalId) {
      return NextResponse.json({ error: "Proposal ID is required" }, { status: 400 });
    }

    // Get the proposal
    const proposal = await prisma.projectProposal.findUnique({
      where: { id: proposalId },
      include: {
        client: { select: { id: true, name: true, email: true } },
        provider: { select: { id: true, name: true, email: true } },
      },
    });

    if (!proposal) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }

    // Check if the current user is the provider
    if (session.user.id !== proposal.providerId) {
      return NextResponse.json({ error: "Unauthorized to accept this proposal" }, { status: 403 });
    }

    // Check if proposal is still pending
    if (proposal.status !== 'PENDING') {
      return NextResponse.json({ error: "Proposal is no longer pending" }, { status: 400 });
    }

    // Before accepting, ensure this project hasn't already been locked
    const existingAcceptedForSameProject = await prisma.projectProposal.findFirst({
      where: {
        clientId: proposal.clientId,
        title: proposal.title,
        status: 'ACCEPTED',
        id: { not: proposal.id },
      },
      select: {
        id: true,
        providerId: true,
      },
    });

    if (existingAcceptedForSameProject) {
      return NextResponse.json(
        { 
          error: "Project already accepted",
          message: "This project has already been accepted by another expert and is now locked.",
          lockedProposalId: existingAcceptedForSameProject.id,
        },
        { status: 409 }
      );
    }

    // Validate billing and banking details before allowing acceptance
    const billingValidation = await validateProviderBillingDetails(session.user.id);
    if (!billingValidation.isValid) {
      return NextResponse.json(
        { 
          error: "Billing details incomplete",
          message: billingValidation.message,
          missingFields: billingValidation.missingFields,
          requiresBillingSetup: true
        },
        { status: 400 }
      );
    }

    // Update proposal status to accepted
    await prisma.projectProposal.update({
      where: { id: proposalId },
      data: { status: 'ACCEPTED' },
    });

    // Also mark any other pending proposals for this same client project
    // (same client + title) as rejected so no other expert can accept it.
    await prisma.projectProposal.updateMany({
      where: {
        id: { not: proposalId },
        clientId: proposal.clientId,
        title: proposal.title,
        status: 'PENDING',
      },
      data: {
        status: 'REJECTED',
      },
    });

    // Parse numeric budget from proposal if present
    let parsedBudget = 0;
    if (proposal.budget) {
      const num = parseFloat(proposal.budget.replace(/[^0-9.]/g, ''));
      parsedBudget = isNaN(num) ? 0 : num;
    }

    // Ensure both client and expert have unique IDs
    const clientUniqueId = await ensureUserUniqueId(proposal.clientId);
    const expertUniqueId = await ensureUserUniqueId(proposal.providerId);

    // Create an active project (require security deposit)
    const activeProject = await prisma.project.create({
      data: {
        title: proposal.title,
        description: proposal.description,
        clientId: proposal.clientId,
        providerId: proposal.providerId,
        clientUniqueId,
        expertUniqueId,
        status: 'IN_PROGRESS',
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        budget: parsedBudget,
        securityDepositRequired: true,
      },
    });

    // Create a message to notify both parties
    const conversationId = [proposal.clientId, proposal.providerId].sort().join('-');
    
    await prisma.message.create({
      data: {
        conversationId,
        senderId: session.user.id,
        receiverId: proposal.clientId,
        content: `🎉 Project "${proposal.title}" has been accepted and is now active!`,
        type: 'system',
      },
    });

    // Send email notification to client
    const baseUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const loginUrl = `${baseUrl}/login`;
    
    try {
      await sendProjectAcceptanceEmail({
        clientName: proposal.client.name || 'Client',
        clientEmail: proposal.client.email,
        expertName: proposal.provider.name || 'Expert',
        projectTitle: proposal.title,
        projectDescription: proposal.description || '',
        loginUrl,
      });
    } catch (emailError) {
      // Log error but don't fail the acceptance if email fails
      console.error('Failed to send project acceptance email:', emailError);
    }

    // Trigger Pusher event for real-time project commencement modal
    try {
      const { pusherServer } = await import('@/lib/pusher');
      const providerChannelName = `private-user-${proposal.providerId}`;
      
      await pusherServer.trigger(providerChannelName, 'project-created', {
        project: {
          id: activeProject.id,
          title: activeProject.title,
          description: activeProject.description,
          budget: parsedBudget, // Send as number
          startDate: activeProject.startDate?.toISOString(),
          endDate: activeProject.endDate?.toISOString(),
        },
        providerId: proposal.providerId,
        clientName: proposal.client.name || 'Client',
        timestamp: new Date().toISOString(),
      });
    } catch (pusherError) {
      // Log error but don't fail the acceptance if Pusher fails
      console.error('Failed to trigger Pusher event:', pusherError);
    }

    return NextResponse.json({ 
      success: true, 
      project: activeProject,
      message: "Proposal accepted and project created successfully" 
    });

  } catch (error) {
    console.error("Error accepting proposal:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
