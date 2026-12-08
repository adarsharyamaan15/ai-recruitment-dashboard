import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const expertId = searchParams.get('expertId');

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

    const currentUserId = session.user.id;

    if (!expertId) {
      return NextResponse.json(
        { error: 'Expert ID is required' },
        { status: 400 }
      );
    }

    // Fetch messages between the current user and expert
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          {
            AND: [
              { senderId: currentUserId },
              { receiverId: expertId },
            ],
          },
          {
            AND: [
              { senderId: expertId },
              { receiverId: currentUserId },
            ],
          },
        ],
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
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Count unread messages for current user
    const unreadCount = await prisma.message.count({
      where: {
        receiverId: currentUserId,
        senderId: expertId,
        isRead: false,
      },
    });

    return NextResponse.json({ messages, unreadCount });
  } catch (error) {
    console.error('Error fetching messages:', error);
    return NextResponse.json(
      { error: 'Failed to fetch messages' },
      { status: 500 }
    );
  }
} 