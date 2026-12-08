import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { title, description, budget, startDate, endDate } = await req.json();
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: 'OPENAI_API_KEY not set' }, { status: 500 });

    // Calculate project duration if dates are provided
    let durationInfo = '';
    let projectDays = 0;
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      projectDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      const weeks = Math.round(projectDays / 7);
      const months = Math.round(projectDays / 30);
      
      if (projectDays < 7) {
        durationInfo = `Project Duration: ${projectDays} day${projectDays > 1 ? 's' : ''}`;
      } else if (projectDays < 30) {
        durationInfo = `Project Duration: ${weeks} week${weeks > 1 ? 's' : ''} (${projectDays} days)`;
      } else {
        durationInfo = `Project Duration: ${months} month${months > 1 ? 's' : ''} (${projectDays} days)`;
      }
    }

    // Determine project complexity to suggest appropriate number of deliverables
    let maxDeliverables = 5;
    let complexityGuidance = '';
    
    // Parse budget to numeric value
    let budgetNum = 0;
    if (budget) {
      const budgetStr = String(budget).replace(/[^0-9]/g, '');
      budgetNum = parseInt(budgetStr, 10) || 0;
    }
    
    // Determine if project is simple/small based on:
    // 1. Short duration (< 2 weeks)
    // 2. Low budget (< ₹10,000)
    // 3. Short description (< 200 characters)
    const isShortDuration = projectDays > 0 && projectDays < 14;
    const isLowBudget = budgetNum > 0 && budgetNum < 10000;
    const isShortDescription = description && description.length < 200;
    
    // Simple project: 2-3 deliverables
    // Medium project: 3-4 deliverables
    // Complex project: 4-5 deliverables
    if (isShortDuration && (isLowBudget || isShortDescription)) {
      maxDeliverables = 3;
      complexityGuidance = 'This appears to be a simple or small project. Suggest only 2-3 essential deliverables. Keep it concise and focused.';
    } else if (isShortDuration || isLowBudget || isShortDescription) {
      maxDeliverables = 4;
      complexityGuidance = 'This appears to be a medium-sized project. Suggest 3-4 deliverables based on the scope.';
    } else {
      maxDeliverables = 5;
      complexityGuidance = 'This appears to be a larger project. Suggest 4-5 deliverables based on the scope and complexity.';
    }

    const prompt = `Project: ${title}\nBudget: ${budget}\nDescription: ${description}${durationInfo ? `\n${durationInfo}` : ''}\n\n${complexityGuidance}\n\nBased on the project scope, budget, and timeline, suggest ${maxDeliverables === 3 ? '2-3' : maxDeliverables === 4 ? '3-4' : '4-5'} clear, outcome-based deliverables. For simple or small projects, prioritize fewer, more essential deliverables. Each deliverable should be one line with title + optional short description.`;

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: `You analyze project briefs and suggest deliverables based on project scope, complexity, budget, and timeline. For simple/small projects (short duration, low budget, or brief description), suggest only 2-3 essential deliverables. For medium projects, suggest 3-4 deliverables. For complex projects, suggest 4-5 deliverables. Always prioritize quality and relevance over quantity. Return only the deliverables list, one per line.` },
          { role: 'user', content: prompt },
        ],
        temperature: 0.3,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json({ error: `AI error: ${text}` }, { status: 500 });
    }
    const json = await res.json();
    const content: string = json.choices?.[0]?.message?.content ?? '';
    // Cap at maxDeliverables based on project complexity
    const lines = content.split('\n').map((l: string) => l.trim()).filter(Boolean).slice(0, maxDeliverables);
    const deliverables = lines.map((line: string) => {
      const [t, ...rest] = line.replace(/^[-*0-9.\s]+/, '').split('—');
      const desc = rest.join('—').trim();
      return { title: t.trim().replace(/^"|"$/g, ''), description: desc || undefined };
    });
    return NextResponse.json({ deliverables });
  } catch (error) {
    console.error('AI suggest error', error);
    return NextResponse.json({ error: 'Failed to suggest deliverables' }, { status: 500 });
  }
}


