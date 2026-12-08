import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { runAutoPopulateFromCv } from '../route';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(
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
    const now = new Date();
    const leaseUntil = new Date(now.getTime() + 2 * 60 * 1000);

    const claim = await prisma.autoPopulateJob.updateMany({
      where: {
        providerId,
        status: 'QUEUED',
        OR: [{ leaseUntil: null }, { leaseUntil: { lt: now } }],
      },
      data: {
        status: 'RUNNING',
        lockedAt: now,
        leaseUntil,
        startedAt: now,
      },
    });

    if (claim.count === 0) {
      return NextResponse.json({ status: 'NOOP' });
    }

    const job = await prisma.autoPopulateJob.findFirst({
      where: { providerId, status: 'RUNNING' },
      orderBy: { lockedAt: 'desc' },
    });

    if (!job) {
      return NextResponse.json({ status: 'NOOP' });
    }

    try {
      const result = await runAutoPopulateFromCv(request, providerId);

      await prisma.autoPopulateJob.update({
        where: { id: job.id },
        data: {
          status: 'SUCCEEDED',
          error: null,
          finishedAt: new Date(),
          leaseUntil: null,
        },
      });

      return NextResponse.json({
        status: 'SUCCEEDED',
        data: result.data,
      });
    } catch (error) {
      const attempts = job.attempts + 1;
      const reachedMax = attempts >= job.maxAttempts;
      const backoffMs = Math.min(5 * 60 * 1000, attempts * 30 * 1000);

      await prisma.autoPopulateJob.update({
        where: { id: job.id },
        data: {
          attempts,
          status: reachedMax ? 'FAILED' : 'QUEUED',
          error: error instanceof Error ? error.message : 'Failed to auto-populate profile',
          finishedAt: reachedMax ? new Date() : null,
          lockedAt: null,
          leaseUntil: reachedMax ? null : new Date(Date.now() + backoffMs),
        },
      });

      if (reachedMax) {
        return NextResponse.json(
          { status: 'FAILED', error: 'Auto-populate failed after retries.' },
          { status: 500 }
        );
      }

      return NextResponse.json({ status: 'REQUEUED' });
    }
  } catch (error) {
    console.error('Error processing auto-populate job:', error);
    return NextResponse.json(
      { error: 'Failed to process auto-populate job' },
      { status: 500 }
    );
  }
}
