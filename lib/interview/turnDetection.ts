/**
 * Intelligent Turn Detection
 * 
 * Handles detection of when a user has finished speaking vs thinking pauses.
 * Uses dynamic silence thresholds based on transcript content.
 */

// Timing constants (in milliseconds)
export const TIMING = {
  // Minimum speech duration to consider valid (ignore tiny noises)
  MIN_SPEECH_MS: 300, // Reduced to catch shorter speech
  
  // Base silence threshold for turn end (increased for thinking pauses)
  BASE_SILENCE_MS: 2000,
  
  // Short silence for clearly complete answers
  SHORT_SILENCE_MS: 1200,
  
  // Extended silence for incomplete-looking answers (allow thinking time)
  EXTENDED_SILENCE_MS: 3000,
  
  // Maximum silence before forcing turn end (increased to allow thinking)
  MAX_SILENCE_MS: 5000,
  
  // Maximum utterance length (prevent stuck mic / rambling)
  MAX_UTTERANCE_MS: 90000, // Increased to allow longer answers
  
  // Minimum word count before checking for completion
  MIN_WORDS_FOR_CHECK: 3, // Reduced to allow shorter answers
  
  // Word count that suggests substantial answer
  SUBSTANTIAL_ANSWER_WORDS: 15,
  
  // How often to check for turn completion (ms)
  CHECK_INTERVAL_MS: 100,
} as const;

// Filler and connector words that suggest continuation
const CONTINUATION_PATTERNS = [
  // Conjunctions and connectors
  'and', 'but', 'so', 'because', 'since', 'although', 'however',
  'therefore', 'moreover', 'furthermore', 'additionally', 'also',
  'or', 'nor', 'yet', 'while', 'whereas', 'though',
  
  // Fillers that suggest thinking
  'um', 'uh', 'like', 'you know', 'i mean', 'basically',
  'essentially', 'actually', 'honestly', 'well', 'er', 'ah',
  
  // Incomplete phrases - prepositions suggest continuation
  'the', 'a', 'an', 'to', 'for', 'with', 'in', 'on', 'at',
  'of', 'by', 'from', 'about', 'into', 'through', 'during',
  'over', 'under', 'above', 'below', 'between', 'among',
  
  // Starting new thoughts
  'then', 'after that', 'next', 'finally', 'first', 'second',
  'another', 'other', 'one more', 'lastly', 'also', 'plus',
  
  // Thinking indicators
  'let me think', 'hmm', 'well', 'so', 'okay', 'ok',
];

// Patterns that suggest completion
const COMPLETION_PATTERNS = [
  // Definitive endings
  'that\'s it', 'that\'s all', 'that\'s about it', 'yeah', 'yes',
  'no', 'done', 'finished', 'complete', 'end of', 'in conclusion',
  
  // Summary phrases
  'so yeah', 'so that\'s', 'in summary', 'overall', 'to sum up',
  'in short', 'basically that\'s', 'that\'s the gist',
  
  // Affirmative closings
  'i think that covers it', 'hope that helps', 'does that answer',
  'is that what you', 'let me know if',
];

// Sentence-ending punctuation or patterns
const SENTENCE_END_PATTERNS = [
  /[.!?]$/,           // Ends with punctuation
  /\.\s*$/,           // Period with trailing space
  /right\??$/i,       // "...right?" 
  /you know\??$/i,    // "...you know?"
];

export interface TranscriptAnalysis {
  suggestedSilenceMs: number;
  isLikelyComplete: boolean;
  confidence: number;
  reason: string;
}

/**
 * Analyze transcript to determine optimal silence threshold
 */
export function analyzeTranscript(transcript: string): TranscriptAnalysis {
  const text = transcript.trim().toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lastWords = words.slice(-3).join(' ');
  const lastWord = words[words.length - 1] || '';
  
  // Very short answer - wait much longer to allow them to continue
  if (wordCount < TIMING.MIN_WORDS_FOR_CHECK) {
    return {
      suggestedSilenceMs: TIMING.EXTENDED_SILENCE_MS + 1000, // Extra time for short answers
      isLikelyComplete: false,
      confidence: 0.2,
      reason: 'Answer too short, waiting for more',
    };
  }
  
  // Check for explicit completion phrases
  for (const pattern of COMPLETION_PATTERNS) {
    if (text.endsWith(pattern) || lastWords.includes(pattern)) {
      return {
        suggestedSilenceMs: TIMING.SHORT_SILENCE_MS,
        isLikelyComplete: true,
        confidence: 0.9,
        reason: `Completion phrase detected: "${pattern}"`,
      };
    }
  }
  
  // Check for sentence-ending punctuation (from STT)
  for (const pattern of SENTENCE_END_PATTERNS) {
    if (pattern.test(transcript.trim())) {
      // Good sentence ending + substantial answer
      if (wordCount >= TIMING.SUBSTANTIAL_ANSWER_WORDS) {
        return {
          suggestedSilenceMs: TIMING.BASE_SILENCE_MS,
          isLikelyComplete: true,
          confidence: 0.75,
          reason: 'Sentence ends with punctuation and substantial length',
        };
      }
    }
  }
  
  // Check for continuation patterns (suggests they're not done)
  for (const pattern of CONTINUATION_PATTERNS) {
    // Check if last word matches or if pattern appears in last few words
    if (lastWord === pattern || lastWords.includes(pattern)) {
      return {
        suggestedSilenceMs: TIMING.EXTENDED_SILENCE_MS + 500, // Extra time for continuation words
        isLikelyComplete: false,
        confidence: 0.8,
        reason: `Ends with continuation word: "${pattern}"`,
      };
    }
  }
  
  // Substantial answer without continuation markers - likely complete
  if (wordCount >= TIMING.SUBSTANTIAL_ANSWER_WORDS) {
    return {
      suggestedSilenceMs: TIMING.BASE_SILENCE_MS,
      isLikelyComplete: true,
      confidence: 0.65,
      reason: 'Substantial answer without continuation markers',
    };
  }
  
  // Default: longer wait to allow thinking
  return {
    suggestedSilenceMs: TIMING.BASE_SILENCE_MS + 500, // More lenient default
    isLikelyComplete: false,
    confidence: 0.4,
    reason: 'Insufficient signals, using default threshold (allowing thinking time)',
  };
}

