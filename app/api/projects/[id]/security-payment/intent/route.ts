import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createOrder, getRazorpayCreds } from "@/lib/services/razorpay";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: "Project id required" }, { status: 400 });
    }

    // Load project and validate ownership
    const project = await prisma.project.findUnique({
      where: { id },
      select: {
        id: true,
        clientId: true,
        providerId: true,
        title: true,
        budget: true,
        securityDepositRequired: true,
        isSecurityDepositPaid: true,
      },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    if (project.clientId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (project.isSecurityDepositPaid) {
      return NextResponse.json({ error: "Security deposit already paid" }, { status: 400 });
    }

    // Compute 10% of budget as security deposit. If no budget, block with a guard.
    const budget = typeof project.budget === "number" ? project.budget : 0;
    if (!budget || budget <= 0) {
      return NextResponse.json({ error: "Project budget missing; cannot compute deposit" }, { status: 400 });
    }
    const baseAmount = Math.max(1, Math.round(budget * 0.10)); // in major currency (INR)
    // Add 18% GST to the security deposit
    const gstAmount = Math.round(baseAmount * 0.18);
    const amount = baseAmount + gstAmount; // Total amount including GST
    const amountInPaise = amount * 100;

    // Create Razorpay order (receipt must be <= 40 chars for Razorpay)
    // Format: ADV_{projectId_short}_{timestamp_short}
    const projectIdShort = project.id.substring(0, 12); // First 12 chars of project ID
    const timestampShort = Date.now().toString().slice(-8); // Last 8 digits of timestamp
    const receipt = `ADV_${projectIdShort}_${timestampShort}`; // Max: 3 + 1 + 12 + 1 + 8 = 25 chars
    const order = await createOrder({
      amountInPaise,
      currency: "INR",
      receipt,
      notes: {
        projectId: project.id,
        depositType: "security",
      },
    });

    // Persist a security payment record and update project deposit amount/order linkage
    await prisma.$transaction([
      prisma.securityPayment.create({
        data: {
          projectId: project.id,
          orderId: order.id,
          amount,
          currency: order.currency,
          status: "CREATED",
        },
      }),
      prisma.project.update({
        where: { id: project.id },
        data: {
          securityDepositAmount: amount,
          securityDepositOrderId: order.id,
        },
      }),
    ]);

    const { key_id } = getRazorpayCreds();
    return NextResponse.json({
      orderId: order.id,
      amount,
      currency: order.currency,
      keyId: key_id,
      projectId: project.id,
      providerId: project.providerId,
      title: project.title,
    });
  } catch (error) {
    console.error("Security payment intent error:", error);
    return NextResponse.json({ error: "Failed to create payment intent" }, { status: 500 });
  }
}


