import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(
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
      include: { user: true }
    });

    if (!existingProfile) {
      return NextResponse.json(
        { error: 'Provider not found' },
        { status: 404 }
      );
    }

    const formData = await request.formData();
    const cvFile = formData.get('cv') as File | null;

    if (!cvFile) {
      return NextResponse.json(
        { error: 'No CV file provided' },
        { status: 400 }
      );
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(cvFile.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Only PDF, DOC, and DOCX files are allowed.' },
        { status: 400 }
      );
    }

    // Check file size (5MB limit)
    if (cvFile.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File size must be less than 5MB.' },
        { status: 400 }
      );
    }

    // Process the file
    const bytes = await cvFile.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    // Validate that the buffer is not empty
    if (buffer.length === 0) {
      return NextResponse.json(
        { error: 'Uploaded file appears to be empty.' },
        { status: 400 }
      );
    }

    // Update the provider profile with CV data
    const updatedProfile = await prisma.providerProfile.update({
      where: { id: providerId },
      data: {
        cvData: buffer,
        cvFileName: cvFile.name,
        cvFileSize: buffer.length,
        cvContent: `File uploaded by admin: ${cvFile.name} (${buffer.length} bytes)`,
        cvUrl: `/api/provider/cv/${existingProfile.userId}`,
        cvUploadedAt: new Date(),
        updatedAt: new Date(),
      },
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

    console.log('Admin CV upload successful:', {
      providerId,
      fileName: cvFile.name,
      fileSize: buffer.length,
      userId: existingProfile.userId,
      adminId: session.user.id
    });

    return NextResponse.json({
      success: true,
      message: 'CV uploaded successfully',
      cv: {
        fileName: updatedProfile.cvFileName,
        fileSize: updatedProfile.cvFileSize,
        uploadedAt: updatedProfile.cvUploadedAt,
        url: updatedProfile.cvUrl,
        user: updatedProfile.user
      }
    });

  } catch (error) {
    console.error('Error uploading CV:', error);
    return NextResponse.json(
      { error: 'Failed to upload CV' },
      { status: 500 }
    );
  }
}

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
      where: { id: providerId }
    });

    if (!existingProfile) {
      return NextResponse.json(
        { error: 'Provider not found' },
        { status: 404 }
      );
    }

    // Clear CV data
    const updatedProfile = await prisma.providerProfile.update({
      where: { id: providerId },
      data: {
        cvData: null,
        cvFileName: null,
        cvFileSize: null,
        cvContent: null,
        cvUrl: null,
        cvUploadedAt: null,
        updatedAt: new Date(),
      },
    });

    console.log('Admin CV deletion successful:', {
      providerId,
      adminId: session.user.id
    });

    return NextResponse.json({
      success: true,
      message: 'CV deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting CV:', error);
    return NextResponse.json(
      { error: 'Failed to delete CV' },
      { status: 500 }
    );
  }
}