/**
 * Check if we should finalize the turn based on silence duration
 */
export function shouldFinalizeTurn(
  transcript: string,
  silenceDurationMs: number,
  speechDurationMs: number,
  isCurrentlySpeaking: boolean
): { shouldFinalize: boolean; reason: string } {
  // Still speaking - don't finalize
  if (isCurrentlySpeaking) {
    return { shouldFinalize: false, reason: 'User is still speaking' };
  }
  
  // Speech too short - probably noise, but allow if there's substantial transcript
  if (speechDurationMs < TIMING.MIN_SPEECH_MS && transcript.trim().split(/\s+/).length < 5) {
    return { shouldFinalize: false, reason: 'Speech duration too short and transcript too brief' };
  }
  
  // Maximum silence exceeded - force finalize
  if (silenceDurationMs >= TIMING.MAX_SILENCE_MS) {
    return { shouldFinalize: true, reason: 'Maximum silence threshold exceeded' };
  }
  
  // Maximum utterance exceeded - force finalize
  if (speechDurationMs >= TIMING.MAX_UTTERANCE_MS) {
    return { shouldFinalize: true, reason: 'Maximum utterance length exceeded' };
  }
  
  // Analyze transcript for dynamic threshold
  const analysis = analyzeTranscript(transcript);
  
  if (silenceDurationMs >= analysis.suggestedSilenceMs) {
    return { 
      shouldFinalize: true, 
      reason: `Silence ${silenceDurationMs}ms >= threshold ${analysis.suggestedSilenceMs}ms (${analysis.reason})` 
    };
  }
  
  return { 
    shouldFinalize: false, 
    reason: `Silence ${silenceDurationMs}ms < threshold ${analysis.suggestedSilenceMs}ms` 
  };
}

/**
 * Build a prompt for AI-based completion check (optional, for edge cases)
 */
export function buildCompletionCheckPrompt(question: string, partialAnswer: string): string {
  return `Interview question: "${question}"

Candidate's answer so far: "${partialAnswer}"

Does this answer sound complete, or does it seem like the candidate is still in the middle of their thought?

Consider:
- Does it end mid-sentence?
- Does it answer the question asked?
- Does it trail off with filler words?

Return only one word: COMPLETE or CONTINUE`;
}

/**
 * Parse the completion check response
 */
export function parseCompletionCheck(response: string): 'COMPLETE' | 'CONTINUE' | 'UNKNOWN' {
  const normalized = response.trim().toUpperCase();
  if (normalized.includes('COMPLETE')) return 'COMPLETE';
  if (normalized.includes('CONTINUE')) return 'CONTINUE';
  return 'UNKNOWN';
}

/**
 * Get a user-friendly status message based on turn state
 */
export function getTurnStatusMessage(
  transcript: string,
  silenceDurationMs: number,
  analysis: TranscriptAnalysis
): string {
  if (silenceDurationMs < 300) {
    return 'Listening...';
  }
  
  if (analysis.isLikelyComplete && analysis.confidence > 0.7) {
    return 'Answer seems complete. Click "Submit Answer" when ready.';
  }
  
  if (silenceDurationMs > 2000 && transcript.trim().length > 0) {
    return 'Take your time... or click "Submit Answer" when done.';
  }
  
  if (silenceDurationMs > 1000) {
    return 'Still listening... Click "Submit Answer" when ready.';
  }
  
  return 'Listening...';
}

/**
 * Calculate speech rate (words per minute)
 */
export function calculateSpeechRate(wordCount: number, durationMs: number): number {
  if (durationMs <= 0) return 0;
  const minutes = durationMs / 60000;
  return Math.round(wordCount / minutes);
}

/**
 * Detect if the user might be struggling (long pauses, low word rate)
 */
export function detectStruggle(
  transcript: string,
  speechDurationMs: number,
  pauseCount: number
): { isStruggling: boolean; suggestion: string | null } {
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const speechRate = calculateSpeechRate(wordCount, speechDurationMs);
  
  // Very slow speech rate might indicate difficulty
  if (speechDurationMs > 15000 && speechRate < 60) {
    return {
      isStruggling: true,
      suggestion: 'Would you like me to rephrase the question or give you a simpler version?',
    };
  }
  
  // Many long pauses
  if (pauseCount > 5 && wordCount < 20) {
    return {
      isStruggling: true,
      suggestion: 'Take your time. Would it help if I broke down the question?',
    };
  }
  
  return { isStruggling: false, suggestion: null };
}

