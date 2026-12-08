import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMessagePreview } from "@/lib/message-preview";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Only consumers can fetch this endpoint
    if ((session.user as any).role !== "CONSUMER") {
      return NextResponse.json(
        { error: "Forbidden - User is not a consumer" },
        { status: 403 }
      );
    }

    const clientId = session.user.id;

    // Fetch recent messages involving the client
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: clientId },
          { receiverId: clientId },
        ],
      },
      include: {
        sender: {
          select: { id: true, name: true, email: true, role: true },
        },
        receiver: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    });

    // Group by provider (expert) userId
    const expertIdToChat = new Map<string, any>();

    for (const msg of messages) {
      const otherUser = msg.senderId === clientId ? msg.receiver : msg.sender;
      // Only consider providers as experts
      if (!otherUser || otherUser.role !== "PROVIDER") continue;

      const existing = expertIdToChat.get(otherUser.id);
      if (!existing) {
        expertIdToChat.set(otherUser.id, {
          id: [clientId, otherUser.id].sort().join('-'),
          expertId: otherUser.id,
          expertName: otherUser.name || "Expert",
          expertEmail: otherUser.email,
          expertImage: undefined, // User model doesn't have image field
          lastMessage: formatMessagePreview(msg.content, msg.type || undefined),
          lastMessageTime: msg.createdAt,
          unreadCount: 0,
          isOnline: false,
          status: "away" as const,
        });
      }
    }

    // Compute unread counts per expert
    if (expertIdToChat.size > 0) {
      const unreadCounts = await prisma.message.groupBy({
        by: ["senderId"],
        where: {
          receiverId: clientId,
          isRead: false,
          senderId: { in: Array.from(expertIdToChat.keys()) },
        },
        _count: { _all: true },
      });

      for (const u of unreadCounts) {
        const chat = expertIdToChat.get(u.senderId);
        if (chat) chat.unreadCount = u._count._all;
      }
    }

    // Get conversations to fetch project status and review status
    const conversationIds = Array.from(expertIdToChat.values()).map(chat => chat.id);
    const conversations = await prisma.conversation.findMany({
      where: { id: { in: conversationIds } },
      include: {
        project: {
          select: {
            id: true,
            status: true,
            clientId: true,
            providerId: true,
          },
        },
      },
    });

    // Check reviews for all projects
    const projectIds = conversations
      .filter(c => c.projectId)
      .map(c => c.projectId!);
    
    const reviews = projectIds.length > 0
      ? await prisma.feedback.findMany({
          where: {
            projectId: { in: projectIds },
            clientId: clientId,
          },
          select: {
            projectId: true,
          },
        })
      : [];

    const reviewedProjectIds = new Set(reviews.map(r => r.projectId));

    // Add project status and review status to chats
    const chatsWithStatus = Array.from(expertIdToChat.values()).map(chat => {
      const conversation = conversations.find(c => c.id === chat.id);
      const projectStatus = conversation?.project?.status || null;
      const reviewSubmitted = conversation?.projectId 
        ? reviewedProjectIds.has(conversation.projectId)
        : false;

      return {
        ...chat,
        projectId: conversation?.projectId || null,
        projectStatus,
        reviewSubmitted,
      };
    });

    // Return chats sorted by lastMessageTime desc
    const chats = chatsWithStatus.sort(
      (a, b) => new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime()
    );

    return NextResponse.json({ chats });
  } catch (error) {
    console.error("Error fetching consumer chats:", error);
    return NextResponse.json(
      { error: "Failed to load chats" },
      { status: 500 }
    );
  }
}


