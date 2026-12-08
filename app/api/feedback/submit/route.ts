import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { expertId, rating, comment, projectId } = await request.json();
    const clientId = session.user.id;

    // Validate required fields
    if (!expertId || !rating || !comment) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate rating range
    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Rating must be between 1 and 5' },
        { status: 400 }
      );
    }

    // Validate comment length
    if (comment.trim().length < 10) {
      return NextResponse.json(
        { error: 'Comment must be at least 10 characters long' },
        { status: 400 }
      );
    }

    // clientId is derived from the authenticated session above, ensuring
    // the feedback is always submitted on behalf of the logged-in user.

    // Check if feedback already exists for this client-expert pair on this project (if provided)
    const existingFeedback = await prisma.feedback.findFirst({
      where: {
        clientId,
        expertId,
        ...(projectId ? { projectId } : {}),
      },
    });

    if (existingFeedback) {
      return NextResponse.json(
        { error: 'You have already submitted feedback for this expert' },
        { status: 409 }
      );
    }

    // Verify that there's a completed engagement between this client and expert.
    // Prefer checking a COMPLETED project if projectId is provided, otherwise fall back
    // to ensuring some completed collaboration exists.
    if (projectId) {
      const completedProject = await prisma.project.findFirst({
        where: {
          id: projectId,
          clientId,
          providerId: expertId,
          status: 'COMPLETED',
        },
      });

      if (!completedProject) {
        return NextResponse.json(
          { error: 'You can only provide feedback after the project is marked as completed' },
          { status: 403 }
        );
      }
    } else {
      const completedBooking = await prisma.booking.findFirst({
        where: {
          consumerId: clientId,
          providerId: expertId,
          status: 'COMPLETED',
        },
      });

      if (!completedBooking) {
        return NextResponse.json(
          { error: 'You can only provide feedback for experts you have completed work with' },
          { status: 403 }
        );
      }
    }

    // Create the feedback
    const feedback = await prisma.feedback.create({
      data: {
        expertId,
        clientId,
        rating,
        comment: comment.trim(),
        ...(projectId ? { projectId } : {}),
      },
      include: {
        expert: {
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
    });

    // Create notification for the expert
    await prisma.notification.create({
      data: {
        userId: expertId,
        message: `You received new feedback from ${feedback.client.name}`,
      },
    });

    console.log(`New feedback submitted for expert ${feedback.expert.name} by client ${feedback.client.name}`);

    return NextResponse.json({
      message: 'Feedback submitted successfully',
      feedback: {
        id: feedback.id,
        rating: feedback.rating,
        comment: feedback.comment,
        createdAt: feedback.createdAt,
      },
    });

  } catch (error) {
    console.error('Error submitting feedback:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 