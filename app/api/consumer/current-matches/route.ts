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

    // Get matches created by AI matchmaking system
    console.log('Fetching matches for clientId:', session.user.id);
    const matches = await prisma.match.findMany({
      where: {
        clientId: session.user.id,
        status: {
          in: ['PENDING', 'ACCEPTED']
        }
      },
      include: {
        provider: {
          select: {
            id: true,
            name: true,
            email: true,
            providerProfile: {
              select: {
                id: true,
                bio: true,
                positioningStatement: true,
                location: true,
                yearsOfExperience: true,
                coreCapability: true,
                subSpecialities: true,
                industryExpertise: true,
                languages: true,
                profileImageUrl: true,
                generalAvailability: true,
                engagementType: true,
                experience: true,
                topExperiences: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Transform the data to match the expected format
    const currentMatches = matches.map(match => ({
      id: match.provider.id,
      userId: match.provider.id,
      name: match.provider.name,
      email: match.provider.email,
      bio: match.provider.providerProfile?.bio || '',
      positioningStatement: match.provider.providerProfile?.positioningStatement || '',
      location: match.provider.providerProfile?.location || '',
      yearsOfExperience: match.provider.providerProfile?.yearsOfExperience || 0,
      coreCapability: match.provider.providerProfile?.coreCapability,
      subSpecialities: match.provider.providerProfile?.subSpecialities || [],
      industryExpertise: match.provider.providerProfile?.industryExpertise || [],
      languages: match.provider.providerProfile?.languages || [],
      profileImageUrl: match.provider.providerProfile?.profileImageUrl,
      generalAvailability: match.provider.providerProfile?.generalAvailability,
      engagementType: match.provider.providerProfile?.engagementType,
      experience: match.provider.providerProfile?.experience,
      topExperiences: match.provider.providerProfile?.topExperiences || [],
      matchId: match.id,
      matchScore: match.matchScore,
      matchReasons: match.matchReasons || [],
      matchStatus: match.status,
      createdAt: match.createdAt,
      isActive: true,
    }));

    console.log('Found', matches.length, 'raw matches from database');
    console.log('Returning', currentMatches.length, 'formatted matches');
    return NextResponse.json({ matches: currentMatches });

  } catch (error) {
    console.error('Error fetching current matches:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 