import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isPusherConfigured, pusherServer } from '@/lib/pusher';

export async function POST(req: Request) {
  if (!isPusherConfigured()) {
    return NextResponse.json({ error: 'Real-time updates are not configured' }, { status: 503 });
  }

  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      console.log('Pusher auth: No session found');
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const socket_id = formData.get('socket_id') as string;
    const channel_name = formData.get('channel_name') as string;

    console.log('Pusher auth request:', {
      userId: session.user.id,
      socketId: socket_id,
      channelName: channel_name
    });

    // Validate required fields
    if (!socket_id || !channel_name) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate channel name format
    if (!channel_name.startsWith('private-chat-') && !channel_name.startsWith('private-user-')) {
      return NextResponse.json(
        { error: 'Invalid channel name' },
        { status: 400 }
      );
    }

    // Handle chat channels
    if (channel_name.startsWith('private-chat-')) {
      // Extract conversation ID from channel name
      const conversationId = channel_name.replace('private-chat-', '');
      const userIds = conversationId.split('-');

      // Validate conversation ID format
      if (userIds.length !== 2) {
        console.error('Invalid conversation ID format:', conversationId);
        return NextResponse.json(
          { error: 'Invalid channel format' },
          { status: 400 }
        );
      }

      const [userId1, userId2] = userIds;

      // Verify that the current user is part of this conversation
      if (session.user.id !== userId1 && session.user.id !== userId2) {
        console.error('User not authorized for channel:', {
          userId: session.user.id,
          channelName: channel_name,
          conversationId
        });
        return NextResponse.json(
          { error: 'Unauthorized for this channel' },
          { status: 403 }
        );
      }
    }

    // Handle user notification channels
    if (channel_name.startsWith('private-user-')) {
      const userId = channel_name.replace('private-user-', '');
      
      // Verify that the current user is subscribing to their own notification channel
      if (session.user.id !== userId) {
        console.error('User not authorized for notification channel:', {
          userId: session.user.id,
          channelName: channel_name,
          requestedUserId: userId
        });
        return NextResponse.json(
          { error: 'Unauthorized for this notification channel' },
          { status: 403 }
        );
      }
    }

    // Authorize the channel subscription
    const authResponse = pusherServer.authorizeChannel(socket_id, channel_name);

    console.log('Pusher auth success:', {
      userId: session.user.id,
      channelName: channel_name,
      authorized: true
    });

    return NextResponse.json(authResponse);
  } catch (error) {
    console.error('Pusher auth error:', error);
    console.error('Request details:', {
      method: req.method,
      url: req.url,
      headers: Object.fromEntries(req.headers.entries())
    });
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 