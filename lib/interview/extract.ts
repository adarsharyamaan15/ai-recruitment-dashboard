/**
 * Key Claim Extractor
 * 
 * Extracts key claims, facts, and verifiable information from candidate answers.
 * Used to make the interviewer "smart" by tracking what the candidate says.
 */

import type { KeyClaim, Contradiction, InterviewState } from './state';
import { generateClaimId, generateContradictionId } from './state';

// Extraction result from a single turn
export interface ExtractionResult {
  claims: KeyClaim[];
  uncertaintyScore: number; // 0-1, how vague/uncertain the answer is
  possibleContradictions: Contradiction[];
  suggestedFollowUps: string[];
}

// Categories of claims we extract
export type ClaimCategory = 
  | 'role'           // Job titles, positions
  | 'project'        // Project names, descriptions
  | 'metric'         // Numbers, percentages, quantities
  | 'tool'           // Technologies, frameworks, tools
  | 'date'           // Timeframes, durations
  | 'responsibility' // Actions taken, duties performed
  | 'skill';         // Skills mentioned or demonstrated

/**
 * Build prompt for claim extraction
 */
export function buildExtractionPrompt(
  candidateAnswer: string,
  currentQuestion: string,
  cvContent: string,
  previousClaims: KeyClaim[]
): string {
  const previousClaimsText = previousClaims.length > 0
    ? `\nPREVIOUS CLAIMS MADE:\n${previousClaims.map(c => `- ${c.claim} (${c.category})`).join('\n')}`
    : '';

  return `You are a claim extractor for a professional interview system.

CONTEXT:
Question Asked: "${currentQuestion}"

Candidate's Answer: "${candidateAnswer}"

CV/Profile Summary:
${cvContent.substring(0, 2000)}
${previousClaimsText}

TASK:
Extract all verifiable claims and facts from the candidate's answer.

For each claim, identify:
1. The specific claim/fact stated
2. Category: role | project | metric | tool | date | responsibility | skill
3. Confidence: How definitively was it stated (0.0-1.0)
4. Any CV reference if the claim relates to something in their CV

Also assess:
- Uncertainty score: How vague or uncertain was the overall answer (0.0 = very specific, 1.0 = very vague)
- Possible contradictions: Does anything contradict their CV or previous claims?
- Suggested follow-ups: What should the interviewer probe deeper on?

Return ONLY a JSON object:
{
  "claims": [
    {
      "claim": "specific claim text",
      "category": "role|project|metric|tool|date|responsibility|skill",
      "confidence": 0.0-1.0,
      "cvReference": "related CV text if applicable or null"
    }
  ],
  "uncertaintyScore": 0.0-1.0,
  "possibleContradictions": [
    {
      "claimA": "what candidate said",
      "claimB": "what CV/previous statement said",
      "sourceA": "answer",
      "sourceB": "cv|profile|answer",
      "severity": "low|medium|high"
    }
  ],
  "suggestedFollowUps": [
    "specific question to probe deeper"
  ]
}`;
}

/**
 * Parse extraction response from AI model
 */
export function parseExtractionResponse(
  response: string,
  turnNumber: number
): ExtractionResult | null {
  try {
    let jsonText = response.trim();
    
    // Handle markdown code blocks
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    
    const parsed = JSON.parse(jsonText);
    
    // Transform claims into proper KeyClaim objects
    const claims: KeyClaim[] = (parsed.claims || []).map((c: {
      claim?: string;
      category?: string;
      confidence?: number;
      cvReference?: string;
    }) => ({
      id: generateClaimId(),
      turn: turnNumber,
      claim: c.claim || '',
      category: (c.category || 'skill') as ClaimCategory,
      confidence: typeof c.confidence === 'number' ? c.confidence : 0.5,
      cvReference: c.cvReference || undefined,
      verified: false,
    }));
    
    // Transform contradictions
    const contradictions: Contradiction[] = (parsed.possibleContradictions || []).map((c: {
      claimA?: string;
      claimB?: string;
      sourceA?: string;
      sourceB?: string;
      severity?: string;
    }) => ({
      id: generateContradictionId(),
      claimA: c.claimA || '',
      claimB: c.claimB || '',
      sourceA: (c.sourceA || 'answer') as 'answer' | 'cv' | 'profile',
      sourceB: (c.sourceB || 'cv') as 'answer' | 'cv' | 'profile',
      severity: (c.severity || 'low') as 'low' | 'medium' | 'high',
      addressed: false,
      turnDetected: turnNumber,
    }));
    
    return {
      claims,
      uncertaintyScore: typeof parsed.uncertaintyScore === 'number' 
        ? parsed.uncertaintyScore 
        : 0.5,
      possibleContradictions: contradictions,
      suggestedFollowUps: Array.isArray(parsed.suggestedFollowUps) 
        ? parsed.suggestedFollowUps 
        : [],
    };
  } catch {
    return null;
  }
}

