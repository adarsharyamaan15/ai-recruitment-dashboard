import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { DeliverableStatus } from '@prisma/client';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    
    // Get the deliverable and verify it belongs to a project where the user is the provider
    const deliverable = await prisma.projectDeliverable.findUnique({
      where: { id },
      include: {
        project: {
          select: {
            id: true,
            providerId: true,
            clientId: true,
          },
        },
      },
    });

    if (!deliverable) {
      return NextResponse.json({ error: 'Deliverable not found' }, { status: 404 });
    }

    // Only the provider (expert) can start work on a deliverable
    if (deliverable.project.providerId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Check if previous deliverables are approved (optional - you might want to allow starting next one even if previous isn't approved)
    // For now, we'll allow starting the next deliverable if the previous one is approved or paid
    const allDeliverables = await prisma.projectDeliverable.findMany({
      where: { projectId: deliverable.projectId },
      orderBy: { order: 'asc' },
    });

    const currentIndex = allDeliverables.findIndex(d => d.id === id);
    if (currentIndex > 0) {
      const previousDeliverable = allDeliverables[currentIndex - 1];
      // Allow starting if previous is approved or paid
      if (previousDeliverable.status !== DeliverableStatus.APPROVED && previousDeliverable.status !== DeliverableStatus.PAID) {
        return NextResponse.json(
          { error: 'Previous deliverable must be approved before starting the next one' },
          { status: 400 }
        );
      }
    }

    // Update deliverable status to IN_PROGRESS
    const updated = await prisma.projectDeliverable.update({
      where: { id },
      data: { status: DeliverableStatus.IN_PROGRESS },
    });

    return NextResponse.json({ deliverable: updated });
  } catch (error) {
    console.error('Error starting work on deliverable:', error);
    return NextResponse.json(
      { error: 'Failed to start work on deliverable' },
      { status: 500 }
    );
  }
}

