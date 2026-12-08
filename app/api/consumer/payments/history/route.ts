import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    // List payments created for timesheets where this user is the client
    const items = await prisma.gatewayPayment.findMany({
      where: { timesheet: { clientId: session.user.id } },
      orderBy: { createdAt: 'desc' },
      include: { deliverable: true, timesheet: true },
    });
    return NextResponse.json({ payments: items });
  } catch (e) {
    console.error('consumer payments history error', e);
    return NextResponse.json({ error: 'Failed to load payments' }, { status: 500 });
  }
}


