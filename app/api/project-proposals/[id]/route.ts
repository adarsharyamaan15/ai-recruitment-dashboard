import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { seedDeliverablesFromProposal } from "@/lib/services/deliverables";
import { validateProviderBillingDetails } from "@/lib/services/billing-validation";
import { ensureUserUniqueId } from "@/lib/utils/unique-id";
import { sendProjectAcceptanceEmail } from "@/lib/project-acceptance-email";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { status } = body;
    const { id } = await params;

    if (!status || status !== "ACCEPTED") {
      return NextResponse.json(
        { error: "Invalid status" },
        { status: 400 }
      );
    }

    // Get the proposal
    const proposal = await prisma.projectProposal.findUnique({
      where: { id },
      include: {
        client: { select: { id: true, name: true, email: true } },
        provider: { select: { id: true, name: true, email: true } },
      },
    });

    if (!proposal) {
      return NextResponse.json(
        { error: "Proposal not found" },
        { status: 404 }
      );
    }

    // Only the provider can update the status
    if (proposal.providerId !== session.user.id) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    // If accepting, validate billing and banking details
    if (status === 'ACCEPTED') {
      // First, ensure this project hasn't already been locked to another expert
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
    }

    // Update the proposal status
    const updatedProposal = await prisma.projectProposal.update({
      where: { id },
      data: { status },
      include: {
        client: { select: { id: true, name: true, email: true } },
        provider: { select: { id: true, name: true, email: true } },
      },
    });

    // If this proposal was accepted, automatically reject any other pending
    // proposals for the same underlying client project (same client + title)
    if (status === 'ACCEPTED') {
      await prisma.projectProposal.updateMany({
        where: {
          id: { not: proposal.id },
          clientId: proposal.clientId,
          title: proposal.title,
          status: 'PENDING',
        },
        data: {
          status: 'REJECTED',
        },
      });
    }

    // If the proposal is accepted, create a new project
    let newProject = null;
    if (status === 'ACCEPTED') {
      // Parse budget to float, default to 0 if not provided
      let budget = 0;
      if (proposal.budget) {
        const parsedBudget = parseFloat(proposal.budget.replace(/[^0-9.]/g, ''));
        budget = isNaN(parsedBudget) ? 0 : parsedBudget;
      }
      
      // Calculate start and end dates based on timeline
      const startDate = new Date();
      const endDate = new Date();
      if (proposal.timeline) {
        // Simple timeline parsing - you might want to enhance this
        const timelineLower = proposal.timeline.toLowerCase();
        if (timelineLower.includes('month')) {
          endDate.setMonth(endDate.getMonth() + 1);
        } else if (timelineLower.includes('week')) {
          endDate.setDate(endDate.getDate() + 7);
        } else if (timelineLower.includes('day')) {
          endDate.setDate(endDate.getDate() + 1);
        } else {
          // Default to 2 weeks
          endDate.setDate(endDate.getDate() + 14);
        }
      } else {
        // Default to 2 weeks if no timeline provided
        endDate.setDate(endDate.getDate() + 14);
      }

      try {
        // Ensure both client and expert have unique IDs
        const clientUniqueId = await ensureUserUniqueId(proposal.clientId);
        const expertUniqueId = await ensureUserUniqueId(proposal.providerId);

        newProject = await prisma.project.create({
          data: {
            title: proposal.title,
            description: proposal.description,
            status: 'IN_PROGRESS',
            startDate,
            endDate,
            budget,
            progress: 0,
            providerId: proposal.providerId,
            clientId: proposal.clientId,
            clientUniqueId,
            expertUniqueId,
            securityDepositRequired: true,
          },
          include: {
            client: { select: { id: true, name: true, email: true } },
            provider: { select: { id: true, name: true, email: true } },
          },
        });

        // Seed project deliverables from proposal, if provided
        try {
          const rawDeliverables: any = (proposal as any).deliverables;
          if (newProject && Array.isArray(rawDeliverables) && rawDeliverables.length > 0) {
            const mapped = rawDeliverables
              .filter((d: any) => d && (d.title || d.description))
              .map((d: any) => ({
                title: (d.title || d.description || '').toString(),
                description: d.date ? `Due: ${d.date}` : (d.description ? d.description.toString() : undefined),
              }));
            if (mapped.length > 0) {
              await seedDeliverablesFromProposal({
                projectId: newProject.id,
                proposalDeliverables: mapped,
                projectBudget: budget,
              });
            }
          }
        } catch (seedError) {
          console.error('Error seeding project deliverables from proposal:', seedError);
        }

        // Send email notification to client when project is created
        if (newProject && updatedProposal.client && updatedProposal.provider) {
          const baseUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
          const loginUrl = `${baseUrl}/login`;
          
          try {
            await sendProjectAcceptanceEmail({
              clientName: updatedProposal.client.name || 'Client',
              clientEmail: updatedProposal.client.email,
              expertName: updatedProposal.provider.name || 'Expert',
              projectTitle: proposal.title,
              projectDescription: proposal.description || '',
              loginUrl,
            });
          } catch (emailError) {
            // Log error but don't fail the acceptance if email fails
            console.error('Failed to send project acceptance email:', emailError);
          }
        }
      } catch (projectError) {
        console.error('Error creating project:', projectError);
        // Continue with proposal update even if project creation fails
        console.log('Continuing with proposal update despite project creation failure');
      }
    }

    // Create a message to notify the client
    const conversationId = [proposal.clientId, proposal.providerId].sort().join('-');
    
    // Calculate expiration date (7 days from now) to match send-message route
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    
    const message = await prisma.message.create({
      data: {
        content: ` Proposal Accepted!

Great news! I've accepted your project proposal "${proposal.title}".${newProject ? `

A new project has been created and is now active.
You can track progress in your dashboard.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

 Project Management & Timesheets

After each deliverable is completed, I'll submit detailed timesheets that document the work performed.

These timesheets are essential for:
• Tracking progress
• Ensuring transparency  
• Processing payments

 Important: Please review and approve timesheets promptly, as payments are directly connected to approved timesheets.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Project Handling Process

✓ Deliverables will be completed according to the agreed timeline
✓ Timesheets will be submitted after each deliverable completion
✓ All timesheets must be properly documented and approved before payment processing
✓ You can monitor project progress, review deliverables, and manage payments through your dashboard
✓ Communication and updates will be shared regularly throughout the project lifecycle

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

 The project is now ready to begin, and I'm excited to work with you!` : `

The project is ready to begin!`}`,
        conversationId,
        senderId: session.user.id,
        receiverId: proposal.clientId,
        type: "proposal_response",
        expiresAt,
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

    // Create client notification for proposal acceptance
    await prisma.clientNotification.create({
      data: {
        clientId: proposal.clientId,
        title: "Project Proposal Accepted",
        message: `Your project proposal "${proposal.title}" has been accepted by ${proposal.provider.name}. ${newProject ? `A new project has been created and is now active. The expert will submit timesheets after each deliverable, which must be properly reviewed and approved as payments are connected to them. Track progress and manage the project through your dashboard.` : 'The project is ready to begin!'}`,
        type: "PROPOSAL_ACCEPTED",
        data: {
          proposalId: proposal.id,
          proposalTitle: proposal.title,
          providerId: proposal.providerId,
          providerName: proposal.provider.name,
          projectId: newProject?.id,
          messageId: message.id,
        },
      },
    });

    // Trigger Pusher events for real-time updates
    const { pusherServer } = await import('@/lib/pusher');
    
    // Trigger chat message event to update chatbox in real-time
    const chatChannelName = `private-chat-${conversationId}`;
    await pusherServer.trigger(chatChannelName, 'new-message', message);
    
    // Trigger notification event
    const notificationChannelName = `private-user-${proposal.clientId}`;
    await pusherServer.trigger(notificationChannelName, 'new-client-notification', {
      id: `notification-${Date.now()}`,
      title: "Project Proposal Accepted",
      message: `Your project proposal "${proposal.title}" has been accepted by ${proposal.provider.name}. Timesheets will be submitted after each deliverable and must be properly reviewed as payments are connected to them.`,
      type: "PROPOSAL_ACCEPTED",
      isRead: false,
      createdAt: new Date().toISOString(),
      data: {
        proposalId: proposal.id,
        proposalTitle: proposal.title,
        providerId: proposal.providerId,
        providerName: proposal.provider.name,
        projectId: newProject?.id,
        messageId: message.id,
      }
    });
    
    // Trigger project update event if a new project was created
    if (newProject) {
      // Format project data to match what the dashboard expects
      const formattedProject = {
        id: newProject.id,
        title: newProject.title,
        description: newProject.description,
        createdAt: newProject.createdAt.toISOString(),
        updatedAt: newProject.updatedAt.toISOString(),
        providerId: newProject.providerId,
        domain: "",
        companyStage: "",
        serviceType: "",
        primaryGoals: "",
        targetAudience: "",
        techStack: null as string | null,
        constraints: null as string | null,
        links: null as string | null,
        startDate: newProject.startDate?.toISOString?.() || null,
        endDate: newProject.endDate?.toISOString?.() || null,
        budget: typeof newProject.budget === 'number' ? `INR ${Math.round(newProject.budget)}` : null,
        budgetNum: typeof newProject.budget === 'number' ? newProject.budget : null,
        securityDepositRequired: newProject.securityDepositRequired,
        isSecurityDepositPaid: newProject.isSecurityDepositPaid,
        securityDepositAmount: newProject.securityDepositAmount,
        deliverables: [],
      };
      
      await pusherServer.trigger(notificationChannelName, 'project-created', {
        project: formattedProject,
        timestamp: new Date().toISOString(),
      });
      
      // Also trigger for provider - send numeric budget for modal
      const providerChannelName = `private-user-${proposal.providerId}`;
      await pusherServer.trigger(providerChannelName, 'project-created', {
        project: {
          id: newProject.id,
          title: newProject.title,
          description: newProject.description,
          budget: typeof newProject.budget === 'number' ? newProject.budget : null, // Send numeric budget, not formatted string
          startDate: newProject.startDate?.toISOString(),
          endDate: newProject.endDate?.toISOString(),
        },
        providerId: proposal.providerId,
        clientName: proposal.client.name,
        timestamp: new Date().toISOString(),
      });

      // Trigger contract acceptance event for client
      await pusherServer.trigger(notificationChannelName, 'contract-acceptance-required', {
        projectId: newProject.id,
        proposalId: proposal.id,
        timestamp: new Date().toISOString(),
      });
    }

    return NextResponse.json({
      success: true,
      proposal: updatedProposal,
      message,
      ...(newProject && { 
        project: {
          id: newProject.id,
          title: newProject.title,
          description: newProject.description,
          budget: newProject.budget,
          startDate: newProject.startDate,
          endDate: newProject.endDate,
          status: newProject.status,
          progress: newProject.progress,
          providerId: newProject.providerId,
          clientId: newProject.clientId,
        }
      }),
    });
  } catch (error) {
    console.error("Error updating project proposal:", error);
    return NextResponse.json(
      { error: "Failed to update project proposal" },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await params;
    const proposal = await prisma.projectProposal.findUnique({
      where: { id },
      include: {
        client: { select: { id: true, name: true, email: true } },
        provider: { select: { id: true, name: true, email: true } },
      },
    });
    if (!proposal) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    // Allow either party to view
    if (proposal.clientId !== session.user.id && proposal.providerId !== session.user.id && (session.user as any).role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    return NextResponse.json(proposal);
  } catch (error) {
    console.error('GET proposal error', error);
    return NextResponse.json({ error: 'Failed to load proposal' }, { status: 500 });
  }
}
