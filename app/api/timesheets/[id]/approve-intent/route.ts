import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createOrder } from '@/lib/services/razorpay';
import { ensureUserUniqueId } from '@/lib/utils/unique-id';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const timesheet = await prisma.timesheet.findUnique({
      where: { id },
      include: {
        client: { select: { id: true } },
        provider: { select: { id: true } },
      },
    });
    if (!timesheet) return NextResponse.json({ error: 'Timesheet not found' }, { status: 404 });
    if (timesheet.clientId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    if (!timesheet.deliverableId) {
      return NextResponse.json({ error: 'Timesheet not linked to a deliverable' }, { status: 400 });
    }

    const deliverable = await prisma.projectDeliverable.findUnique({ where: { id: timesheet.deliverableId } });
    if (!deliverable) return NextResponse.json({ error: 'Deliverable not found' }, { status: 404 });
    if (deliverable.status === 'PAID') {
      return NextResponse.json({ error: 'Deliverable already paid' }, { status: 400 });
    }

    const baseAmount = deliverable.amount;
    // Add 18% GST to the timesheet payment
    const gstAmount = Math.round(baseAmount * 0.18);
    const amount = baseAmount + gstAmount; // Total amount including GST
    const amountInPaise = Math.round(amount * 100);

    const order = await createOrder({
      amountInPaise,
      currency: 'INR',
      receipt: `ts_${timesheet.id}`,
      notes: { timesheetId: timesheet.id, deliverableId: deliverable.id },
    });

    // Ensure both client and expert have unique IDs
    const clientUniqueId = await ensureUserUniqueId(timesheet.clientId);
    const expertUniqueId = await ensureUserUniqueId(timesheet.providerId);

    // Generate human-readable payment unique ID
    const { generatePaymentUniqueId } = await import('@/lib/utils/unique-id');
    const paymentUniqueId = await generatePaymentUniqueId(clientUniqueId, expertUniqueId);

    await prisma.gatewayPayment.create({
      data: {
        // Always link the gateway payment to the parent project via the deliverable.
        // Some legacy timesheets may not have a projectId set, but deliverables always do.
        projectId: deliverable.projectId,
        timesheetId: timesheet.id,
        deliverableId: deliverable.id,
        orderId: order.id,
        amount,
        currency: 'INR',
        status: 'CREATED',
        clientUniqueId,
        expertUniqueId,
        paymentUniqueId,
      },
    });

    return NextResponse.json({
      orderId: order.id,
      amount,
      currency: 'INR',
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error('approve-intent error', error);
    return NextResponse.json({ error: 'Failed to create approval intent' }, { status: 500 });
  }
}


