import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { 
  getEnhancedFilteredProviders, 
  scoreProviders, 
  getTopCandidates, 
  createOptimizedPrompt, 
  processAIResponse,
  type MatchmakingFilters 
} from "@/lib/matchmaking";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if ((session.user as any).role !== "CONSUMER") {
      return NextResponse.json(
        { error: "Forbidden - User is not a consumer" },
        { status: 403 }
      );
    }

    // Check if user has any existing requirements
    const profile = await prisma.consumerProfile.findUnique({
      where: {
        userId: session.user.id,
      },
      include: {
        requirements: true,
      },
    });

    if (!profile || !profile.requirements) {
      return NextResponse.json({
        matches: [],
        message: "No requirements found. Please complete your profile first.",
      });
    }

    // Check if user has any existing AI matches (to determine if this is truly first time)
    const existingMatches = await prisma.matchmakingRequest.findMany({
      where: {
        userId: session.user.id,
      },
    });

    console.log(`🔍 First-time check for user ${session.user.id}:`);
    console.log(`- Existing matchmaking requests: ${existingMatches.length}`);
    console.log(`- Is first-time user: ${existingMatches.length === 0}`);

    // Get client requirements if available
    const clientRequirements = await prisma.clientRequirements.findUnique({
      where: { userId: session.user.id },
    });

    // Create default matchmaking data from user's requirements
    const matchmakingData = {
      requirements: profile.requirements.lookingFor || "Looking for expert consultation",
      projectDetails: profile.requirements.projectDetails || "Project details to be discussed",
      timeline: profile.requirements.timeline || "Flexible",
      budgetRange: profile.requirements.budgetRange || "To be discussed",
      domains: profile.requirements.preferredSectors || ["Technology", "Strategy"],
      subdomains: {},
      subdomainLevels: {},
      expertiseLevel: profile.requirements.expertiseLevel || "MID",
      startDate: profile.requirements.startDate?.toISOString(),
      // Include intake form data if available
              duration: clientRequirements?.duration || null,
        engagementModel: clientRequirements?.engagementModel || null,
        companyName: clientRequirements?.companyName || null,
        companyWebsite: clientRequirements?.companyWebsite || null,
        companyRole: clientRequirements?.companyRole || null,
      talentTypes: clientRequirements?.talentTypes || [],
      skills: clientRequirements?.skills || [],
      industry: clientRequirements?.industry || null,
      projectType: clientRequirements?.projectType || null,
      engagementStyle: clientRequirements?.engagementStyle || null,
    };

    // STAGE 1: Database-level filtering to reduce the candidate pool
    const filters: MatchmakingFilters = {
      domains: matchmakingData.domains,
      subdomains: matchmakingData.subdomains,
      expertiseLevel: matchmakingData.expertiseLevel as "JUNIOR" | "MID" | "SENIOR",
      budgetRange: matchmakingData.budgetRange,
      timeline: matchmakingData.timeline,
    };

    const filteredProviders = await getEnhancedFilteredProviders(filters, 50);

    if (filteredProviders.length === 0) {
      return NextResponse.json({
        matches: [],
        message: "No providers found matching your criteria",
      });
    }

    // STAGE 2: Score and rank candidates
    const scoredProviders = scoreProviders(filteredProviders, filters);
    const topCandidates = getTopCandidates(scoredProviders, 15);

    // STAGE 3: Send only top candidates to AI for detailed analysis
    const aiMatches = await performAIAnalysis(topCandidates, matchmakingData);

    // Save the matchmaking request for analytics
    await prisma.matchmakingRequest.create({
      data: {
        userId: session.user.id,
        requirements: matchmakingData.requirements,
        projectDetails: matchmakingData.projectDetails,
        domains: matchmakingData.domains,
        subdomains: matchmakingData.subdomains,
        subdomainLevels: matchmakingData.subdomainLevels || {},
        expertiseLevel: matchmakingData.expertiseLevel as "JUNIOR" | "MID" | "SENIOR",
        timeline: matchmakingData.timeline,
        budgetRange: matchmakingData.budgetRange,
        startDate: matchmakingData.startDate ? new Date(matchmakingData.startDate) : null,
        matchedProviders: aiMatches.map(match => match.providerId),
      },
    });

    const response = {
      matches: aiMatches,
      totalProviders: filteredProviders.length,
      candidatesAnalyzed: topCandidates.length,
      isFirstTime: existingMatches.length === 0,
    };

    console.log(`📤 API Response:`, response);
    return NextResponse.json(response);

  } catch (error) {
    console.error("Error in first-time AI matchmaking:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// STAGE 3: AI analysis of top candidates
async function performAIAnalysis(candidates: any[], clientData: any) {
  // Create optimized prompt for ChatGPT (now with much smaller dataset)
  const prompt = createOptimizedPrompt(clientData, candidates);

  // Call ChatGPT API
  const aiResponse = await callChatGPT(prompt);

  // Process AI response and get top 3 matches
  return processAIResponse(aiResponse, candidates);
}

async function callChatGPT(prompt: string): Promise<string> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key is not configured. Please add OPENAI_API_KEY to your environment variables.');
    }

    // Try GPT-4o first, fall back to GPT-3.5-turbo
    const models = ['gpt-4o', 'gpt-3.5-turbo'];
    
    for (const model of models) {
      try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: model,
            messages: [
              {
                role: 'system',
                content: 'You are an expert talent matching AI. Always respond with valid JSON only.'
              },
              {
                role: 'user',
                content: prompt
              }
            ],
            temperature: 0.3,
            max_tokens: 2000,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          console.log(`✅ Successfully used ${model} for AI matching`);
          return data.choices[0].message.content;
        } else {
          const errorData = await response.json().catch(() => ({}));
          console.log(`⚠️ ${model} failed: ${errorData.error?.message || 'Unknown error'}`);
          if (model === models[models.length - 1]) {
            // This was the last model, throw the error
            throw new Error(`OpenAI API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
          }
          // Continue to next model
          continue;
        }
      } catch (error) {
        console.log(`⚠️ ${model} failed: ${error}`);
        if (model === models[models.length - 1]) {
          throw error;
        }
        // Continue to next model
        continue;
      }
    }
    
    // This should never be reached, but TypeScript requires it
    throw new Error('All AI models failed');
  } catch (error) {
    console.error('ChatGPT API error:', error);
    throw new Error('Failed to get AI recommendations');
  }
} 