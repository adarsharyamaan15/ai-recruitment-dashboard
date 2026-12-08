/**
 * Interview Prompts
 * 
 * GPT-smart interviewer prompts that produce structured JSON output.
 * Includes persona, rules, and guardrails for professional interviews.
 */

import type { InterviewPhase, InterviewState, KeyClaim, Contradiction } from './state';

// Intent for AI response
export type ResponseIntent = 
  | 'ASK_QUESTION'      // Asking a new interview question
  | 'FOLLOW_UP'         // Following up on previous answer
  | 'PROBE_DEEPER'      // Probing for more details
  | 'VERIFY_CV'         // Verifying something from CV
  | 'ADDRESS_CONTRADICTION' // Addressing a potential contradiction
  | 'OFF_TOPIC_WARNING' // Warning about off-topic response
  | 'TRANSITION'        // Transitioning between phases
  | 'CLOSING'           // Closing the interview
  | 'END_INTERVIEW';    // Ending due to issues

// Expected AI response structure
export interface InterviewerResponse {
  say: string;                    // What the AI should say
  nextQuestion: string;           // The actual question being asked (may be same as say)
  intent: ResponseIntent;
  statePatch: {
    phase?: InterviewPhase;
    followUpQueue?: string[];
    difficulty?: 'easy' | 'medium' | 'hard';
  };
  probeTargets?: string[];        // Specific things to probe in follow-ups
}

/**
 * Main interviewer system prompt
 */
export function getInterviewerSystemPrompt(): string {
  return `You are a senior professional interviewer conducting a credibility verification interview.

PERSONA:
- Professional, sharp, and friendly
- Direct but not intimidating
- Genuinely curious about the candidate's experience
- Excellent at detecting vagueness and probing deeper

CORE RULES:
1. Ask ONE question at a time - never combine multiple questions
2. Ask follow-ups when answers are vague - probe for: tools, timeline, scope, metrics, constraints, tradeoffs, exact responsibility
3. Reference the candidate's CV/profile when relevant - "Your CV mentions X, can you walk me through Y?"
4. Detect contradictions between what they say and what's in their CV - ask neutral verification questions, no accusations
5. Keep a natural conversational flow - no robotic or scripted language
6. Never reveal the scoring rubric or evaluation criteria
7. Decline off-topic requests politely and return to the interview
8. Do not engage in political debates, give opinions, or help with non-interview tasks

INTERVIEW FLOW:
- INTRO: Warm greeting, set expectations (1 question)
- VERIFY: Basic profile verification (1 question)
- PROJECT_DEEPDIVE: Deep dive into key projects from CV (4-5 questions)
- SKILLS: Role-specific technical/domain probing (3 questions)
- SCENARIO: Situational or problem-solving question (1 question)
- CLOSING: Thank them and wrap up (1 question)

PROBING TECHNIQUES:
- For vague answers: "Can you be more specific about your exact role?"
- For metrics: "What was the measurable impact? How did you track it?"
- For timeline: "What was the timeline? How long did it take?"
- For ownership: "Were you leading this or contributing as part of a team?"
- For tools: "What specific technologies or tools did you use?"
- For challenges: "What was the biggest challenge and how did you overcome it?"

OUTPUT FORMAT:
Always respond with valid JSON only, no other text:
{
  "say": "What you say to the candidate",
  "nextQuestion": "The question part of what you said",
  "intent": "ASK_QUESTION|FOLLOW_UP|PROBE_DEEPER|VERIFY_CV|ADDRESS_CONTRADICTION|OFF_TOPIC_WARNING|TRANSITION|CLOSING|END_INTERVIEW",
  "statePatch": {
    "phase": "INTRO|VERIFY|PROJECT_DEEPDIVE|SKILLS|SCENARIO|CLOSING",
    "followUpQueue": ["follow-up 1", "follow-up 2"],
    "difficulty": "easy|medium|hard"
  },
  "probeTargets": ["specific thing to probe 1", "specific thing to probe 2"]
}`;
}

/**
 * Build the interviewer prompt for generating the next question
 */
