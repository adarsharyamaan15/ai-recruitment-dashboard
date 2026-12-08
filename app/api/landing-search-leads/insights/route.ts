import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/api-auth";
import { getOpenAI } from "@/lib/openai";

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  try {
    const { searchParams } = request.nextUrl;
    const daysParam = searchParams.get("days");
    const days = daysParam ? Math.min(Math.max(Number(daysParam) || 30, 1), 365) : 30;

    const since = new Date();
    since.setDate(since.getDate() - days);

    const leads = await prisma.landingSearchLead.findMany({
      where: {
        createdAt: {
          gte: since,
        },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!leads.length) {
      return NextResponse.json(
        {
          summary: "No landing page search leads found for the selected period.",
          topQueries: [],
          hourlyDistribution: [],
          dailyCounts: [],
        },
        { status: 200 }
      );
    }

    type HourlyBucket = { hour: string; count: number };
    type DailyBucket = { date: string; count: number };

    const queryCounts = new Map<string, number>();
    const hourlyBuckets = new Map<string, number>();
    const dailyBuckets = new Map<string, number>();

    for (const lead of leads) {
      const q = lead.query.trim();
      if (q) {
        queryCounts.set(q, (queryCounts.get(q) ?? 0) + 1);
      }
      const dt = new Date(lead.createdAt);
      const hourKey = `${dt.getHours().toString().padStart(2, "0")}:00`;
      hourlyBuckets.set(hourKey, (hourlyBuckets.get(hourKey) ?? 0) + 1);

      const dateKey = dt.toISOString().slice(0, 10);
      dailyBuckets.set(dateKey, (dailyBuckets.get(dateKey) ?? 0) + 1);
    }

    const topQueries = Array.from(queryCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([query, count]) => ({ query, count }));

    const hourlyDistribution: HourlyBucket[] = Array.from(hourlyBuckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([hour, count]) => ({ hour, count }));

    const dailyCounts: DailyBucket[] = Array.from(dailyBuckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }));

    const prompt = `
You are an analytics assistant. You are given landing page search leads data.

Time window: last ${days} days
Total leads: ${leads.length}

Top queries with counts:
${topQueries.map((t) => `- "${t.query}" — ${t.count}`).join("\n")}

Daily counts:
${dailyCounts.map((d) => `- ${d.date}: ${d.count}`).join("\n")}

Hourly distribution:
${hourlyDistribution.map((h) => `- ${h.hour}: ${h.count}`).join("\n")}

Based on this data, provide:
1) A short 2–3 sentence executive summary.
2) 3–5 bullet points with concrete insights (patterns, spikes, demand themes).
3) 3 specific recommendations for landing page / product / growth experiments.

Keep it concise and focused for a busy admin.`;

    let summary =
      "Landing search insights are currently unavailable due to an AI error. Please try again later.";
    let themes: {
      name: string;
      total: number;
      queries: { query: string; count: number }[];
    }[] = [];

    const openai = getOpenAI();
    if (!openai) {
      summary = "AI insights are disabled because OPENAI_API_KEY is not configured.";
    } else try {
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a concise product and growth analytics assistant.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: 600,
        temperature: 0.3,
      });

      summary =
        completion.choices[0]?.message?.content?.trim() ??
        "AI summary could not be generated.";
    } catch (error) {
      console.error("Error generating landing search insights with OpenAI:", error);
    }

    // Ask GPT to group similar queries into themes for better aggregation
    if (openai && topQueries.length) {
      try {
        const clusteringPrompt = `
You are given a list of frequent landing-page search queries with counts.
Group similar queries into 4–8 high-level themes.

Respond ONLY with valid JSON in this shape:
{
  "themes": [
    {
      "name": "short theme name",
      "total": 0,
      "queries": [
        { "query": "original query string", "count": 0 }
      ]
    }
  ]
}

Queries:
${topQueries.map((t) => `- "${t.query}" (${t.count})`).join("\n")}
`;

        const clustering = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "You are a data analyst that clusters similar search phrases into concise themes. Always return strict JSON.",
            },
            { role: "user", content: clusteringPrompt },
          ],
          max_tokens: 800,
          temperature: 0.2,
        });

        const raw = clustering.choices[0]?.message?.content ?? "";
        try {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.themes)) {
            themes = parsed.themes
              .map((t: any) => ({
                name: String(t.name ?? "").slice(0, 80) || "Other",
                total: Number(t.total ?? 0) || 0,
                queries: Array.isArray(t.queries)
                  ? t.queries.map((q: any) => ({
                      query: String(q.query ?? ""),
                      count: Number(q.count ?? 0) || 0,
                    }))
                  : [],
              }))
              .filter((t: any) => t.name && t.total >= 0);
          }
        } catch (parseError) {
          console.error(
            "Failed to parse landing search clustering JSON:",
            parseError
          );
        }
      } catch (error) {
        console.error("Error clustering landing search queries with OpenAI:", error);
      }
    }

    return NextResponse.json({
      summary,
      topQueries,
      hourlyDistribution,
      dailyCounts,
      themes,
    });
  } catch (error) {
    console.error("Error computing landing search insights:", error);
    return NextResponse.json(
      { error: "Failed to compute landing search insights" },
      { status: 500 }
    );
  }
}

