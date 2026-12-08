import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ providerId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if ((session.user as any).role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    const { providerId } = await params;

    const job = await prisma.autoPopulateJob.findFirst({
      where: { providerId },
      orderBy: { createdAt: 'desc' },
    });

    if (!job) {
      return NextResponse.json({ error: 'No auto-populate job found' }, { status: 404 });
    }

    return NextResponse.json({
      jobId: job.id,
      status: job.status,
      attempts: job.attempts,
      maxAttempts: job.maxAttempts,
      error: job.error,
      startedAt: job.startedAt,
      finishedAt: job.finishedAt,
      updatedAt: job.updatedAt,
    });
  } catch (error) {
    console.error('Error fetching auto-populate job status:', error);
    return NextResponse.json(
      { error: 'Failed to fetch auto-populate job status' },
      { status: 500 }
    );
  }
}
