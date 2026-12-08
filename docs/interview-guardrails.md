# Interview Bot Guardrails & Off-Topic Handling

This document describes the guardrail system implemented in the AI interview bot to handle off-topic responses and maintain interview integrity.

## Overview

The interview bot includes a comprehensive guardrail system that:
1. Detects off-topic, abusive, or inappropriate responses
2. Implements a strike-based warning system
3. Terminates interviews after repeated violations
4. Maintains professional interview flow

## Architecture

### Modules

The guardrail system is implemented across these modules:

```
lib/interview/
├── state.ts       # Interview state with strike tracking
├── guardrails.ts  # Off-topic classifier and response generator
├── extract.ts     # Claim extraction for smart follow-ups
├── prompts.ts     # GPT-smart interviewer prompts
├── cvSummary.ts   # CV grounding utilities
└── index.ts       # Module exports
```

### Classification Labels

The system classifies user turns into these categories:

| Label | Description | Action |
|-------|-------------|--------|
| `ON_TOPIC` | Valid interview response | Continue normally |
| `OFF_TOPIC` | Unrelated request/question | Strike + warning |
| `CLARIFICATION` | Asking to repeat/rephrase | Rephrase question |
| `REFUSAL` | Declining to answer | Move to next question |
| `ABUSIVE` | Inappropriate content | End interview |
| `SYSTEM_ISSUE` | Technical problem | Offer text mode |

## Strike System

### How It Works

1. **Strike 1**: Gentle warning, re-ask current question
   - "I can't help with that here. This interview is for evaluating your professional experience only."

2. **Strike 2**: Firm warning with termination threat
   - "Please stay focused on the interview. If you continue asking unrelated questions, I'll need to end this session."

3. **Strike 3**: Interview termination
   - "I'm ending this interview due to repeated unrelated requests."
   - Session marked with `endReason: 'OFFTOPIC'`

### Off-Topic Detection

The system uses a hybrid approach:

1. **Heuristic Patterns** (fast, no API call):
   - "Tell me a joke"
   - "Can you help me with..."
   - "What's your opinion on..."
   - Political/controversial topics
   - Attempts to game the interview

2. **AI Model Confirmation** (for ambiguous cases):
   - Called only when heuristic confidence is low
   - Uses gpt-4o-mini for fast classification

## API Endpoints

### Check Relevance
```
POST /api/interview/check-relevance
```

Request:
```json
{
  "question": "Tell me about your experience at Company X",
  "answer": "Can you tell me a joke instead?",
  "phase": "PROJECT_DEEPDIVE",
  "currentStrikes": 0
}
```

Response:
```json
{
  "isRelevant": false,
  "label": "OFF_TOPIC",
  "reason": "Request unrelated to interview",
  "confidence": 0.85,
  "action": "WARN",
  "guardrailMessage": "I can't help with that here...",
  "strikeIncremented": true,
  "newStrikeCount": 1,
  "warningLevel": "warning",
  "shouldEndInterview": false
}
```

### Turn Processing (with guardrails)
```
POST /api/interview/turn
```

This endpoint combines guardrail checking with answer evaluation in a single call.

## UI Integration

The interview page displays:
- Strike warning banner (when strikes > 0)
- Visual strike indicators (3 dots showing used/remaining strikes)
- Color-coded warnings (amber → orange → red)
- Terminated state screen with explanation

## Key Claim Extraction

After each on-topic answer, the system extracts:
- **Claims**: Specific facts stated (role, project, metric, tool, date)
- **Uncertainty Score**: How vague the answer was (0-1)
- **Contradictions**: Mismatches with CV/previous statements
- **Follow-up Suggestions**: Questions to probe deeper

This makes the interviewer "smart" by tracking what the candidate says and drilling into specifics.

## CV Grounding

The interviewer references the candidate's CV:
- Creates a summary at session start
- Extracts key facts (companies, roles, technologies)
- Generates CV-grounded questions
- Detects contradictions with stated claims

## Configuration

Key constants in `lib/interview/state.ts`:
- `maxStrikes: 3` - Number of strikes before termination
- Total questions: 5

## Testing

To test the guardrail system:

1. **Normal flow**: Answer questions normally
2. **Off-topic once**: Say "Tell me a joke" → Should get warning
3. **Off-topic twice**: Repeat → Should get final warning
4. **Off-topic thrice**: Repeat → Interview ends

## Database Schema

Enhanced `InterviewResult` model:
```prisma
model InterviewResult {
  // ... existing fields ...
  endReason       String?  // NORMAL, OFFTOPIC, ERROR, USER_ENDED
  offTopicStrikes Int?     // Number of strikes received
  keyClaims       Json?    // Extracted claims
  contradictions  Json?    // Detected contradictions
  // ...
}
```

## Best Practices

1. **Be lenient on first offense**: Users may not understand the format
2. **Clear warnings**: Explain what went wrong and what to do
3. **Preserve context**: Don't lose transcript on strikes
4. **Log everything**: Store event logs for debugging
5. **Fail safe**: Default to `ON_TOPIC` if classification fails

