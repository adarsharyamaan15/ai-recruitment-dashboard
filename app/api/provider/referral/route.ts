import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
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

    const userId = session.user.id;

    // Get provider profile to check if they have a referral code
    const providerProfile = await prisma.providerProfile.findUnique({
      where: { userId },
      select: { id: true, userId: true }
    });

    if (!providerProfile) {
      return NextResponse.json(
        { error: "Provider profile not found" },
        { status: 404 }
      );
    }

    // Generate referral code based on user ID (you can customize this logic)
    const referralCode = `EXPERT${userId.slice(-6).toUpperCase()}`;

    // TODO: Implement actual referral tracking
    // For now, return placeholder data that will be replaced with real data
    // when referral system is fully implemented
    
    const referralStats = {
      totalReferrals: 0,
      successfulMatches: 0,
      earningsGenerated: 0,
      commission: 0
    };

    return NextResponse.json({
      referralCode,
      stats: referralStats
    });

  } catch (error) {
    console.error("Error fetching referral data:", error);
    return NextResponse.json(
      { error: "Failed to fetch referral data" },
      { status: 500 }
    );
  }
} 