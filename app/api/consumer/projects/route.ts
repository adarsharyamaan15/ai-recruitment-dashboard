import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const projects = await prisma.clientProject.findMany({
      where: {
        clientId: session.user.id,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({ 
      success: true, 
      projects: projects.map(project => ({
        id: project.id,
        title: project.title,
        description: project.description,
        projectDescription: project.projectDescription,
        deliverables: project.deliverables,
        primaryGoals: project.primaryGoals,
        targetAudience: project.targetAudience,
        techStack: project.techStack,
        constraints: project.constraints,
        links: project.links,
        companyName: project.companyName,
        companyRole: project.companyRole,
        companyWebsite: project.companyWebsite,
        companyStage: project.companyStage,
        serviceType: project.serviceType,
        startDate: project.startDate,
        endDate: project.endDate,
        budget: project.budget,
        domains: project.domains,
        roles: project.roles,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
      }))
    });

  } catch (error) {
    console.error('Error fetching projects:', error);
    return NextResponse.json({ error: 'Failed to fetch projects' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const {
      title,
      description,
      projectDescription,
      deliverables,
      primaryGoals,
      targetAudience,
      techStack,
      constraints,
      links,
      companyName,
      companyRole,
      companyWebsite,
      companyStage,
      serviceType,
      startDate,
      endDate,
      budget,
      budgetInr,
      priceRange,
      domains,
      roles,
      skills,
      // allow older clients to send a single domain
      domain
    } = body;

    // Check if a similar project already exists for this user (prevent duplicates)
    const existingProject = await prisma.clientProject.findFirst({
      where: {
        clientId: session.user.id,
        title: title,
        createdAt: {
          gte: new Date(Date.now() - 10 * 60 * 1000) // Within last 10 minutes
        }
      }
    });

    // Also check for any project created in the last 30 seconds (race condition protection)
    const recentProject = await prisma.clientProject.findFirst({
      where: {
        clientId: session.user.id,
        createdAt: {
          gte: new Date(Date.now() - 30 * 1000) // Within last 30 seconds
        }
      }
    });

    if (existingProject || recentProject) {
      const projectToReturn = existingProject || recentProject;
      if (!projectToReturn) {
        // This should never happen due to the if condition, but TypeScript needs it
        return NextResponse.json({ error: 'Project not found' }, { status: 404 });
      }
      console.log('Project already exists, returning existing project:', projectToReturn.id);
      return NextResponse.json({ 
        success: true, 
        project: {
          id: projectToReturn.id,
          title: projectToReturn.title,
          description: projectToReturn.description,
          projectDescription: projectToReturn.projectDescription,
          deliverables: projectToReturn.deliverables,
          primaryGoals: projectToReturn.primaryGoals,
          targetAudience: projectToReturn.targetAudience,
          techStack: projectToReturn.techStack,
          constraints: projectToReturn.constraints,
          links: projectToReturn.links,
          companyName: projectToReturn.companyName,
          companyRole: projectToReturn.companyRole,
          companyWebsite: projectToReturn.companyWebsite,
          companyStage: projectToReturn.companyStage,
          serviceType: projectToReturn.serviceType,
          startDate: projectToReturn.startDate,
          endDate: projectToReturn.endDate,
          budget: projectToReturn.budget,
          domains: projectToReturn.domains,
          roles: projectToReturn.roles,
          createdAt: projectToReturn.createdAt,
          updatedAt: projectToReturn.updatedAt,
        }
      });
    }

    // Normalize budget and deliverables for older/new clients
    const normalizedBudget: string | null =
      (typeof budget === 'string' && budget.trim() !== '' && budget) ||
      (typeof budgetInr === 'string' && budgetInr.trim() !== '' && `INR ${budgetInr}`) ||
      (typeof priceRange === 'string' && priceRange.trim() !== '' && priceRange) ||
      null;
    let normalizedDeliverables: any = undefined;
    if (Array.isArray(deliverables)) {
      normalizedDeliverables = deliverables;
    } else if (typeof deliverables === 'string' && deliverables.trim() !== '') {
      normalizedDeliverables = deliverables
        .split('\n')
        .map((d: string) => d.trim())
        .filter((d: string) => Boolean(d));
    } else if (deliverables && typeof deliverables === 'object') {
      normalizedDeliverables = deliverables;
    }

    const project = await prisma.clientProject.create({
      data: {
        title,
        // Dashboard shows `description` prominently; prefer user's primaryGoals, then projectDescription, then description
        description: (primaryGoals && String(primaryGoals).trim()) || projectDescription || description,
        projectDescription: projectDescription || description,
        deliverables: normalizedDeliverables,
        primaryGoals,
        targetAudience,
        techStack,
        constraints,
        links: Array.isArray(links) ? links.join(', ') : (links || null),
        companyName,
        companyRole,
        companyWebsite,
        companyStage,
        serviceType,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        budget: normalizedBudget,
        domains: Array.isArray(domains) ? domains : (domains ? [domains] : (domain ? [domain] : [])),
        domain: Array.isArray(domains) ? (domains[0] || (domain || null)) : (domains || domain || null),
        roles: Array.isArray(roles) ? roles : (roles ? [roles] : []),
        clientId: session.user.id,
      },
    });

    return NextResponse.json({ 
      success: true, 
      project: {
        id: project.id,
        title: project.title,
        description: project.description,
        projectDescription: project.projectDescription,
        deliverables: project.deliverables,
        primaryGoals: project.primaryGoals,
        targetAudience: project.targetAudience,
        techStack: project.techStack,
        constraints: project.constraints,
        links: project.links,
        companyName: project.companyName,
        companyRole: project.companyRole,
        companyWebsite: project.companyWebsite,
        companyStage: project.companyStage,
        serviceType: project.serviceType,
        startDate: project.startDate,
        endDate: project.endDate,
        budget: project.budget,
        domains: project.domains,
        roles: project.roles,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
      }
    });

  } catch (error) {
    console.error('Error creating project:', error);
    return NextResponse.json({ error: 'Failed to create project' }, { status: 500 });
  }
}
