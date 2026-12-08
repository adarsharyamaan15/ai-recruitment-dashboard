import { NextResponse } from "next/server";
import { getServerSession, type Session } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { runConsumerAiMatchmaking } from "@/lib/run-consumer-ai-matchmaking";
import { mergeBriefWithFollowUp } from "@/lib/ai-match-merge-brief";
import { refineInsightsForScope } from "@/lib/ai-match-refine-insights-scope";
import {
  parseSessionMessages,
  type AiMatchResultSnapshot,
  type AiMatchSessionMessage,
} from "@/types/ai-match-session";
import { REFINEMENT_SCOPE_IDS } from "@/types/ai-match-refinement";

// Helps prevent Vercel function timeouts on longer OpenAI calls.
export const runtime = "nodejs";
export const maxDuration = 60;

function requireConsumer(session: Session | null) {
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const role = (session.user as { role?: string }).role;
  if (role !== "CONSUMER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return null;
}

const INSIGHT_ONLY_SCOPES = new Set<string>([
  REFINEMENT_SCOPE_IDS.howWeRead,
  REFINEMENT_SCOPE_IDS.themes,
  REFINEMENT_SCOPE_IDS.deliverables,
  REFINEMENT_SCOPE_IDS.timeline,
  REFINEMENT_SCOPE_IDS.marketAnalysis,
  REFINEMENT_SCOPE_IDS.industryTrends,
  REFINEMENT_SCOPE_IDS.similarSearches,
  REFINEMENT_SCOPE_IDS.suggestedEngagement,
]);

function parseRefinementFocus(raw: unknown): { id: string; label: string } | null {
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== "string" || typeof o.label !== "string") return null;
  const id = o.id.trim().slice(0, 64);
  const label = o.label.trim().slice(0, 120);
  if (!id || !label) return null;
  return { id, label };
}

