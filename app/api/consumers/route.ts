import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const consumers = await prisma.consumerProfile.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    // Transform the data to match the frontend interface
    const formattedConsumers = consumers.map(consumer => ({
      id: consumer.id,
      userId: consumer.userId,
      name: consumer.user.name,
      email: consumer.user.email,
    }));

    return NextResponse.json(formattedConsumers);
  } catch (error) {
    console.error("Error fetching consumers:", error);
    return NextResponse.json(
      { error: "Failed to fetch consumers" },
      { status: 500 }
    );
  }
} 