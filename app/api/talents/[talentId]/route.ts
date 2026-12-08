import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ talentId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { talentId } = await context.params;
    const talent = await prisma.providerProfile.findUnique({
      where: {
        userId: talentId,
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

    if (!talent) {
      return new NextResponse("Talent not found", { status: 404 });
    }

    // Check if there's a match between the current user and this talent
    const match = await prisma.message.findFirst({
      where: {
        OR: [
          {
            senderId: session.user.id,
            receiverId: talent.userId,
          },
          {
            senderId: talent.userId,
            receiverId: session.user.id,
          },
        ],
      },
    });

    // Format the response
    const formattedTalent = {
      id: talent.id,
      userId: talent.userId,
      name: talent.user.name,
      email: talent.user.email,
      profileImage: undefined, // No image field in user or providerProfile
      bio: talent.bio,
      experience: talent.experience,
      expertise: talent.expertise,
      location: talent.location,
      socials: talent.socials,
      videoUrl: talent.videoUrl,
      industry: talent.industry,
      yearsOfExperience: talent.yearsOfExperience,
      status: talent.status,
      isMatched: !!match,
    };

    return NextResponse.json(formattedTalent);
  } catch (error) {
    console.error("Error fetching talent:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
} 