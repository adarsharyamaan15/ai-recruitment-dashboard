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

    const { revisionNotes, revisedData } = await req.json();

    if (!revisionNotes) {
      return NextResponse.json({ error: 'Revision notes are required' }, { status: 400 });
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

    // Check if user is the client (can revise)
    if (timesheet.clientId !== session.user.id) {
      return NextResponse.json({ error: 'Only the client can revise timesheets' }, { status: 403 });
    }

    // Check if timesheet is pending
    if (timesheet.status !== 'pending') {
      return NextResponse.json({ error: 'Timesheet is not in pending status' }, { status: 400 });
    }

    // Update timesheet with revision data
    const metadata = timesheet.metadata as any;
    const updateData: any = {
      status: 'revised',
      metadata: {
        ...metadata,
        revisionNotes,
        revisedBy: 'client',
        revisedAt: new Date().toISOString()
      }
    };

    // If revised data is provided, update the timesheet
    if (revisedData) {
      updateData.blocks = revisedData.timeBlocks;
      updateData.metadata = {
        ...updateData.metadata,
        projectName: revisedData.projectName,
        projectDescription: revisedData.projectDescription,
        timeline: revisedData.timeline,
        dailyHours: revisedData.dailyHours,
        hourlyRate: revisedData.hourlyRate,
        totalHours: revisedData.totalHours,
        totalAmount: revisedData.totalAmount
      };
    }

    const updatedTimesheet = await prisma.timesheet.update({
      where: { id },
      data: updateData,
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

    // Create revision message
    const revisionMessage = await prisma.message.create({
      data: {
        senderId: session.user.id,
        receiverId: timesheet.providerId,
        content: JSON.stringify({
          timesheetId: timesheet.id,
          action: 'revised',
          revisionNotes,
          revisedData: revisedData || null,
          projectName: metadata?.projectName || 'Project'
        }),
        type: 'timesheet_revision'
      }
    });

    return NextResponse.json({
      success: true,
      timesheet: updatedTimesheet,
      message: revisionMessage
    });

  } catch (error) {
    console.error('Error revising timesheet:', error);
    return NextResponse.json({ error: 'Failed to revise timesheet' }, { status: 500 });
  }
}
