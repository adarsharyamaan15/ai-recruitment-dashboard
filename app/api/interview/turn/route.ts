/**
 * Interview Turn Endpoint
 * 
 * Handles a single interview turn with:
 * - Guardrail classification
 * - Off-topic strike management
 * - Claim extraction
 * - Answer evaluation
 * - Next question generation
 */

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  type InterviewState,
  type InterviewPhase,
  type ProfileData,
  createInitialState,
  addTurn,
  applyStatePatch,
  shouldEndDueToStrikes,
  getNextPhase,
  classifyUserTurnHeuristic,
  generateGuardrailResponse,
  buildClassificationPrompt,
  parseClassificationResponse,
  buildExtractionPrompt,
  parseExtractionResponse,
  extractClaimsHeuristic,
  calculateUncertaintyScore,
  mergeExtractionIntoState,
  buildEvaluationPrompt,
  parseEvaluationResponse,
  createCVSummary,
} from "@/lib/interview";

// In-memory session store (for demo - in production use Redis/DB)
const sessionStore = new Map<string, InterviewState>();
const sessionLocks = new Map<string, boolean>();

interface TurnRequest {
  sessionId?: string;
  answer: string;
  profileData: ProfileData;
  currentQuestion: string;
  questionNumber: number;
  previousQuestions?: string[];
  previousAnswers?: string[];
  currentDifficulty?: string;
  cvSummary?: string;
}

interface TurnResponse {
  success: boolean;
  // Guardrail result
  guardrailTriggered: boolean;
  guardrailMessage?: string;
  strikeCount?: number;
  interviewEnded?: boolean;
  endReason?: string;
  // Evaluation result
  score?: number;
  explanation?: string;
  strengths?: string[];
  gaps?: string[];
  followUps?: string[];
  experienceSignals?: string;
  nextDifficulty?: string;
  // Extracted claims
  claimsExtracted?: number;
  contradictionsFound?: number;
  uncertaintyScore?: number;
  // State info
  currentPhase?: InterviewPhase;
  sessionId?: string;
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

    const body: TurnRequest = await request.json();
    const {
      sessionId,
      answer,
      profileData,
      currentQuestion,
      questionNumber,
      previousQuestions = [],
      previousAnswers = [],
      currentDifficulty = "medium",
      cvSummary: providedCvSummary,
    } = body;

    if (!answer || !profileData || !currentQuestion) {
      return NextResponse.json(
        { error: "Answer, profileData, and currentQuestion are required" },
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

    // Get or create session state
    const effectiveSessionId = sessionId || `session-${session.user.id}-${Date.now()}`;
    let state = sessionStore.get(effectiveSessionId);
    
    if (!state) {
      const cvSummary = providedCvSummary || createCVSummary(profileData);
      state = createInitialState(effectiveSessionId, session.user.id, cvSummary);
      sessionStore.set(effectiveSessionId, state);
    }

    // Check session lock to prevent concurrent processing
    if (sessionLocks.get(effectiveSessionId)) {
      return NextResponse.json(
        { error: "AI is currently processing. Please wait.", isProcessing: true },
        { status: 429 }
      );
    }

    // Acquire lock
    sessionLocks.set(effectiveSessionId, true);

    try {
      const response: TurnResponse = {
        success: true,
        guardrailTriggered: false,
        sessionId: effectiveSessionId,
      };

      // Get current phase
      const phase = getNextPhase(state);
      state = applyStatePatch(state, { phase });
      response.currentPhase = phase;

      // Step 1: Run guardrail classifier (heuristic first)
      let classification = classifyUserTurnHeuristic(answer, currentQuestion, phase);

      // If heuristic is unsure, use AI model for confirmation
      if (classification.requiresModelCheck && classification.confidence < 0.8) {
        const classificationPrompt = buildClassificationPrompt(answer, currentQuestion, phase);
        
        const classificationResponse = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${openaiApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              { role: "system", content: "You are a guardrail classifier. Respond with JSON only." },
              { role: "user", content: classificationPrompt },
            ],
            temperature: 0.1,
            max_tokens: 150,
          }),
        });

