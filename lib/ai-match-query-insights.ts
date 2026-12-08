import type { QueryInsights } from "@/types/ai-matchmaking";
import type { MatchmakingDomainId } from "@/lib/inferMatchmakingDomain";

export const FALLBACK_SIMILAR: Record<MatchmakingDomainId, string[]> = {
  general: [
    "Expert help for an early-stage product initiative",
    "Fractional leadership for a short engagement",
    "Advisory on roadmap and delivery priorities",
    "Hands-on execution with clear milestones",
  ],
  tech: [
    "Senior engineer for architecture and code review",
    "DevOps and cloud migration support",
    "Full-stack build for an MVP",
    "Security review and hardening",
  ],
  strategy: [
    "GTM strategy for a new market",
    "Business model and pricing advisory",
    "Growth roadmap for the next 12 months",
    "Competitive positioning workshop",
  ],
  finance: [
    "Financial model and fundraising prep",
    "CFO-level guidance for budgeting",
    "Due diligence support",
    "Unit economics and forecasting",
  ],
  marketing: [
    "Performance marketing and funnel optimization",
    "Brand and content strategy",
    "Launch campaign planning",
    "CRM and lifecycle marketing",
  ],
  entrepreneurship: [
    "Pitch deck and investor narrative",
    "MVP scope and validation plan",
    "Cofounder-level product strategy",
    "Accelerator-style sprint coaching",
  ],
  creative: [
    "Product UI/UX redesign",
    "Brand identity and visual system",
    "Marketing creative direction",
    "Design systems for web and mobile",
  ],
};

/** Domain-level market context only — no user-specific claims */
export const FALLBACK_MARKET: Record<
  MatchmakingDomainId,
  { analysis: string; trends: string[] }
> = {
  general: {
    analysis:
      "Organizations typically source expert help in focused phases: discovery, delivery, and handoff. Clear outcomes and communication norms matter more than open-ended engagements.",
    trends: [
      "Rise of fractional and advisory engagements",
      "Written artifacts and async updates as default",
      "Strong preference for fast onboarding and defined milestones",
    ],
  },
  tech: {
    analysis:
      "Technology delivery continues to emphasize reliability, security, and maintainability. Teams often balance shipping speed with debt management and platform health.",
    trends: [
      "Platform engineering and internal developer experience in focus",
      "AI-assisted development changing code review and testing expectations",
      "Multi-cloud and FinOps pressure on architecture choices",
    ],
  },
  strategy: {
    analysis:
      "Strategic work is increasingly tied to measurable growth, capital efficiency, and optionality. Stakeholders expect clarity on trade-offs and sequencing.",
    trends: [
      "Sharper unit economics and runway discipline",
      "GTM experimentation with tighter feedback loops",
      "Partnerships and distribution as core levers",
    ],
  },
  finance: {
    analysis:
      "Finance leaders prioritize forecasting accuracy, controls, and investor-ready reporting. External experts are often brought in for models, diligence, and process design.",
    trends: [
      "Automation of close and reporting workflows",
      "Scenario planning under volatile rates and FX",
      "Closer alignment of finance with product and GTM metrics",
    ],
  },
  marketing: {
    analysis:
      "Marketing organizations are optimizing for attributable pipeline and durable brand. Channel mix and creative throughput remain constant tension points.",
    trends: [
      "First-party data and consent-driven personalization",
      "Short-form and creator-led formats",
      "Tighter CAC/LTV scrutiny across paid channels",
    ],
  },
  entrepreneurship: {
    analysis:
      "Founding teams seek validation before scale: problem clarity, ICP definition, and repeatable sales motion. Capital-efficient milestones dominate early planning.",
    trends: [
      "Investor emphasis on traction over narrative alone",
      "Build-in-public and community-led distribution",
      "Tooling for remote-first cofounder and advisor networks",
    ],
  },
  creative: {
    analysis:
      "Creative and product design work is judged on consistency, accessibility, and speed of iteration. Systems that scale across teams are in high demand.",
    trends: [
      "Design systems and token-based theming",
      "Motion and micro-interaction as brand differentiators",
      "Closer design–engineering collaboration in delivery",
    ],
  },
};

