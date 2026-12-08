/**
 * Interview Complete Endpoint
 * 
 * Saves completed interview results with enhanced tracking data.
 */

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { Prisma } from "@prisma/client";
import type { EndReason, KeyClaim, Contradiction, InterviewTurn } from "@/lib/interview";

interface CompleteRequest {
  questions: string[];
  answers: string[];
  scores: number[];
  overallScore: number;
  difficultyLevel?: string;
  cvAccuracy?: number;
  // Enhanced data
  endReason?: EndReason;
  offTopicStrikes?: number;
  keyClaims?: KeyClaim[];
  contradictions?: Contradiction[];
  evaluations?: Array<{
    explanation?: string;
    strengths?: string[];
    gaps?: string[];
    followUps?: string[];
    experienceSignals?: string;
  }>;
  transcript?: InterviewTurn[];
  phaseHistory?: Array<{ phase: string; timestamp: number }>;
  sessionState?: Record<string, unknown>;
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

    const body: CompleteRequest = await request.json();
    const {
      questions,
      answers,
      scores,
      overallScore,
      difficultyLevel = "medium",
      cvAccuracy,
      // Enhanced data
      endReason = "NORMAL",
      offTopicStrikes = 0,
      keyClaims,
      contradictions,
      evaluations,
      transcript,
      phaseHistory,
      sessionState,
    } = body;

    if (!questions || !answers || !scores || overallScore === undefined) {
      return NextResponse.json(
        { error: "Interview data is incomplete" },
        { status: 400 }
      );
    }

    // Validate arrays have matching lengths
    if (questions.length !== answers.length || questions.length !== scores.length) {
      console.warn("Interview data arrays have mismatched lengths:", {
        questions: questions.length,
        answers: answers.length,
        scores: scores.length,
      });
    }

    // Save interview result to database with enhanced data
    const interviewResult = await prisma.interviewResult.create({
      data: {
        expertId: session.user.id,
        questions: questions,
        answers: answers,
        scores: scores,
        overallScore: Math.max(0, Math.min(100, overallScore)),
        difficultyLevel: difficultyLevel,
        cvAccuracy: cvAccuracy ?? null,
        // Enhanced fields (optional, won't fail if columns don't exist yet)
        endReason: endReason,
        offTopicStrikes: offTopicStrikes,
        keyClaims: keyClaims ? (keyClaims as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
        contradictions: contradictions ? (contradictions as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
        evaluations: evaluations ? (evaluations as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
        transcript: transcript ? (transcript as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
        phaseHistory: phaseHistory ? (phaseHistory as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
        sessionState: sessionState ? (sessionState as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
      },
    });

    // Generate summary for response
    const totalQuestions = questions.length;
    const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    const claimsCount = keyClaims?.length ?? 0;
    const contradictionsCount = contradictions?.filter(c => !c.addressed)?.length ?? 0;

    return NextResponse.json({
      success: true,
      interviewId: interviewResult.id,
      overallScore: interviewResult.overallScore,
      summary: {
        totalQuestions,
        averageScore: Math.round(avgScore),
        endReason,
        offTopicStrikes,
        claimsExtracted: claimsCount,
        contradictionsDetected: contradictionsCount,
        credibilityLevel:
          overallScore >= 80 ? "HIGH" :
          overallScore >= 60 ? "MODERATE" :
          overallScore >= 40 ? "LOW" : "VERY_LOW",
      },
    });

  } catch (error) {
    console.error("Error saving interview result:", error);
    
    // Check if it's a Prisma error about unknown fields (schema not updated)
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    if (errorMessage.includes("Unknown argument")) {
      // Fallback: save without enhanced fields
      try {
        const body = await request.clone().json();
        const interviewResult = await prisma.interviewResult.create({
          data: {
            expertId: (await getServerSession(authOptions))?.user?.id || "",
            questions: body.questions,
            answers: body.answers,
            scores: body.scores,
            overallScore: body.overallScore,
            difficultyLevel: body.difficultyLevel || "medium",
            cvAccuracy: body.cvAccuracy ?? null,
          },
        });

        return NextResponse.json({
          success: true,
          interviewId: interviewResult.id,
          overallScore: interviewResult.overallScore,
          note: "Saved with basic fields only. Run prisma db push to enable enhanced tracking.",
        });
      } catch (fallbackError) {
        console.error("Fallback save also failed:", fallbackError);
      }
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
