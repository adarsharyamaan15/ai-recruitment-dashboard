import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendRejectionEmail } from "@/lib/approval-email";

export async function POST(request: NextRequest, context: any) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || (session.user as any).role !== "ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { providerId } = context.params;

    // Get the provider profile with user information
    const providerProfile = await prisma.providerProfile.findUnique({
      where: {
        id: providerId,
      },
      include: {
        user: true,
      },
    });

    if (!providerProfile) {
      return NextResponse.json(
        { error: "Provider not found" },
        { status: 404 }
      );
    }

    // Update the profile to rejected
    const updatedProfile = await prisma.providerProfile.update({
      where: {
        id: providerId,
      },
      data: {
        isApproved: false,
      },
    });

    // Send rejection email
    try {
      const firstName = providerProfile.user.name?.split(' ')[0] || 'there';
      await sendRejectionEmail({
        firstName,
        email: providerProfile.user.email,
      });
      console.log(`Rejection email sent to ${providerProfile.user.email}`);
    } catch (emailError) {
      console.error('Error sending rejection email:', emailError);
      // Don't fail the request if email fails, but log the error
    }

    return NextResponse.json(updatedProfile);
  } catch (error) {
    console.error("Error rejecting provider:", error);
    return NextResponse.json(
      { error: "Failed to reject provider" },
      { status: 500 }
    );
  }
} 