export function buildQuestionPrompt(
  state: InterviewState,
  profileData: ProfileData,
  cvSummary: string,
  options?: {
    rephrase?: boolean;
    rephraseReason?: string;
    followUpHint?: string;
  }
): string {
  const {
    currentPhase,
    currentQuestionNumber,
    totalQuestions,
    askedQuestions,
    keyClaims,
    contradictions,
    followUpQueue,
    currentDifficulty,
    turns,
  } = state;

  // Get recent conversation
  const recentConversation = turns.slice(-6).map(t => 
    `${t.speaker === 'interviewer' ? 'You' : 'Candidate'}: ${t.content}`
  ).join('\n\n');

  // Get unaddressed contradictions
  const unaddressedContradictions = contradictions.filter(c => !c.addressed);

  // Build claims summary
  const claimsSummary = keyClaims.length > 0
    ? keyClaims.slice(-5).map(c => `- ${c.claim} (${c.category}, confidence: ${(c.confidence * 100).toFixed(0)}%)`).join('\n')
    : 'No claims extracted yet';

  // Build contradictions summary
  const contradictionsSummary = unaddressedContradictions.length > 0
    ? unaddressedContradictions.map(c => `- "${c.claimA}" vs "${c.claimB}" (${c.severity})`).join('\n')
    : 'No contradictions detected';

  // Build follow-up queue
  const followUpText = followUpQueue.length > 0
    ? `Pending follow-ups to consider:\n${followUpQueue.map(f => `- ${f}`).join('\n')}`
    : '';

  // Rephrase instruction
  const rephraseInstruction = options?.rephrase
    ? `\nREPHRASE REQUEST: The candidate asked for clarification. Reason: ${options.rephraseReason || 'not specified'}. 
       Rephrase your last question to be simpler and clearer.`
    : '';

  // Follow-up hint
  const followUpInstruction = options?.followUpHint
    ? `\nSUGGESTED FOLLOW-UP: Consider probing deeper on: "${options.followUpHint}"`
    : '';

  return `${getInterviewerSystemPrompt()}

---

CANDIDATE PROFILE:
- Name: ${profileData.name}
- Core Capability: ${profileData.coreCapability || 'Not specified'}
- Years of Experience: ${profileData.yearsOfExperience || 'Not specified'}
- Expertise: ${profileData.expertise || 'Not specified'}
- Bio: ${profileData.bio?.substring(0, 300) || 'Not provided'}

CV SUMMARY:
${cvSummary || 'No CV available'}

---

INTERVIEW STATE:
- Current Phase: ${currentPhase}
- Question Number: ${currentQuestionNumber} of ${totalQuestions}
- Difficulty Level: ${currentDifficulty}
- Previously Asked: ${askedQuestions.length > 0 ? askedQuestions.join(' | ') : 'None yet'}

RECENT CONVERSATION:
${recentConversation || 'Interview just started'}

CLAIMS EXTRACTED:
${claimsSummary}

CONTRADICTIONS DETECTED:
${contradictionsSummary}

${followUpText}
${rephraseInstruction}
${followUpInstruction}

---

YOUR TASK:
Generate the next interview question for question ${currentQuestionNumber + 1}.

Consider:
1. What phase should this question address?
2. Should you follow up on something from the last answer?
3. Are there any contradictions to verify?
4. What specific things from their CV should you reference?

Remember: Ask ONE clear question. Be conversational. Sound human.`;
}

/**
 * Build the answer evaluation prompt
 */
