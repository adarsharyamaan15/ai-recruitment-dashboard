import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendCompletionReminderEmail } from "@/lib/approval-email";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ providerId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || (session.user as any).role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { providerId } = await context.params;

    const provider = await prisma.providerProfile.findUnique({
      where: { id: providerId },
      include: { user: true },
    });

    if (!provider || !provider.user) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 });
    }

    // Calculate completion percentage similar to admin UI
    const requiredFields = [
      provider.coreCapability,
      provider.positioningStatement,
      provider.tonePreference,
      provider.subSpecialities,
      provider.industryExpertise,
      provider.advisoryTypes,
      provider.generalAvailability,
      provider.timeCommitment,
      provider.engagementType,
      provider.rateRange,
      provider.languages,
      provider.travelWillingness,
      provider.mobileNumber,
      provider.ndaAccepted,
      provider.infoAccuracyAccepted,
      provider.cvContent || provider.cvUrl || provider.cvFileName,
    ];

    let completed = 0;
    for (const value of requiredFields) {
      if (
        (Array.isArray(value) && value.length > 0) ||
        (typeof value === 'string' && value.trim() !== '') ||
        (typeof value === 'boolean' && value === true) ||
        (typeof value === 'object' && value !== null && Object.keys(value as any).length > 0)
      ) {
        completed++;
      }
    }
    const percentage = Math.round((completed / requiredFields.length) * 100);

    const firstName = provider.user.name?.split(' ')[0] || 'Expert';
    const continueUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/provider-dashboard/vetting`;

    await sendCompletionReminderEmail({
      firstName,
      email: provider.user.email,
      percentage,
      continueUrl,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error sending completion reminder:', error);
    return NextResponse.json({ error: 'Failed to send reminder' }, { status: 500 });
  }
}


