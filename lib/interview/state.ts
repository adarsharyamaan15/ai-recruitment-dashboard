/**
 * Interview State Management
 * 
 * Manages interview session state including phases, claims tracking,
 * contradiction detection, and off-topic strike management.
 */

// Interview phases for structured flow
export type InterviewPhase = 
  | 'INTRO'           // Welcome and basic verification
  | 'VERIFY'          // Verify profile basics
  | 'PROJECT_DEEPDIVE' // Deep dive into 2-3 projects
  | 'SKILLS'          // Role-specific skill probing
  | 'SCENARIO'        // Scenario-based questions
  | 'CLOSING';        // Wrap up and final assessment

// Communication mode
export type InterviewMode = 'VOICE' | 'TEXT';

// End reasons for interview termination
export type EndReason = 
  | 'NORMAL'          // Completed successfully
  | 'OFFTOPIC'        // Too many off-topic strikes
  | 'ERROR'           // Technical error
  | 'USER_ENDED'      // User ended early
  | 'TIMEOUT';        // Session timeout

// Key claim extracted from candidate answers
export interface KeyClaim {
  id: string;
  turn: number;
  claim: string;
  category: 'role' | 'project' | 'metric' | 'tool' | 'date' | 'responsibility' | 'skill';
  confidence: number; // 0-1
  cvReference?: string; // Related CV content if found
  verified: boolean;
}

// Contradiction detected between claims or CV
export interface Contradiction {
  id: string;
  claimA: string;
  claimB: string;
  sourceA: 'answer' | 'cv' | 'profile';
  sourceB: 'answer' | 'cv' | 'profile';
  severity: 'low' | 'medium' | 'high';
  addressed: boolean;
  turnDetected: number;
}

// Interview turn record
export interface InterviewTurn {
  id: string;
  turnNumber: number;
  speaker: 'interviewer' | 'candidate';
  content: string;
  timestamp: number;
  isFinal: boolean;
  metadata?: {
    questionType?: string;
    phase?: InterviewPhase;
    score?: number;
    claims?: KeyClaim[];
    isOffTopic?: boolean;
  };
}

// Full interview state
export interface InterviewState {
  sessionId: string;
  expertId: string;
  
  // Phase tracking
  currentPhase: InterviewPhase;
  phaseHistory: { phase: InterviewPhase; timestamp: number }[];
  
  // Question management
  askedQuestions: string[];
  lastQuestion: string;
  followUpQueue: string[];
  currentQuestionNumber: number;
  totalQuestions: number;
  
  // Answer tracking
  keyClaims: KeyClaim[];
  contradictions: Contradiction[];
  
  // Guardrails
  offTopicStrikes: number;
  maxStrikes: number;
  
  // Mode
  mode: InterviewMode;
  
  // Timing
  startedAt: number;
  lastActivityAt: number;
  
  // Difficulty adaptation
  currentDifficulty: 'easy' | 'medium' | 'hard';
  
  // Transcript
  turns: InterviewTurn[];
  
  // Status
  isActive: boolean;
  isPaused: boolean;
  isLocked: boolean; // Prevent concurrent processing
  
  // End state
  endReason?: EndReason;
  endedAt?: number;
  
  // Scores
  scores: number[];
  overallScore?: number;
  cvAccuracy?: number;
  
  // CV Summary for grounding
  cvSummary?: string;
  profileSummary?: string;
}

// State update patch
export interface StatePatch {
  phase?: InterviewPhase;
  followUpQueue?: string[];
  addClaim?: KeyClaim;
  addContradiction?: Contradiction;
  incrementStrikes?: boolean;
  mode?: InterviewMode;
  difficulty?: 'easy' | 'medium' | 'hard';
  addScore?: number;
}

/**
 * Create initial interview state
 */
export function createInitialState(
  sessionId: string,
  expertId: string,
  cvSummary?: string,
  profileSummary?: string
): InterviewState {
  const now = Date.now();
  
  return {
    sessionId,
    expertId,
    currentPhase: 'INTRO',
    phaseHistory: [{ phase: 'INTRO', timestamp: now }],
    askedQuestions: [],
    lastQuestion: '',
    followUpQueue: [],
    currentQuestionNumber: 0,
    totalQuestions: 12,
    keyClaims: [],
    contradictions: [],
    offTopicStrikes: 0,
    maxStrikes: 3,
    mode: 'VOICE',
    startedAt: now,
    lastActivityAt: now,
    currentDifficulty: 'medium',
    turns: [],
    isActive: true,
    isPaused: false,
    isLocked: false,
    scores: [],
    cvSummary,
    profileSummary,
  };
}

