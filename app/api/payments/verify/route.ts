import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPaymentSignature } from '@/lib/services/razorpay';
import { pusherServer } from '@/lib/pusher';
import { DeliverableStatus } from '@prisma/client';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body ?? {};
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: 'Missing payment parameters' }, { status: 400 });
    }

    const ok = verifyPaymentSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature });
    if (!ok) return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });

    const gp = await prisma.gatewayPayment.findUnique({
      where: { orderId: razorpay_order_id },
      include: {
        timesheet: {
          include: {
            client: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        deliverable: true,
        project: true,
      },
    });
    if (!gp) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    // Mark captured and HELD in escrow (webhook will be source of truth as well)
    // COMPLIANCE: Payments must be held before transfer to experts
    // Use transaction to ensure all updates happen atomically
    await prisma.$transaction([
      prisma.gatewayPayment.update({ 
        where: { id: gp.id }, 
        data: { 
          status: 'HELD' as any, // Payment is held in escrow (HELD exists in schema enum)
          paymentId: razorpay_payment_id 
        } 
      }),
      // Mark timesheet as approved but payment is held
      prisma.timesheet.update({
        where: { id: gp.timesheetId },
        data: { 
          approvalStatus: 'APPROVED', 
          approvedAt: new Date(), 
          status: 'approved' 
        },
      }),
      // Deliverable status remains APPROVED (not PAID) until payment is released
      prisma.projectDeliverable.update({ 
        where: { id: gp.deliverableId }, 
        data: { status: 'APPROVED' } // Changed from 'PAID' to 'APPROVED' - payment is held
      }),
    ]);

    // If timesheet is for a deliverable, find and prepare the next deliverable
    // and, if this was the final approved deliverable, mark the parent project as COMPLETED.
    let nextDeliverable: { id: string; title: string } | null = null;
    let projectCompleted = false;
    if (gp.deliverableId && gp.projectId) {
      const allDeliverables = await prisma.projectDeliverable.findMany({
        where: { projectId: gp.projectId },
        orderBy: { order: 'asc' }
      });

      const currentDeliverable = allDeliverables.find(d => d.id === gp.deliverableId);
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

        // Determine if all deliverables for this project are now complete from a client perspective.
        // A deliverable is considered complete if it is APPROVED or PAID.
        const allComplete = allDeliverables.length > 0 &&
          allDeliverables.every((d) =>
            d.status === DeliverableStatus.APPROVED || d.status === DeliverableStatus.PAID
          );

        if (allComplete) {
          const updatedProject = await prisma.project.updateMany({
            where: {
              id: gp.projectId,
              status: { not: 'COMPLETED' },
            },
            data: {
              status: 'COMPLETED',
              updatedAt: new Date(),
            },
          });

          if (updatedProject.count > 0) {
            projectCompleted = true;
          }
        }
      }
    }

    // Find and update all messages related to this timesheet to reflect approved status
    // This is done after the transaction to ensure timesheet is updated first
    // Search for messages that contain the timesheet ID in their JSON content
    const timesheetMessages = await prisma.message.findMany({
      where: {
        type: 'timesheet',
        OR: [
          {
            content: {
              contains: `"id":"${gp.timesheetId}"`,
            },
          },
          {
            content: {
              contains: `"timesheetId":"${gp.timesheetId}"`,
            },
          },
          {
            content: {
              contains: gp.timesheetId,
            },
          },
        ],
      },
    });

    // Update all timesheet messages to reflect approved status
    for (const msg of timesheetMessages) {
      try {
        const content = JSON.parse(msg.content);
        // Only update if status is still pending
        if (content.status === 'pending') {
          const updatedContent = {
            ...content,
            status: 'approved',
          };
          await prisma.message.update({
            where: { id: msg.id },
            data: { content: JSON.stringify(updatedContent) },
          });
        }
      } catch (e) {
        // If content is not valid JSON, skip this message
        console.error(`Error updating message ${msg.id}:`, e);
      }
    }

    // Trigger Pusher events for real-time updates
    try {
      const expertChannelName = `private-user-${gp.timesheet.providerId}`;
      await pusherServer.trigger(expertChannelName, 'payment-held', {
        gatewayPaymentId: gp.id,
        amount: gp.amount,
        projectId: gp.projectId,
        projectTitle: gp.project.title,
        timestamp: new Date().toISOString(),
      });

      // Also trigger earnings update event (for pending payments)
      await pusherServer.trigger(expertChannelName, 'earnings-updated', {
        timestamp: new Date().toISOString(),
      });

      // Trigger notification for provider if there's a next deliverable
      if (nextDeliverable && gp.projectId) {
        const providerChannelName = `private-user-${gp.timesheet.providerId}`;
        const modalData = {
          timesheetId: gp.timesheetId,
          projectId: gp.projectId,
          projectTitle: gp.project.title,
          deliverableId: nextDeliverable.id,
          deliverableTitle: nextDeliverable.title,
          clientName: gp.timesheet.client?.name || 'Client'
        };
        await pusherServer.trigger(providerChannelName, 'timesheet-approved-next-deliverable', modalData);
      }

      // If project was completed, trigger real-time project-completed events
      if (projectCompleted && gp.projectId && gp.project) {
        const projectCompletedPayload = {
          projectId: gp.projectId,
          clientId: gp.project.clientId,
          providerId: gp.project.providerId || gp.timesheet.providerId,
          projectTitle: gp.project.title,
        };

        // Trigger on chat channel for real-time chat updates
        const conversationId = [gp.project.clientId, gp.project.providerId || gp.timesheet.providerId].sort().join('-');
        const chatChannelName = `private-chat-${conversationId}`;
        await pusherServer.trigger(chatChannelName, 'project-completed', projectCompletedPayload);

        // Trigger on user channels for both client and provider
        const clientChannelName = `private-user-${gp.project.clientId}`;
        const providerChannelName = `private-user-${gp.project.providerId || gp.timesheet.providerId}`;
        
        await pusherServer.trigger(clientChannelName, 'project-completed', projectCompletedPayload);
        if (gp.project.providerId) {
          await pusherServer.trigger(providerChannelName, 'project-completed', projectCompletedPayload);
        }

        console.log('Project completed event triggered:', {
          projectId: gp.projectId,
          chatChannel: chatChannelName,
          clientChannel: clientChannelName,
          providerChannel: providerChannelName,
        });
      }

      // Note: Additional project completion notifications (beyond status change)
      // are still sent in the payment release flow when all deliverables are PAID.
    } catch (pusherError) {
      console.error('Error triggering Pusher event for payment held / project completion:', pusherError);
      // Don't fail the request if Pusher fails
    }

    // Payment is now HELD in escrow
    // Transfer will happen when client explicitly releases the payment
    // This ensures compliance with Indian payment merchant laws
    return NextResponse.json({ 
      status: 'captured_and_held',
      message: 'Payment captured and held in escrow. Release payment to transfer to expert.',
      paymentId: razorpay_payment_id,
      gatewayPaymentId: gp.id,
    });
  } catch (error) {
    console.error('verify payment error', error);
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 });
  }
}


