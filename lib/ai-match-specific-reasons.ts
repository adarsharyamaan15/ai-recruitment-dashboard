import type { MatchmakingMatchApi } from "@/types/ai-matchmaking";

type ExpertPayload = {
  name: string;
  coreCapability: string;
  yearsOfExperience: number;
  positioningStatement: string;
  bioSnippet: string;
  subSpecialities: string[];
  industryExpertise: string[];
};

/**
 * One OpenAI call: concrete, brief-specific match bullets (no generic filler).
 */
export async function generateSpecificMatchReasonsBatch(
  clientBrief: string,
  matches: MatchmakingMatchApi[]
): Promise<string[][] | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || matches.length === 0) return null;

  const experts: ExpertPayload[] = matches.map((m) => {
    const p = m.provider?.profile;
    const bio = p?.bio || "";
    return {
      name: m.provider?.name || "Expert",
      coreCapability: p?.coreCapability || "",
      yearsOfExperience: p?.yearsOfExperience ?? 0,
      positioningStatement: (p?.positioningStatement || "").slice(0, 400),
      bioSnippet: bio.slice(0, 500),
      subSpecialities: p?.subSpecialities ?? [],
      industryExpertise: p?.industryExpertise ?? [],
    };
  });

  const system = `You are a matchmaking assistant for a professional expert marketplace.
Return ONLY valid JSON with key "reasonsPerExpert" (array of string arrays).
Schema: {"reasonsPerExpert": string[][]}
- reasonsPerExpert[i] must be exactly 4 strings for experts[i] (same order)
- Each string must cite something SPECIFIC from the client brief OR that expert's fields (tools, industries, years, positioning). Use names of technologies, goals, or industries when present.
- Forbidden: generic phrases alone like "strong match", "great fit", "experienced professional", "aligned with your needs" without a concrete referent.
- Do not mention rates, pricing, hourly fees, budgets, rupees, dollars, or currency.
- Write in second person ("your", "you"). Max ~140 chars per string.`;

  const user = `Client brief:\n---\n${clientBrief.slice(0, 4500)}\n---\n\nExperts (JSON):\n${JSON.stringify(experts)}`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8_000);
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        temperature: 0.35,
        response_format: { type: "json_object" },
      }),
    });
    clearTimeout(timeoutId);

    if (!res.ok) return null;

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const raw = json.choices?.[0]?.message?.content;
    if (!raw) return null;

    const parsed = JSON.parse(raw) as { reasonsPerExpert?: unknown };
    if (!Array.isArray(parsed.reasonsPerExpert)) return null;

    const out: string[][] = [];
    for (let i = 0; i < matches.length; i++) {
      const row = parsed.reasonsPerExpert[i];
      if (!Array.isArray(row)) {
        out.push([]);
        continue;
      }
      const cleaned = row
        .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
        .map((s) => s.trim())
        .slice(0, 5);
      out.push(cleaned);
    }

    if (out.every((r) => r.length === 0)) return null;
    return out;
  } catch {
    return null;
  }
}
