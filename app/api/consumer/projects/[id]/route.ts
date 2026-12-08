import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const {
      title,
      description,
      projectDescription,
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
      domains,
      roles,
      skills
    } = body;

    // Check if project exists and belongs to user
    const existingProject = await prisma.clientProject.findFirst({
      where: {
        id: id,
        clientId: session.user.id,
      },
    });

    if (!existingProject) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Update project
    const project = await prisma.clientProject.update({
      where: {
        id: id,
      },
      data: {
        title: title || existingProject.title,
        description: description || projectDescription || existingProject.description,
        projectDescription: projectDescription || description || existingProject.projectDescription,
        primaryGoals: primaryGoals !== undefined ? primaryGoals : existingProject.primaryGoals,
        targetAudience: targetAudience !== undefined ? targetAudience : existingProject.targetAudience,
        techStack: techStack !== undefined ? techStack : existingProject.techStack,
        constraints: constraints !== undefined ? constraints : existingProject.constraints,
        links: links !== undefined ? links : existingProject.links,
        companyName: companyName !== undefined ? companyName : existingProject.companyName,
        companyRole: companyRole !== undefined ? companyRole : existingProject.companyRole,
        companyWebsite: companyWebsite !== undefined ? companyWebsite : existingProject.companyWebsite,
        companyStage: companyStage !== undefined ? companyStage : existingProject.companyStage,
        serviceType: serviceType !== undefined ? serviceType : existingProject.serviceType,
        startDate: startDate ? new Date(startDate) : existingProject.startDate,
        endDate: endDate ? new Date(endDate) : existingProject.endDate,
        budget: budget !== undefined ? budget : existingProject.budget,
        domains: Array.isArray(domains) ? domains : (domains ? [domains] : existingProject.domains),
        roles: Array.isArray(roles) ? roles : (roles ? [roles] : existingProject.roles),
      },
    });

    return NextResponse.json({ 
      success: true, 
      project: {
        id: project.id,
        title: project.title,
        description: project.description,
        projectDescription: project.projectDescription,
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
    console.error('Error updating project:', error);
    return NextResponse.json({ error: 'Failed to update project' }, { status: 500 });
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;

    const project = await prisma.clientProject.findFirst({
      where: {
        id: id,
        clientId: session.user.id,
      },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    return NextResponse.json({ 
      success: true, 
      project: {
        id: project.id,
        title: project.title,
        description: project.description,
        projectDescription: project.projectDescription,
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
    console.error('Error fetching project:', error);
    return NextResponse.json({ error: 'Failed to fetch project' }, { status: 500 });
  }
}
