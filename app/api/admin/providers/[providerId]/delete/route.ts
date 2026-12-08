import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ providerId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    // Check if user is authenticated and is admin
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check if user is admin
    if ((session.user as any).role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      );
    }

    const { providerId } = await params;

    // Validate that the provider exists
    const existingProfile = await prisma.providerProfile.findUnique({
      where: { id: providerId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!existingProfile) {
      return NextResponse.json(
        { error: 'Provider not found' },
        { status: 404 }
      );
    }

    // Check if provider is archived (only allow deletion of archived providers)
    if (existingProfile.status !== 'ARCHIVED') {
      return NextResponse.json(
        { error: 'Only archived providers can be deleted. Please archive the provider first.' },
        { status: 400 }
      );
    }

    const userId = existingProfile.userId;
    const userName = existingProfile.user.name || existingProfile.user.email;

    // Delete the provider profile (this will cascade delete related records if foreign keys are set up)
    await prisma.providerProfile.delete({
      where: { id: providerId },
    });

    // Optionally delete the user account as well
    // Note: This is a destructive operation. You may want to keep the user account
    // and just mark it as deleted, or delete it based on your business logic.
    // For now, we'll delete the user account too since the profile is deleted.
    try {
      await prisma.user.delete({
        where: { id: userId },
      });
    } catch (userDeleteError) {
      // If user deletion fails (e.g., due to other relations), log it but don't fail the request
      console.error('Error deleting user account:', userDeleteError);
      // The profile is already deleted, so we'll still return success
    }

    console.log('Provider profile deleted successfully:', {
      providerId,
      userId,
      userName,
      adminId: session.user.id,
    });

    return NextResponse.json({
      success: true,
      message: 'Provider profile deleted successfully',
    });

  } catch (error) {
    console.error('Error deleting provider profile:', error);
    
    let errorMessage = 'Failed to delete provider profile';
    if (error instanceof Error) {
      // Check for foreign key constraint errors
      if (error.message.includes('Foreign key constraint') || error.message.includes('violates foreign key')) {
        errorMessage = 'Cannot delete provider: There are related records (projects, bookings, etc.) that must be handled first.';
      } else {
        errorMessage = `Failed to delete provider: ${error.message}`;
      }
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

