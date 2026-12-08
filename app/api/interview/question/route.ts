/**
 * Interview Question Generation
 * 
 * Generates intelligent interview questions using GPT-smart prompts.
 * Supports CV grounding, follow-ups, and phase-aware questioning.
 */

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  type ProfileData,
  type InterviewPhase,
  createCVSummary,
  extractKeyFacts,
  generateCVGroundedQuestions,
  getInterviewerSystemPrompt,
} from "@/lib/interview";

interface QuestionRequest {
  profileData: ProfileData;
  questionNumber: number;
  previousQuestions?: string[];
  previousAnswers?: string[];
  difficultyLevel?: string;
  rephrase?: boolean;
  rephraseReason?: string;
  followUpHint?: string;
  lastEvaluation?: {
    score?: number;
    followUps?: string[];
    experienceSignals?: string;
  };
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body: QuestionRequest = await request.json();
    const {
      profileData,
      questionNumber,
      previousQuestions = [],
      previousAnswers = [],
      difficultyLevel = "medium",
      rephrase = false,
      rephraseReason = "",
      followUpHint = "",
      lastEvaluation,
    } = body;

    if (!profileData) {
      console.error("Missing profileData in question request:", {
        questionNumber,
        hasPreviousQuestions: !!previousQuestions,
        hasPreviousAnswers: !!previousAnswers,
      });
      return NextResponse.json(
        { error: "Profile data is required" },
        { status: 400 }
      );
    }

    const openaiApiKey = process.env.OPENAI_API_KEY;
    if (!openaiApiKey) {
      return NextResponse.json(
        { error: "OpenAI API key not configured" },
        { status: 503 }
      );
    }

    // Create CV summary for grounding
    const cvSummary = createCVSummary(profileData);
    
    // Extract key facts for targeted questions
    const keyFacts = extractKeyFacts(profileData.cvText || "");
    
    // Generate CV-grounded question suggestions
    const cvGroundedQuestions = generateCVGroundedQuestions(profileData, keyFacts);

    // Determine current phase
    const getPhase = (qNum: number): InterviewPhase => {
      if (qNum <= 1) return 'INTRO';
      if (qNum === 2) return 'VERIFY';
      if (qNum <= 7) return 'PROJECT_DEEPDIVE';
      if (qNum <= 10) return 'SKILLS';
      if (qNum === 11) return 'SCENARIO';
      return 'CLOSING';
    };
    
    const currentPhase = getPhase(questionNumber);

    // Build conversation history
    let conversationHistory = "";
    if (previousQuestions.length > 0) {
      conversationHistory = "\n\nPREVIOUS CONVERSATION:\n";
      for (let i = 0; i < previousQuestions.length; i++) {
        conversationHistory += `You asked: ${previousQuestions[i]}\n`;
        conversationHistory += `Candidate answered: ${previousAnswers[i] || "No answer provided"}\n\n`;
      }
    }

    // Build difficulty instruction
    const difficultyInstruction = 
      difficultyLevel === "easy" 
        ? "Ask a simpler, more straightforward question that's easier to answer."
        : difficultyLevel === "hard"
        ? "Ask a challenging, probing question that tests deep expertise."
        : "Ask a moderately challenging question appropriate for a credibility check.";

    // Build rephrase instruction
    const rephraseInstruction = rephrase
      ? `IMPORTANT: The candidate asked for clarification (reason: ${rephraseReason || "not specified"}). 
         Rephrase your last question to be simpler and clearer. Don't repeat the exact same question.`
      : "";

    // Build follow-up instruction
    const followUpInstruction = followUpHint
      ? `Consider probing deeper on: "${followUpHint}". 
         This came from the previous answer evaluation as an area worth exploring.`
      : "";

    // Build last evaluation context
    const lastEvalContext = lastEvaluation
      ? `\nLAST ANSWER EVALUATION:
         - Score: ${lastEvaluation.score || "N/A"}/100
         - Experience Signals: ${lastEvaluation.experienceSignals || "Not assessed"}
         - Suggested Follow-ups: ${lastEvaluation.followUps?.join(", ") || "None"}`
      : "";

    // Phase-specific instructions
    const phaseInstructions: Record<InterviewPhase, string> = {
      INTRO: "Start with a warm, welcoming question that eases them into the interview. Maybe ask about their current focus or recent work.",
      VERIFY: "Verify basic profile information. Ask about their core capability or main area of expertise.",
      PROJECT_DEEPDIVE: "Deep dive into a specific project from their CV. Ask about their exact role, challenges, and outcomes. Reference specific items from their CV.",
      SKILLS: "Test their domain expertise. Ask a practical scenario or technical question related to their claimed skills.",
      SCENARIO: "Present a realistic scenario they might face in their field and ask how they would handle it.",
      CLOSING: "Wrap up with a question that allows them to highlight anything they haven't mentioned yet.",
    };

