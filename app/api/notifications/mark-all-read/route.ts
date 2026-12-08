import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const userId = session.user.id;

    // Mark all notifications as read for the user
    await prisma.notification.updateMany({
      where: {
        userId,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });

    // Delete all read notifications to prevent them from reappearing
    await prisma.notification.deleteMany({
      where: {
        userId,
        isRead: true,
      },
    });

    // Trigger Pusher event for real-time updates
    const { pusherServer } = await import('@/lib/pusher');
    const channelName = `private-user-${userId}`;
    
    await pusherServer.trigger(channelName, 'notifications-marked-read', {
      userId,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    return NextResponse.json(
      { error: 'Failed to mark all notifications as read' },
      { status: 500 }
    );
  }
}