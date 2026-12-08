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

    if ((session.user as any).role !== 'CONSUMER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const savedExperts = await prisma.savedExpert.findMany({
      where: {
        consumerId: session.user.id,
      },
      include: {
        expert: {
          include: {
            providerProfile: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(savedExperts);
  } catch (error) {
    console.error('Error fetching saved experts:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if ((session.user as any).role !== 'CONSUMER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { expertId } = await request.json();

    if (!expertId) {
      return NextResponse.json(
        { error: 'Expert ID is required' },
        { status: 400 }
      );
    }

    // Check if expert exists and is a provider
    const expert = await prisma.user.findFirst({
      where: {
        id: expertId,
        role: 'PROVIDER',
      },
    });

    if (!expert) {
      return NextResponse.json(
        { error: 'Expert not found' },
        { status: 404 }
      );
    }

    // Check if already saved
    const existingSaved = await prisma.savedExpert.findUnique({
      where: {
        consumerId_expertId: {
          consumerId: session.user.id,
          expertId: expertId,
        },
      },
    });

    if (existingSaved) {
      return NextResponse.json(
        { error: 'Expert already saved' },
        { status: 409 }
      );
    }

    // Save the expert
    const savedExpert = await prisma.savedExpert.create({
      data: {
        consumerId: session.user.id,
        expertId: expertId,
      },
      include: {
        expert: {
          include: {
            providerProfile: true,
          },
        },
      },
    });

    return NextResponse.json(savedExpert, { status: 201 });
  } catch (error) {
    console.error('Error saving expert:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 