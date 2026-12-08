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

    const { searchParams } = new URL(request.url);
    const providerId = searchParams.get('providerId');
    const consumerId = searchParams.get('consumerId');

    if (!providerId && !consumerId) {
      return NextResponse.json(
        { error: "Either providerId or consumerId must be provided" },
        { status: 400 }
      );
    }

    // Check if there are any messages between the users
    const messages = await prisma.message.findFirst({
      where: {
        OR: [
          {
            AND: [
              { senderId: providerId || session.user.id },
              { receiverId: consumerId || session.user.id },
            ],
          },
          {
            AND: [
              { senderId: consumerId || session.user.id },
              { receiverId: providerId || session.user.id },
            ],
          },
        ],
      },
    });

    return NextResponse.json({ isMatched: !!messages });
  } catch (error) {
    console.error("Error checking match:", error);
    return NextResponse.json(
      { error: "Failed to check match status" },
      { status: 500 }
    );
  }
} 