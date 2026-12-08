import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;
    const session = await getServerSession(authOptions);

    // Check if user is authenticated
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get the provider profile with CV data
    const profile = await prisma.providerProfile.findUnique({
      where: { userId },
      select: {
        cvData: true,
        cvFileName: true,
        cvFileSize: true,
        cvContent: true,
        cvUrl: true,
        cvUploadedAt: true,
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 }
      );
    }

    // Check if CV data exists - be more flexible with validation
    if (!profile.cvData && !profile.cvContent) {
      console.log('CV not found for user:', userId, {
        hasCvData: !!profile.cvData,
        hasCvContent: !!profile.cvContent,
        hasCvFileName: !!profile.cvFileName,
        cvFileName: profile.cvFileName,
        cvFileSize: profile.cvFileSize
      });
      return NextResponse.json(
        { error: 'CV not found or not uploaded yet' },
        { status: 404 }
      );
    }

    // Use cvData if available, otherwise fall back to cvContent
    let cvBuffer: Buffer;
    let actualFileName: string;
    let actualFileSize: number;

    if (profile.cvData && profile.cvData.length > 0) {
      // Use binary data if available
      cvBuffer = Buffer.from(profile.cvData);
      actualFileName = profile.cvFileName || 'resume.pdf';
      actualFileSize = profile.cvFileSize || cvBuffer.length;
      console.log('Using cvData for serving:', {
        dataSize: cvBuffer.length,
        fileName: actualFileName,
        fileSize: actualFileSize
      });
    } else if (profile.cvContent && profile.cvContent.length > 0) {
      // Fall back to text content if binary data is not available
      cvBuffer = Buffer.from(profile.cvContent, 'utf-8');
      actualFileName = profile.cvFileName || 'resume.txt';
      actualFileSize = cvBuffer.length;
      console.log('Using cvContent for serving (fallback):', {
        contentSize: profile.cvContent.length,
        bufferSize: cvBuffer.length,
        fileName: actualFileName,
        fileSize: actualFileSize
      });
    } else {
      console.log('No CV data available for user:', userId);
      return NextResponse.json(
        { error: 'CV data is empty or corrupted' },
        { status: 404 }
      );
    }

    console.log('Serving CV file:', {
      userId,
      fileName: actualFileName,
      fileSize: actualFileSize,
      bufferSize: cvBuffer.length,
      hasData: !!profile.cvData,
      hasContent: !!profile.cvContent,
      uploadedAt: profile.cvUploadedAt
    });

    // Determine content type based on file extension
    const getContentType = (fileName: string) => {
      const ext = fileName.toLowerCase().split('.').pop();
      switch (ext) {
        case 'pdf':
          return 'application/pdf';
        case 'doc':
          return 'application/msword';
        case 'docx':
          return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        case 'txt':
          return 'text/plain';
        default:
          return 'application/octet-stream';
      }
    };

    const contentType = getContentType(actualFileName);

    // Return the CV file with proper headers
    return new NextResponse(cvBuffer as any, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `inline; filename="${actualFileName}"`,
        'Content-Length': actualFileSize.toString(),
        'Cache-Control': 'no-cache',
      },
    });

  } catch (error) {
    console.error('Error serving CV file:', error);
    return NextResponse.json(
      { error: 'Failed to serve CV file' },
      { status: 500 }
    );
  }
}

// Also provide a JSON endpoint to get CV metadata
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;
    const session = await getServerSession(authOptions);

    // Check if user is authenticated
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get the provider profile with CV metadata
    const profile = await prisma.providerProfile.findUnique({
      where: { userId },
      select: {
        cvFileName: true,
        cvFileSize: true,
        cvContent: true,
        cvUrl: true,
        cvUploadedAt: true,
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      cv: {
        fileName: profile.cvFileName,
        fileSize: profile.cvFileSize,
        hasContent: !!profile.cvContent,
        contentLength: profile.cvContent?.length || 0,
        uploadedAt: profile.cvUploadedAt,
        url: profile.cvUrl,
        user: profile.user
      }
    });

  } catch (error) {
    console.error('Error getting CV metadata:', error);
    return NextResponse.json(
      { error: 'Failed to get CV metadata' },
      { status: 500 }
    );
  }
} 