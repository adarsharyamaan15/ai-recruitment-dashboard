import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if ((session.user as any).role !== "CONSUMER") {
      return NextResponse.json({ error: "Forbidden - User is not a consumer" }, { status: 403 });
    }

    const userId = session.user.id;

    // Mark all client notifications as read
    await prisma.clientNotification.updateMany({
      where: {
        clientId: userId,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });

    // Delete all read notifications to prevent them from reappearing
    await prisma.clientNotification.deleteMany({
      where: {
        clientId: userId,
        isRead: true,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error marking client notifications as read:", error);
    return NextResponse.json(
      { error: "Failed to mark notifications as read" },
      { status: 500 }
    );
  }
}
