import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    // Optimized: Run all queries in parallel for better performance
    const [matches, messages, bookings] = await Promise.all([
      // Get user's matches with minimal data
      prisma.match.findMany({
        where: { clientId: userId },
        select: {
          id: true,
          status: true,
          createdAt: true,
        },
      }),

      // Get user's messages with minimal data
      prisma.message.findMany({
        where: {
          OR: [
            { senderId: userId },
            { receiverId: userId },
          ],
        },
        select: {
          senderId: true,
          receiverId: true,
        },
      }),

      // Get user's bookings with minimal data
      prisma.booking.findMany({
        where: { consumerId: userId },
        select: {
          id: true,
          status: true,
          startDate: true,
          endDate: true,
          payments: {
            select: {
              amount: true,
            },
          },
        },
      }),
    ]);

    // Calculate statistics efficiently
    const totalMatches = matches.length;
    const pendingMatches = matches.filter(m => m.status === 'PENDING').length;
    
    // Calculate active chats based on unique conversations
    const activeChats = new Set(
      messages.map(m => `${m.senderId}-${m.receiverId}`)
    ).size;
    
    const completedProjects = bookings.filter(b => b.status === 'COMPLETED').length;
    const activeProjects = bookings.filter(b => b.status === 'ACTIVE').length;
    
    // Calculate total spent efficiently
    const totalSpent = bookings
      .filter(b => b.status === 'COMPLETED')
      .reduce((sum, b) => {
        const paymentAmount = b.payments.reduce((pSum, p) => pSum + (p.amount || 0), 0);
        return sum + paymentAmount;
      }, 0);

    // Mock data for now (can be replaced with real calculations later)
    const averageRating = 4.5;
    const responseRate = 95;
    const monthlyGrowth = 12;
    const satisfactionScore = 92;

    const stats = {
      totalMatches,
      activeChats,
      completedProjects,
      totalSpent,
      averageRating,
      responseRate,
      pendingMatches,
      activeProjects,
      monthlyGrowth,
      satisfactionScore,
    };

    // Add cache headers for better performance
    const response = NextResponse.json(stats);
    response.headers.set('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
    
    return response;
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard stats" },
      { status: 500 }
    );
  }
} 