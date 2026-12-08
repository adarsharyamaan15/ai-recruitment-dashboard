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

    const { reason } = await req.json();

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

    // Check if user is the client (can reject)
    if (timesheet.clientId !== session.user.id) {
      return NextResponse.json({ error: 'Only the client can reject timesheets' }, { status: 403 });
    }

    // Check if timesheet is pending
    if (timesheet.status !== 'pending') {
      return NextResponse.json({ error: 'Timesheet is not in pending status' }, { status: 400 });
    }

    // Update timesheet status
    const metadata = timesheet.metadata as any;
    const updatedTimesheet = await prisma.timesheet.update({
      where: { id },
      data: { 
        status: 'rejected',
        metadata: {
          ...metadata,
          rejectionReason: reason
        }
      },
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

    // Create rejection message
    const rejectionMessage = await prisma.message.create({
      data: {
        senderId: session.user.id,
        receiverId: timesheet.providerId,
        content: JSON.stringify({
          timesheetId: timesheet.id,
          action: 'rejected',
          reason: reason,
          projectName: metadata?.projectName || 'Project'
        }),
        type: 'timesheet_rejection'
      }
    });

    return NextResponse.json({
      success: true,
      timesheet: updatedTimesheet,
      message: rejectionMessage
    });

  } catch (error) {
    console.error('Error rejecting timesheet:', error);
    return NextResponse.json({ error: 'Failed to reject timesheet' }, { status: 500 });
  }
}
