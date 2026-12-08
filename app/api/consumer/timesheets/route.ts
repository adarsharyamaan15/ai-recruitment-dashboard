import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is a consumer
    if ((session.user as any).role !== 'CONSUMER') {
      return NextResponse.json({ error: 'Forbidden - User is not a consumer' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const expertId = searchParams.get('expertId');

    // Build where clause
    const whereClause: any = {
      clientId: session.user.id
    };

    if (status && status !== 'all') {
      whereClause.status = status;
    }

    if (expertId) {
      whereClause.providerId = expertId;
    }

    const timesheets = await prisma.timesheet.findMany({
      where: whereClause,
      include: {
        provider: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Transform timesheets to match the expected format
    const transformedTimesheets = timesheets.map(timesheet => {
      const metadata = timesheet.metadata as any;
      return {
        id: timesheet.id,
        expertId: timesheet.providerId,
        expertName: timesheet.provider.name || 'Unknown Expert',
        expertImage: null, // Add if you have profile images
        projectId: timesheet.projectId || null,
        projectName: metadata?.projectName || 'Project',
        date: timesheet.createdAt.toISOString().split('T')[0],
        hours: metadata?.totalHours || 0,
        description: metadata?.projectDescription || '',
        status: timesheet.status,
        rate: metadata?.hourlyRate || 0,
        totalAmount: metadata?.totalAmount || 0,
        submittedAt: timesheet.createdAt.toISOString()
      };
    });

    return NextResponse.json({
      timesheets: transformedTimesheets
    });

  } catch (error) {
    console.error('Error fetching timesheets:', error);
    return NextResponse.json({ error: 'Failed to fetch timesheets' }, { status: 500 });
  }
}