    const formatValue = (
      value:
        | string
        | number
        | string[]
        | Record<string, unknown>
        | Array<Record<string, unknown>>
        | undefined
    ): string => {
      if (value === undefined || value === null || value === "") return "Not provided";
      if (Array.isArray(value)) {
        if (value.length === 0) return "Not provided";
        if (value.every((item) => typeof item === "string")) {
          return (value as string[]).join(", ");
        }
        return JSON.stringify(value);
      }
      if (typeof value === "object") {
        return JSON.stringify(value);
      }
      return String(value);
    };

    const prompt = `${getInterviewerSystemPrompt()}

---

CANDIDATE PROFILE:
- Name: ${profileData.name}
- Core Capability: ${profileData.coreCapability || "Not specified"}
- Years of Experience: ${profileData.yearsOfExperience || "Not specified"}
- Expertise: ${profileData.expertise || "Not specified"}
- Positioning Statement: ${profileData.positioningStatement || "Not specified"}
- Main Domain: ${profileData.mainDomain || "Not specified"}

VETTING FORM DETAILS:
- Subdomains: ${formatValue(profileData.subdomains)}
- Subdomain Levels: ${formatValue(profileData.subdomainLevels)}
- Subspecialties: ${formatValue(profileData.subSpecialities)}
- Industry Expertise: ${formatValue(profileData.industryExpertise)}
- Skills: ${formatValue(profileData.skills)}
- Certifications: ${formatValue(profileData.certifications)}
- Languages: ${formatValue(profileData.languages)}
- Advisory Types: ${formatValue(profileData.advisoryTypes)}
- Engagement Type: ${profileData.engagementType || "Not specified"}
- Engagement Models: ${formatValue(profileData.engagementModels)}
- Time Commitment: ${profileData.timeCommitment || "Not specified"}
- Travel Willingness: ${profileData.travelWillingness || "Not specified"}
- Availability: ${profileData.generalAvailability || "Not specified"}
- Rate Range: ${formatValue(profileData.rateRange)}
- Tone Preference: ${profileData.tonePreference || "Not specified"}
- Industry Background: ${formatValue(profileData.industry)}
- Project Details: ${formatValue(profileData.projectDetails)}
- Education: ${formatValue(profileData.education)}
- Location: ${profileData.location || "Not specified"}

CV SUMMARY:
${cvSummary}

KEY FACTS FROM CV:
- Companies: ${keyFacts.companies.join(", ") || "Not found"}
- Roles: ${keyFacts.roles.join(", ") || "Not found"}
- Technologies: ${keyFacts.technologies.join(", ") || "Not found"}
- Achievements: ${keyFacts.achievements.join(", ") || "Not found"}

CV-GROUNDED QUESTION IDEAS:
${cvGroundedQuestions.slice(0, 3).map(q => `• ${q}`).join("\n")}

---

INTERVIEW STATE:
- Question Number: ${questionNumber} of 12
- Current Phase: ${currentPhase}
- Difficulty: ${difficultyLevel}
${conversationHistory}
${lastEvalContext}

---

YOUR TASK:
Generate question ${questionNumber} for this interview.

PHASE INSTRUCTION (${currentPhase}):
${phaseInstructions[currentPhase]}

${difficultyInstruction}
${rephraseInstruction}
${followUpInstruction}

RULES:
1. Ask ONE clear question only
2. Sound natural and conversational, not robotic
3. Reference their CV when relevant ("I see you worked at X..." or "Your CV mentions Y...")
4. If this is a follow-up, probe deeper on specific details
5. Keep it under 3 sentences
6. Don't repeat questions from the conversation history

Return ONLY the question text, nothing else. No JSON, no formatting, just the question as you would speak it.`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a professional interviewer. Generate natural, conversational interview questions. Return only the question text.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 200,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("OpenAI API error:", errorData);
      return NextResponse.json(
        { error: "Failed to generate question" },
        { status: 500 }
      );
    }

    const data = await response.json();
    let question = data.choices?.[0]?.message?.content?.trim();

    if (!question) {
      return NextResponse.json(
        { error: "No question generated" },
        { status: 500 }
      );
    }

    // Clean up the question (remove any formatting artifacts)
    question = question
      .replace(/^["']|["']$/g, "") // Remove surrounding quotes
      .replace(/^\d+\.\s*/, "")     // Remove leading numbers
      .replace(/^Q\d*:\s*/i, "")    // Remove Q: prefix
      .trim();

    return NextResponse.json({
      question,
      questionNumber,
      difficultyLevel,
      phase: currentPhase,
      cvGroundedSuggestions: cvGroundedQuestions.slice(0, 3),
    });

  } catch (error) {
    console.error("Error generating question:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
