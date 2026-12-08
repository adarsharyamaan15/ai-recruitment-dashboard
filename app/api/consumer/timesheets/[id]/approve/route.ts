import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { pusherServer } from '@/lib/pusher';
import { DeliverableStatus } from '@prisma/client';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is a consumer
    if ((session.user as any).role !== 'CONSUMER') {
      return NextResponse.json({ error: 'Forbidden - User is not a consumer' }, { status: 403 });
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Timesheet ID is required' }, { status: 400 });
    }

    // Get the timesheet
    const timesheet = await prisma.timesheet.findUnique({
      where: { id },
      include: {
        provider: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        client: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    if (!timesheet) {
      return NextResponse.json({ error: 'Timesheet not found' }, { status: 404 });
    }

    // Check if user is the client (can approve)
    if (timesheet.clientId !== session.user.id) {
      return NextResponse.json({ error: 'Only the client can approve timesheets' }, { status: 403 });
    }

    // Check if timesheet is pending
    if (timesheet.status !== 'pending') {
      return NextResponse.json({ error: 'Timesheet is not in pending status' }, { status: 400 });
    }

    // Update timesheet status and approval status
    const updatedTimesheet = await prisma.timesheet.update({
      where: { id },
      data: { 
        status: 'approved',
        approvalStatus: 'APPROVED',
        approvedBy: session.user.id,
        approvedAt: new Date()
      },
      include: {
        provider: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        client: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    // If timesheet is for a deliverable, update deliverable status to APPROVED
    let nextDeliverable = null;
    let allDeliverablesCompleted = false;
    if (timesheet.deliverableId) {
      // Update deliverable status to APPROVED
      await prisma.projectDeliverable.update({
        where: { id: timesheet.deliverableId },
        data: { status: DeliverableStatus.APPROVED }
      });

      // Find the next deliverable (first PENDING deliverable after this one)
      if (timesheet.projectId) {
        const allDeliverables = await prisma.projectDeliverable.findMany({
          where: { projectId: timesheet.projectId },
          orderBy: { order: 'asc' }
        });

        const currentDeliverable = allDeliverables.find(d => d.id === timesheet.deliverableId);
        if (currentDeliverable) {
          const currentIndex = allDeliverables.indexOf(currentDeliverable);
          // Find next deliverable that's PENDING and all previous ones are APPROVED or PAID
          for (let i = currentIndex + 1; i < allDeliverables.length; i++) {
            const d = allDeliverables[i];
            // Check if all previous deliverables are approved/paid
            let allPreviousApproved = true;
            for (let j = 0; j < i; j++) {
              const prevStatus = allDeliverables[j].status;
              if (prevStatus !== DeliverableStatus.APPROVED && prevStatus !== DeliverableStatus.PAID) {
                allPreviousApproved = false;
                break;
              }
            }
            if (allPreviousApproved && d.status === DeliverableStatus.PENDING) {
              nextDeliverable = d;
              break;
            }
          }

          // If there is no next pending deliverable and all are APPROVED or PAID,
          // then mark the parent project as COMPLETED.
          if (!nextDeliverable) {
            const allApprovedOrPaid = allDeliverables.every(d => 
              d.status === DeliverableStatus.APPROVED || d.status === DeliverableStatus.PAID
            );
            if (allApprovedOrPaid) {
              allDeliverablesCompleted = true;
              await prisma.project.updateMany({
                where: {
                  id: timesheet.projectId,
                  status: 'IN_PROGRESS',
                },
                data: {
                  status: 'COMPLETED',
                  updatedAt: new Date(),
                },
              });
            }
          }
        }
      }
    }

    // Update timesheet status in chat messages
    const conversationId = [timesheet.clientId, timesheet.providerId].sort().join('-');
    const messages = await prisma.message.findMany({
      where: {
        conversationId,
        type: 'timesheet'
      }
    });

    // Update all timesheet messages to reflect approved status
    for (const message of messages) {
      try {
        const content = JSON.parse(message.content);
        const tId = content.timesheetId || content.id;
        if (tId === timesheet.id) {
          content.status = 'approved';
          await prisma.message.update({
            where: { id: message.id },
            data: { content: JSON.stringify(content) }
          });
          console.log('Updated message status for timesheet:', timesheet.id);
        }
      } catch (e) {
        console.error('Error updating message:', e);
      }
    }

    // Trigger Pusher events for real-time updates
    try {
      console.log('Triggering Pusher events for timesheet approval:', {
        timesheetId: timesheet.id,
        conversationId,
        providerId: timesheet.providerId,
        hasNextDeliverable: !!nextDeliverable
      });
      
      // Update chat messages in real-time
      const chatChannelName = `private-chat-${conversationId}`;
      const statusUpdateData = {
        timesheetId: timesheet.id,
        status: 'approved',
        conversationId
      };
      console.log('Sending timesheet-status-updated to channel:', chatChannelName, statusUpdateData);
      await pusherServer.trigger(chatChannelName, 'timesheet-status-updated', statusUpdateData);

      // Trigger notification for provider if there's a next deliverable
      if (nextDeliverable && timesheet.projectId) {
        const project = await prisma.project.findUnique({
          where: { id: timesheet.projectId },
          select: { title: true }
        });

        const providerChannelName = `private-user-${timesheet.providerId}`;
        const modalData = {
          timesheetId: timesheet.id,
          projectId: timesheet.projectId,
          projectTitle: project?.title || 'Project',
          deliverableId: nextDeliverable.id,
          deliverableTitle: nextDeliverable.title,
          clientName: timesheet.client.name
        };
        console.log('Sending timesheet-approved-next-deliverable to channel:', providerChannelName, modalData);
        await pusherServer.trigger(providerChannelName, 'timesheet-approved-next-deliverable', modalData);
      } else {
        console.log('No next deliverable or projectId, skipping modal trigger:', {
          hasNextDeliverable: !!nextDeliverable,
          hasProjectId: !!timesheet.projectId
        });
      }

      // If all deliverables are completed and project was marked COMPLETED above,
      // notify both participants so the chat can end and the client can leave a review.
      if (allDeliverablesCompleted && timesheet.projectId) {
        // Get project details for the event payload
        const project = await prisma.project.findUnique({
          where: { id: timesheet.projectId },
          select: { title: true },
        });

        const projectCompletedPayload = {
          projectId: timesheet.projectId,
          clientId: timesheet.clientId,
          providerId: timesheet.providerId,
          projectTitle: project?.title,
        };

        // Trigger on chat channel for real-time chat updates
        await pusherServer.trigger(chatChannelName, 'project-completed', projectCompletedPayload);

        // Trigger on user channels for both client and provider
        const clientChannelName = `private-user-${timesheet.clientId}`;
        const providerChannelName = `private-user-${timesheet.providerId}`;
        
        await pusherServer.trigger(clientChannelName, 'project-completed', projectCompletedPayload);
        await pusherServer.trigger(providerChannelName, 'project-completed', projectCompletedPayload);

        console.log('Project completed event triggered from timesheet approval:', {
          projectId: timesheet.projectId,
          chatChannel: chatChannelName,
          clientChannel: clientChannelName,
          providerChannel: providerChannelName,
        });
      }
    } catch (pusherError) {
      console.error('Pusher error:', pusherError);
    }

    // Create project if it doesn't exist
    if (!timesheet.projectId) {
      const metadata = timesheet.metadata as any;
      const { ensureUserUniqueId } = await import('@/lib/utils/unique-id');
      const clientUniqueId = await ensureUserUniqueId(timesheet.clientId);
      const expertUniqueId = await ensureUserUniqueId(timesheet.providerId);
      
      const project = await prisma.project.create({
        data: {
          title: metadata?.projectName || 'Project',
          description: metadata?.projectDescription || '',
          clientId: timesheet.clientId,
          providerId: timesheet.providerId,
          clientUniqueId,
          expertUniqueId,
          status: 'IN_PROGRESS',
          startDate: new Date(metadata?.timeline?.startDate || new Date()),
          endDate: new Date(metadata?.timeline?.endDate || new Date()),
          budget: metadata?.totalAmount || 0
        }
      });

      // Update timesheet with project ID
      await prisma.timesheet.update({
        where: { id },
        data: { projectId: project.id }
      });
    }

    return NextResponse.json({
      success: true,
      timesheet: updatedTimesheet
    });

  } catch (error) {
    console.error('Error approving timesheet:', error);
    return NextResponse.json({ error: 'Failed to approve timesheet' }, { status: 500 });
  }
}
