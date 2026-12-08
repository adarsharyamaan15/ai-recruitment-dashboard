import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { pusherServer } from '@/lib/pusher';
import { validateProviderBillingDetails } from '@/lib/services/billing-validation';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { originalProposalId, deliverables, availability } = await request.json();

    if (!originalProposalId || !deliverables || !Array.isArray(deliverables)) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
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
      return NextResponse.json({ error: 'Proposal not found' }, { status: 404 });
    }

    // Check if the current user is the provider
    if (session.user.id !== originalProposal.providerId) {
      return NextResponse.json({ error: 'Unauthorized to accept this proposal' }, { status: 403 });
    }

    // Validate billing and banking details before allowing acceptance intent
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

    // Create a message to notify the client about the acceptance intent
    const conversationId = [originalProposal.clientId, originalProposal.providerId].sort().join('-');
    
    const messageContent = JSON.stringify({
      proposalId: originalProposal.id,
      title: originalProposal.title,
      description: originalProposal.description,
      timeline: originalProposal.timeline,
      budget: originalProposal.budget,
      isAcceptanceIntent: true,
      acceptanceMessage: "I'd like to accept this project with the following details:",
      deliverables: deliverables,
      availability: availability,
    });

    // Create the message
    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: session.user.id,
        receiverId: originalProposal.clientId,
        content: messageContent,
        type: 'project_proposal',
      },
    });

    // Send real-time notification
    await pusherServer.trigger(`private-chat-${conversationId}`, 'new-message', {
      id: message.id,
      content: messageContent,
      senderId: session.user.id,
      receiverId: originalProposal.clientId,
      sender: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
      },
      createdAt: message.createdAt,
      type: 'project_proposal',
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Acceptance intent sent successfully',
      messageId: message.id 
    });

  } catch (error) {
    console.error('Error creating acceptance intent:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
