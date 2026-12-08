import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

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

    // Get provider's active clients (users they have messages with)
    const activeClients = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: session.user.id },
          { receiverId: session.user.id },
        ],
      },
      select: {
        senderId: true,
        receiverId: true,
      },
      distinct: ["senderId", "receiverId"],
    });

    // Count unique clients (excluding the provider themselves)
    const uniqueClientIds = new Set(
      activeClients
        .map((msg) => (msg.senderId === session.user.id ? msg.receiverId : msg.senderId))
        .filter((id) => id !== session.user.id)
    );

    // TODO: Implement actual earnings and completed projects tracking
    // For now, return dummy data
    const stats = {
      totalEarnings: 0, // Will be implemented when payment system is added
      activeClients: uniqueClientIds.size,
      completedProjects: 0, // Will be implemented when project tracking is added
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error("Error fetching provider stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch provider stats" },
      { status: 500 }
    );
  }
} 