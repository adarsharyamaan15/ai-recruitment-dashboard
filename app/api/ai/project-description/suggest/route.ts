import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { title } = await req.json();
    
    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: 'OPENAI_API_KEY not set' }, { status: 500 });

    const prompt = `Using ONLY the project title below, write a single concise paragraph (3–5 sentences) describing the project in professional, plain language. Do NOT include headings, lists, bullet points, sections, or placeholders. Keep it under 130 words and make it sound like a clear project brief.

Title: "${title}"`;

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { 
            role: 'system', 
            content: 'You generate one-paragraph professional project descriptions. No headings, no lists, no placeholders—just a single concise paragraph.' 
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.5,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json({ error: `AI error: ${text}` }, { status: 500 });
    }

    const json = await res.json();
    const description: string = json.choices?.[0]?.message?.content ?? '';
    
    if (!description) {
      return NextResponse.json({ error: 'No description generated' }, { status: 500 });
    }

    return NextResponse.json({ description: description.trim() });
  } catch (error) {
    console.error('AI project description error', error);
    return NextResponse.json({ error: 'Failed to generate project description' }, { status: 500 });
  }
}

