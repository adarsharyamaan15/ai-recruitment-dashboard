import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const timesheet = await prisma.timesheet.findUnique({ where: { id } });
    if (!timesheet) return NextResponse.json({ error: 'Timesheet not found' }, { status: 404 });
    if (timesheet.clientId !== session.user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    await prisma.timesheet.update({
      where: { id },
      data: { approvalStatus: 'REJECTED' },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('reject timesheet error', error);
    return NextResponse.json({ error: 'Failed to reject timesheet' }, { status: 500 });
  }
}


