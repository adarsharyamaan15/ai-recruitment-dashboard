import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPaymentSignature } from "@/lib/services/razorpay";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body ?? {};
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: "Missing payment parameters" }, { status: 400 });
    }

    const ok = verifyPaymentSignature({
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    });
    if (!ok) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    const sp = await prisma.securityPayment.findUnique({
      where: { orderId: razorpay_order_id },
      include: { project: true },
    });
    if (!sp) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    await prisma.$transaction([
      prisma.securityPayment.update({
        where: { id: sp.id },
        data: { status: "HELD", paymentId: razorpay_payment_id }, // Set to HELD for escrow, can be released later
      }),
      prisma.project.update({
        where: { id: sp.projectId },
        data: { isSecurityDepositPaid: true, securityDepositPaidAt: new Date() },
      }),
    ]);

    return NextResponse.json({ success: true, projectId: sp.projectId });
  } catch (error) {
    console.error("Security payment verify error:", error);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}


