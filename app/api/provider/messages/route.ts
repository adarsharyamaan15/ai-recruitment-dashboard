import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { pusherServer } from "@/lib/pusher";

// GET /api/provider/messages?clientId=...
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if ((session.user as any).role !== "PROVIDER") {
      return NextResponse.json(
        { error: "Forbidden - User is not a provider" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const clientId = searchParams.get("clientId");

    if (!clientId) {
      return NextResponse.json(
        { error: "Client ID is required" },
        { status: 400 }
      );
    }

    // Get messages between provider and client
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          {
            AND: [
              { senderId: session.user.id },
              { receiverId: clientId },
            ],
          },
          {
            AND: [
              { senderId: clientId },
              { receiverId: session.user.id },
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
        createdAt: "asc",
      },
    });

    return NextResponse.json(messages);
  } catch (error) {
    console.error("Error fetching messages:", error);
    return NextResponse.json(
      { error: "Failed to fetch messages" },
      { status: 500 }
    );
  }
}

// POST /api/provider/messages
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if ((session.user as any).role !== "PROVIDER") {
      return NextResponse.json(
        { error: "Forbidden - User is not a provider" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { content, receiverId } = body;

    if (!content || !receiverId) {
      return NextResponse.json(
        { error: "Content and receiver ID are required" },
        { status: 400 }
      );
    }

    // Create conversation ID
    const conversationId = [session.user.id, receiverId].sort().join('-');
    
    // Create new message
    const message = await prisma.message.create({
      data: {
        content,
        senderId: session.user.id,
        receiverId,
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

    // Generate channel name for Pusher
    const channelName = `private-chat-${conversationId}`;

    // Trigger Pusher event for real-time messaging
    try {
      await pusherServer.trigger(channelName, 'new-message', message);
      console.log('Pusher event triggered on channel:', channelName);
    } catch (pusherError) {
      console.error('Error triggering Pusher event:', pusherError);
      // Don't fail the request if Pusher fails, just log the error
    }

    return NextResponse.json(message);
  } catch (error) {
    console.error("Error sending message:", error);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
} 