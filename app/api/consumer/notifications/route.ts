import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { formatMessagePreview } from "@/lib/message-preview";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if ((session.user as any).role !== "CONSUMER") {
      return NextResponse.json(
        { error: "Forbidden - User is not a consumer" },
        { status: 403 }
      );
    }

    // Get all messages where the consumer is the receiver
    const messages = await prisma.message.findMany({
      where: {
        receiverId: session.user.id,
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // Get only unread notifications from the database
    console.log('Fetching unread notifications for user:', session.user.id);
    const notifications = await prisma.notification.findMany({
      where: {
        userId: session.user.id,
        isRead: false, // Only fetch unread notifications
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 20,
    });
    console.log('Found unread notifications:', notifications.length);

    // Get recent activity (matches, support queries, etc.)
    const recentActivity = await Promise.all([
      // Recent matches
      prisma.match.findMany({
        where: {
          clientId: session.user.id,
        },
        include: {
          provider: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 5,
      }),
      // Recent support queries
      prisma.supportQuery.findMany({
        where: {
          userId: session.user.id,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 5,
      }),
      // Recent AI matchmaking requests
      prisma.matchmakingRequest.findMany({
        where: {
          userId: session.user.id,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 5,
      }),
    ]);

    // Transform recent activity into a unified format
    const activityLogs = [
      ...recentActivity[0].map((match) => ({
        id: match.id,
        type: "MATCH" as const,
        title: `New match with ${match.provider.name}`,
        description: `You were matched with ${match.provider.name}`,
        timestamp: match.createdAt,
        status: match.status,
        data: match,
      })),
      ...recentActivity[1].map((query) => ({
        id: query.id,
        type: "SUPPORT" as const,
        title: `Support query: ${query.subject}`,
        description: query.message.substring(0, 100) + (query.message.length > 100 ? "..." : ""),
        timestamp: query.createdAt,
        status: query.status,
        data: query,
      })),
      ...recentActivity[2].map((request) => ({
        id: request.id,
        type: "AI_MATCH" as const,
        title: "AI Matchmaking request",
        description: "Your AI matchmaking request was processed",
        timestamp: request.createdAt,
        status: "COMPLETED" as const,
        data: request,
      })),
    ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Group messages by sender to get pending conversations
    const pendingMessages = messages.reduce((acc, message) => {
      const senderId = message.senderId;
      if (!acc[senderId]) {
        acc[senderId] = {
          sender: message.sender,
          lastMessage: formatMessagePreview(message.content, message.type || undefined),
          lastMessageTime: message.createdAt,
          unreadCount: 1, // For now, assume all messages are unread
        };
      } else {
        acc[senderId].unreadCount += 1;
        if (new Date(message.createdAt) > new Date(acc[senderId].lastMessageTime)) {
          acc[senderId].lastMessage = formatMessagePreview(message.content, message.type || undefined);
          acc[senderId].lastMessageTime = message.createdAt;
        }
      }
      return acc;
    }, {} as Record<string, any>);

    const pendingMessagesList = Object.values(pendingMessages);

    // Transform notifications into the expected format
    const formattedNotifications = notifications.map(notification => ({
      id: notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      isRead: notification.isRead,
      createdAt: notification.createdAt.toISOString(),
      data: notification.data,
    }));

    return NextResponse.json({
      notifications: formattedNotifications,
      pendingMessages: pendingMessagesList,
      recentActivity: activityLogs,
      unreadCount: messages.length + notifications.length, // All notifications are unread since we only fetch unread ones
      counts: {
        total: notifications.length,
        unread: notifications.length, // All notifications are unread
        messages: messages.length,
      }
    });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return NextResponse.json(
      { error: "Failed to fetch notifications" },
      { status: 500 }
    );
  }
} 