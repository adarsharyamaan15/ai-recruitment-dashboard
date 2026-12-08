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

    const blackoutDates = await prisma.providerBlackoutDate.findMany({
      where: {
        userId: session.user.id,
        date: {
          gte: new Date() // Only future blackout dates
        }
      },
      orderBy: {
        date: 'asc'
      }
    });

    return NextResponse.json(blackoutDates);
  } catch (error) {
    console.error("Failed to fetch blackout dates:", error);
    return NextResponse.json(
      { error: "Failed to fetch blackout dates" },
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

    const { date, reason } = await request.json();

    if (!date) {
      return NextResponse.json(
        { error: "Date is required" },
        { status: 400 }
      );
    }

    const blackoutDate = new Date(date);
    
    // Check if date is in the future
    if (blackoutDate < new Date()) {
      return NextResponse.json(
        { error: "Cannot add blackout date in the past" },
        { status: 400 }
      );
    }

    // Check if blackout date already exists
    const existing = await prisma.providerBlackoutDate.findUnique({
      where: {
        userId_date: {
          userId: session.user.id,
          date: blackoutDate
        }
      }
    });

    if (existing) {
      return NextResponse.json(
        { error: "Blackout date already exists" },
        { status: 400 }
      );
    }

    const newBlackoutDate = await prisma.providerBlackoutDate.create({
      data: {
        userId: session.user.id,
        date: blackoutDate,
        reason: reason || null
      }
    });

    return NextResponse.json(newBlackoutDate);
  } catch (error) {
    console.error("Failed to add blackout date:", error);
    return NextResponse.json(
      { error: "Failed to add blackout date" },
      { status: 500 }
    );
  }
} 