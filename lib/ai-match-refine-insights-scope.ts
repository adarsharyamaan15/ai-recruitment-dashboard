import type { QueryInsights } from "@/types/ai-matchmaking";

type PatchKey =
  | "summary"
  | "detectedThemes"
  | "suggestedDeliverables"
  | "suggestedTimeline"
  | "marketAnalysis"
  | "marketTrends"
  | "similarQueries"
  | "suggestedEngagement";

const SCOPE_PATCH_KEYS: Record<string, PatchKey[]> = {
  how_we_read: ["summary"],
  themes: ["detectedThemes"],
  deliverables: ["suggestedDeliverables"],
  timeline: ["suggestedTimeline"],
  market_analysis: ["marketAnalysis"],
  industry_trends: ["marketTrends"],
  similar_searches: ["similarQueries"],
  suggested_engagement: ["suggestedEngagement"],
};

/**
 * Update only the insight fields for the chosen scope; preserve the rest.
 */
export async function refineInsightsForScope(
  current: QueryInsights,
  mergedBrief: string,
  scopeId: string,
  scopeLabel: string,
  userNote: string
): Promise<QueryInsights> {
  const keys = SCOPE_PATCH_KEYS[scopeId];
  if (!keys?.length) {
    return current;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return patchInsightsFallback(current, keys, userNote);
  }

  const keyList = keys.join(", ");
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You refine a consulting matchmaking insights object. Return ONLY valid JSON with keys drawn strictly from this set: ${keyList}. Replace values for those keys only; types must match QueryInsights (summary string, detectedThemes string[], suggestedDeliverables string[], suggestedTimeline string, marketAnalysis string, marketTrends string[], similarQueries string[], suggestedEngagement string). Do not invent facts about the client's company beyond what they wrote.`,
          },
          {
            role: "user",
            content: `Section being refined: "${scopeLabel}" (id: ${scopeId})

Project brief (context):
---
${mergedBrief.slice(0, 6000)}
---

Current insights (subset may be updated):
${JSON.stringify(
              Object.fromEntries(
                keys.map((k) => {
                  const v = current[k as keyof QueryInsights];
                  if (
                    k === "detectedThemes" ||
                    k === "suggestedDeliverables" ||
                    k === "marketTrends" ||
                    k === "similarQueries"
                  ) {
                    return [k, Array.isArray(v) ? v : []];
                  }
                  return [k, v ?? ""];
                })
              )
            )}

User note (apply only to this section):
---
${userNote.slice(0, 3000)}
---`,
          },
        ],
        temperature: 0.35,
        response_format: { type: "json_object" },
      }),
    });

    if (!res.ok) {
      return patchInsightsFallback(current, keys, userNote);
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const raw = json.choices?.[0]?.message?.content;
    if (!raw) {
      return patchInsightsFallback(current, keys, userNote);
    }

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const next: QueryInsights = { ...current };

    for (const k of keys) {
      const v = parsed[k];
      if (k === "summary" && typeof v === "string") {
        next.summary = v.slice(0, 600);
      } else if (
        (k === "detectedThemes" ||
          k === "suggestedDeliverables" ||
          k === "marketTrends" ||
          k === "similarQueries") &&
        Array.isArray(v)
      ) {
        const arr = v
          .filter((x): x is string => typeof x === "string")
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 12);
        if (arr.length) {
          const n = next as unknown as Record<string, unknown>;
          n[k] = arr;
        }
      } else if (
        (k === "suggestedTimeline" ||
          k === "marketAnalysis" ||
          k === "suggestedEngagement") &&
        typeof v === "string" &&
        v.trim()
      ) {
        const n = next as unknown as Record<string, unknown>;
        n[k] = v.trim().slice(0, 1200);
      }
    }

    return next;
  } catch {
    return patchInsightsFallback(current, keys, userNote);
  }
}

function patchInsightsFallback(
  current: QueryInsights,
  keys: PatchKey[],
  userNote: string
): QueryInsights {
  const next: QueryInsights = { ...current };
  const note = userNote.trim();
  for (const k of keys) {
    if (k === "summary") {
      next.summary = `${current.summary}\n\n(Update — ${note})`.slice(0, 600);
    } else if (k === "marketAnalysis") {
      next.marketAnalysis = `${current.marketAnalysis ?? ""}\n\n${note}`.slice(
        0,
        1200
      );
    } else if (k === "suggestedTimeline") {
      next.suggestedTimeline =
        `${current.suggestedTimeline ?? ""}\n\n${note}`.slice(0, 1200);
    } else if (k === "suggestedEngagement" && note) {
      next.suggestedEngagement = note.slice(0, 200);
    } else if (k === "detectedThemes") {
      next.detectedThemes = [...current.detectedThemes, ...(note ? [note] : [])];
    } else if (k === "suggestedDeliverables") {
      next.suggestedDeliverables = [
        ...(current.suggestedDeliverables ?? []),
        ...(note ? [note] : []),
      ];
    } else if (k === "marketTrends") {
      next.marketTrends = [...(current.marketTrends ?? []), ...(note ? [note] : [])];
    } else if (k === "similarQueries") {
      next.similarQueries = [...current.similarQueries, ...(note ? [note] : [])];
    }
  }
  return next;
}
