import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { pusherServer } from '@/lib/pusher';
import { logMessageSent, logActivity } from '@/lib/activity-logger';

export async function POST(req: Request) {
  try {
    const { receiverId, content, type } = await req.json();

    // Get current user from session
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const senderId = session.user.id;

    // Validate required fields
    if (!receiverId || !content) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Calculate expiration date (7 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Create conversation ID
    const conversationId = [senderId, receiverId].sort().join('-');

    // Save message to database
    const message = await prisma.message.create({
      data: {
        senderId,
        receiverId,
        content,
        type,
        expiresAt,
        conversationId,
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

    // Log activity for message sent - handle special message types
    try {
      const messageData = JSON.parse(content);
      
      if (messageData.type === 'project_proposal') {
        await logActivity({
          userId: senderId,
          activityType: 'PROJECT_CREATED',
          title: `Sent a project proposal: ${messageData.title || 'New proposal'}`,
          description: `Project proposal sent to ${message.receiver.name || 'Unknown Expert'}`,
          metadata: { 
            expertName: message.receiver.name || 'Unknown Expert', 
            proposalTitle: messageData.title,
            proposalId: messageData.proposalId 
          }
        });
      } else if (messageData.type === 'timesheet') {
        await logActivity({
          userId: senderId,
          activityType: 'TIMESHEET_SUBMITTED',
          title: `Submitted timesheet for ${messageData.projectName || 'project'}`,
          description: `Timesheet submitted to ${message.receiver.name || 'Unknown Expert'}`,
          metadata: { 
            expertName: message.receiver.name || 'Unknown Expert', 
            projectName: messageData.projectName,
            timesheetId: messageData.timesheetId 
          }
        });
      } else if (messageData.type === 'file') {
        await logActivity({
          userId: senderId,
          activityType: 'FILE_SHARED',
          title: `Shared file: ${messageData.fileName || 'attachment'}`,
          description: `File shared with ${message.receiver.name || 'Unknown Expert'}`,
          metadata: { 
            expertName: message.receiver.name || 'Unknown Expert', 
            fileName: messageData.fileName,
            fileId: messageData.fileId 
          }
        });
      } else {
        // Regular message
        await logMessageSent(senderId, message.receiver.name || 'Unknown Expert', content);
      }
    } catch (error) {
      // If it's not JSON, treat as regular message
      await logMessageSent(senderId, message.receiver.name || 'Unknown Expert', content);
    }

    // Check if the receiver is a client (consumer) and create notification
    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      select: { role: true, name: true }
    });

    // If receiver is a client, create a notification
    if (receiver?.role === 'CONSUMER') {
      // Determine notification type and message based on message content
      let notificationType = 'MESSAGE';
      let notificationTitle = 'New Message Received';
      let notificationMessage = `${message.sender.name || 'An expert'} sent you a message`;
      
      // Check if this is a response to a project proposal
      try {
        const messageData = JSON.parse(content);
        if (messageData.type === 'project_proposal_response') {
          notificationType = 'PROPOSAL';
          notificationTitle = 'Project Proposal Response';
          notificationMessage = `${message.sender.name || 'An expert'} responded to your project proposal`;
        }
      } catch (error) {
        // Not JSON, treat as regular message
      }
      
      // Create notification for the client
      await prisma.notification.create({
        data: {
          userId: receiverId,
          type: notificationType,
          title: notificationTitle,
          message: notificationMessage,
          data: {
            senderId: senderId,
            senderName: message.sender.name,
            messageId: message.id,
            conversationId: conversationId
          },
          isRead: false,
        },
      });

      // Trigger Pusher notification for real-time updates
      const channelName = `private-user-${receiverId}`;
      
      await pusherServer.trigger(channelName, 'new-notification', {
        id: `notification-${Date.now()}`,
        type: notificationType,
        title: notificationTitle,
        message: notificationMessage,
        isRead: false,
        createdAt: new Date().toISOString(),
        data: {
          senderId: senderId,
          senderName: message.sender.name,
          messageId: message.id,
          conversationId: conversationId
        }
      });
    }

    // Trigger Pusher event with the correct channel name
    const channelName = `private-chat-${conversationId}`;
    console.log('Triggering Pusher event on channel:', channelName);
    await pusherServer.trigger(channelName, 'new-message', message);

    // Trigger dashboard refresh event
    await pusherServer.trigger(`private-user-${senderId}`, 'activity-updated', {
      userId: senderId,
      type: 'message_sent',
      timestamp: new Date().toISOString()
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    console.error('Error sending message:', error);
    return NextResponse.json(
      { error: 'Failed to send message' },
      { status: 500 }
    );
  }
}

// PATCH: Update message content (e.g., proposal status)
export async function PATCH(req: Request) {
  try {
    const { id, content } = await req.json();
    if (!id || !content) {
      return NextResponse.json({ error: 'Missing id or content' }, { status: 400 });
    }
    const updated = await prisma.message.update({
      where: { id },
      data: { content },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error('Error updating message:', error);
    return NextResponse.json({ error: 'Failed to update message' }, { status: 500 });
  }
} 