/**
 * Apply state patch to interview state
 */
export function applyStatePatch(state: InterviewState, patch: StatePatch): InterviewState {
  const newState = { ...state };
  newState.lastActivityAt = Date.now();
  
  if (patch.phase && patch.phase !== state.currentPhase) {
    newState.currentPhase = patch.phase;
    newState.phaseHistory = [
      ...state.phaseHistory,
      { phase: patch.phase, timestamp: Date.now() }
    ];
  }
  
  if (patch.followUpQueue) {
    newState.followUpQueue = patch.followUpQueue;
  }
  
  if (patch.addClaim) {
    newState.keyClaims = [...state.keyClaims, patch.addClaim];
  }
  
  if (patch.addContradiction) {
    newState.contradictions = [...state.contradictions, patch.addContradiction];
  }
  
  if (patch.incrementStrikes) {
    newState.offTopicStrikes = state.offTopicStrikes + 1;
  }
  
  if (patch.mode) {
    newState.mode = patch.mode;
  }
  
  if (patch.difficulty) {
    newState.currentDifficulty = patch.difficulty;
  }
  
  if (patch.addScore !== undefined) {
    newState.scores = [...state.scores, patch.addScore];
  }
  
  return newState;
}

/**
 * Add a turn to the interview transcript
 */
export function addTurn(
  state: InterviewState,
  speaker: 'interviewer' | 'candidate',
  content: string,
  metadata?: InterviewTurn['metadata']
): InterviewState {
  const turn: InterviewTurn = {
    id: `turn-${Date.now()}-${Math.random().toString(36).substring(7)}`,
    turnNumber: state.turns.length + 1,
    speaker,
    content,
    timestamp: Date.now(),
    isFinal: true,
    metadata,
  };
  
  return {
    ...state,
    turns: [...state.turns, turn],
    lastActivityAt: Date.now(),
    lastQuestion: speaker === 'interviewer' ? content : state.lastQuestion,
  };
}

/**
 * Check if interview should end due to strikes
 */
export function shouldEndDueToStrikes(state: InterviewState): boolean {
  return state.offTopicStrikes >= state.maxStrikes;
}

/**
 * Get the next phase based on current progress
 */
export function getNextPhase(state: InterviewState): InterviewPhase {
  const questionNum = state.currentQuestionNumber;
  
  if (questionNum === 0) return 'INTRO';
  if (questionNum === 1) return 'VERIFY';
  if (questionNum <= 6) return 'PROJECT_DEEPDIVE';
  if (questionNum <= 9) return 'SKILLS';
  if (questionNum === 10) return 'SCENARIO';
  return 'CLOSING';
}

/**
 * Generate a unique claim ID
 */
export function generateClaimId(): string {
  return `claim-${Date.now()}-${Math.random().toString(36).substring(7)}`;
}

/**
 * Generate a unique contradiction ID
 */
export function generateContradictionId(): string {
  return `contradiction-${Date.now()}-${Math.random().toString(36).substring(7)}`;
}

/**
 * Serialize state for DB storage
 */
export function serializeState(state: InterviewState): string {
  return JSON.stringify(state);
}

/**
 * Deserialize state from DB storage
 */
export function deserializeState(json: string): InterviewState {
  return JSON.parse(json) as InterviewState;
}

/**
 * Get conversation history for AI context
 */
export function getConversationHistory(state: InterviewState, lastN: number = 10): string {
  const recentTurns = state.turns.slice(-lastN);
  return recentTurns
    .map(t => `${t.speaker === 'interviewer' ? 'Interviewer' : 'Candidate'}: ${t.content}`)
    .join('\n\n');
}

/**
 * Get unaddressed contradictions
 */
export function getUnaddressedContradictions(state: InterviewState): Contradiction[] {
  return state.contradictions.filter(c => !c.addressed);
}

/**
 * Get verified claims count
 */
export function getVerifiedClaimsCount(state: InterviewState): number {
  return state.keyClaims.filter(c => c.verified).length;
}

