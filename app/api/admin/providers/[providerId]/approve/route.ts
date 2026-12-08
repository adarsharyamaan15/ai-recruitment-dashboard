import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from "next-auth";
import { ProviderStatus } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendApprovalEmail } from "@/lib/approval-email";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ providerId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || (session.user as any).role !== "ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { providerId } = await context.params;
    // First, get the provider profile with user information
    const providerProfile = await prisma.providerProfile.findUnique({
      where: {
        id: providerId,
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });

    if (!providerProfile) {
      return NextResponse.json(
        { error: "Provider not found" },
        { status: 404 }
      );
    }

    // Check if the provider was already approved
    const wasAlreadyApproved = providerProfile.isApproved;

    // Update the profile to approved
    const updatedProfile = await prisma.providerProfile.update({
      where: {
        id: providerId,
      },
      data: {
        isApproved: true,
        status: ProviderStatus.APPROVED,
      },
    });

    // Send approval email only if the provider wasn't already approved
    if (!wasAlreadyApproved && providerProfile.user) {
      try {
        const firstName = providerProfile.user.name?.split(' ')[0] || 'Expert';
        const loginUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/login`;
        
        await sendApprovalEmail({
          firstName,
          email: providerProfile.user.email,
          loginUrl,
        });

        console.log(`Approval email sent to ${providerProfile.user.email}`);
      } catch (emailError) {
        console.error('Failed to send approval email:', emailError);
        // Don't fail the approval process if email fails
        // The provider is still approved even if email fails
      }
    }

    return NextResponse.json(updatedProfile);
  } catch (error) {
    console.error("Error approving provider:", error);
    return NextResponse.json(
      { error: "Failed to approve provider" },
      { status: 500 }
    );
  }
} 