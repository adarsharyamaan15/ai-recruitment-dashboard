/**
 * Interview Module
 * 
 * Exports all interview-related utilities for the AI interview bot.
 */

// State management
export {
  type InterviewPhase,
  type InterviewMode,
  type EndReason,
  type KeyClaim,
  type Contradiction,
  type InterviewTurn,
  type InterviewState,
  type StatePatch,
  createInitialState,
  applyStatePatch,
  addTurn,
  shouldEndDueToStrikes,
  getNextPhase,
  generateClaimId,
  generateContradictionId,
  serializeState,
  deserializeState,
  getConversationHistory,
  getUnaddressedContradictions,
  getVerifiedClaimsCount,
} from './state';

// Guardrails
export {
  type TurnLabel,
  type ClassificationResult,
  type GuardrailResponse,
  classifyUserTurnHeuristic,
  generateGuardrailResponse,
  buildClassificationPrompt,
  parseClassificationResponse,
  getStrikeWarningLevel,
} from './guardrails';

// Claim extraction
export {
  type ExtractionResult,
  type ClaimCategory,
  buildExtractionPrompt,
  parseExtractionResponse,
  extractClaimsHeuristic,
  calculateUncertaintyScore,
  findCVContradictions,
  generateFollowUpSuggestions,
  mergeExtractionIntoState,
} from './extract';

// Prompts
export {
  type ResponseIntent,
  type InterviewerResponse,
  type ProfileData,
  type EvaluationResponse,
  getInterviewerSystemPrompt,
  buildQuestionPrompt,
  buildEvaluationPrompt,
  buildGreetingPrompt,
  buildClosingPrompt,
  buildContradictionProbePrompt,
  buildSilenceHandlerPrompt,
  parseInterviewerResponse,
  parseEvaluationResponse,
} from './prompts';

// CV Summary
export {
  type CVKeyFacts,
  createCVSummary,
  cleanCVText,
  extractKeyFacts,
  findRelevantCVSnippet,
  generateCVGroundedQuestions,
  calculateExperienceTimeline,
  buildCVSummarizationPrompt,
} from './cvSummary';

// Cheating Detection
export {
  type CheatingIndicators,
  detectCheatingIndicators,
  buildCheatingDetectionPrompt,
} from './cheatingDetection';
