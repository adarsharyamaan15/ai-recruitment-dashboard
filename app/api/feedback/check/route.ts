import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const expertId = searchParams.get('expertId');

    if (!expertId) {
      return NextResponse.json(
        { error: 'Expert ID is required' },
        { status: 400 }
      );
    }

    // Check if feedback already exists for this client-expert pair
    const existingFeedback = await prisma.feedback.findFirst({
      where: {
        clientId: session.user.id,
        expertId: expertId,
      },
    });

    return NextResponse.json({
      hasFeedback: !!existingFeedback,
    });

  } catch (error) {
    console.error('Error checking feedback:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 