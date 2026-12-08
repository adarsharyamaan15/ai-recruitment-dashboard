import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLinkedAccount } from "@/lib/services/razorpay";

export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || (session.user as any).role !== "PROVIDER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const expert = await prisma.expertBanking.findUnique({
      where: { userId },
      select: { razorpayLinkedAccountId: true, kycStatus: true, panStatus: true },
    });

    if (!expert?.razorpayLinkedAccountId) {
      return NextResponse.json(
        { error: "Linked account not found. Add bank details first." },
        { status: 400 }
      );
    }

    // Fetch latest from Razorpay Route
    const acct = await getLinkedAccount(expert.razorpayLinkedAccountId);
    const latestKyc: string | undefined = acct?.kyc_status || acct?.kycStatus || acct?.kyc?.status;
    const latestPan: string | undefined = acct?.pan_verification?.status || acct?.pan_status || acct?.panStatus;
    const accountStatus: string | undefined = acct?.status;
    
    // Extract error/clarification details
    const errorDetails = acct?.error || acct?.errors || acct?.clarification || acct?.kyc?.errors;
    const needsClarification = 
      accountStatus === 'needs_clarification' || 
      latestKyc === 'needs_clarification' ||
      accountStatus === 'needs_clarification' ||
      acct?.kyc?.status === 'needs_clarification';

    // Normalize to lowercase for consistency then store canonical case
    const normalizedKyc = (latestKyc || expert.kycStatus || "pending").toString().toLowerCase();
    const normalizedPan = (latestPan || expert.panStatus || "PENDING").toString().toUpperCase();

    const updated = await prisma.expertBanking.update({
      where: { userId },
      data: {
        kycStatus: normalizedKyc,
        panStatus: normalizedPan,
      },
      select: {
        kycStatus: true,
        panStatus: true,
        razorpayLinkedAccountId: true,
      },
    });

    return NextResponse.json({
      ok: true,
      data: {
        linkedAccountId: updated.razorpayLinkedAccountId,
        kycStatus: updated.kycStatus,
        panStatus: updated.panStatus,
        accountStatus: accountStatus,
        needsClarification: needsClarification,
        ...(errorDetails ? { errorDetails: errorDetails } : {}),
        ...(needsClarification ? { 
          message: "Your account needs clarification from Razorpay. Please check the error details and update your information.",
          commonIssues: [
            "Bank account number doesn't match IFSC code",
            "Account holder name doesn't match bank records",
            "Invalid or incorrect IFSC code",
            "PAN verification failed - ensure PAN matches account holder name",
            "Address validation failed - ensure all address fields are complete and valid"
          ]
        } : {}),
      },
    });
  } catch (error) {
    console.error("Error refreshing KYC status:", error);
    return NextResponse.json({ error: "Failed to refresh KYC status" }, { status: 500 });
  }
}

















