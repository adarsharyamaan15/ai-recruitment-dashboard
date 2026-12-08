/**
 * Interview Answer Evaluation
 * 
 * Evaluates candidate answers with GPT-smart prompts.
 * Extracts claims, detects uncertainty, and suggests follow-ups.
 */

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  type ProfileData,
  createCVSummary,
  buildEvaluationPrompt,
  parseEvaluationResponse,
  extractClaimsHeuristic,
  calculateUncertaintyScore,
  detectCheatingIndicators,
} from "@/lib/interview";

interface AnswerRequest {
  profileData: ProfileData;
  question: string;
  answer: string;
  questionNumber: number;
  previousQuestions?: string[];
  previousAnswers?: string[];
  currentDifficulty?: string;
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

    const body: AnswerRequest = await request.json();
    const {
      profileData,
      question,
      answer,
      questionNumber,
      previousQuestions = [],
      previousAnswers = [],
      currentDifficulty = "medium",
    } = body;

    if (!question || !answer || !profileData) {
      return NextResponse.json(
        { error: "Question, answer, and profile data are required" },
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

    // Create CV summary
    const cvSummary = createCVSummary(profileData);

    // Build previous context
    const previousContext = previousQuestions.map((q, i) =>
      `Q${i + 1}: ${q}\nA${i + 1}: ${previousAnswers[i] || "No answer provided"}`
    ).join("\n\n");

    // Build evaluation prompt using new prompts module
    const evaluationPrompt = buildEvaluationPrompt(
      question,
      answer,
      profileData,
      cvSummary,
      previousContext
    );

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
            content: "You are an expert interviewer evaluating answers for credibility. Always respond with valid JSON only.",
          },
          {
            role: "user",
            content: evaluationPrompt,
          },
        ],
        temperature: 0.3,
        max_tokens: 400,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("OpenAI API error:", errorData);
      return NextResponse.json(
        { error: "Failed to evaluate answer" },
        { status: 500 }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content?.trim();

    if (!content) {
      return NextResponse.json(
        { error: "No evaluation generated" },
        { status: 500 }
      );
    }

    // Parse using new prompts module
    let evaluation = parseEvaluationResponse(content);

    // Fallback if parsing fails
    if (!evaluation) {
      console.error("Failed to parse evaluation, using fallback");
      
      // Use heuristic analysis as fallback
      const uncertaintyScore = calculateUncertaintyScore(answer);
      const heuristicClaims = extractClaimsHeuristic(answer, questionNumber);
      
      evaluation = {
        score: Math.round(50 + (1 - uncertaintyScore) * 30 + heuristicClaims.length * 5),
        explanation: "Answer evaluated with heuristic analysis",
        nextDifficulty: currentDifficulty as 'easy' | 'medium' | 'hard',
        strengths: heuristicClaims.length > 0 
          ? [`Mentioned ${heuristicClaims.length} specific claim(s)`]
          : [],
        gaps: uncertaintyScore > 0.5 
          ? ["Answer could be more specific"]
          : [],
        followUps: ["Can you provide more details?"],
        experienceSignals: `Uncertainty score: ${(uncertaintyScore * 100).toFixed(0)}%`,
      };
    }

    // Run cheating detection (both AI-based and heuristic)
    const cheatingIndicators = detectCheatingIndicators(answer, question, previousAnswers);
    
    // If AI didn't provide cheating risk, use heuristic detection
    if (!evaluation.cheatingRisk) {
      evaluation.cheatingRisk = {
        aiGeneratedRisk: cheatingIndicators.aiGeneratedRisk,
        readingRisk: cheatingIndicators.readingRisk,
        genericAnswerRisk: cheatingIndicators.genericAnswerRisk,
        overallRisk: cheatingIndicators.overallRisk,
        indicators: cheatingIndicators.indicators,
        confidence: cheatingIndicators.confidence,
      };
    } else {
      // Merge AI detection with heuristic (weight AI more but use heuristic as backup)
      evaluation.cheatingRisk = {
        aiGeneratedRisk: (evaluation.cheatingRisk.aiGeneratedRisk * 0.7 + cheatingIndicators.aiGeneratedRisk * 0.3),
        readingRisk: (evaluation.cheatingRisk.readingRisk * 0.7 + cheatingIndicators.readingRisk * 0.3),
        genericAnswerRisk: (evaluation.cheatingRisk.genericAnswerRisk * 0.7 + cheatingIndicators.genericAnswerRisk * 0.3),
        overallRisk: (evaluation.cheatingRisk.overallRisk * 0.7 + cheatingIndicators.overallRisk * 0.3),
        indicators: [...(evaluation.cheatingRisk.indicators || []), ...cheatingIndicators.indicators].slice(0, 5),
        confidence: Math.max(evaluation.cheatingRisk.confidence, cheatingIndicators.confidence),
      };
    }

    // Adjust score based on cheating risk (penalize high risk)
    if (evaluation.cheatingRisk.overallRisk > 0.7) {
      evaluation.score = Math.max(0, evaluation.score - 30);
      evaluation.gaps.push("Answer shows signs of being AI-generated or read from a source");
    } else if (evaluation.cheatingRisk.overallRisk > 0.5) {
      evaluation.score = Math.max(0, evaluation.score - 15);
      evaluation.gaps.push("Answer may not reflect genuine personal experience");
    }

    // Ensure score is within bounds
    evaluation.score = Math.max(0, Math.min(100, evaluation.score));

    return NextResponse.json({
      score: evaluation.score,
      explanation: evaluation.explanation,
      nextDifficulty: evaluation.nextDifficulty,
      strengths: evaluation.strengths,
      gaps: evaluation.gaps,
      followUps: evaluation.followUps,
      experienceSignals: evaluation.experienceSignals,
      cvAlignmentNotes: evaluation.cvAlignmentNotes,
      cheatingRisk: evaluation.cheatingRisk,
      questionNumber,
    });

  } catch (error) {
    console.error("Error evaluating answer:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
