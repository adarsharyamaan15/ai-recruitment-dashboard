import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { expertId, projectId } = (await req.json()) as {
      expertId: string;
      projectId?: string;
    };

    console.log('Conversations API - expertId:', expertId);
    console.log('Conversations API - projectId:', projectId);

    if (!expertId) {
      return NextResponse.json({ error: 'expertId required' }, { status: 400 });
    }

    const clientId = session.user.id;
    console.log('Conversations API - clientId:', clientId);

    // Validate expert exists and is a provider
    const expert = await prisma.user.findUnique({
      where: { id: expertId },
      include: {
        providerProfile: { select: { coreCapability: true } },
      },
    });
    console.log('Conversations API - expert found:', expert);
    if (!expert || (expert as any).role !== 'PROVIDER') {
      console.log('Conversations API - expert validation failed:', { expert, role: expert?.role });
      return NextResponse.json({ error: 'Expert not found' }, { status: 404 });
    }

    // Deterministic id for idempotent conversations
    const conversationId = [clientId, expertId].sort().join('-');

    // Check if conversation already exists
    const existingConversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        expert: {
          select: {
            id: true,
            name: true,
            providerProfile: {
              select: { coreCapability: true }
            }
          }
        }
      }
    });

    if (existingConversation) {
      return NextResponse.json({
        id: existingConversation.id,
        expertId: existingConversation.expertId,
        expert: {
          id: existingConversation.expert.id,
          name: existingConversation.expert.name || 'Expert',
          avatarUrl: undefined,
          isOnline: false,
          headline: existingConversation.expert.providerProfile?.coreCapability || undefined,
        },
        lastMessageAt: existingConversation.lastMessageAt,
        projectId: existingConversation.projectId,
      });
    }

    // Verify project exists if projectId is provided
    if (projectId && projectId !== 'undefined' && projectId !== 'null') {
      console.log('Validating project ID:', projectId);
      
      const projectExists = await prisma.clientProject.findUnique({
        where: { id: projectId }
      });
      
      if (!projectExists) {
        console.error('Project does not exist in database:', projectId);
        return NextResponse.json(
          { error: 'Project not found' },
          { status: 404 }
        );
      }
      
      console.log('Project validation successful:', projectExists.id);
    } else {
      console.log('No valid project ID provided, creating conversation without project');
    }

    // Create new conversation
    let conversation;
    try {
      conversation = await prisma.conversation.create({
        data: {
          id: conversationId,
          clientId,
          expertId,
          projectId: (projectId && projectId !== 'undefined' && projectId !== 'null') ? projectId : null,
          lastMessageAt: null,
        },
      include: {
        expert: {
          select: {
            id: true,
            name: true,
            providerProfile: {
              select: { coreCapability: true }
            }
          }
        }
      }
    });
    } catch (error) {
      console.error('Error creating conversation:', error);
      
      // If it's a foreign key constraint error, try creating without projectId
      if (error && typeof error === 'object' && 'code' in error && error.code === 'P2003' && projectId) {
        console.log('Foreign key constraint error, retrying without projectId');
        try {
          conversation = await prisma.conversation.create({
            data: {
              id: conversationId,
              clientId,
              expertId,
              projectId: null,
              lastMessageAt: null,
            },
            include: {
              expert: {
                select: {
                  id: true,
                  name: true,
                  providerProfile: {
                    select: { coreCapability: true }
                  }
                }
              }
            }
          });
        } catch (retryError) {
          console.error('Error creating conversation without projectId:', retryError);
          return NextResponse.json(
            { error: 'Failed to create conversation' },
            { status: 500 }
          );
        }
      } else {
        return NextResponse.json(
          { error: 'Failed to create conversation' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      id: conversation.id,
      expertId: conversation.expertId,
      expert: {
        id: conversation.expert.id,
        name: conversation.expert.name || 'Expert',
        avatarUrl: undefined,
        isOnline: false,
        headline: conversation.expert.providerProfile?.coreCapability || undefined,
      },
      lastMessageAt: conversation.lastMessageAt,
      projectId: conversation.projectId,
    });
  } catch (error) {
    console.error('Error creating/fetching conversation:', error);
    return NextResponse.json({ error: 'Failed to create conversation' }, { status: 500 });
  }
}