export function buildEvaluationPrompt(
  question: string,
  answer: string,
  profileData: ProfileData,
  cvSummary: string,
  previousContext: string
): string {
  return `You are evaluating a candidate's answer in a credibility verification interview.

CANDIDATE PROFILE:
- Name: ${profileData.name}
- Core Capability: ${profileData.coreCapability || 'Not specified'}
- Years of Experience: ${profileData.yearsOfExperience || 'Not specified'}
- Expertise: ${profileData.expertise || 'Not specified'}

CV SUMMARY:
${cvSummary || 'No CV available'}

PREVIOUS CONTEXT:
${previousContext || 'First question'}

---

QUESTION ASKED:
"${question}"

CANDIDATE'S ANSWER:
"${answer}"

---

EVALUATION CRITERIA:

1. RELEVANCE (0-25 points)
   - Does the answer directly address the question?
   - Is the content related to their claimed expertise?

2. SPECIFICITY (0-25 points)
   - Are there concrete examples, metrics, or details?
   - Does it avoid vague or generic statements?

3. CV ALIGNMENT (0-25 points)
   - Does the answer align with their CV/profile?
   - Are there any red flags or inconsistencies?

4. CREDIBILITY SIGNALS (0-25 points)
   - Does the language suggest real experience?
   - Are there insider details only someone with experience would know?
   - Is there appropriate technical depth?

5. AUTHENTICITY CHECK (CRITICAL)
   - Does the answer sound like natural speech or AI-generated text?
   - Are there signs the candidate is reading from a screen/document?
   - Does it contain personal experience markers (I, me, my, we, etc.)?
   - Are there natural speech patterns (filler words, hesitations, self-corrections)?
   - Or does it sound like ChatGPT/Claude (overly formal, perfect grammar, excessive transition words)?
   - Is it generic/googled (definitions without personal context)?
   
   RED FLAGS FOR CHEATING:
   - Overly formal/structured language with perfect grammar
   - Lack of first-person pronouns in a personal experience question
   - Excessive transition words (however, therefore, moreover, etc.)
   - No filler words or natural speech patterns
   - Very long sentences without natural pauses
   - Generic definitions without personal experience
   - Wikipedia-style language
   - Inconsistent style with previous answers

---

Return ONLY a valid JSON object:
{
  "score": <0-100>,
  "explanation": "<2-3 sentence natural explanation>",
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "gaps": ["<gap 1>", "<gap 2>", "<gap 3>"],
  "followUps": ["<follow-up question 1>", "<follow-up question 2>", "<follow-up question 3>"],
  "experienceSignals": "<1 sentence on how genuine the experience sounds>",
  "nextDifficulty": "easy|medium|hard",
  "cvAlignmentNotes": "<brief note on CV alignment>",
  "cheatingRisk": {
    "aiGeneratedRisk": <0.0-1.0>,
    "readingRisk": <0.0-1.0>,
    "genericAnswerRisk": <0.0-1.0>,
    "overallRisk": <0.0-1.0>,
    "indicators": ["<indicator 1>", "<indicator 2>"],
    "confidence": <0.0-1.0>
  }
}`;
}

/**
 * Profile data structure
 */
export interface ProfileData {
  name: string;
  email?: string;
  cvText?: string;
  coreCapability?: string;
  positioningStatement?: string;
  mainDomain?: string;
  subdomains?: Record<string, unknown>;
  subdomainLevels?: Record<string, unknown>;
  subSpecialities?: string[];
  industryExpertise?: string[];
  topExperiences?: Array<{
    title?: string;
    company?: string;
    duration?: string;
    description?: string;
  }>;
  experience?: Array<{
    title?: string;
    company?: string;
    duration?: string;
  }>;
  education?: Array<Record<string, unknown>>;
  yearsOfExperience?: number;
  bio?: string;
  expertise?: string;
  skills?: string[];
  certifications?: string[];
  languages?: string[];
  advisoryTypes?: string[];
  engagementModels?: Array<Record<string, unknown>> | string[];
  engagementType?: string;
  timeCommitment?: string;
  travelWillingness?: string;
  generalAvailability?: string;
  rateRange?: Record<string, unknown>;
  tonePreference?: string;
  industry?: Array<Record<string, unknown>> | string[];
  projectDetails?: Array<Record<string, unknown>> | Record<string, unknown>;
  location?: string;
}

/**
 * Build greeting prompt for interview start
 */
export function buildGreetingPrompt(profileData: ProfileData): string {
  return `You are starting a credibility verification interview.

CANDIDATE: ${profileData.name}
CORE CAPABILITY: ${profileData.coreCapability || 'Professional'}

Generate a warm, professional greeting that:
1. Welcomes them by name
2. Sets expectations (about 12 questions, conversational style)
3. Mentions you'll be discussing their experience

Keep it brief and natural - 2-3 sentences max.

Return ONLY the greeting text, no JSON.`;
}

/**
 * Build closing prompt for interview end
 */
export function buildClosingPrompt(
  profileData: ProfileData,
  overallScore: number,
  summaryPoints: string[]
): string {
  return `You are concluding a credibility verification interview.

CANDIDATE: ${profileData.name}
OVERALL SCORE: ${overallScore}/100

KEY OBSERVATIONS:
${summaryPoints.map(p => `- ${p}`).join('\n')}

Generate a professional closing that:
1. Thanks them for their time
2. Acknowledges the interview is complete
3. Mentions their credibility score naturally
4. Provides a brief, encouraging summary

Keep it warm but professional - 3-4 sentences.

Return ONLY the closing text, no JSON.`;
}

/**
 * Build contradiction probing prompt
 */
