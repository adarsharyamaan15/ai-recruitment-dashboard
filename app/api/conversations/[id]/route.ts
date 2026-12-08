import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const conversationId = id;
    const [idA, idB] = conversationId.split('-');
    if (!idA || !idB) {
      return NextResponse.json({ error: 'Invalid conversationId' }, { status: 400 });
    }

    const users = await prisma.user.findMany({
      where: { id: { in: [idA, idB] } },
      include: { providerProfile: { select: { coreCapability: true } } },
    });
    if (users.length !== 2) {
      return NextResponse.json({ error: 'Conversation party not found' }, { status: 404 });
    }
    const expert = users.find(u => (u as any).role === 'PROVIDER');
    const other = users.find(u => u.id !== expert?.id);
    if (!expert || !other) {
      return NextResponse.json({ error: 'Participants not resolved' }, { status: 404 });
    }

    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { AND: [{ senderId: idA }, { receiverId: idB }] },
          { AND: [{ senderId: idB }, { receiverId: idA }] },
        ],
      },
      orderBy: { createdAt: 'asc' },
    });

    // Get conversation to find projectId
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        project: {
          select: {
            id: true,
            status: true,
            clientId: true,
            providerId: true,
          },
        },
      },
    });

    // Check if review has been submitted for this project
    let reviewSubmitted = false;
    let projectStatus: string | null = null;
    
    if (conversation?.projectId) {
      projectStatus = conversation.project?.status || null;
      
      // Check if client has already submitted a review for this project
      if (conversation.project) {
        const existingReview = await prisma.feedback.findFirst({
          where: {
            projectId: conversation.projectId,
            clientId: conversation.clientId,
            expertId: conversation.expertId,
          },
        });
        reviewSubmitted = !!existingReview;
      }
    }

    return NextResponse.json({
      id: conversationId,
      expertId: expert.id,
      expert: {
        id: expert.id,
        name: expert.name || 'Expert',
        avatarUrl: (expert as any).image || undefined,
        isOnline: false,
        headline: expert.providerProfile?.coreCapability || undefined,
      },
      lastMessageAt: messages.at(-1)?.createdAt?.toISOString(),
      projectId: conversation?.projectId || null,
      projectStatus,
      reviewSubmitted,
      messages: messages.map(m => ({
        id: m.id,
        content: m.content,
        senderId: m.senderId,
        receiverId: m.receiverId,
        createdAt: m.createdAt.toISOString(),
        isRead: !!m.isRead,
      })),
    });
  } catch (error) {
    console.error('Error fetching conversation:', error);
    return NextResponse.json({ error: 'Failed to fetch conversation' }, { status: 500 });
  }
}


