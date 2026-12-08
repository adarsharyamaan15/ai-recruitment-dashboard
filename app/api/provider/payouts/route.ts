import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if ((session.user as any).role !== 'PROVIDER') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const transfers = await prisma.transfer.findMany({
      where: { expertUserId: session.user.id },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ transfers });
  } catch (e) {
    console.error('provider payouts error', e);
    return NextResponse.json({ error: 'Failed to load payouts' }, { status: 500 });
  }
}


