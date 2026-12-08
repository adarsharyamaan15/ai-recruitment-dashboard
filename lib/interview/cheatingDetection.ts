/**
 * Cheating Detection for Interview Answers
 * 
 * Detects if answers are:
 * - AI-generated (ChatGPT, etc.)
 * - Read from a screen/document
 * - Generic/Googled responses
 */

export interface CheatingIndicators {
  aiGeneratedRisk: number; // 0-1, likelihood answer is AI-generated
  readingRisk: number; // 0-1, likelihood answer is being read
  genericAnswerRisk: number; // 0-1, likelihood answer is generic/googled
  overallRisk: number; // 0-1, overall cheating risk
  indicators: string[]; // Specific indicators found
  confidence: number; // 0-1, confidence in detection
}

/**
 * Patterns that suggest AI-generated content
 */
const AI_GENERATED_PATTERNS = [
  // Overly formal/structured language
  /^(In conclusion|To summarize|It is important to note|Furthermore|Moreover|Additionally)/i,
  // Perfect grammar with no natural speech patterns
  /(?:^|[.!?]\s+)[A-Z][a-z]+(?:, [A-Z][a-z]+)* (?:is|are|was|were) (?:a|an|the) [a-z]+/g,
  // Excessive use of transition words
  /(?:however|therefore|moreover|furthermore|additionally|consequently|nevertheless|thus|hence)/gi,
  // Perfect sentence structure throughout
  // Lists with perfect formatting
  /^\d+\.\s+[A-Z]/m,
  // Overly polished language
  /(?:demonstrate|illustrate|exemplify|signify|indicate|suggest|highlight|emphasize)/gi,
  // Lack of personal pronouns in first person
  /^(?!.*\b(I|me|my|we|our)\b).{50,}/i,
];

/**
 * Patterns that suggest reading from screen
 */
const READING_PATTERNS = [
  // Very long sentences without natural pauses
  /[^.!?]{100,}/,
  // Perfect punctuation throughout
  // Lack of filler words (um, uh, like)
  /^(?!.*\b(um|uh|er|ah|like|you know|I mean)\b).{100,}/i,
  // Monotone indicators (hard to detect in text, but formal structure suggests it)
  // Very structured responses
];

/**
 * Patterns that suggest generic/googled answers
 */
const GENERIC_PATTERNS = [
  // Generic definitions
  /^(?:[A-Z][a-z]+ ){1,3} (?:is|are|refers to|means) (?:a|an|the) [a-z]+ (?:that|which)/i,
  // Wikipedia-style language
  /(?:According to|As defined by|It is widely known|It is commonly understood)/i,
  // No personal experience markers
  /^(?!.*\b(I|me|my|we|our|personally|in my experience|when I|I have|I was|I did)\b).{80,}/i,
  // Overly general statements
  /(?:generally|typically|usually|commonly|often|frequently|in general|as a rule)/gi,
  // Textbook definitions
  /(?:is defined as|can be described as|is characterized by|consists of|comprises)/i,
];

/**
 * Natural speech indicators (good signs)
 */
const NATURAL_SPEECH_INDICATORS = [
  /\b(um|uh|er|ah|like|you know|I mean|basically|actually|honestly|well)\b/i,
  /\b(I|me|my|we|our|personally|in my experience|when I|I have|I was|I did)\b/i,
  /(?:so|but|and|or)\s+[a-z]+/i, // Natural connectors
  /[.!?]\s+[a-z]/i, // Natural sentence breaks
  /\b(yeah|yes|no|right|okay|ok)\b/i, // Conversational markers
];

/**
 * Analyze answer for cheating indicators
 */
