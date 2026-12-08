import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';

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
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      );
    }

    const { providerId } = await params;
    const { jobId } = await request.json().catch(() => ({ jobId: undefined as string | undefined }));

    if (!providerId) {
      return NextResponse.json({ error: 'Provider ID is required' }, { status: 400 });
    }

    // If a specific jobId is provided, attempt to cancel that job,
    // otherwise cancel the latest QUEUED/RUNNING job for this provider.
    const whereClause: any = jobId
      ? { id: jobId, providerId }
      : {
          providerId,
          status: { in: ['QUEUED', 'RUNNING'] as const },
        };

    const job = await prisma.autoPopulateJob.findFirst({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
    });

    if (!job) {
      return NextResponse.json(
        { error: 'No active auto-populate job found to cancel' },
        { status: 404 }
      );
    }

    await prisma.autoPopulateJob.update({
      where: { id: job.id },
      data: {
        status: 'FAILED',
        error: 'Cancelled by admin',
        leaseUntil: null,
        lockedAt: null,
        finishedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, jobId: job.id });
  } catch (error) {
    console.error('Error cancelling auto-populate job:', error);
    return NextResponse.json(
      { error: 'Failed to cancel auto-populate job' },
      { status: 500 }
    );
  }
}

