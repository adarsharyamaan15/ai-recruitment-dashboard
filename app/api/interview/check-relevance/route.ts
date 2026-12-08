/**
 * Interview Relevance Check (Guardrails)
 * 
 * Checks if a candidate's response is on-topic.
 * Uses hybrid heuristic + AI classification.
 */

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  type InterviewPhase,
  classifyUserTurnHeuristic,
  buildClassificationPrompt,
  parseClassificationResponse,
  generateGuardrailResponse,
  getStrikeWarningLevel,
} from "@/lib/interview";

interface RelevanceRequest {
  question: string;
  answer: string;
  phase?: InterviewPhase;
  currentStrikes?: number;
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

    const body: RelevanceRequest = await request.json();
    const {
      question,
      answer,
      phase = 'PROJECT_DEEPDIVE',
      currentStrikes = 0,
    } = body;

    if (!question || !answer) {
      return NextResponse.json(
        { error: "Question and answer are required" },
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

    // Step 1: Run heuristic classification first (fast, no API call)
    let classification = classifyUserTurnHeuristic(answer, question, phase);

    // Step 2: If heuristic is unsure, use AI model for confirmation
    if (classification.requiresModelCheck || classification.confidence < 0.7) {
      const classificationPrompt = buildClassificationPrompt(answer, question, phase);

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
              content: "You are a guardrail classifier for interview relevance. Respond with JSON only.",
            },
            {
              role: "user",
              content: classificationPrompt,
            },
          ],
          temperature: 0.1,
          max_tokens: 150,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const content = data.choices?.[0]?.message?.content?.trim();

        if (content) {
          const aiClassification = parseClassificationResponse(content);
          // Use AI classification if it's more confident
          if (aiClassification && aiClassification.confidence > classification.confidence) {
            classification = aiClassification;
          }
        }
      }
    }

    // Step 3: Generate appropriate response based on classification
    const guardrailResponse = generateGuardrailResponse(
      classification,
      currentStrikes,
      question
    );

    // Step 4: Get strike warning level for UI
    const newStrikes = currentStrikes + (guardrailResponse.strikeIncrement ? 1 : 0);
    const warningLevel = getStrikeWarningLevel(newStrikes, 3);

    // Determine if relevant (ON_TOPIC or CLARIFICATION are both acceptable)
    const isRelevant = classification.label === 'ON_TOPIC' || classification.label === 'CLARIFICATION';

    return NextResponse.json({
      isRelevant,
      label: classification.label,
      reason: classification.reason,
      confidence: classification.confidence,
      
      // Guardrail action info
      action: guardrailResponse.action,
      guardrailMessage: isRelevant ? null : guardrailResponse.message,
      
      // Strike info
      strikeIncremented: guardrailResponse.strikeIncrement,
      newStrikeCount: newStrikes,
      warningLevel: warningLevel.level,
      warningMessage: warningLevel.message,
      
      // Should interview end?
      shouldEndInterview: guardrailResponse.action === 'END_INTERVIEW',
    });

  } catch (error) {
    console.error("Error checking relevance:", error);
    // Default to relevant on error to not block the interview
    return NextResponse.json({
      isRelevant: true,
      label: 'ON_TOPIC',
      reason: "Error checking relevance - defaulting to relevant",
      confidence: 0.5,
      action: 'CONTINUE',
      guardrailMessage: null,
      strikeIncremented: false,
      newStrikeCount: 0,
      warningLevel: 'none',
      warningMessage: '',
      shouldEndInterview: false,
    });
  }
}
