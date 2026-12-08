import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    console.log('🔍 Save signup matches API called');
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      console.log('❌ Unauthorized - no session');
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log('✅ User authenticated:', session.user.id);
    const body = await request.json();
    console.log('📦 Request body:', JSON.stringify(body, null, 2));
    
    const { matches, projectData } = body;

    if (!matches || !Array.isArray(matches)) {
      console.log('❌ No matches provided');
      return NextResponse.json({ error: "Matches array is required" }, { status: 400 });
    }

    // projectData is optional - matches can be saved without a project
    if (projectData) {
      console.log('📋 Project data provided:', projectData.project?.title || 'No title');
    } else {
      console.log('📋 No project data provided - saving matches only');
    }

    if (matches.length === 0) {
      console.log('⚠️ Empty matches array provided');
      return NextResponse.json({ 
        success: true, 
        message: "No matches to save", 
        savedCount: 0,
        matches: []
      });
    }

    console.log('💾 Saving', matches.length, 'matches for user:', session.user.id);

    const savedMatches = [];

    for (const match of matches) {
      try {
        console.log('💾 Processing match:', match.name || match.expertName);
        
        // Validate that we have a provider ID
        const providerId = match.id || match.providerId;
        if (!providerId) {
          console.log('⚠️ Skipping match without provider ID:', match.name || match.expertName);
          continue;
        }
        
        // Check if match already exists
        const existingMatch = await prisma.savedMatch.findFirst({
          where: {
            clientId: session.user.id,
            providerId: providerId
          }
        });

        if (existingMatch) {
          console.log('🔄 Match already exists, updating:', existingMatch.id);
          const updatedMatch = await prisma.savedMatch.update({
            where: { id: existingMatch.id },
            data: {
              expertName: match.name || match.expertName || existingMatch.expertName,
              expertTitle: match.title || match.expertTitle || existingMatch.expertTitle,
              expertDescription: match.description || match.expertDescription || existingMatch.expertDescription,
              expertImageUrl: match.imageUrl || match.expertImageUrl || existingMatch.expertImageUrl,
              coreCapability: match.coreCapability || existingMatch.coreCapability,
              subSpecialities: match.subSpecialities || existingMatch.subSpecialities || [],
              industryExpertise: match.industryExpertise || existingMatch.industryExpertise || [],
              yearsOfExperience: match.yearsOfExperience || existingMatch.yearsOfExperience,
              languages: match.languages || existingMatch.languages || [],
              engagementType: match.engagementType || existingMatch.engagementType,
              generalAvailability: match.generalAvailability || existingMatch.generalAvailability,
              experience: match.experience || existingMatch.experience,
              topExperiences: match.topExperiences || existingMatch.topExperiences || [],
              matchScore: match.match || match.matchScore || existingMatch.matchScore,
              matchReasons: match.achievements || match.matchReasons || existingMatch.matchReasons || [],
              lastViewedAt: new Date(),
              viewCount: (existingMatch.viewCount || 0) + 1,
              updatedAt: new Date()
            }
          });
          savedMatches.push(updatedMatch);
          console.log('✅ Updated existing match:', updatedMatch.id);
        } else {
          console.log('🆕 Creating new match');
          const newMatch = await prisma.savedMatch.create({
            data: {
              clientId: session.user.id,
              providerId: providerId,
              expertName: match.name || match.expertName || 'Expert',
              expertTitle: match.title || match.expertTitle || 'Professional',
              expertDescription: match.description || match.expertDescription || 'Experienced professional',
              expertImageUrl: match.imageUrl || match.expertImageUrl,
              coreCapability: match.coreCapability,
              subSpecialities: match.subSpecialities || [],
              industryExpertise: match.industryExpertise || [],
              yearsOfExperience: match.yearsOfExperience,
              languages: match.languages || [],
              engagementType: match.engagementType,
              generalAvailability: match.generalAvailability,
              experience: match.experience,
              topExperiences: match.topExperiences || [],
              matchScore: match.match || match.matchScore,
              matchReasons: match.achievements || match.matchReasons || [],
              lastViewedAt: new Date(),
              viewCount: 1
            }
          });
          savedMatches.push(newMatch);
          console.log('✅ Created new match:', newMatch.id);
        }
      } catch (error) {
        console.error('❌ Error saving individual match:', error);
        // Continue with other matches even if one fails
      }
    }

    console.log('✅ Successfully saved', savedMatches.length, 'matches');

    return NextResponse.json({
      success: true,
      message: "Signup matches saved successfully",
      savedCount: savedMatches.length,
      matches: savedMatches
    });

  } catch (error) {
    console.error("❌ Error saving signup matches:", error);
    return NextResponse.json(
      { error: "Failed to save signup matches" },
      { status: 500 }
    );
  }
}
