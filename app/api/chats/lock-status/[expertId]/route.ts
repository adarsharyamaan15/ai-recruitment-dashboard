import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ expertId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { expertId } = await params;
    if (!expertId) {
      return NextResponse.json({ error: "expertId required" }, { status: 400 });
    }

    // Find any active project with this expert
    const project = await prisma.project.findFirst({
      where: {
        clientId: session.user.id,
        providerId: expertId,
        status: "IN_PROGRESS",
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        budget: true,
        providerId: true,
        securityDepositRequired: true,
        isSecurityDepositPaid: true,
        createdAt: true,
      },
    });

    if (!project) {
      return NextResponse.json({ locked: false });
    }

    // Check if contract needs to be signed (project created within last 24 hours and payment not made)
    // For now, we'll consider contract needs signing if payment is not made
    // In a full implementation, we'd check a contractSigned field
    const needsContractSigning = !project.isSecurityDepositPaid;
    const needsPayment = project.securityDepositRequired && !project.isSecurityDepositPaid;

    // Lock if either contract needs signing OR payment needs to be made
    const locked = needsContractSigning || needsPayment;

    if (!locked) {
      return NextResponse.json({ locked: false });
    }

    return NextResponse.json({
      locked: true,
      needsContractSigning,
      needsPayment,
      project: {
        id: project.id,
        title: project.title,
        budgetNum: typeof project.budget === "number" ? project.budget : null,
        providerId: project.providerId,
      },
    });
  } catch (error) {
    console.error("Chat lock-status error:", error);
    return NextResponse.json({ error: "Failed to check lock status" }, { status: 500 });
  }
}


