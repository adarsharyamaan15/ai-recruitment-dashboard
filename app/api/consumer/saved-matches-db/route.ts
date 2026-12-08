import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// API route for saved matches database operations
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log('🔍 Fetching saved matches for user:', session.user.id);
    
    // Fetch saved matches from database
    const savedMatches = await prisma.savedMatch.findMany({
      where: {
        clientId: session.user.id
      },
      orderBy: {
        savedAt: 'desc'
      }
    });

    console.log('✅ Found saved matches:', savedMatches.length);

    return NextResponse.json({
      success: true,
      matches: savedMatches
    });

  } catch (error) {
    console.error("Error fetching saved matches:", error);
    return NextResponse.json(
      { error: "Failed to fetch saved matches" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔍 Saved matches API called');
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      console.log('❌ Unauthorized - no session');
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log('✅ User authenticated:', session.user.id);
    const body = await request.json();
    console.log('📦 Request body:', JSON.stringify(body, null, 2));
    const {
      providerId,
      expertName,
      expertTitle,
      expertDescription,
      expertImageUrl,
      coreCapability,
      subSpecialities,
      industryExpertise,
      yearsOfExperience,
      languages,
      engagementType,
      generalAvailability,
      experience,
      topExperiences,
      matchScore,
      matchReasons
    } = body;

    if (!providerId) {
      console.log('❌ No providerId provided');
      return NextResponse.json({ error: "Provider ID is required" }, { status: 400 });
    }

    console.log('🔍 Checking for existing saved match for client:', session.user.id, 'provider:', providerId);
    // Check if saved match already exists
    const existingSavedMatch = await prisma.savedMatch.findFirst({
      where: {
        clientId: session.user.id,
        providerId: providerId
      }
    });

    console.log('🔍 Existing match found:', !!existingSavedMatch);

    if (existingSavedMatch) {
      console.log('🔄 Updating existing saved match');
      // Update existing saved match
      const updatedSavedMatch = await prisma.savedMatch.update({
        where: { id: existingSavedMatch.id },
        data: {
          expertName: expertName || existingSavedMatch.expertName,
          expertTitle: expertTitle || existingSavedMatch.expertTitle,
          expertDescription: expertDescription || existingSavedMatch.expertDescription,
          expertImageUrl: expertImageUrl || existingSavedMatch.expertImageUrl,
          coreCapability: coreCapability || existingSavedMatch.coreCapability,
          subSpecialities: subSpecialities || existingSavedMatch.subSpecialities,
          industryExpertise: industryExpertise || existingSavedMatch.industryExpertise,
          yearsOfExperience: yearsOfExperience || existingSavedMatch.yearsOfExperience,
          languages: languages || existingSavedMatch.languages,
          engagementType: engagementType || existingSavedMatch.engagementType,
          generalAvailability: generalAvailability || existingSavedMatch.generalAvailability,
          experience: experience || existingSavedMatch.experience,
          topExperiences: topExperiences || existingSavedMatch.topExperiences,
          matchScore: matchScore || existingSavedMatch.matchScore,
          matchReasons: matchReasons || existingSavedMatch.matchReasons,
          lastViewedAt: new Date(),
          viewCount: (existingSavedMatch.viewCount || 0) + 1,
          updatedAt: new Date()
        }
      });

      console.log('✅ Updated existing match:', updatedSavedMatch.id);
      return NextResponse.json({
        success: true,
        match: updatedSavedMatch,
        message: "Saved match details updated successfully"
      });
    } else {
      console.log('🆕 Creating new saved match');
      // Create new saved match
      const newSavedMatch = await prisma.savedMatch.create({
        data: {
          clientId: session.user.id,
          providerId: providerId,
          expertName: expertName || 'Expert',
          expertTitle: expertTitle || 'Professional',
          expertDescription: expertDescription || 'Experienced professional',
          expertImageUrl: expertImageUrl,
          coreCapability: coreCapability,
          subSpecialities: subSpecialities || [],
          industryExpertise: industryExpertise || [],
          yearsOfExperience: yearsOfExperience,
          languages: languages || [],
          engagementType: engagementType,
          generalAvailability: generalAvailability,
          experience: experience,
          topExperiences: topExperiences,
          matchScore: matchScore,
          matchReasons: matchReasons || [],
          lastViewedAt: new Date(),
          viewCount: 1
        }
      });

      console.log('✅ Created new match:', newSavedMatch.id);
      return NextResponse.json({
        success: true,
        match: newSavedMatch,
        message: "Match details saved successfully"
      });
    }

  } catch (error) {
    console.error("Error saving match details:", error);
    return NextResponse.json(
      { error: "Failed to save match details" },
      { status: 500 }
    );
  }
}
