import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { DeliverableStatus } from '@prisma/client';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const providerId = session.user.id;
    const result: {
      projectCommencement?: any;
      timesheetApproval?: any;
    } = {};

    // Check for newly created projects (last 24 hours) that haven't been shown
    const recentProjects = await prisma.project.findMany({
      where: {
        providerId,
        status: 'IN_PROGRESS',
        createdAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
        }
      },
      include: {
        client: {
          select: {
            id: true,
            name: true
          }
        },
        deliverables: {
          orderBy: { order: 'asc' },
          take: 1
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 1
    });

    if (recentProjects.length > 0) {
      const project = recentProjects[0];
      // Check if first deliverable is still PENDING (not started)
      const firstDeliverable = project.deliverables[0];
      if (firstDeliverable && firstDeliverable.status === DeliverableStatus.PENDING) {
        result.projectCommencement = {
          projectId: project.id,
          projectTitle: project.title,
          projectDescription: project.description,
          clientName: project.client.name,
          budget: project.budget,
          startDate: project.startDate,
          endDate: project.endDate,
        };
      }
    }

    // Check for approved timesheets with next deliverable ready
    const approvedTimesheets = await prisma.timesheet.findMany({
      where: {
        providerId,
        status: 'approved',
        deliverableId: { not: null },
        projectId: { not: null },
        approvedAt: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
        }
      },
      orderBy: {
        approvedAt: 'desc'
      },
      take: 10
    });

    // Find the most recent approved timesheet with a next deliverable
    for (const timesheet of approvedTimesheets) {
      if (!timesheet.deliverableId || !timesheet.projectId) continue;

      // Fetch project with deliverables and client separately
      const project = await prisma.project.findUnique({
        where: { id: timesheet.projectId },
        include: {
          deliverables: {
            orderBy: { order: 'asc' }
          },
          client: {
            select: {
              id: true,
              name: true
            }
          }
        }
      });

      if (!project) continue;

      const allDeliverables = project.deliverables;
      const currentDeliverable = allDeliverables.find(d => d.id === timesheet.deliverableId);
      
      if (currentDeliverable) {
        const currentIndex = allDeliverables.indexOf(currentDeliverable);
        // Find next deliverable that's PENDING and all previous ones are APPROVED or PAID
        for (let i = currentIndex + 1; i < allDeliverables.length; i++) {
          const d = allDeliverables[i];
          // Check if all previous deliverables are approved/paid
          let allPreviousApproved = true;
          for (let j = 0; j < i; j++) {
            const prevStatus = allDeliverables[j].status;
            if (prevStatus !== DeliverableStatus.APPROVED && prevStatus !== DeliverableStatus.PAID) {
              allPreviousApproved = false;
              break;
            }
          }
          if (allPreviousApproved && d.status === DeliverableStatus.PENDING) {
            result.timesheetApproval = {
              projectId: timesheet.projectId,
              projectTitle: project.title,
              deliverableId: d.id,
              deliverableTitle: d.title,
              clientName: project.client.name,
            };
            break;
          }
        }
      }
      
      // If we found one, break
      if (result.timesheetApproval) break;
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching pending modals:', error);
    return NextResponse.json({ error: 'Failed to fetch pending modals' }, { status: 500 });
  }
}

