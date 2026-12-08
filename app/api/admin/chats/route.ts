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

    // Only admins can fetch this endpoint
    if ((session.user as any).role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden - Admin access required" },
        { status: 403 }
      );
    }

    const adminId = session.user.id;

    // Fetch all conversations where admin is either the client or involved
    // For experts: admin acts as client, so conversationId = [adminId, expertId].sort().join('-')
    // For clients: conversation involves client and proxy provider, we need to find these
    
    // Get all conversations where admin is the client (chatting with experts)
    const conversationsAsClient = await prisma.conversation.findMany({
      where: {
        clientId: adminId,
      },
      include: {
        expert: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            providerProfile: {
              select: {
                coreCapability: true,
              },
            },
          },
        },
      },
      orderBy: {
        lastMessageAt: "desc",
      },
    });

    // Get all conversations where admin might be involved via proxy provider
    // We need to find conversations where the client is chatting with a provider
    // and we want to show these as admin chats with clients
    const proxyProviderId = process.env.ADMIN_PROXY_PROVIDER_ID;
    let conversationsAsProvider: any[] = [];

    if (proxyProviderId) {
      conversationsAsProvider = await prisma.conversation.findMany({
        where: {
          expertId: proxyProviderId,
        },
        include: {
          client: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
        orderBy: {
          lastMessageAt: "desc",
        },
      });
    }

    // Fetch recent messages for all conversations
    const allConversationIds = [
      ...conversationsAsClient.map(c => c.id),
      ...conversationsAsProvider.map(c => c.id),
    ];

    // Fetch all messages and group by conversation to get the latest one
    const allMessages = await prisma.message.findMany({
      where: {
        conversationId: { in: allConversationIds },
      },
      orderBy: { createdAt: "desc" },
    });

    // Group messages by conversation and get the latest one for each
    const messagesByConversation = new Map<string, any>();
    for (const msg of allMessages) {
      if (msg.conversationId && !messagesByConversation.has(msg.conversationId)) {
        messagesByConversation.set(msg.conversationId, msg);
      }
    }

    // Build chat list for experts (admin chatting with experts)
    const expertChats = conversationsAsClient.map(conv => {
      const lastMsg = messagesByConversation.get(conv.id);
      return {
        id: conv.id,
        userId: conv.expertId,
        userName: conv.expert.name || "Expert",
        userEmail: conv.expert.email,
        userRole: "PROVIDER" as const,
        userImage: undefined,
        lastMessage: lastMsg ? formatMessagePreview(lastMsg.content, lastMsg.type || undefined) : undefined,
        lastMessageTime: lastMsg?.createdAt || conv.lastMessageAt || undefined,
        unreadCount: 0, // We'll calculate this separately if needed
        isOnline: false,
        status: "away" as const,
        coreCapability: conv.expert.providerProfile?.coreCapability || undefined,
      };
    });

    // Build chat list for clients (admin chatting with clients via proxy)
    const clientChats = conversationsAsProvider.map(conv => {
      const lastMsg = messagesByConversation.get(conv.id);
      return {
        id: conv.id,
        userId: conv.clientId,
        userName: conv.client.name || "Client",
        userEmail: conv.client.email,
        userRole: "CONSUMER" as const,
        userImage: undefined,
        lastMessage: lastMsg ? formatMessagePreview(lastMsg.content, lastMsg.type || undefined) : undefined,
        lastMessageTime: lastMsg?.createdAt || conv.lastMessageAt || undefined,
        unreadCount: 0,
        isOnline: false,
        status: "away" as const,
      };
    });

    // Combine and sort by last message time
    const allChats = [...expertChats, ...clientChats].sort((a, b) => {
      const timeA = a.lastMessageTime ? new Date(a.lastMessageTime).getTime() : 0;
      const timeB = b.lastMessageTime ? new Date(b.lastMessageTime).getTime() : 0;
      return timeB - timeA;
    });

    return NextResponse.json({ chats: allChats });
  } catch (error) {
    console.error("Error fetching admin chats:", error);
    return NextResponse.json(
      { error: "Failed to load chats" },
      { status: 500 }
    );
  }
}

