import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let settings = await prisma.providerSettings.findUnique({
      where: {
        userId: session.user.id
      }
    });

    // If no settings exist, create default ones
    if (!settings) {
      settings = await prisma.providerSettings.create({
        data: {
          userId: session.user.id,
          isVisibleInSearch: true,
          timezone: "UTC",
          autoAcceptBookings: false,
          bookingBuffer: 30
        }
      });
    }

    return NextResponse.json(settings);
  } catch (error) {
    console.error("Failed to fetch settings:", error);
    return NextResponse.json(
      { error: "Failed to fetch settings" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { isVisibleInSearch, timezone, autoAcceptBookings, bookingBuffer } = await request.json();

    // Validate input
    if (typeof isVisibleInSearch !== 'boolean' || 
        typeof autoAcceptBookings !== 'boolean' ||
        !timezone || 
        !Number.isInteger(bookingBuffer) || 
        bookingBuffer < 0) {
      return NextResponse.json(
        { error: "Invalid settings data" },
        { status: 400 }
      );
    }

    const settings = await prisma.providerSettings.upsert({
      where: {
        userId: session.user.id
      },
      update: {
        isVisibleInSearch,
        timezone,
        autoAcceptBookings,
        bookingBuffer
      },
      create: {
        userId: session.user.id,
        isVisibleInSearch,
        timezone,
        autoAcceptBookings,
        bookingBuffer
      }
    });

    return NextResponse.json(settings);
  } catch (error) {
    console.error("Failed to save settings:", error);
    return NextResponse.json(
      { error: "Failed to save settings" },
      { status: 500 }
    );
  }
} 