export function detectCheatingIndicators(
  answer: string,
  question: string,
  previousAnswers: string[] = []
): CheatingIndicators {
  const text = answer.trim();
  const words = text.split(/\s+/);
  const wordCount = words.length;
  
  if (wordCount < 10) {
    // Too short to analyze meaningfully
    return {
      aiGeneratedRisk: 0,
      readingRisk: 0,
      genericAnswerRisk: 0,
      overallRisk: 0,
      indicators: [],
      confidence: 0,
    };
  }

  const indicators: string[] = [];
  let aiScore = 0;
  let readingScore = 0;
  let genericScore = 0;

  // Check for AI-generated patterns
  let aiMatches = 0;
  for (const pattern of AI_GENERATED_PATTERNS) {
    if (pattern.test(text)) {
      aiMatches++;
      indicators.push(`AI pattern detected: ${pattern.toString()}`);
    }
  }
  
  // Count transition words (AI tends to overuse them)
  const transitionWords = (text.match(/(?:however|therefore|moreover|furthermore|additionally|consequently|nevertheless|thus|hence)/gi) || []).length;
  if (transitionWords > wordCount / 20) {
    aiScore += 0.3;
    indicators.push("Excessive use of transition words");
  }
  
  // Check for lack of first-person pronouns (AI often avoids "I")
  const firstPersonCount = (text.match(/\b(I|me|my|we|our)\b/gi) || []).length;
  if (firstPersonCount < wordCount / 50 && wordCount > 50) {
    aiScore += 0.4;
    indicators.push("Lack of first-person pronouns suggests AI-generated content");
  }
  
  // Perfect grammar score (AI has perfect grammar)
  const sentenceEndings = (text.match(/[.!?]/g) || []).length;
  const capitalLetters = (text.match(/[A-Z]/g) || []).length;
  if (sentenceEndings > 0 && capitalLetters / sentenceEndings > 0.9) {
    aiScore += 0.2;
    indicators.push("Unusually perfect grammar and capitalization");
  }

  // Check for reading patterns
  // Very long sentences without natural breaks
  const longSentences = text.split(/[.!?]/).filter(s => s.trim().length > 100);
  if (longSentences.length > 0) {
    readingScore += 0.3;
    indicators.push("Very long sentences suggest reading from text");
  }
  
  // Lack of filler words (natural speech has them)
  const fillerWords = (text.match(/\b(um|uh|er|ah|like|you know|I mean)\b/gi) || []).length;
  if (fillerWords === 0 && wordCount > 30) {
    readingScore += 0.4;
    indicators.push("No filler words - suggests reading rather than natural speech");
  }
  
  // Perfect punctuation throughout
  const punctuationMarks = (text.match(/[.,;:!?]/g) || []).length;
  if (punctuationMarks > wordCount / 5) {
    readingScore += 0.2;
    indicators.push("Excessive punctuation suggests reading from formatted text");
  }

  // Check for generic/googled patterns
  let genericMatches = 0;
  for (const pattern of GENERIC_PATTERNS) {
    if (pattern.test(text)) {
      genericMatches++;
      indicators.push(`Generic pattern detected: ${pattern.toString()}`);
    }
  }
  
  // Check for definition-style language
  const definitionMarkers = (text.match(/(?:is defined as|can be described as|is characterized by|refers to|means)/gi) || []).length;
  if (definitionMarkers > 0 && firstPersonCount === 0) {
    genericScore += 0.5;
    indicators.push("Definition-style language without personal experience");
  }
  
  // Check for lack of specific details
  const specificMarkers = (text.match(/\b(\d+|percent|%|years?|months?|weeks?|days?|hours?|minutes?|specific|exactly|precisely|specifically)\b/gi) || []).length;
  if (specificMarkers < wordCount / 30 && wordCount > 50) {
    genericScore += 0.3;
    indicators.push("Lack of specific details or numbers");
  }
  
  // Check for personal experience
  const personalMarkers = (text.match(/\b(I|me|my|we|our|personally|in my experience|when I|I have|I was|I did|I worked|I built|I created|I developed|I managed)\b/gi) || []).length;
  if (personalMarkers === 0 && wordCount > 40) {
    genericScore += 0.4;
    indicators.push("No personal experience markers - suggests generic answer");
  }

  // Check for natural speech (reduces risk scores)
  let naturalSpeechScore = 0;
  for (const pattern of NATURAL_SPEECH_INDICATORS) {
    if (pattern.test(text)) {
      naturalSpeechScore += 0.1;
    }
  }
  
  // Reduce risk if natural speech is present
  if (naturalSpeechScore > 0.3) {
    aiScore = Math.max(0, aiScore - 0.2);
    readingScore = Math.max(0, readingScore - 0.3);
    genericScore = Math.max(0, genericScore - 0.2);
  }

  // Check for consistency with previous answers
  if (previousAnswers.length > 0) {
    const previousStyle = previousAnswers.join(' ');
    const currentStyle = text;
    
    // If previous answers had natural speech but current doesn't, it's suspicious
    const prevNatural = NATURAL_SPEECH_INDICATORS.some(p => p.test(previousStyle));
    const currNatural = NATURAL_SPEECH_INDICATORS.some(p => p.test(currentStyle));
    
    if (prevNatural && !currNatural) {
      aiScore += 0.2;
      readingScore += 0.2;
      indicators.push("Inconsistent style with previous answers");
    }
  }

  // Normalize scores to 0-1
  aiScore = Math.min(1, aiScore);
  readingScore = Math.min(1, readingScore);
  genericScore = Math.min(1, genericScore);
  
  // Calculate overall risk (weighted average)
  const overallRisk = (aiScore * 0.4 + readingScore * 0.3 + genericScore * 0.3);
  
  // Calculate confidence based on number of indicators
  const confidence = Math.min(1, indicators.length * 0.15 + (overallRisk > 0.5 ? 0.3 : 0));

  return {
    aiGeneratedRisk: aiScore,
    readingRisk: readingScore,
    genericAnswerRisk: genericScore,
    overallRisk: overallRisk,
    indicators: indicators.slice(0, 5), // Limit to top 5 indicators
    confidence: confidence,
  };
}

