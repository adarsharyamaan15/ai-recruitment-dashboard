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
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    const { providerId } = await params;

    const provider = await prisma.providerProfile.findUnique({
      where: { id: providerId },
      select: { id: true },
    });

    if (!provider) {
      return NextResponse.json({ error: 'Provider not found' }, { status: 404 });
    }

    const existingJob = await prisma.autoPopulateJob.findFirst({
      where: {
        providerId,
        status: { in: ['QUEUED', 'RUNNING'] },
      },
      orderBy: { createdAt: 'desc' },
    });

    const job = existingJob
      ? existingJob
      : await prisma.autoPopulateJob.create({
          data: { providerId },
        });

    return NextResponse.json({
      queued: true,
      jobId: job.id,
      status: job.status,
    });
  } catch (error) {
    console.error('Error enqueueing auto-populate job:', error);
    return NextResponse.json(
      { error: 'Failed to enqueue auto-populate job' },
      { status: 500 }
    );
  }
}
