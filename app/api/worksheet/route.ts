import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// POST: Create a new worksheet
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const data = await req.json();
  // Validate required fields
  if (!data.timesheetId || !data.providerId || !data.clientId || !data.logs || !data.status) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }
  try {
    const worksheet = await prisma.worksheet.create({
      data: {
        timesheetId: data.timesheetId,
        providerId: data.providerId,
        clientId: data.clientId,
        logs: data.logs,
        status: data.status,
      },
    });
    return NextResponse.json(worksheet, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to create worksheet' }, { status: 500 });
  }
}

// GET: List worksheets for current user (as provider or client) with project information
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const userId = session.user.id;
  
  try {
    // Get query parameters
    const { searchParams } = new URL(req.url);
    const grouped = searchParams.get('grouped');
    
    if (grouped === 'true') {
      // Fetch worksheets with timesheet and project information, grouped by project
      const worksheets = await prisma.worksheet.findMany({
        where: {
          OR: [
            { providerId: userId },
            { clientId: userId },
          ],
        },
        include: {
          timesheet: {
            include: {
              provider: {
                select: {
                  name: true,
                  email: true,
                },
              },
              client: {
                select: {
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      // Group worksheets by project (using timesheet projectId or create a default group)
      const groupedWorksheets = worksheets.reduce((acc, worksheet) => {
        const projectId = worksheet.timesheet.projectId || 'no-project';
        const projectTitle = worksheet.timesheet.projectId ? 
          `Project ${worksheet.timesheet.projectId}` : 
          'General Work';
        
        if (!acc[projectId]) {
          acc[projectId] = {
            projectId,
            projectTitle,
            worksheets: [],
            totalLogs: 0,
            approvedLogs: 0,
            pendingLogs: 0,
          };
        }
        
        acc[projectId].worksheets.push(worksheet);
        const logCount = Array.isArray(worksheet.logs) ? worksheet.logs.length : 0;
        acc[projectId].totalLogs += logCount;
        
        if (worksheet.status === 'approved') {
          acc[projectId].approvedLogs += logCount;
        } else if (worksheet.status === 'pending') {
          acc[projectId].pendingLogs += logCount;
        }
        
        return acc;
      }, {} as Record<string, any>);

      return NextResponse.json(Object.values(groupedWorksheets));
    } else {
      // Original behavior - return flat list of worksheets
      const worksheets = await prisma.worksheet.findMany({
        where: {
          OR: [
            { providerId: userId },
            { clientId: userId },
          ],
        },
        orderBy: { createdAt: 'desc' },
      });
      return NextResponse.json(worksheets);
    }
  } catch (err) {
    console.error('Error fetching worksheets:', err);
    return NextResponse.json({ error: 'Failed to fetch worksheets' }, { status: 500 });
  }
}

// PATCH: Update worksheet status
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const data = await req.json();
  if (!data.id || !data.status) {
    return NextResponse.json({ error: 'Missing id or status' }, { status: 400 });
  }
  try {
    const updated = await prisma.worksheet.update({
      where: { id: data.id },
      data: { status: data.status },
    });
    return NextResponse.json(updated);
  } catch (err) {
    return NextResponse.json({ error: 'Failed to update worksheet' }, { status: 500 });
  }
} 