/**
 * Build prompt for AI to detect cheating
 */
export function buildCheatingDetectionPrompt(
  answer: string,
  question: string,
  previousAnswers: string[],
  profileData: any
): string {
  return `You are an expert at detecting if interview answers are:
1. AI-generated (ChatGPT, Claude, etc.)
2. Being read from a screen/document
3. Generic/googled responses without personal experience

QUESTION: "${question}"

CANDIDATE'S ANSWER: "${answer}"

PREVIOUS ANSWERS (for style consistency):
${previousAnswers.map((a, i) => `Answer ${i + 1}: ${a.substring(0, 200)}...`).join('\n')}

CANDIDATE PROFILE:
- Name: ${profileData.name}
- Experience: ${profileData.yearsOfExperience || 'Not specified'} years
- Expertise: ${profileData.expertise || 'Not specified'}

ANALYZE FOR:

1. AI-GENERATED INDICATORS:
   - Overly formal/structured language
   - Perfect grammar with no natural speech patterns
   - Excessive transition words (however, therefore, moreover, etc.)
   - Lack of first-person pronouns (I, me, my, we)
   - Overly polished language
   - Lists with perfect formatting

2. READING FROM SCREEN INDICATORS:
   - Very long sentences without natural pauses
   - Perfect punctuation throughout
   - Lack of filler words (um, uh, like, you know)
   - Monotone/formal structure
   - No self-corrections or hesitations

3. GENERIC/GOOGLED INDICATORS:
   - Generic definitions without personal experience
   - Wikipedia-style language
   - No personal experience markers
   - Overly general statements
   - Textbook definitions
   - No specific details, metrics, or examples

4. NATURAL SPEECH INDICATORS (GOOD SIGNS):
   - Filler words (um, uh, like, you know)
   - First-person pronouns and personal experience
   - Natural connectors and conversational markers
   - Self-corrections or hesitations
   - Specific details, metrics, examples
   - Inconsistent with AI-generated patterns

Return ONLY a JSON object:
{
  "aiGeneratedRisk": 0.0-1.0,
  "readingRisk": 0.0-1.0,
  "genericAnswerRisk": 0.0-1.0,
  "overallRisk": 0.0-1.0,
  "indicators": ["indicator 1", "indicator 2", "indicator 3"],
  "confidence": 0.0-1.0,
  "explanation": "Brief explanation of why this risk score was assigned"
}`;
}