/**
 * Simple heuristic extraction (fallback if AI fails)
 */
export function extractClaimsHeuristic(
  candidateAnswer: string,
  turnNumber: number
): KeyClaim[] {
  const claims: KeyClaim[] = [];
  const text = candidateAnswer.toLowerCase();
  
  // Extract years of experience mentions
  const yearsMatch = text.match(/(\d+)\s*(years?|yrs?)\s*(of\s*)?(experience|exp)?/i);
  if (yearsMatch) {
    claims.push({
      id: generateClaimId(),
      turn: turnNumber,
      claim: `${yearsMatch[1]} years of experience`,
      category: 'date',
      confidence: 0.8,
      verified: false,
    });
  }
  
  // Extract company/organization mentions
  const companyPatterns = [
    /(?:worked at|was at|joined|with)\s+([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)?)/g,
    /at\s+([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)?)\s+(?:as|where|for)/g,
  ];
  
  for (const pattern of companyPatterns) {
    let match;
    while ((match = pattern.exec(candidateAnswer)) !== null) {
      claims.push({
        id: generateClaimId(),
        turn: turnNumber,
        claim: `Worked at ${match[1]}`,
        category: 'role',
        confidence: 0.6,
        verified: false,
      });
    }
  }
  
  // Extract role mentions
  const rolePatterns = [
    /(?:as a|was a|am a|worked as)\s+([A-Za-z]+(?:\s+[A-Za-z]+)?(?:\s+(?:engineer|developer|manager|lead|director|analyst|consultant|architect|designer))?)/gi,
  ];
  
  for (const pattern of rolePatterns) {
    let match;
    while ((match = pattern.exec(candidateAnswer)) !== null) {
      if (match[1].length > 3) { // Skip very short matches
        claims.push({
          id: generateClaimId(),
          turn: turnNumber,
          claim: `Role: ${match[1]}`,
          category: 'role',
          confidence: 0.7,
          verified: false,
        });
      }
    }
  }
  
  // Extract technology/tool mentions (common tech terms)
  const techTerms = [
    'react', 'vue', 'angular', 'node', 'python', 'java', 'javascript', 'typescript',
    'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'sql', 'mongodb', 'postgresql',
    'redis', 'graphql', 'rest', 'api', 'microservices', 'machine learning', 'ai',
    'tensorflow', 'pytorch', 'pandas', 'numpy', 'figma', 'sketch', 'jira', 'git',
  ];
  
  for (const term of techTerms) {
    if (text.includes(term)) {
      claims.push({
        id: generateClaimId(),
        turn: turnNumber,
        claim: `Uses ${term.charAt(0).toUpperCase() + term.slice(1)}`,
        category: 'tool',
        confidence: 0.8,
        verified: false,
      });
    }
  }
  
  // Extract metric mentions
  const metricPatterns = [
    /(\d+(?:\.\d+)?)\s*%/g,           // Percentages
    /(\d+(?:k|m|million|thousand))/gi, // Large numbers
    /(?:team of|led|managed)\s*(\d+)/gi, // Team sizes
    /(\d+)\s*(?:users?|customers?|clients?)/gi, // User counts
  ];
  
  for (const pattern of metricPatterns) {
    let match;
    while ((match = pattern.exec(candidateAnswer)) !== null) {
      claims.push({
        id: generateClaimId(),
        turn: turnNumber,
        claim: match[0],
        category: 'metric',
        confidence: 0.9,
        verified: false,
      });
    }
  }
  
  return claims;
}

/**
 * Calculate uncertainty score heuristically
 */
