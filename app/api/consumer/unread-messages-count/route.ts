import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

    // Count all unread messages where the consumer is the receiver
    // and the sender is a provider
    const unreadCount = await prisma.message.count({
      where: {
        receiverId: clientId,
        isRead: false,
        sender: {
          role: "PROVIDER",
        },
      },
    });

    return NextResponse.json({ unreadCount });
  } catch (error) {
    console.error("Error fetching unread messages count:", error);
    return NextResponse.json(
      { error: "Failed to fetch unread messages count" },
      { status: 500 }
    );
  }
}

