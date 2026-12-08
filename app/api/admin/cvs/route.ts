import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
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

    // Get all provider profiles (including those without CVs for complete admin view)
    const profiles = await prisma.providerProfile.findMany({
      select: {
        id: true,
        userId: true,
        cvFileName: true,
        cvFileSize: true,
        cvContent: true,
        cvUrl: true,
        cvData: true,
        cvUploadedAt: true,
        user: {
          select: {
            name: true,
            email: true,
            role: true
          }
        },
        createdAt: true,
        updatedAt: true
      },
      orderBy: {
        cvUploadedAt: 'desc'
      }
    });

    // Format the response
    const cvs = profiles.map(profile => ({
      id: profile.id,
      userId: profile.userId,
      fileName: profile.cvFileName,
      fileSize: profile.cvFileSize,
      hasData: !!profile.cvData,
      hasContent: !!profile.cvContent,
      contentLength: profile.cvContent?.length || 0,
      uploadedAt: profile.cvUploadedAt,
      url: profile.cvUrl,
      user: {
        name: profile.user.name,
        email: profile.user.email,
        role: profile.user.role
      },
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt
    }));

    console.log('Admin CV API - Found profiles:', {
      total: profiles.length,
      withCVData: profiles.filter(p => !!p.cvData).length,
      withCVContent: profiles.filter(p => !!p.cvContent).length,
      withCVFileName: profiles.filter(p => !!p.cvFileName).length
    });

    return NextResponse.json({
      success: true,
      total: cvs.length,
      cvs
    });

  } catch (error) {
    console.error('Error fetching CVs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch CVs' },
      { status: 500 }
    );
  }
} 