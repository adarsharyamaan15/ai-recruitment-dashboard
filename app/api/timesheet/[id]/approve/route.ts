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
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Timesheet ID is required' }, { status: 400 });
    }

    // Get the timesheet
    const timesheet = await prisma.timesheet.findUnique({
      where: { id },
      include: {
        provider: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        client: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    if (!timesheet) {
      return NextResponse.json({ error: 'Timesheet not found' }, { status: 404 });
    }

    // Check if user is the client (can approve)
    if (timesheet.clientId !== session.user.id) {
      return NextResponse.json({ error: 'Only the client can approve timesheets' }, { status: 403 });
    }

    // Check if timesheet is pending
    if (timesheet.status !== 'pending') {
      return NextResponse.json({ error: 'Timesheet is not in pending status' }, { status: 400 });
    }

    // Update timesheet status
    const updatedTimesheet = await prisma.timesheet.update({
      where: { id },
      data: { status: 'approved' },
      include: {
        provider: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        client: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    // Create approval message
    const metadata = timesheet.metadata as any;
    const approvalMessage = await prisma.message.create({
      data: {
        senderId: session.user.id,
        receiverId: timesheet.providerId,
        content: JSON.stringify({
          timesheetId: timesheet.id,
          action: 'approved',
          projectName: metadata?.projectName || 'Project'
        }),
        type: 'timesheet_approval'
      }
    });

    // Create project if it doesn't exist
    if (!timesheet.projectId) {
      const { ensureUserUniqueId } = await import('@/lib/utils/unique-id');
      const clientUniqueId = await ensureUserUniqueId(timesheet.clientId);
      const expertUniqueId = await ensureUserUniqueId(timesheet.providerId);
      
      const project = await prisma.project.create({
        data: {
          title: metadata?.projectName || 'Project',
          description: metadata?.projectDescription || '',
          clientId: timesheet.clientId,
          providerId: timesheet.providerId,
          clientUniqueId,
          expertUniqueId,
          status: 'IN_PROGRESS',
          startDate: new Date(metadata?.timeline?.startDate || new Date()),
          endDate: new Date(metadata?.timeline?.endDate || new Date()),
          budget: metadata?.totalAmount || 0
        }
      });

      // Update timesheet with project ID
      await prisma.timesheet.update({
        where: { id },
        data: { projectId: project.id }
      });
    }

    return NextResponse.json({
      success: true,
      timesheet: updatedTimesheet,
      message: approvalMessage
    });

  } catch (error) {
    console.error('Error approving timesheet:', error);
    return NextResponse.json({ error: 'Failed to approve timesheet' }, { status: 500 });
  }
}
