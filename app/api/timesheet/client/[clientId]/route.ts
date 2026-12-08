import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ clientId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized - Please sign in" },
        { status: 401 }
      );
    }

    const { clientId } = await params;

    if (!clientId) {
      return NextResponse.json(
        { error: "Missing clientId parameter" },
        { status: 400 }
      );
    }

    // Fetch timesheet entries for this client-provider pair
    const timesheets = await prisma.timesheet.findMany({
      where: {
        providerId: session.user.id,
        clientId: clientId,
      },
      include: {
        provider: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        client: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Calculate totals from timesheet blocks
    const totalHours = timesheets.reduce((sum, timesheet) => {
      const blocks = timesheet.blocks as any[];
      return sum + blocks.reduce((blockSum, block) => blockSum + (block.hours || 0), 0);
    }, 0);
    
    const pendingHours = timesheets
      .filter(timesheet => timesheet.status === 'pending')
      .reduce((sum, timesheet) => {
        const blocks = timesheet.blocks as any[];
        return sum + blocks.reduce((blockSum, block) => blockSum + (block.hours || 0), 0);
      }, 0);
      
    const approvedHours = timesheets
      .filter(timesheet => timesheet.status === 'approved')
      .reduce((sum, timesheet) => {
        const blocks = timesheet.blocks as any[];
        return sum + blocks.reduce((blockSum, block) => blockSum + (block.hours || 0), 0);
      }, 0);

    // Get hourly rate from provider profile or use default
    const providerProfile = await prisma.providerProfile.findUnique({
      where: { userId: session.user.id },
      select: { rateRange: true },
    });

    const hourlyRate = providerProfile?.rateRange 
      ? (providerProfile.rateRange as any)?.min || 85
      : 85;

    return NextResponse.json({
      success: true,
      timesheets,
      summary: {
        totalHours,
        pendingHours,
        approvedHours,
        hourlyRate,
        totalAmount: totalHours * hourlyRate,
        currency: 'USD',
      },
    });

  } catch (error) {
    console.error('Error fetching client timesheet:', error);
    return NextResponse.json(
      { error: "Internal server error", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
