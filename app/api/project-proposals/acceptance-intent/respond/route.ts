import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { pusherServer } from '@/lib/pusher';
import { ensureUserUniqueId } from '@/lib/utils/unique-id';
import { sendProjectAcceptanceEmail } from '@/lib/project-acceptance-email';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { proposalId, decision } = await request.json();

    if (!proposalId || !decision || !['APPROVE', 'DECLINE'].includes(decision)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const proposal = await prisma.projectProposal.findUnique({
      where: { id: proposalId },
      include: {
        client: { select: { id: true, name: true, email: true } },
        provider: { select: { id: true, name: true, email: true } },
      },
    });

    if (!proposal) {
      return NextResponse.json({ error: 'Proposal not found' }, { status: 404 });
    }

    // Only the client can respond to acceptance intent
    if (proposal.clientId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const conversationId = [proposal.clientId, proposal.providerId].sort().join('-');

    let updatedProject: { id: string } | null = null;

    if (decision === 'APPROVE') {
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

      // Mark proposal accepted and create a project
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

      // Derive basic dates; keep simple defaults
      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 14);

      try {
        // Parse numeric budget from proposal if present
        let parsedBudget = 0;
        if (proposal.budget) {
          const num = parseFloat(proposal.budget.replace(/[^0-9.]/g, ''));
          parsedBudget = isNaN(num) ? 0 : num;
        }
        
        // Ensure both client and expert have unique IDs
        const clientUniqueId = await ensureUserUniqueId(proposal.clientId);
        const expertUniqueId = await ensureUserUniqueId(proposal.providerId);

        const project = await prisma.project.create({
          data: {
            title: proposal.title,
            description: proposal.description,
            status: 'IN_PROGRESS',
            startDate,
            endDate,
            budget: parsedBudget,
            progress: 0,
            providerId: proposal.providerId,
            clientId: proposal.clientId,
            clientUniqueId,
            expertUniqueId,
            securityDepositRequired: true,
          },
        });
        updatedProject = { id: project.id };

        // Send email notification to client when project is created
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

        // Trigger Pusher event for real-time project commencement modal for provider
        try {
          const providerChannelName = `private-user-${proposal.providerId}`;
          await pusherServer.trigger(providerChannelName, 'project-created', {
            project: {
              id: project.id,
              title: project.title,
              description: project.description,
              budget: parsedBudget, // Send as number
              startDate: project.startDate?.toISOString(),
              endDate: project.endDate?.toISOString(),
            },
            providerId: proposal.providerId,
            clientName: proposal.client.name || 'Client',
            timestamp: new Date().toISOString(),
          });
        } catch (pusherError) {
          // Log error but don't fail if Pusher fails
          console.error('Failed to trigger Pusher event:', pusherError);
        }
      } catch (e) {
        // proceed even if project creation fails
      }
    }

    // Create response message
    const responseText = decision === 'APPROVE'
      ? 'Client approved the acceptance details. Proceeding to kick off.'
      : 'Client declined the acceptance details. Please propose changes.';

    const content = responseText;

    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: session.user.id,
        receiverId: proposal.providerId,
        content,
        type: 'proposal_response',
      },
    });

    await pusherServer.trigger(`private-chat-${conversationId}`, 'new-message', {
      id: message.id,
      content,
      sender: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
      },
      createdAt: message.createdAt,
      type: 'proposal_response',
    });

    return NextResponse.json({ success: true, decision, projectId: updatedProject?.id || null });
  } catch (error) {
    console.error('Acceptance intent respond error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}


