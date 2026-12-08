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

    // Delete all read notifications for the user
    const result = await prisma.notification.deleteMany({
      where: {
        userId,
        isRead: true,
      },
    });

    // Trigger Pusher event for real-time updates
    const { pusherServer } = await import('@/lib/pusher');
    const channelName = `private-user-${userId}`;
    
    await pusherServer.trigger(channelName, 'notifications-deleted', {
      userId,
      deletedCount: result.count,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({ 
      success: true, 
      deletedCount: result.count 
    });
  } catch (error) {
    console.error('Error deleting read notifications:', error);
    return NextResponse.json(
      { error: 'Failed to delete read notifications' },
      { status: 500 }
    );
  }
}
