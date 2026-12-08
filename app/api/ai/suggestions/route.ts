import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

// Rate limiting map (in production, use Redis or similar)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

// Rate limit: 10 requests per minute per user
const RATE_LIMIT = {
  maxRequests: 10,
  windowMs: 60 * 1000, // 1 minute
};

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const userLimit = rateLimitMap.get(userId);

  if (!userLimit || now > userLimit.resetTime) {
    rateLimitMap.set(userId, { count: 1, resetTime: now + RATE_LIMIT.windowMs });
    return true;
  }

  if (userLimit.count >= RATE_LIMIT.maxRequests) {
    return false;
  }

  userLimit.count++;
  return true;
}

export async function POST(request: Request) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    console.log('AI Suggestions API - Session:', session ? 'Authenticated' : 'Not authenticated');
    
    if (!session?.user) {
      console.log('AI Suggestions API - Unauthorized access attempt');
      return NextResponse.json(
        { error: "Unauthorized - Please sign in" },
        { status: 401 }
      );
    }

    // Check rate limit
    if (!checkRateLimit(session.user.id)) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please try again in a minute." },
        { status: 429 }
      );
    }

    const { prompt, fieldName, inputValue } = await request.json();

    if (!prompt || !fieldName || !inputValue) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Check if OpenAI API key is configured
    const openaiApiKey = process.env.OPENAI_API_KEY;
    console.log('AI Suggestions API - OpenAI API Key:', openaiApiKey ? 'Configured' : 'Not configured');
    
    if (!openaiApiKey) {
      console.log('AI Suggestions API - OpenAI API key missing');
      return NextResponse.json(
        { error: "AI suggestions are not configured" },
        { status: 503 }
      );
    }

    // Call OpenAI API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful AI assistant that provides professional suggestions for expert profiles on a consultant marketplace. Keep suggestions concise, actionable, and focused on improving client appeal.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: fieldName === 'positioningStatement' ? 100 : 150,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('OpenAI API error:', errorData);
      console.error('OpenAI API response status:', response.status);
      return NextResponse.json(
        { error: `Failed to generate AI suggestion: ${response.status} ${response.statusText}` },
        { status: 500 }
      );
    }

    const data = await response.json();
    const suggestion = data.choices?.[0]?.message?.content?.trim();

    if (!suggestion) {
      return NextResponse.json(
        { error: "No suggestion generated" },
        { status: 500 }
      );
    }

    return NextResponse.json({ suggestion });

  } catch (error) {
    console.error('AI suggestions API error:', error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 