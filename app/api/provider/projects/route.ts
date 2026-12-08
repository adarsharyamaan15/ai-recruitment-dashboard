import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureUserUniqueId } from "@/lib/utils/unique-id";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch real projects from database
    const realProjects = await prisma.project.findMany({
      where: {
        providerId: session.user.id,
      },
      include: {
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

    // Transform real projects
    const transformedRealProjects = realProjects.map((project) => {
      const endDate = new Date(project.endDate);
      const today = new Date();
      const daysLeft = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

      return {
        id: project.id,
        clientId: project.clientId,
        clientName: project.client.name || "Unknown Client",
        projectTitle: project.title,
        budget: project.budget,
        status: project.status,
        progress: project.progress,
        startDate: project.startDate.toISOString(),
        endDate: project.endDate.toISOString(),
        nextMilestone: {
          name: "Project Completion",
          dueDate: project.endDate.toISOString(),
          daysLeft: Math.max(0, daysLeft),
        },
        files: [],
        chatThread: {
          id: `chat-${project.id}`,
          lastMessage: "Project started",
          lastMessageTime: project.createdAt.toISOString(),
          unreadCount: 0,
          pinnedMessages: [],
          resolved: false,
        },
      };
    });

    const allProjects = transformedRealProjects;

    return NextResponse.json({
      projects: allProjects,
      total: allProjects.length,
    });

  } catch (error) {
    console.error("Error fetching projects:", error);
    return NextResponse.json(
      { error: "Failed to fetch projects" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    // Allow project creation for any authenticated user (since this is called from chat)
    // The providerId and clientId are passed in the request body
    const body = await request.json();
    console.log('Creating project with data:', body);
    const {
      providerId,
      clientId,
      title,
      description,
      requirements,
      timeline,
      budget,
      deliverables,
      status,
    } = body;
    if (!providerId || !clientId || !title || !description || !status) {
      console.log('Missing required fields:', { providerId, clientId, title, description, status });
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    // Set startDate and endDate based on timeline if possible, else use now and now+7d as fallback
    let startDate = new Date();
    let endDate = new Date();
    if (timeline && typeof timeline === 'string') {
      // Try to parse timeline (e.g., '2 weeks', '10 days')
      const match = timeline.match(/(\d+)\s*(day|week|month)/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (/week/i.test(match[2])) endDate.setDate(startDate.getDate() + num * 7);
        else if (/month/i.test(match[2])) endDate.setMonth(startDate.getMonth() + num);
        else endDate.setDate(startDate.getDate() + num);
      } else {
        endDate.setDate(startDate.getDate() + 7);
      }
    } else {
      endDate.setDate(startDate.getDate() + 7);
    }
    // Parse and validate budget
    let parsedBudget = 0;
    if (typeof budget === 'number') {
      parsedBudget = budget;
    } else if (typeof budget === 'string') {
      const num = parseFloat(budget.replace(/[^0-9.]/g, ''));
      parsedBudget = isNaN(num) ? 0 : num;
    }
    console.log('Parsed budget:', parsedBudget);
    
    // Ensure both client and expert have unique IDs
    const clientUniqueId = await ensureUserUniqueId(clientId);
    const expertUniqueId = await ensureUserUniqueId(providerId);
    
    const projectData = {
      providerId,
      clientId,
      title,
      description: `${description}\n\nRequirements: ${requirements || ''}\nDeliverables: ${deliverables || ''}`,
      status,
      startDate,
      endDate,
      budget: parsedBudget,
      progress: 0,
      clientUniqueId,
      expertUniqueId,
    };
    console.log('Creating project with data:', projectData);
    const project = await prisma.project.create({
      data: projectData,
    });
    console.log('Project created successfully:', project);
    return NextResponse.json(project, { status: 201 });
  } catch (error) {
    console.error("Error creating project:", error);
    return NextResponse.json({ error: "Failed to create project" }, { status: 500 });
  }
} 