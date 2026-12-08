import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pusherServer } from "@/lib/pusher";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Only consumers can use this endpoint
    if ((session.user as any).role !== "CONSUMER") {
      return NextResponse.json(
        { error: "Forbidden - User is not a consumer" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { expertId } = body;

    if (!expertId) {
      return NextResponse.json(
        { error: "Expert ID is required" },
        { status: 400 }
      );
    }

    const clientId = session.user.id;

    // Mark all unread messages from this expert as read
    const result = await prisma.message.updateMany({
      where: {
        receiverId: clientId,
        senderId: expertId,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });

    // Trigger Pusher event to update unread count in real-time
    if (result.count > 0) {
      try {
        const channelName = `private-user-${clientId}`;
        await pusherServer.trigger(channelName, 'messages-marked-read', {
          expertId,
          count: result.count,
        });
      } catch (pusherError) {
        console.error('Error triggering Pusher event:', pusherError);
        // Don't fail the request if Pusher fails
      }
    }

    return NextResponse.json({ 
      success: true, 
      count: result.count 
    });
  } catch (error) {
    console.error("Error marking messages as read:", error);
    return NextResponse.json(
      { error: "Failed to mark messages as read" },
      { status: 500 }
    );
  }
}