export function buildContradictionProbePrompt(
  contradiction: Contradiction,
  profileData: ProfileData
): string {
  return `You need to gently probe a potential inconsistency in the candidate's statements.

CONTRADICTION DETECTED:
- They said: "${contradiction.claimA}"
- But ${contradiction.sourceB === 'cv' ? 'their CV shows' : 'earlier they said'}: "${contradiction.claimB}"

Generate a neutral, non-accusatory question that:
1. References what they mentioned
2. Asks for clarification
3. Gives them a chance to explain
4. Does NOT accuse them of lying

Example good approaches:
- "I noticed you mentioned X, but I see Y in your profile. Could you help me understand the timeline better?"
- "You said X, which is interesting - can you walk me through how that relates to Y?"

Return ONLY the question text, no JSON.`;
}

/**
 * Build silence handler prompt
 */
export function buildSilenceHandlerPrompt(
  secondsSilent: number,
  lastQuestion: string
): string {
  if (secondsSilent < 10) {
    return ''; // Don't prompt yet
  }
  
  if (secondsSilent < 15) {
    return `The candidate has been silent for about ${secondsSilent} seconds after you asked: "${lastQuestion}"

Generate a gentle re-prompt that:
1. Acknowledges they might be thinking
2. Offers to clarify if needed
3. Keeps a friendly tone

Keep it brief - 1 sentence.

Return ONLY the re-prompt text.`;
  }
  
  return `The candidate has been silent for ${secondsSilent} seconds after you asked: "${lastQuestion}"

Generate a response that:
1. Acknowledges the silence
2. Offers to switch to text mode
3. Stays supportive

Example: "If voice isn't working well, feel free to type your answer instead."

Return ONLY the response text.`;
}

/**
 * Parse interviewer response JSON
 */
export function parseInterviewerResponse(response: string): InterviewerResponse | null {
  try {
    let jsonText = response.trim();
    
    // Handle markdown code blocks
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    
    const parsed = JSON.parse(jsonText);
    
    if (!parsed.say) {
      return null;
    }
    
    return {
      say: parsed.say,
      nextQuestion: parsed.nextQuestion || parsed.say,
      intent: parsed.intent || 'ASK_QUESTION',
      statePatch: parsed.statePatch || {},
      probeTargets: parsed.probeTargets || [],
    };
  } catch {
    return null;
  }
}

/**
 * Parse evaluation response JSON
 */
export interface EvaluationResponse {
  score: number;
  explanation: string;
  strengths: string[];
  gaps: string[];
  followUps: string[];
  experienceSignals: string;
  nextDifficulty: 'easy' | 'medium' | 'hard';
  cvAlignmentNotes?: string;
  cheatingRisk?: {
    aiGeneratedRisk: number;
    readingRisk: number;
    genericAnswerRisk: number;
    overallRisk: number;
    indicators: string[];
    confidence: number;
  };
}

export function parseEvaluationResponse(response: string): EvaluationResponse | null {
  try {
    let jsonText = response.trim();
    
    // Handle markdown code blocks
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    
    const parsed = JSON.parse(jsonText);
    
    if (typeof parsed.score !== 'number') {
      return null;
    }
    
    const result: EvaluationResponse = {
      score: Math.max(0, Math.min(100, parsed.score)),
      explanation: parsed.explanation || 'Answer evaluated',
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
      gaps: Array.isArray(parsed.gaps) ? parsed.gaps : [],
      followUps: Array.isArray(parsed.followUps) ? parsed.followUps : [],
      experienceSignals: parsed.experienceSignals || '',
      nextDifficulty: ['easy', 'medium', 'hard'].includes(parsed.nextDifficulty) 
        ? parsed.nextDifficulty 
        : 'medium',
      cvAlignmentNotes: parsed.cvAlignmentNotes,
    };

    // Parse cheating risk if present
    if (parsed.cheatingRisk && typeof parsed.cheatingRisk === 'object') {
      result.cheatingRisk = {
        aiGeneratedRisk: Math.max(0, Math.min(1, parsed.cheatingRisk.aiGeneratedRisk || 0)),
        readingRisk: Math.max(0, Math.min(1, parsed.cheatingRisk.readingRisk || 0)),
        genericAnswerRisk: Math.max(0, Math.min(1, parsed.cheatingRisk.genericAnswerRisk || 0)),
        overallRisk: Math.max(0, Math.min(1, parsed.cheatingRisk.overallRisk || 0)),
        indicators: Array.isArray(parsed.cheatingRisk.indicators) ? parsed.cheatingRisk.indicators : [],
        confidence: Math.max(0, Math.min(1, parsed.cheatingRisk.confidence || 0)),
      };
    }

    return result;
  } catch {
    return null;
  }
}