function assistantSummary(totalFound: number, matchCount: number): string {
  if (matchCount === 0) {
    return "Updated your brief; no experts matched this run—try adding more detail.";
  }
  return `Refined your brief and matched ${matchCount} expert${matchCount === 1 ? "" : "s"} (${totalFound} candidates scored).`;
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const denied = requireConsumer(session);
    if (denied) return denied;

    const { sessionId } = await ctx.params;
    const body = (await req.json()) as {
      text?: unknown;
      formData?: unknown;
      limit?: unknown;
      refinementFocus?: unknown;
    };

    const text =
      typeof body.text === "string" ? body.text.trim() : "";
    if (text.length < 8) {
      return NextResponse.json(
        { error: "Message too short (at least 8 characters)." },
        { status: 400 }
      );
    }

    const formDataPatch =
      body.formData != null &&
      typeof body.formData === "object" &&
      !Array.isArray(body.formData)
        ? (body.formData as Record<string, unknown>)
        : undefined;

    const limit =
      typeof body.limit === "number" && body.limit > 0 && body.limit <= 20
        ? body.limit
        : 6;

    const refinementFocus = parseRefinementFocus(body.refinementFocus);

    const row = await prisma.aiMatchSession.findFirst({
      where: { id: sessionId, userId: session!.user!.id },
    });

    if (!row) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const existing = parseSessionMessages(row.messages);
    const prevSnap =
      row.latestSnapshot && typeof row.latestSnapshot === "object"
        ? (row.latestSnapshot as unknown as AiMatchResultSnapshot)
        : null;

    const now = new Date().toISOString();
    const userLine = refinementFocus
      ? `[${refinementFocus.label}] ${text}`
      : text;

    let snapshot: AiMatchResultSnapshot;
    let assistantContent: string;
    let refinementMode: "full" | "insights_only" | "brief_only" | "pricing_note" =
      "full";
    let nextTitle = row.title;

    if (
      refinementFocus?.id === REFINEMENT_SCOPE_IDS.pricing &&
      prevSnap
    ) {
      refinementMode = "pricing_note";
      snapshot = { ...prevSnap };
      assistantContent =
        "Pricing here reflects your current expert matches. It updates when you run a full search that changes who is matched.";
    } else if (
      refinementFocus &&
      refinementFocus.id === REFINEMENT_SCOPE_IDS.workingBrief &&
      prevSnap
    ) {
      refinementMode = "brief_only";
      const { mergedBrief } = await mergeBriefWithFollowUp(
        prevSnap.mergedBrief,
        text,
        { label: refinementFocus.label }
      );
      snapshot = {
        matches: prevSnap.matches,
        queryInsights: prevSnap.queryInsights,
        pricingSummary: prevSnap.pricingSummary,
        mergedBrief,
        totalFound: prevSnap.totalFound,
        formData: {
          ...(prevSnap.formData ?? {}),
          projectDescription: mergedBrief,
        },
      };
      assistantContent =
        "Updated your working brief from that note. Your expert matches are unchanged.";
    } else if (
      refinementFocus &&
      INSIGHT_ONLY_SCOPES.has(refinementFocus.id) &&
      prevSnap
    ) {
      refinementMode = "insights_only";
      const newInsights = await refineInsightsForScope(
        prevSnap.queryInsights,
        prevSnap.mergedBrief,
        refinementFocus.id,
        refinementFocus.label,
        text
      );
      snapshot = {
        matches: prevSnap.matches,
        queryInsights: newInsights,
        pricingSummary: prevSnap.pricingSummary,
        mergedBrief: prevSnap.mergedBrief,
        totalFound: prevSnap.totalFound,
        formData: prevSnap.formData,
      };
      assistantContent = `Updated “${refinementFocus.label}” from your note. Expert matches are unchanged.`;
    } else {
      const prevBrief = prevSnap?.mergedBrief ?? "";
      const { mergedBrief, titleHint } = await mergeBriefWithFollowUp(
        prevBrief,
        text,
        refinementFocus ? { label: refinementFocus.label } : undefined
      );

      const baseForm: Record<string, unknown> = {
        domain: "general",
        ...(prevSnap?.formData ?? {}),
        ...(formDataPatch ?? {}),
        projectDescription: mergedBrief,
      };

      const result = await runConsumerAiMatchmaking(
        session!.user!.id,
        baseForm,
        limit
      );

      if (!result.success) {
        return NextResponse.json(
          { error: result.error, details: result.details },
          { status: 500 }
        );
      }

      refinementMode = "full";
      snapshot = {
        matches: result.matches,
        queryInsights: result.queryInsights,
        pricingSummary: result.pricingSummary,
        mergedBrief,
        totalFound: result.totalFound,
        formData: baseForm,
      };
      assistantContent = assistantSummary(
        result.totalFound,
        result.matches.length
      );

      const isFirstResult = !existing.some((m) => m.role === "assistant");
      if (isFirstResult) {
        const derivedTitle =
          (titleHint && titleHint.length > 0
            ? titleHint
            : text.split(/[.?\n]/)[0]?.trim() || text
          ).slice(0, 120);
        nextTitle = derivedTitle || row.title;
      }
    }

    const userMsg: AiMatchSessionMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: userLine,
      createdAt: now,
    };

    const assistantMsg: AiMatchSessionMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: assistantContent,
      createdAt: new Date().toISOString(),
      snapshot,
    };

    const nextMessages = [...existing, userMsg, assistantMsg];

    await prisma.aiMatchSession.update({
      where: { id: row.id },
      data: {
        title: nextTitle,
        messages: JSON.parse(JSON.stringify(nextMessages)),
        latestSnapshot: JSON.parse(JSON.stringify(snapshot)),
      },
    });

    return NextResponse.json({
      success: true,
      refinementMode,
      messages: nextMessages,
      latestSnapshot: snapshot,
      title: nextTitle,
      matches: snapshot.matches,
      totalFound: snapshot.totalFound,
      queryInsights: snapshot.queryInsights,
      pricingSummary: snapshot.pricingSummary,
      mergedBrief: snapshot.mergedBrief,
      formData: snapshot.formData,
    });
  } catch (error) {
    console.error("POST ai-match-sessions/message:", error);
    return NextResponse.json(
      { error: "Failed to process message" },
      { status: 500 }
    );
  }
}
