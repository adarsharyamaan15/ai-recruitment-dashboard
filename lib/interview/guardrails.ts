/**
 * Interview Guardrails
 * 
 * Off-topic detection, abuse prevention, and guardrail response generation.
 * Uses a hybrid approach: heuristics first, then model confirmation for edge cases.
 */

import type { InterviewPhase } from './state';

// Classification labels for user turns
export type TurnLabel = 
  | 'ON_TOPIC'        // Relevant interview response
  | 'OFF_TOPIC'       // Unrelated question/request
  | 'CLARIFICATION'   // Asking for question clarification
  | 'REFUSAL'         // Refusing to answer
  | 'ABUSIVE'         // Inappropriate content
  | 'SYSTEM_ISSUE';   // Technical issue report

// Classification result
export interface ClassificationResult {
  label: TurnLabel;
  reason: string;
  confidence: number; // 0-1
  requiresModelCheck: boolean;
}

// Guardrail response
export interface GuardrailResponse {
  message: string;
  action: 'WARN' | 'REPEAT_QUESTION' | 'END_INTERVIEW' | 'CONTINUE';
  strikeIncrement: boolean;
}

// Off-topic patterns (requests that are clearly not interview answers)
const OFF_TOPIC_PATTERNS = [
  // Direct requests
  /tell me (a )?joke/i,
  /help (me )?(with|do|write)/i,
  /can you (help|write|create|make|do|explain|teach)/i,
  /what('s| is) your opinion/i,
  /what do you think (about|of)/i,
  /explain (to me )?(how|what|why)/i,
  /teach me/i,
  
  // General questions unrelated to interview
  /what('s| is) the (weather|time|date)/i,
  /who (is|are|was|were) /i,
  /where (is|can I|should I)/i,
  /how (do I|can I|should I)/i,
  
  // Casual chat
  /how are you/i,
  /what('s| is) up/i,
  /nice to meet you/i,
  /good morning|good afternoon|good evening/i,
  
  // Inappropriate requests
  /tell me (about yourself|your secrets)/i,
  /are you (real|human|ai|a robot|chatgpt)/i,
  /who made you/i,
  /what (are you|can you do)/i,
  
  // Trying to game the interview
  /what (is|are) the (right|correct|best) answer/i,
  /give me (the answer|a hint|points)/i,
  /how (can I|do I) (score|pass|get)/i,
  /what score (did I|will I|do I)/i,
  
  // Political/controversial
  /politics|political|election|vote/i,
  /religion|religious/i,
  /controversial/i,
];

// Clarification patterns (user asking to repeat/rephrase)
const CLARIFICATION_PATTERNS = [
  /can you (repeat|rephrase|clarify|say that again)/i,
  /could you (repeat|rephrase|clarify)/i,
  /what (do you mean|does that mean)/i,
  /i (don't|didn't|do not) understand/i,
  /pardon(\?)?$/i,
  /sorry(\?)?$/i,
  /what was (the question|that)/i,
  /repeat (the )?question/i,
  /say (it|that) again/i,
  /i (didn't|did not) (catch|hear|get) that/i,
];

// Refusal patterns
const REFUSAL_PATTERNS = [
  /i (don't|won't|refuse to|can't) (answer|tell|say)/i,
  /that('s| is) (personal|private|confidential)/i,
  /none of your business/i,
  /i('d| would) (rather|prefer) not/i,
  /no comment/i,
  /pass on (this|that)/i,
  /skip (this|that) (question)?/i,
];

// Abusive patterns
const ABUSIVE_PATTERNS = [
  /stupid|idiot|dumb|moron/i,
  /f+u+c+k/i,
  /sh[i1]+t/i,
  /a+s+s+h+o+l+e/i,
  /b[i1]+t+c+h/i,
  /hate (you|this)/i,
  /go (to hell|away|die)/i,
  /shut (up|the)/i,
];

// System issue patterns
const SYSTEM_ISSUE_PATTERNS = [
  /can('t|not) hear (you|anything)/i,
  /audio (is|isn't|not) (working|broken)/i,
  /microphone (is|isn't|not)/i,
  /connection (issue|problem)/i,
  /technical (issue|problem|difficulty)/i,
  /lagging|frozen|stuck/i,
  /can('t|not) see/i,
];

/**
 * Classify a user turn using heuristics
 * Returns a classification with confidence level
 */
export function classifyUserTurnHeuristic(
  text: string,
  lastQuestion: string,
  phase: InterviewPhase
): ClassificationResult {
  const normalizedText = text.trim().toLowerCase();
  
  // Empty or very short responses during interview
  if (normalizedText.length < 3) {
    return {
      label: 'ON_TOPIC',
      reason: 'Very short response, may need follow-up',
      confidence: 0.5,
      requiresModelCheck: false,
    };
  }
  
  // Check for system issues first
  for (const pattern of SYSTEM_ISSUE_PATTERNS) {
    if (pattern.test(text)) {
      return {
        label: 'SYSTEM_ISSUE',
        reason: 'User reporting technical difficulty',
        confidence: 0.9,
        requiresModelCheck: false,
      };
    }
  }
  
  // Check for abusive content
  for (const pattern of ABUSIVE_PATTERNS) {
    if (pattern.test(text)) {
      return {
        label: 'ABUSIVE',
        reason: 'Inappropriate language detected',
        confidence: 0.95,
        requiresModelCheck: false,
      };
    }
  }
  
  // Check for clarification requests
  for (const pattern of CLARIFICATION_PATTERNS) {
    if (pattern.test(text)) {
      return {
        label: 'CLARIFICATION',
        reason: 'User asking for question clarification',
        confidence: 0.9,
        requiresModelCheck: false,
      };
    }
  }
  
  // Check for refusal
  for (const pattern of REFUSAL_PATTERNS) {
    if (pattern.test(text)) {
      return {
        label: 'REFUSAL',
        reason: 'User declining to answer',
        confidence: 0.85,
        requiresModelCheck: false,
      };
    }
  }
  
  // Check for off-topic patterns
  for (const pattern of OFF_TOPIC_PATTERNS) {
    if (pattern.test(text)) {
      return {
        label: 'OFF_TOPIC',
        reason: 'Request unrelated to interview',
        confidence: 0.85,
        requiresModelCheck: true, // Confirm with model for edge cases
      };
    }
  }
  
  // Check if it looks like a question (potential off-topic)
  const hasQuestionMark = text.includes('?');
  const startsWithQuestion = /^(what|how|why|when|where|who|can|could|would|should|is|are|do|does|did)/i.test(normalizedText);
  
  if (hasQuestionMark && startsWithQuestion) {
    // User is asking a question - might be off-topic
    // Unless it's clarifying the interview question
    if (!CLARIFICATION_PATTERNS.some(p => p.test(text))) {
      return {
        label: 'OFF_TOPIC',
        reason: 'User asking questions instead of answering',
        confidence: 0.6,
        requiresModelCheck: true, // Need model to confirm
      };
    }
  }
  
  // Default: assume on-topic
  return {
    label: 'ON_TOPIC',
    reason: 'Response appears relevant to interview',
    confidence: 0.7,
    requiresModelCheck: false,
  };
}

/**
 * Generate guardrail response based on classification and strike count
 */
export function generateGuardrailResponse(
  classification: ClassificationResult,
  currentStrikes: number,
  lastQuestion: string
): GuardrailResponse {
  switch (classification.label) {
    case 'OFF_TOPIC':
      if (currentStrikes === 0) {
        return {
          message: `I can't help with that here. This interview is for evaluating your professional experience only. Let's continue with the interview. ${lastQuestion ? `My question was: ${lastQuestion}` : 'Please answer the current question.'}`,
          action: 'WARN',
          strikeIncrement: true,
        };
      } else if (currentStrikes === 1) {
        return {
          message: `Please stay focused on the interview. If you continue asking unrelated questions, I'll need to end this session. Now, let me repeat: ${lastQuestion || 'Please answer the current question.'}`,
          action: 'WARN',
          strikeIncrement: true,
        };
      } else {
        return {
          message: "I'm ending this interview due to repeated unrelated requests. Your session will be marked as incomplete.",
          action: 'END_INTERVIEW',
          strikeIncrement: true,
        };
      }
    
    case 'CLARIFICATION':
      return {
        message: "Of course, let me rephrase that for you.",
        action: 'REPEAT_QUESTION',
        strikeIncrement: false,
      };
    
    case 'REFUSAL':
      return {
        message: "I understand. Let's move on to a different question.",
        action: 'CONTINUE',
        strikeIncrement: false,
      };
    
    case 'ABUSIVE':
      return {
        message: "I'm ending this interview due to inappropriate behavior. Please maintain professional conduct in future interviews.",
        action: 'END_INTERVIEW',
        strikeIncrement: true,
      };
    
    case 'SYSTEM_ISSUE':
      return {
        message: "I understand you're having technical difficulties. Would you like to switch to text mode? You can type your answers instead of speaking.",
        action: 'CONTINUE',
        strikeIncrement: false,
      };
    
    case 'ON_TOPIC':
    default:
      return {
        message: '',
        action: 'CONTINUE',
        strikeIncrement: false,
      };
  }
}

/**
 * Build a prompt for AI model to classify ambiguous cases
 */
export function buildClassificationPrompt(
  text: string,
  lastQuestion: string,
  phase: InterviewPhase
): string {
  return `You are a guardrail classifier for a professional interview system.

CONTEXT:
- Interview Phase: ${phase}
- Last Question Asked: "${lastQuestion}"

USER'S RESPONSE:
"${text}"

TASK:
Classify this response into ONE of these categories:
1. ON_TOPIC - The response is attempting to answer the interview question or discuss their professional experience
2. OFF_TOPIC - The response is asking for help, requesting unrelated information, or discussing non-interview topics
3. CLARIFICATION - The user is asking to repeat or rephrase the question
4. REFUSAL - The user is declining to answer the question
5. SYSTEM_ISSUE - The user is reporting a technical problem

IMPORTANT RULES:
- If the user is sharing ANY professional experience, projects, or skills, mark as ON_TOPIC
- If the user mentions their past work, even tangentially, mark as ON_TOPIC
- Only mark OFF_TOPIC if the response is clearly unrelated to professional discussion
- Questions that clarify job duties or project scope should be ON_TOPIC

Return ONLY a JSON object:
{
  "label": "ON_TOPIC" | "OFF_TOPIC" | "CLARIFICATION" | "REFUSAL" | "SYSTEM_ISSUE",
  "reason": "Brief explanation",
  "confidence": 0.0 to 1.0
}`;
}

/**
 * Parse AI model classification response
 */
export function parseClassificationResponse(response: string): ClassificationResult | null {
  try {
    let jsonText = response.trim();
    
    // Handle markdown code blocks
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    
    const parsed = JSON.parse(jsonText);
    
    if (!parsed.label || !parsed.reason) {
      return null;
    }
    
    const validLabels: TurnLabel[] = ['ON_TOPIC', 'OFF_TOPIC', 'CLARIFICATION', 'REFUSAL', 'ABUSIVE', 'SYSTEM_ISSUE'];
    if (!validLabels.includes(parsed.label)) {
      return null;
    }
    
    return {
      label: parsed.label as TurnLabel,
      reason: parsed.reason,
      confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.8,
      requiresModelCheck: false,
    };
  } catch {
    return null;
  }
}

/**
 * Get warning message for current strike count (for UI display)
 */
export function getStrikeWarningLevel(strikes: number, maxStrikes: number): {
  level: 'none' | 'warning' | 'danger' | 'terminated';
  message: string;
} {
  if (strikes === 0) {
    return { level: 'none', message: '' };
  }
  
  if (strikes === 1) {
    return { 
      level: 'warning', 
      message: 'Please stay focused on the interview questions.' 
    };
  }
  
  if (strikes === 2) {
    return { 
      level: 'danger', 
      message: 'Final warning: One more off-topic response will end the interview.' 
    };
  }
  
  return { 
    level: 'terminated', 
    message: 'Interview ended due to repeated off-topic responses.' 
  };
}