/** Illustrative deliverables when the model or brief does not specify */
export const FALLBACK_DELIVERABLES: Record<MatchmakingDomainId, string[]> = {
  general: [
    "Discovery summary and success criteria",
    "Work plan with milestones and owners",
    "Progress checkpoints and written recap after each phase",
    "Handoff notes or playbook for your team",
  ],
  tech: [
    "Technical discovery / architecture notes",
    "Implementation plan and risk register",
    "Working increments or PRs with review",
    "Test or rollout checklist and runbook",
  ],
  strategy: [
    "Problem framing and stakeholder map",
    "Options memo with trade-offs",
    "Prioritized roadmap or initiative backlog",
    "Metrics definition and review cadence",
  ],
  finance: [
    "Model or forecast workbook (structure agreed upfront)",
    "Assumptions log and sensitivity views",
    "Board- or investor-ready summary slides",
    "Process or control recommendations",
  ],
  marketing: [
    "Channel and audience hypothesis doc",
    "Creative or messaging briefs",
    "Campaign or experiment plan",
    "Reporting template and optimization log",
  ],
  entrepreneurship: [
    "Problem/solution and ICP one-pager",
    "MVP scope and validation plan",
    "Pitch or narrative outline",
    "90-day milestone map",
  ],
  creative: [
    "Creative direction and references",
    "Key screens or asset list",
    "Reviewed design deliverables (Figma/files as agreed)",
    "Handoff specs for build",
  ],
};

export const FALLBACK_TIMELINE: Record<MatchmakingDomainId, string> = {
  general:
    "Weeks 1–2: align on goals, constraints, and success metrics. Weeks 3–6: focused execution with weekly checkpoints. Final week: wrap-up, handoff, and optional follow-on scope. Adjust with your expert once effort is clearer.",
  tech:
    "Weeks 1–2: discovery, access, and technical plan. Weeks 3–8: iterative build and review cycles (length depends on scope). Final: hardening, documentation, and handoff. Tighter for audits; longer for greenfield builds.",
  strategy:
    "Weeks 1–2: interviews, data pull, and framing. Weeks 3–5: options, roadmap, and stakeholder readout. Week 6+: optional implementation support. Strategy sprints can compress into 2–3 weeks if scope is narrow.",
  finance:
    "Weeks 1–2: data requests and model structure. Weeks 3–5: iterations and scenarios. Week 6: final pack and walkthrough. Due-diligence or close timelines may compress this.",
  marketing:
    "Weeks 1–2: strategy and creative alignment. Weeks 3–6: launch experiments and optimize. Ongoing: scale what works. Campaign-only work may fit 2–4 weeks.",
  entrepreneurship:
    "Weeks 1–2: validation plan and scope. Weeks 3–8: build or test sprints tied to learning goals. Ongoing: fundraising or GTM support as needed. MVPs vary widely by depth.",
  creative:
    "Weeks 1–2: discovery and concepts. Weeks 3–5: refined designs and reviews. Weeks 6+: implementation support if included. Brand or product breadth changes duration.",
};

function excerpt(text: string, maxLines: number): string {
  const lines = text.split(/\n/).map((l) => l.trim()).filter(Boolean);
  const joined = lines.slice(0, maxLines).join(" ");
  if (joined.length > 360) return `${joined.slice(0, 357)}…`;
  return joined || text.slice(0, 360) + (text.length > 360 ? "…" : "");
}

export function buildFallbackQueryInsights(
  paragraph: string,
  inferredDomain: MatchmakingDomainId
): QueryInsights {
  const summary = excerpt(paragraph, 3) || "Your request will be matched using the details you provided.";
  const words = paragraph
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 4);
  const themes = [...new Set(words)].slice(0, 5);
  const market =
    FALLBACK_MARKET[inferredDomain] ?? FALLBACK_MARKET.general;
  const deliverables =
    FALLBACK_DELIVERABLES[inferredDomain] ?? FALLBACK_DELIVERABLES.general;
  const timeline =
    FALLBACK_TIMELINE[inferredDomain] ?? FALLBACK_TIMELINE.general;
  return {
    summary,
    detectedThemes: themes.length ? themes : ["General consultation"],
    expectations: [],
    similarQueries: FALLBACK_SIMILAR[inferredDomain] ?? FALLBACK_SIMILAR.general,
    suggestedEngagement: "Diagnostic sprint or strategy hour — confirm with your chosen expert",
    marketAnalysis: market.analysis,
    marketTrends: market.trends,
    suggestedDeliverables: deliverables,
    suggestedTimeline: timeline,
    inferredDomain,
    source: "fallback",
  };
}

