import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { sendApprovalEmail, sendRejectionEmail } from "@/lib/approval-email";

const statusSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED', 'ARCHIVED'])
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ providerId: string }> }
) {
  try {
    const { providerId } = await params;
    const session = await getServerSession(authOptions);
    console.log("Status Update API - Session:", {
      exists: !!session,
      userId: session?.user?.id,
      role: (session?.user as any)?.role
    });

    if (!session?.user) {
      console.log("Status Update API - No session found");
      return NextResponse.json({ error: "Unauthorized - No session" }, { status: 401 });
    }

    if ((session.user as any).role !== "ADMIN") {
      console.log("Status Update API - User is not admin:", (session.user as any).role);
      return NextResponse.json({ error: "Unauthorized - Not an admin" }, { status: 403 });
    }

    const body = await request.json();
    console.log("Status Update API - Request body:", body);

    const validationResult = statusSchema.safeParse(body);
    if (!validationResult.success) {
      console.log("Status Update API - Validation error:", validationResult.error);
      return NextResponse.json(
        { error: "Invalid status value" },
        { status: 400 }
      );
    }

    const { status } = validationResult.data;

    console.log("Status Update API - Updating provider:", {
      providerId: providerId,
      newStatus: status
    });

    // First, get the current provider profile to check if it was already approved
    const currentProvider = await prisma.providerProfile.findUnique({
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

    if (!currentProvider) {
      return NextResponse.json(
        { error: "Provider not found" },
        { status: 404 }
      );
    }

    const wasAlreadyApproved = currentProvider.isApproved;

    const updatedProvider = await prisma.providerProfile.update({
      where: {
        id: providerId,
      },
      data: {
        status,
        isApproved: status === 'APPROVED', // Update legacy field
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

    // Send approval email only if the provider is being approved and wasn't already approved
    if (status === 'APPROVED' && !wasAlreadyApproved && updatedProvider.user) {
      try {
        const firstName = updatedProvider.user.name?.split(' ')[0] || 'Expert';
        const loginUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/login`;
        
        await sendApprovalEmail({
          firstName,
          email: updatedProvider.user.email,
          loginUrl,
        });

        console.log(`Approval email sent to ${updatedProvider.user.email}`);
      } catch (emailError) {
        console.error('Failed to send approval email:', emailError);
        // Don't fail the approval process if email fails
        // The provider is still approved even if email fails
      }
    }

    // Send rejection email if the provider is being rejected
    if (status === 'REJECTED' && updatedProvider.user) {
      try {
        const firstName = updatedProvider.user.name?.split(' ')[0] || 'there';
        
        await sendRejectionEmail({
          firstName,
          email: updatedProvider.user.email,
        });

        console.log(`Rejection email sent to ${updatedProvider.user.email}`);
      } catch (emailError) {
        console.error('Failed to send rejection email:', emailError);
        // Don't fail the rejection process if email fails
        // The provider is still rejected even if email fails
      }
    }

    console.log("Status Update API - Provider updated successfully");
    return NextResponse.json(updatedProvider);
  } catch (error) {
    console.error("Status Update API - Error:", error);
    return NextResponse.json(
      { 
        error: "Failed to update provider status",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
} 