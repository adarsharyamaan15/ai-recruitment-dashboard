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

    if ((session.user as any).role !== "CONSUMER") {
      return NextResponse.json(
        { error: "Forbidden - User is not a consumer" },
        { status: 403 }
      );
    }

    const profile = await prisma.consumerProfile.findUnique({
      where: {
        userId: session.user.id,
      },
      include: {
        requirements: true,
      },
    });

    if (!profile) {
      // Create a new profile if it doesn't exist
      const newProfile = await prisma.consumerProfile.create({
        data: {
          userId: session.user.id,
          onboarded: true, // Mark as onboarded by default
        },
        include: {
          requirements: true,
        },
      });
      return NextResponse.json(newProfile);
    }

    return NextResponse.json(profile);
  } catch (error) {
    console.error("Error fetching consumer profile:", error);
    return NextResponse.json(
      { error: "Failed to fetch consumer profile" },
      { status: 500 }
    );
  }
} 