        if (classificationResponse.ok) {
          const classificationData = await classificationResponse.json();
          const content = classificationData.choices?.[0]?.message?.content?.trim();
          if (content) {
            const aiClassification = parseClassificationResponse(content);
            if (aiClassification && aiClassification.confidence > classification.confidence) {
              classification = aiClassification;
            }
          }
        }
      }

      // Step 2: Handle off-topic or problematic responses
      if (classification.label !== 'ON_TOPIC' && classification.label !== 'CLARIFICATION') {
        const guardrailResponse = generateGuardrailResponse(
          classification,
          state.offTopicStrikes,
          currentQuestion
        );

        response.guardrailTriggered = true;
        response.guardrailMessage = guardrailResponse.message;
        
        if (guardrailResponse.strikeIncrement) {
          state = applyStatePatch(state, { incrementStrikes: true });
        }
        
        response.strikeCount = state.offTopicStrikes;

        // Add AI response to transcript
        state = addTurn(state, 'candidate', answer, { isOffTopic: true });
        state = addTurn(state, 'interviewer', guardrailResponse.message);

        // Check if interview should end
        if (guardrailResponse.action === 'END_INTERVIEW' || shouldEndDueToStrikes(state)) {
          state = {
            ...state,
            isActive: false,
            endReason: 'OFFTOPIC',
            endedAt: Date.now(),
          };
          response.interviewEnded = true;
          response.endReason = 'OFFTOPIC';
        }

        sessionStore.set(effectiveSessionId, state);
        return NextResponse.json(response);
      }

      // Step 3: Add candidate turn to transcript
      state = addTurn(state, 'candidate', answer, { phase });

      // Step 4: Extract claims from the answer (parallel with evaluation)
      const cvSummary = state.cvSummary || createCVSummary(profileData);
      const extractionPrompt = buildExtractionPrompt(
        answer,
        currentQuestion,
        cvSummary,
        state.keyClaims
      );

      // Step 5: Evaluate the answer
      const previousContext = previousQuestions.map((q, i) => 
        `Q${i + 1}: ${q}\nA${i + 1}: ${previousAnswers[i] || "No answer"}`
      ).join('\n\n');

      const evaluationPrompt = buildEvaluationPrompt(
        currentQuestion,
        answer,
        profileData,
        cvSummary,
        previousContext
      );

      // Run extraction and evaluation in parallel
      const [extractionResult, evaluationResult] = await Promise.all([
        // Extraction call
        fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${openaiApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              { role: "system", content: "You are a claim extractor. Respond with JSON only." },
              { role: "user", content: extractionPrompt },
            ],
            temperature: 0.2,
            max_tokens: 400,
          }),
        }),
        // Evaluation call
        fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${openaiApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              { role: "system", content: "You are an expert interviewer evaluating answers. Respond with JSON only." },
              { role: "user", content: evaluationPrompt },
            ],
            temperature: 0.3,
            max_tokens: 400,
          }),
        }),
      ]);

      // Process extraction result
      if (extractionResult.ok) {
        const extractionData = await extractionResult.json();
        const content = extractionData.choices?.[0]?.message?.content?.trim();
        if (content) {
          const extraction = parseExtractionResponse(content, state.turns.length);
          if (extraction) {
            state = mergeExtractionIntoState(state, extraction);
            response.claimsExtracted = extraction.claims.length;
            response.contradictionsFound = extraction.possibleContradictions.length;
            response.uncertaintyScore = extraction.uncertaintyScore;
          }
        }
      } else {
        // Fallback to heuristic extraction
        const heuristicClaims = extractClaimsHeuristic(answer, state.turns.length);
        if (heuristicClaims.length > 0) {
          state = {
            ...state,
            keyClaims: [...state.keyClaims, ...heuristicClaims],
          };
          response.claimsExtracted = heuristicClaims.length;
        }
        response.uncertaintyScore = calculateUncertaintyScore(answer);
      }

      // Process evaluation result
      if (evaluationResult.ok) {
        const evaluationData = await evaluationResult.json();
        const content = evaluationData.choices?.[0]?.message?.content?.trim();
        if (content) {
          const evaluation = parseEvaluationResponse(content);
          if (evaluation) {
            response.score = evaluation.score;
            response.explanation = evaluation.explanation;
            response.strengths = evaluation.strengths;
            response.gaps = evaluation.gaps;
            response.followUps = evaluation.followUps;
            response.experienceSignals = evaluation.experienceSignals;
            response.nextDifficulty = evaluation.nextDifficulty;

            // Update state with score and difficulty
            const currentFollowUpQueue = state.followUpQueue;
            state = applyStatePatch(state, {
              addScore: evaluation.score,
              difficulty: evaluation.nextDifficulty,
              followUpQueue: [
                ...currentFollowUpQueue,
                ...evaluation.followUps.filter(f => !currentFollowUpQueue.includes(f))
              ].slice(0, 5),
            });
          }
        }
      }

      // Fallback evaluation if AI failed
      if (response.score === undefined) {
        response.score = 50;
        response.explanation = "Answer evaluated";
        response.nextDifficulty = "medium";
        response.strengths = [];
        response.gaps = [];
        response.followUps = [];
        
        state = applyStatePatch(state, { addScore: 50 });
      }

      // Update state
      state = {
        ...state,
        currentQuestionNumber: questionNumber,
        lastQuestion: currentQuestion,
        askedQuestions: [...state.askedQuestions, currentQuestion],
      };

      sessionStore.set(effectiveSessionId, state);
      return NextResponse.json(response);

    } finally {
      // Release lock
      sessionLocks.delete(effectiveSessionId);
    }

  } catch (error) {
    console.error("Error processing interview turn:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint to retrieve session state
 */
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("sessionId");

    if (!sessionId) {
      return NextResponse.json(
        { error: "Session ID required" },
        { status: 400 }
      );
    }

    const state = sessionStore.get(sessionId);
    
    if (!state) {
      return NextResponse.json(
        { error: "Session not found" },
        { status: 404 }
      );
    }

    // Return sanitized state (don't expose everything)
    return NextResponse.json({
      sessionId: state.sessionId,
      currentPhase: state.currentPhase,
      currentQuestionNumber: state.currentQuestionNumber,
      offTopicStrikes: state.offTopicStrikes,
      maxStrikes: state.maxStrikes,
      isActive: state.isActive,
      endReason: state.endReason,
      scores: state.scores,
      claimsCount: state.keyClaims.length,
      contradictionsCount: state.contradictions.length,
    });

  } catch (error) {
    console.error("Error getting session state:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

