import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { pusherServer } from '@/lib/pusher';
async function resolveProjectIdFromConversation(conversationId: string): Promise<string | null> {
  if (!conversationId || typeof conversationId !== 'string') return null;
  const conv = await prisma.conversation.findUnique({ where: { id: conversationId }, select: { projectId: true } });
  return conv?.projectId ?? null;
}

async function ensureDeliverableBelongsToProject(deliverableId: string, projectId: string): Promise<void> {
  if (!deliverableId || !projectId) throw new Error('deliverableId and projectId are required');
  const d = await prisma.projectDeliverable.findUnique({ where: { id: deliverableId }, select: { projectId: true } });
  if (!d) throw new Error('Deliverable not found');
  if (d.projectId !== projectId) throw new Error('Deliverable does not belong to the specified project');
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const data = await req.json();
    // New deliverable-based model supported; classic model still works
    const isDeliverableFlow = Boolean(data.deliverableId);
    if (!data.clientId) {
      return NextResponse.json({ error: 'Missing required field: clientId' }, { status: 400 });
    }

    // Validate time blocks
    if (!Array.isArray(data.timeBlocks) || data.timeBlocks.length === 0) {
      return NextResponse.json({ error: 'At least one time block is required' }, { status: 400 });
    }

    // Calculate totals
    const totalHours = data.timeBlocks.reduce((sum: number, block: any) => sum + (block.hours || 0), 0);

    let projectId: string | null = data.projectId || null;
    if (!projectId && data.conversationId) {
      projectId = await resolveProjectIdFromConversation(data.conversationId);
    }

    let billableAmount: number | null = null;
    if (isDeliverableFlow) {
      if (!projectId) {
        return NextResponse.json({ error: 'projectId or conversationId required for deliverable-based timesheet' }, { status: 400 });
      }
      await ensureDeliverableBelongsToProject(data.deliverableId, projectId);
      const deliverable = await prisma.projectDeliverable.findUnique({ where: { id: data.deliverableId } });
      if (!deliverable) return NextResponse.json({ error: 'Deliverable not found' }, { status: 404 });
      billableAmount = deliverable.amount;
    } else {
      const requiredFields = ['projectName', 'projectDescription', 'timeline', 'hourlyRate'];
      for (const field of requiredFields) {
        if (!data[field]) {
          return NextResponse.json({ error: `Missing required field: ${field}` }, { status: 400 });
        }
      }
      billableAmount = totalHours * data.hourlyRate;
    }

    // Create timesheet
    const timesheet = await prisma.timesheet.create({
      data: {
        providerId: session.user.id,
        clientId: data.clientId,
        projectId,
        blocks: data.timeBlocks,
        status: 'pending',
        approvalStatus: 'PENDING',
        conversationId: data.conversationId || null,
        deliverableId: data.deliverableId || null,
        billableAmount,
        metadata: isDeliverableFlow
          ? {
              model: 'deliverable',
              totalHours,
            }
          : {
              model: 'legacy-hourly',
              projectName: data.projectName,
              projectDescription: data.projectDescription,
              timeline: data.timeline,
              dailyHours: data.dailyHours || 8,
              hourlyRate: data.hourlyRate,
              totalHours,
              totalAmount: billableAmount,
            }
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

    // Create a message to send the timesheet in chat
    const timesheetMessage = await prisma.message.create({
      data: {
        senderId: session.user.id,
        receiverId: data.clientId,
        content: JSON.stringify({
          id: timesheet.id,
          expertName: timesheet.provider.name,
          expertImage: null,
          projectName: isDeliverableFlow ? undefined : data.projectName,
          projectDescription: isDeliverableFlow ? undefined : data.projectDescription,
          date: data.timeBlocks[0]?.date || new Date().toISOString().split('T')[0],
          hours: totalHours,
          description: isDeliverableFlow ? 'Deliverable timesheet submitted' : data.projectDescription,
          status: 'pending',
          rate: isDeliverableFlow ? undefined : data.hourlyRate,
          totalAmount: billableAmount,
          submittedAt: timesheet.createdAt.toISOString(),
          timeBlocks: data.timeBlocks,
          timeline: isDeliverableFlow ? undefined : data.timeline,
          currency: "INR",
          deliverableId: data.deliverableId || undefined,
        }),
        type: 'timesheet'
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    // Trigger Pusher event for real-time updates
    try {
      const conversationId = [session.user.id, data.clientId].sort().join('-');
      const channelName = `private-chat-${conversationId}`;
      await pusherServer.trigger(channelName, 'new-message', timesheetMessage);
    } catch (pusherError) {
      console.error('Pusher error:', pusherError);
      // Don't fail the request if Pusher fails
    }

    return NextResponse.json({
      success: true,
      timesheet,
      message: timesheetMessage
    }, { status: 201 });

  } catch (error) {
    console.error('Error creating timesheet:', error);
    return NextResponse.json({ error: 'Failed to create timesheet' }, { status: 500 });
  }
}
