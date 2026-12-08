import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ notificationId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if ((session.user as any).role !== "CONSUMER") {
      return NextResponse.json({ error: "Forbidden - User is not a consumer" }, { status: 403 });
    }

    const { notificationId } = await params;

    // Mark client notification as read
    await prisma.clientNotification.update({
      where: {
        id: notificationId,
        clientId: session.user.id, // Ensure user can only update their own notifications
      },
      data: {
        isRead: true,
      },
    });

    // Trigger Pusher event for real-time updates
    const { pusherServer } = await import('@/lib/pusher');
    const channelName = `private-user-${session.user.id}`;
    
    await pusherServer.trigger(channelName, 'notification-updated', {
      id: notificationId,
      isRead: true,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error marking client notification as read:", error);
    return NextResponse.json(
      { error: "Failed to mark notification as read" },
      { status: 500 }
    );
  }
}

