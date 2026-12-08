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

    const availability = await prisma.providerAvailability.findMany({
      where: {
        userId: session.user.id
      },
      orderBy: [
        { dayOfWeek: 'asc' },
        { startTime: 'asc' }
      ]
    });

    return NextResponse.json(availability);
  } catch (error) {
    console.error("Failed to fetch availability:", error);
    return NextResponse.json(
      { error: "Failed to fetch availability" },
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

    const { availability } = await request.json();

    if (!Array.isArray(availability)) {
      return NextResponse.json(
        { error: "Invalid availability data" },
        { status: 400 }
      );
    }

    // Validate duplicates and overlaps
    const friendlyMessage = "Kindly add unique time slots which aren't overlapping";
    type Slot = { dayOfWeek: number; startTime: string; endTime: string };
    const slots: Slot[] = availability;

    const timeToMinutes = (time: string) => {
      const [h, m] = time.split(":");
      const hh = parseInt(h, 10);
      const mm = parseInt(m, 10);
      return hh * 60 + mm;
    };
    const rangesOverlap = (aStart: number, aEnd: number, bStart: number, bEnd: number) => aStart < bEnd && bStart < aEnd;

    const byDay = new Map<number, Slot[]>();
    for (const s of slots) {
      const start = timeToMinutes(s.startTime);
      const end = timeToMinutes(s.endTime);
      if (!Number.isInteger(s.dayOfWeek) || s.dayOfWeek < 0 || s.dayOfWeek > 6) {
        return NextResponse.json({ error: friendlyMessage }, { status: 400 });
      }
      if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
        return NextResponse.json({ error: friendlyMessage }, { status: 400 });
      }
      const list = byDay.get(s.dayOfWeek) ?? [];
      list.push(s);
      byDay.set(s.dayOfWeek, list);
    }

    for (const [, list] of byDay) {
      const normalized = list
        .map((s) => ({ start: timeToMinutes(s.startTime), end: timeToMinutes(s.endTime), key: `${s.startTime}-${s.endTime}` }))
        .sort((a, b) => a.start - b.start);
      const seen = new Set<string>();
      for (let i = 0; i < normalized.length; i++) {
        const current = normalized[i];
        if (seen.has(current.key)) {
          return NextResponse.json({ error: friendlyMessage }, { status: 400 });
        }
        seen.add(current.key);
        if (i > 0) {
          const prev = normalized[i - 1];
          if (rangesOverlap(prev.start, prev.end, current.start, current.end)) {
            return NextResponse.json({ error: friendlyMessage }, { status: 400 });
          }
        }
      }
    }

    // Delete existing availability
    await prisma.providerAvailability.deleteMany({
      where: {
        userId: session.user.id
      }
    });

    // Create new availability slots
    if (availability.length > 0) {
      await prisma.providerAvailability.createMany({
        data: availability.map((slot: any) => ({
          userId: session.user.id,
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          endTime: slot.endTime,
          isRecurring: true
        })),
        skipDuplicates: true
      });
    }

    const updatedAvailability = await prisma.providerAvailability.findMany({
      where: {
        userId: session.user.id
      },
      orderBy: [
        { dayOfWeek: 'asc' },
        { startTime: 'asc' }
      ]
    });

    return NextResponse.json(updatedAvailability);
  } catch (error) {
    console.error("Failed to save availability:", error);
    // Return friendly validation error for uniqueness issues
    return NextResponse.json(
      { error: "Kindly add unique time slots which aren't overlapping" },
      { status: 400 }
    );
  }
} 