interface OpenAIInsightsPayload {
  summary: string;
  detectedThemes: string[];
  expectations?: string[];
  similarQueries: string[];
  suggestedEngagement?: string;
  marketAnalysis?: string;
  marketTrends?: string[];
  suggestedDeliverables?: string[];
  suggestedTimeline?: string;
}

export async function fetchOpenAIQueryInsights(
  paragraph: string,
  inferredDomain: MatchmakingDomainId
): Promise<QueryInsights | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const system = `You help match clients with experts. Respond with ONLY valid JSON, no markdown.
Schema: {"summary":"string max 400 chars — interpretive read of the client's ask","detectedThemes":["string"],"similarQueries":["3-5 short alternate search phrases"],"suggestedEngagement":"optional short label e.g. Diagnostic sprint","marketAnalysis":"2-4 sentences: qualitative market or industry context for the DOMAIN (${inferredDomain}) only. No invented facts about the client's company, revenue, or metrics.","marketTrends":["3-5 bullets: current trends in that domain; qualitative only, no fake statistics"],"suggestedDeliverables":["4-7 concrete artifacts or milestones that fit THIS brief (e.g. wireframes, model, audit report). If the brief is vague, suggest typical outputs for the domain and keep wording tentative."],"suggestedTimeline":"One short paragraph (max 600 chars): phased timeline in weeks (e.g. weeks 1-2 discovery). Ground phases in what they asked; if dates or duration are unknown, use sensible ranges and say they should confirm with the expert."}
Do not include expectations or client wishlists.`;

  const user = `Inferred domain tag: ${inferredDomain}
Client request (verbatim context, do not invent facts):
---
${paragraph.slice(0, 6000)}
---

Extract themes from the text only. similarQueries must be plausible alternate wordings, not fabrications about the user's company. marketAnalysis and marketTrends must be general domain knowledge, not claims about this specific client.

suggestedDeliverables and suggestedTimeline must be derived from or clearly aligned with the client's request; do not invent deadlines, budgets, or company-specific commitments.`;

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
        temperature: 0.4,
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

    const parsed = JSON.parse(raw) as OpenAIInsightsPayload;
    if (
      typeof parsed.summary !== "string" ||
      !Array.isArray(parsed.detectedThemes) ||
      !Array.isArray(parsed.similarQueries)
    ) {
      return null;
    }

    const marketDefault =
      FALLBACK_MARKET[inferredDomain] ?? FALLBACK_MARKET.general;
    const deliverablesDefault =
      FALLBACK_DELIVERABLES[inferredDomain] ?? FALLBACK_DELIVERABLES.general;
    const timelineDefault =
      FALLBACK_TIMELINE[inferredDomain] ?? FALLBACK_TIMELINE.general;

    const marketAnalysisRaw =
      typeof parsed.marketAnalysis === "string"
        ? parsed.marketAnalysis.trim()
        : "";
    const marketTrendsRaw = Array.isArray(parsed.marketTrends)
      ? parsed.marketTrends.filter((t) => typeof t === "string").slice(0, 8)
      : [];
    const deliverablesRaw = Array.isArray(parsed.suggestedDeliverables)
      ? parsed.suggestedDeliverables
          .filter((t) => typeof t === "string")
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 10)
      : [];
    const timelineRaw =
      typeof parsed.suggestedTimeline === "string"
        ? parsed.suggestedTimeline.trim()
        : "";

    return {
      summary: parsed.summary.slice(0, 500),
      detectedThemes: parsed.detectedThemes.filter((t) => typeof t === "string").slice(0, 8),
      expectations: [],
      similarQueries: parsed.similarQueries.filter((t) => typeof t === "string").slice(0, 6),
      suggestedEngagement:
        typeof parsed.suggestedEngagement === "string"
          ? parsed.suggestedEngagement.slice(0, 120)
          : undefined,
      marketAnalysis:
        marketAnalysisRaw.length > 0
          ? marketAnalysisRaw.slice(0, 900)
          : marketDefault.analysis,
      marketTrends:
        marketTrendsRaw.length > 0 ? marketTrendsRaw : marketDefault.trends,
      suggestedDeliverables:
        deliverablesRaw.length > 0 ? deliverablesRaw : deliverablesDefault,
      suggestedTimeline:
        timelineRaw.length > 0
          ? timelineRaw.slice(0, 700)
          : timelineDefault,
      inferredDomain,
      source: "openai",
    };
  } catch {
    return null;
  }
}