export function calculateUncertaintyScore(answer: string): number {
  const text = answer.toLowerCase();
  let score = 0.3; // Base score - assume somewhat specific
  
  // Vague language increases uncertainty
  const vagueTerms = [
    'maybe', 'perhaps', 'kind of', 'sort of', 'i think', 'i guess',
    'probably', 'might', 'could be', 'something like', 'around',
    'approximately', 'roughly', 'basically', 'essentially',
  ];
  
  for (const term of vagueTerms) {
    if (text.includes(term)) {
      score += 0.1;
    }
  }
  
  // Very short answers are uncertain
  const wordCount = answer.trim().split(/\s+/).length;
  if (wordCount < 10) {
    score += 0.3;
  } else if (wordCount < 20) {
    score += 0.15;
  }
  
  // Specific details decrease uncertainty
  const specificPatterns = [
    /\d{4}/, // Years
    /\d+%/,  // Percentages
    /\d+\s*(million|thousand|k)/i, // Large numbers
    /specifically/i,
    /for example/i,
    /in particular/i,
  ];
  
  for (const pattern of specificPatterns) {
    if (pattern.test(answer)) {
      score -= 0.1;
    }
  }
  
  return Math.max(0, Math.min(1, score)); // Clamp to 0-1
}

/**
 * Find potential contradictions with CV
 */
export function findCVContradictions(
  claims: KeyClaim[],
  cvContent: string,
  turnNumber: number
): Contradiction[] {
  const contradictions: Contradiction[] = [];
  const cvLower = cvContent.toLowerCase();
  
  for (const claim of claims) {
    if (claim.category === 'date') {
      // Check if years of experience contradict CV dates
      const yearsMatch = claim.claim.match(/(\d+)/);
      if (yearsMatch) {
        const claimedYears = parseInt(yearsMatch[1]);
        // Look for year ranges in CV
        const yearRanges = cvContent.match(/20\d{2}\s*[-–]\s*(?:20\d{2}|present)/gi);
        if (yearRanges) {
          // Calculate total years from CV (simplified)
          let cvYears = 0;
          for (const range of yearRanges) {
            const years = range.match(/(\d{4})/g);
            if (years && years.length >= 1) {
              const start = parseInt(years[0]);
              const end = years[1] ? parseInt(years[1]) : new Date().getFullYear();
              cvYears += end - start;
            }
          }
          
          // Flag if significant difference
          if (Math.abs(claimedYears - cvYears) > 2) {
            contradictions.push({
              id: generateContradictionId(),
              claimA: `Claimed ${claimedYears} years experience`,
              claimB: `CV suggests approximately ${cvYears} years`,
              sourceA: 'answer',
              sourceB: 'cv',
              severity: Math.abs(claimedYears - cvYears) > 5 ? 'high' : 'medium',
              addressed: false,
              turnDetected: turnNumber,
            });
          }
        }
      }
    }
    
    // Check for role contradictions
    if (claim.category === 'role' && claim.claim.includes('Worked at')) {
      const company = claim.claim.replace('Worked at ', '').toLowerCase();
      if (company.length > 2 && !cvLower.includes(company)) {
        contradictions.push({
          id: generateContradictionId(),
          claimA: claim.claim,
          claimB: 'Company not found in CV',
          sourceA: 'answer',
          sourceB: 'cv',
          severity: 'low',
          addressed: false,
          turnDetected: turnNumber,
        });
      }
    }
  }
  
  return contradictions;
}

/**
 * Generate follow-up questions based on extracted claims
 */
export function generateFollowUpSuggestions(
  claims: KeyClaim[],
  uncertaintyScore: number
): string[] {
  const suggestions: string[] = [];
  
  if (uncertaintyScore > 0.6) {
    suggestions.push("Can you be more specific about your role in that project?");
    suggestions.push("What were the exact deliverables you were responsible for?");
  }
  
  for (const claim of claims) {
    switch (claim.category) {
      case 'metric':
        suggestions.push(`How did you measure and track those ${claim.claim} results?`);
        break;
      case 'project':
        suggestions.push(`What was the timeline for that project and what were the main challenges?`);
        break;
      case 'role':
        suggestions.push(`What were your key responsibilities in that role?`);
        break;
      case 'tool':
        suggestions.push(`Can you walk me through a specific problem you solved using ${claim.claim}?`);
        break;
    }
  }
  
  // Deduplicate and limit
  return Array.from(new Set(suggestions)).slice(0, 3);
}

/**
 * Merge new extraction results into existing state
 */
export function mergeExtractionIntoState(
  state: InterviewState,
  extraction: ExtractionResult
): InterviewState {
  return {
    ...state,
    keyClaims: [...state.keyClaims, ...extraction.claims],
    contradictions: [...state.contradictions, ...extraction.possibleContradictions],
    followUpQueue: [
      ...state.followUpQueue,
      ...extraction.suggestedFollowUps.filter(
        f => !state.followUpQueue.includes(f)
      )
    ].slice(0, 5), // Keep max 5 follow-ups
    lastActivityAt: Date.now(),
  };
}

