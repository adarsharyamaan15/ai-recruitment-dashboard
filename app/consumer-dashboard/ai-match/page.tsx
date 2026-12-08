"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Loader2, Menu, Sparkles } from "lucide-react";
import QuickMatchComposer from "@/components/ai-match/QuickMatchComposer";
import {
  budgetBandToSyntheticPriceRange,
  DEFAULT_MATCH_BUDGET,
  DEFAULT_MATCH_DOMAIN,
  DEFAULT_MATCH_TIMELINE,
  isMatchComposerDomain,
  type MatchBudgetOption,
  type MatchComposerDomain,
  type MatchTimelineOption,
} from "@/components/ai-match/matchmakingIntakeFieldOptions";
import MatchmakingAnalyzingView from "@/components/ai-match/MatchmakingAnalyzingView";
import ExpertMatchList from "@/components/ai-match/ExpertMatchList";
import AiMatchSessionSidebar, {
  type SessionListItem,
} from "@/components/ai-match/AiMatchSessionSidebar";
import AiMatchThreadPanel from "@/components/ai-match/AiMatchThreadPanel";
import AiMatchChatDock from "@/components/ai-match/AiMatchChatDock";
import SaveAiMatchProjectDialog from "@/components/ai-match/SaveAiMatchProjectDialog";
import { BriefcaseFlyToMyWork } from "@/components/ai-match/BriefcaseFlyToMyWork";
import { buildParagraphFromStoredIntake } from "@/lib/build-matchmaking-paragraph";
import { dateInputFromUnknown } from "@/lib/build-client-project-from-ai-match";
import { matchesSaveAsProjectIntent } from "@/lib/ai-match-save-project-intent";
import type {
  MatchmakingMatchApi,
  PricingSummary,
  QueryInsights,
} from "@/types/ai-matchmaking";
import type { AiMatchSessionMessage } from "@/types/ai-match-session";
import type { RefinementFocus } from "@/types/ai-match-refinement";
import { inferMatchmakingDomain } from "@/lib/inferMatchmakingDomain";
import { buildFallbackQueryInsights } from "@/lib/ai-match-query-insights";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type Phase = "compose" | "analyzing" | "results";

/** Typed into the dock when the user taps “Save as project”. */
const SAVE_AS_PROJECT_TYPEWRITER =
  "Turn this into a project for me and save it to My Work.";

const EMPTY_PRICING: PricingSummary = {
  currency: "INR",
  expertCount: 0,
  rateMin: null,
  rateMax: null,
  rateAvg: null,
  searchBandMin: 5_000,
  searchBandMax: 400_000,
  searchBandCurrency: "INR",
  disclaimer:
    "Amounts shown in INR (₹). Small profile numbers are treated as USD/hr and converted for display. Final quotes depend on scope.",
};

function defaultInsightsForParagraph(text: string): QueryInsights {
  const inferred = inferMatchmakingDomain(text);
  return buildFallbackQueryInsights(text, inferred);
}

type MessageResponse = {
  success?: boolean;
  messages?: AiMatchSessionMessage[];
  matches?: MatchmakingMatchApi[];
  queryInsights?: QueryInsights;
  pricingSummary?: PricingSummary;
  mergedBrief?: string;
  title?: string;
  error?: string;
  refinementMode?: "full" | "insights_only" | "brief_only" | "pricing_note";
  formData?: Record<string, unknown>;
};

async function readJsonOrText<T>(
  res: Response
): Promise<{ ok: boolean; json?: T; text?: string }> {
  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      const json = (await res.json()) as T;
      return { ok: res.ok, json };
    } catch {
      // fall through to text (bad/malformed JSON)
    }
  }
  try {
    const text = await res.text();
    return { ok: res.ok, text };
  } catch {
    return { ok: res.ok, text: "" };
  }
}

export default function AIMatchPage() {
  const { data: session, status } = useSession();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const basePath = pathname ?? "/consumer-dashboard/ai-match";

  const [phase, setPhase] = useState<Phase>("compose");
  const [sessions, setSessions] = useState<SessionListItem[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [sessionStartedAt, setSessionStartedAt] = useState<string | null>(null);
  const [paragraph, setParagraph] = useState("");
  const [dockText, setDockText] = useState("");
  const [messages, setMessages] = useState<AiMatchSessionMessage[]>([]);
  const [matches, setMatches] = useState<MatchmakingMatchApi[]>([]);
  const [queryInsights, setQueryInsights] = useState<QueryInsights | null>(
    null
  );
  const [pricingSummary, setPricingSummary] = useState<PricingSummary | null>(
    null
  );
  const [mergedBrief, setMergedBrief] = useState("");
  const [refinementFocus, setRefinementFocus] = useState<RefinementFocus | null>(
    null
  );
  const [sessionFormData, setSessionFormData] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [saveProjectDialogOpen, setSaveProjectDialogOpen] = useState(false);
  const [briefcaseFlyActive, setBriefcaseFlyActive] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mobileSessionsOpen, setMobileSessionsOpen] = useState(false);
  const [sessionHydrating, setSessionHydrating] = useState(false);
  const [matchDomain, setMatchDomain] =
    useState<MatchComposerDomain>(DEFAULT_MATCH_DOMAIN);
  const [matchTimeline, setMatchTimeline] = useState<MatchTimelineOption>(
    DEFAULT_MATCH_TIMELINE
  );
  const [matchBudgetBand, setMatchBudgetBand] = useState<MatchBudgetOption>(
    DEFAULT_MATCH_BUDGET
  );
  const prefillConsumed = useRef(false);
  const pendingPrefillForm = useRef<Record<string, unknown> | null>(null);
  const saveProjectDockRef = useRef<HTMLButtonElement | null>(null);
  const saveTypewriterRef = useRef<ReturnType<typeof setInterval> | null>(null);
  /** Bumps when URL-driven loads race; stale responses must not apply state */
  const sessionLoadGenRef = useRef(0);
  /** Sidebar highlight while Next.js URL catches up after a click */
  const [pendingSessionNav, setPendingSessionNav] = useState<string | null>(
    null
  );

  const refreshSessions = useCallback(async () => {
    const res = await fetch("/api/consumer/ai-match-sessions");
    if (!res.ok) return;
    const parsed = await readJsonOrText<{ sessions?: SessionListItem[] }>(res);
    setSessions(parsed.json?.sessions ?? []);
  }, []);

  useEffect(() => {
    if (status !== "authenticated") {
      setSessionsLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setSessionsLoading(true);
      await refreshSessions();
      if (!cancelled) setSessionsLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [status, refreshSessions]);

  useEffect(() => {
    if (status !== "authenticated") return;
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshSessions();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [status, refreshSessions]);

  useEffect(() => {
    return () => {
      if (saveTypewriterRef.current != null) {
        clearInterval(saveTypewriterRef.current);
        saveTypewriterRef.current = null;
      }
    };
  }, []);

  type SessionApiPayload = {
    id: string;
    createdAt: string;
    messages?: AiMatchSessionMessage[];
    latestSnapshot?: {
      matches: MatchmakingMatchApi[];
      queryInsights: QueryInsights;
      pricingSummary: PricingSummary;
      mergedBrief: string;
      formData?: Record<string, unknown>;
    } | null;
  };

  const applySessionPayload = useCallback((data: SessionApiPayload) => {
    setRefinementFocus(null);
    setActiveSessionId(data.id);
    setSessionStartedAt(data.createdAt);
    setMessages(data.messages ?? []);
    if (data.latestSnapshot) {
      setMatches(data.latestSnapshot.matches ?? []);
      setQueryInsights(
        data.latestSnapshot.queryInsights ??
          defaultInsightsForParagraph(data.latestSnapshot.mergedBrief ?? "")
      );
      setPricingSummary(data.latestSnapshot.pricingSummary ?? EMPTY_PRICING);
      setMergedBrief(data.latestSnapshot.mergedBrief ?? "");
      setSessionFormData(data.latestSnapshot.formData ?? null);
      setPhase("results");
    } else {
      setMatches([]);
      setQueryInsights(null);
      setPricingSummary(null);
      setMergedBrief("");
      setSessionFormData(null);
      setPhase("compose");
    }
  }, []);

  const sessionIdFromUrl = searchParams?.get("session");

  /** URL is the source of truth: never load a session that disagrees with ?session= */
  useEffect(() => {
    if (status !== "authenticated" || sessionsLoading) return;
    if (!sessionIdFromUrl) {
      setSessionHydrating(false);
      return;
    }

    const id = sessionIdFromUrl;
    const gen = ++sessionLoadGenRef.current;
    setSessionHydrating(true);

    void (async () => {
      const res = await fetch(`/api/consumer/ai-match-sessions/${id}`);
      if (gen !== sessionLoadGenRef.current) return;
      if (!res.ok) {
        setSessionHydrating(false);
        router.replace(basePath);
        toast.error("Session not found");
        return;
      }
      const parsed = await readJsonOrText<SessionApiPayload>(res);
      if (!parsed.ok || !parsed.json) {
        setSessionHydrating(false);
        const msg =
          (parsed.text || "").slice(0, 140) ||
          "Failed to load session (invalid response).";
        toast.error("Failed to load session", { description: msg });
        return;
      }
      const data = parsed.json;
      if (gen !== sessionLoadGenRef.current) return;
      // During the first submission flow, the session exists before the first
      // snapshot is written. Do not force-compose in that brief gap.
      if (isSubmitting && !data.latestSnapshot) return;
      applySessionPayload(data);
      setSessionHydrating(false);
    })();
  }, [
    status,
    sessionsLoading,
    sessionIdFromUrl,
    isSubmitting,
    router,
    basePath,
    applySessionPayload,
  ]);

  useEffect(() => {
    if (!sessionIdFromUrl) {
      setPendingSessionNav(null);
      return;
    }
    if (pendingSessionNav && sessionIdFromUrl === pendingSessionNav) {
      setPendingSessionNav(null);
    }
  }, [sessionIdFromUrl, pendingSessionNav]);

  const postSessionMessage = useCallback(
    async (
      sessionId: string,
      text: string,
      formData?: Record<string, unknown>,
      focus?: RefinementFocus | null
    ) => {
      const res = await fetch(
        `/api/consumer/ai-match-sessions/${sessionId}/message`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            formData,
            limit: 6,
            ...(focus ? { refinementFocus: focus } : {}),
          }),
        }
      );
      const parsed = await readJsonOrText<MessageResponse>(res);
      if (!parsed.ok) {
        const errFromJson = parsed.json?.error;
        const errFromText = parsed.text?.trim();
        const fallback =
          errFromJson ||
          (errFromText ? errFromText.slice(0, 180) : null) ||
          "Matchmaking failed";
        // Helpful for debugging "Unexpected token" style issues.
        if (errFromText) {
          console.error("AI matchmaking non-JSON response:", errFromText.slice(0, 600));
        }
        throw new Error(fallback);
      }
      if (!parsed.json) {
        const snippet = (parsed.text || "").trim().slice(0, 180);
        if (snippet) {
          console.error("AI matchmaking invalid JSON response:", snippet);
        }
        throw new Error("Matchmaking failed (invalid response).");
      }
      return parsed.json;
    },
    []
  );

  const runFirstOrRetrySubmit = useCallback(async (textOverride?: string) => {
    const trimmed = (textOverride ?? paragraph).trim();
    if (trimmed.length < 24) {
      toast.error("Please add a bit more detail (at least 24 characters).");
      return;
    }

    if (status !== "authenticated" || !session?.user?.id) {
      toast.error("Please sign in to run matchmaking.");
      return;
    }

    setIsSubmitting(true);
    setPhase("analyzing");

    try {
      let sid = activeSessionId;
      if (!sid) {
        const cr = await fetch("/api/consumer/ai-match-sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        if (!cr.ok) {
          throw new Error("Could not start session");
        }
        const cd = (await cr.json()) as { id: string };
        sid = cd.id;
        setActiveSessionId(sid);
        router.replace(`${basePath}?session=${sid}`);
      }

      const formExtra = pendingPrefillForm.current ?? undefined;
      pendingPrefillForm.current = null;

      const syntheticRange = budgetBandToSyntheticPriceRange(matchBudgetBand);
      const data = await postSessionMessage(sid, trimmed, {
        ...formExtra,
        projectDescription: trimmed,
        domain: matchDomain,
        timeline: matchTimeline,
        ...(syntheticRange ? { priceRange: syntheticRange } : {}),
      });

      setMessages(data.messages ?? []);
      setMatches(data.matches ?? []);
      setQueryInsights(
        data.queryInsights ?? defaultInsightsForParagraph(trimmed)
      );
      setPricingSummary(data.pricingSummary ?? EMPTY_PRICING);
      setMergedBrief(data.mergedBrief ?? trimmed);
      setSessionFormData(data.formData ?? null);
      setPhase("results");
      setDockText("");
      setParagraph("");
      setRefinementFocus(null);

      if (typeof window !== "undefined") {
        localStorage.removeItem("intake-form-data");
        localStorage.removeItem("created-project-id");
      }

      await refreshSessions();
      toast.success(`Found ${data.matches?.length ?? 0} expert matches`);
    } catch (e) {
      console.error(e);
      toast.error(
        e instanceof Error ? e.message : "Failed to get matches. Try again."
      );
      setPhase("compose");
    } finally {
      setIsSubmitting(false);
    }
  }, [
    paragraph,
    status,
    session?.user?.id,
    activeSessionId,
    postSessionMessage,
    refreshSessions,
    router,
    basePath,
    matchDomain,
    matchTimeline,
    matchBudgetBand,
  ]);

  const runFollowUp = useCallback(async () => {
    const t = dockText.trim();
    const saveProjectIntent = matchesSaveAsProjectIntent(t);

    if (!saveProjectIntent && t.length < 8) {
      toast.error("Add a bit more detail (at least 8 characters).");
      return;
    }
    if (!activeSessionId || status !== "authenticated") {
      toast.error("No active session.");
      return;
    }

    if (saveProjectIntent) {
      if (
        phase !== "results" ||
        !queryInsights ||
        !pricingSummary
      ) {
        toast.message(
          "Run a search first, then you can save this match as a project."
        );
        setDockText("");
        setRefinementFocus(null);
        return;
      }
      setRefinementFocus(null);
      setSaveProjectDialogOpen(true);
      setDockText("");
      toast.success("Enter your budget and optional dates, then save.");
      return;
    }

    const focus = refinementFocus;
    setIsSubmitting(true);
    try {
      const data = await postSessionMessage(
        activeSessionId,
        t,
        undefined,
        focus
      );
      setMessages(data.messages ?? []);
      setMatches(data.matches ?? []);
      if (data.queryInsights) setQueryInsights(data.queryInsights);
      if (data.pricingSummary) setPricingSummary(data.pricingSummary);
      if (data.mergedBrief) setMergedBrief(data.mergedBrief);
      if (data.formData !== undefined) setSessionFormData(data.formData);
      setDockText("");
      setRefinementFocus(null);
      await refreshSessions();
      const mode = data.refinementMode ?? "full";
      if (mode === "insights_only") {
        toast.success("Insights updated, expert list unchanged");
      } else if (mode === "brief_only") {
        toast.success("Brief updated, expert matches unchanged");
      } else if (mode === "pricing_note") {
        toast.message("Pricing follows your matches, see the reply below");
      } else {
        toast.success(`Updated: ${data.matches?.length ?? 0} experts`);
      }
    } catch (e) {
      console.error(e);
      toast.error(
        e instanceof Error ? e.message : "Refinement failed. Try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [
    dockText,
    phase,
    queryInsights,
    pricingSummary,
    refinementFocus,
    activeSessionId,
    status,
    postSessionMessage,
    refreshSessions,
  ]);

  useEffect(() => {
    const prefill = searchParams?.get("prefill");
    if (prefill !== "true" || status !== "authenticated") return;
    if (prefillConsumed.current) return;
    prefillConsumed.current = true;

    const params = new URLSearchParams(searchParams?.toString() ?? "");
    params.delete("prefill");
    const qs = params.toString();
    router.replace(qs ? `${basePath}?${qs}` : basePath);

    try {
      const raw = localStorage.getItem("intake-form-data");
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      pendingPrefillForm.current = parsed;
      const d = parsed.domain;
      if (typeof d === "string" && isMatchComposerDomain(d)) {
        setMatchDomain(d);
      }
      const merged = buildParagraphFromStoredIntake(parsed);
      setParagraph(merged);
      if (merged.length >= 24) {
        void runFirstOrRetrySubmit(merged);
      }
    } catch {
      console.error("Failed to parse intake-form-data");
    }
  }, [searchParams, status, runFirstOrRetrySubmit, router, basePath]);

  const selectSession = useCallback(
    (id: string) => {
      setMobileSessionsOpen(false);
      setPendingSessionNav(id);
      router.replace(`${basePath}?session=${id}`);
    },
    [router, basePath]
  );

  const newSearch = useCallback(() => {
    sessionLoadGenRef.current += 1;
    setPendingSessionNav(null);
    setActiveSessionId(null);
    setSessionStartedAt(null);
    setMessages([]);
    setMatches([]);
    setQueryInsights(null);
    setPricingSummary(null);
    setMergedBrief("");
    setSessionFormData(null);
    setDockText("");
    setParagraph("");
    setMatchDomain(DEFAULT_MATCH_DOMAIN);
    setMatchTimeline(DEFAULT_MATCH_TIMELINE);
    setMatchBudgetBand(DEFAULT_MATCH_BUDGET);
    setRefinementFocus(null);
    setPhase("compose");
    router.replace(basePath);
  }, [router, basePath]);

  const beginSaveAsProjectFlow = useCallback(() => {
    setRefinementFocus(null);
    if (saveTypewriterRef.current != null) {
      clearInterval(saveTypewriterRef.current);
      saveTypewriterRef.current = null;
    }
    const text = SAVE_AS_PROJECT_TYPEWRITER;
    let i = 0;
    setDockText("");
    saveTypewriterRef.current = setInterval(() => {
      i += 1;
      setDockText(text.slice(0, i));
      if (i >= text.length) {
        if (saveTypewriterRef.current != null) {
          clearInterval(saveTypewriterRef.current);
          saveTypewriterRef.current = null;
        }
        setSaveProjectDialogOpen(true);
      }
    }, 28);
  }, []);

  const endBriefcaseFly = useCallback(() => {
    setBriefcaseFlyActive(false);
  }, []);

  const handleProjectSaved = useCallback(
    (_projectId: string) => {
      setBriefcaseFlyActive(true);
      toast.success("Project saved to My Work", {
        description: "It’s in Projects under My Work.",
        action: {
          label: "Open Projects",
          onClick: () => router.push("/consumer-dashboard/projects"),
        },
      });
    },
    [router]
  );

  const refinementCount = messages.filter((m) => m.role === "assistant").length;

  const sidebarSelectedId =
    pendingSessionNav ?? sessionIdFromUrl ?? activeSessionId;

  const hasOpenSession =
    Boolean(sessionIdFromUrl) ||
    (phase === "results" && Boolean(activeSessionId));

  const sidebar = (
    <AiMatchSessionSidebar
      sessions={sessions}
      selectedId={sidebarSelectedId}
      onSelect={selectSession}
      onNewSearch={newSearch}
      loading={sessionsLoading}
      collapsibleHistory={hasOpenSession}
    />
  );

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <p className="text-sm text-zinc-400">Loading…</p>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold text-white mb-2">Sign in required</h1>
          <p className="text-zinc-400 text-sm">
            Log in to use AI matchmaking and see expert recommendations.
          </p>
        </div>
      </div>
    );
  }

  if (phase === "analyzing") {
    return (
      <div className="min-h-screen bg-[#0a0614]">
        <MatchmakingAnalyzingView />
      </div>
    );
  }

  if (sessionHydrating && sessionIdFromUrl) {
    return (
      <div className="min-h-screen bg-[#0a0614]">
        <MatchmakingAnalyzingView />
      </div>
    );
  }

  if (
    phase === "results" &&
    queryInsights &&
    pricingSummary &&
    activeSessionId
  ) {
    return (
      <div className="min-h-screen bg-[#0a0614] text-white pb-32 relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_30%_0%,rgba(139,92,246,0.14),transparent_50%),radial-gradient(ellipse_50%_40%_at_100%_20%,rgba(217,70,239,0.1),transparent_50%)]"
          aria-hidden
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3 min-w-0">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="lg:hidden border-white/20 text-white shrink-0"
                onClick={() => setMobileSessionsOpen(true)}
                aria-label="Open chat history"
              >
                <Menu className="h-5 w-5" />
              </Button>
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-bold text-white truncate">
                  AI matchmaking
                </h1>
                <p className="text-zinc-400 text-sm mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>Insights, thread, and ranked experts for this session.</span>
                  {isSubmitting && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-medium text-violet-200">
                      <Loader2
                        className="h-3 w-3 animate-spin shrink-0"
                        aria-hidden
                      />
                      AI is working on your request…
                    </span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                className="border-white/20 text-white hover:bg-white hover:text-black"
                onClick={newSearch}
              >
                New search
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)_minmax(0,1.05fr)] gap-8 lg:gap-10 items-start">
            <aside className="hidden lg:block lg:sticky lg:top-6">
              {sidebar}
            </aside>

            <AiMatchThreadPanel
              messages={messages}
              mergedBrief={mergedBrief}
              insights={queryInsights}
              pricing={pricingSummary}
              sessionStartedAt={sessionStartedAt}
              refinementCount={refinementCount}
              refinementFocus={refinementFocus}
              onPickRefinement={setRefinementFocus}
              isWorking={isSubmitting}
            />

            <div
              className={cn(
                "min-w-0 relative overflow-hidden rounded-xl transition-[opacity,box-shadow] duration-300",
                isSubmitting &&
                  "ring-1 ring-inset ring-fuchsia-500/25 shadow-[0_0_28px_-8px_rgba(167,139,250,0.4)]"
              )}
            >
              {isSubmitting && (
                <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden rounded-t-xl bg-zinc-800/70">
                  <motion.div
                    className="h-full w-[42%] rounded-full bg-gradient-to-r from-transparent via-fuchsia-400/90 to-transparent"
                    initial={{ x: "-100%" }}
                    animate={{ x: "320%" }}
                    transition={{
                      duration: 1.2,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                    aria-hidden
                  />
                </div>
              )}
              {matches.length === 0 ? (
                <div
                  className={cn(
                    "rounded-xl border border-white/10 bg-zinc-950/60 p-10 text-center text-zinc-400 transition-opacity duration-300",
                    isSubmitting && "opacity-75"
                  )}
                >
                  <p className="text-white font-medium mb-2">
                    No experts matched this time
                  </p>
                  <p className="text-sm mb-2">
                    Refine your brief in the chat below with more context or
                    constraints.
                  </p>
                </div>
              ) : (
                <div
                  className={cn(
                    "transition-opacity duration-300",
                    isSubmitting && "opacity-[0.88]"
                  )}
                >
                  <ExpertMatchList matches={matches} />
                </div>
              )}
            </div>
          </div>
        </div>

        <Sheet open={mobileSessionsOpen} onOpenChange={setMobileSessionsOpen}>
          <SheetContent
            side="left"
            className="bg-zinc-950 border-white/10 text-white w-[min(100vw-2rem,320px)]"
          >
            <SheetHeader>
              <SheetTitle className="text-white">Chat history</SheetTitle>
            </SheetHeader>
            <div className="mt-6">{sidebar}</div>
          </SheetContent>
        </Sheet>

        <AiMatchChatDock
          value={dockText}
          onChange={setDockText}
          onSend={() => void runFollowUp()}
          disabled={isSubmitting}
          isWorking={isSubmitting}
          variant="results"
          minLength={8}
          refinementFocus={refinementFocus}
          onClearRefinement={() => setRefinementFocus(null)}
          onSaveAsProject={beginSaveAsProjectFlow}
          saveAsProjectDisabled={isSubmitting}
          saveAsProjectTriggerRef={saveProjectDockRef}
        />

        <SaveAiMatchProjectDialog
          open={saveProjectDialogOpen}
          onOpenChange={setSaveProjectDialogOpen}
          sessionId={activeSessionId}
          defaultStartDate={dateInputFromUnknown(sessionFormData?.startDate)}
          defaultEndDate={dateInputFromUnknown(sessionFormData?.endDate)}
          projectTitlePreview={`${(
            mergedBrief.split(/[.\n]/)[0]?.trim() ||
            mergedBrief.trim() ||
            "Project"
          ).slice(0, 72)} · AI match`}
          briefPreview={(queryInsights.summary?.trim() || mergedBrief).slice(
            0,
            320
          )}
          onSaved={handleProjectSaved}
        />

        <BriefcaseFlyToMyWork
          active={briefcaseFlyActive}
          fromRef={saveProjectDockRef}
          onComplete={endBriefcaseFly}
        />
      </div>
    );
  }

  /* Compose: new search or session without results yet, always show chat history on lg */
  return (
    <div
      className={cn(
        "min-h-screen bg-[#0a0614] text-white relative overflow-hidden",
        activeSessionId && "pb-32"
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(139,92,246,0.22),transparent_55%),radial-gradient(ellipse_50%_40%_at_100%_30%,rgba(217,70,239,0.12),transparent_50%)]"
        aria-hidden
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)] gap-8 lg:gap-10">
          <aside className="hidden lg:block lg:sticky lg:top-6 h-fit">
            {sidebar}
          </aside>
          <div className="lg:hidden mb-6 flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              className="border-white/20 text-white shrink-0"
              onClick={() => setMobileSessionsOpen(true)}
            >
              <Menu className="h-4 w-4 mr-2" />
              Chat history
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-white/20 text-white shrink-0"
              onClick={newSearch}
            >
              New search
            </Button>
          </div>

          <div className="min-w-0 max-w-3xl lg:max-w-none w-full lg:mx-0 mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-10"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/10 shadow-[0_0_24px_-6px_rgba(167,139,250,0.5)]">
                  <Sparkles className="h-6 w-6 text-fuchsia-300" aria-hidden />
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  AI matchmaking
                </h1>
              </div>
              <p className="text-violet-200/65 text-lg leading-relaxed max-w-2xl">
                Describe what you need, set domain and budget, and we will parse your
                brief, summarize themes, and rank experts with clear reasons.
                Your past searches stay in the history column so you can pick up
                where you left off.
              </p>
              {activeSessionId && (
                <p className="text-fuchsia-200/85 text-sm mt-3">
                  Session started, add your brief below, or choose another chat
                  from history.
                </p>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="rounded-2xl border border-violet-500/25 bg-gradient-to-br from-violet-950/40 via-[#0c0618]/90 to-fuchsia-950/25 p-5 sm:p-8 shadow-[0_0_0_1px_rgba(139,92,246,0.08),0_24px_80px_-40px_rgba(109,40,217,0.35)]"
            >
              <QuickMatchComposer
                value={paragraph}
                onChange={setParagraph}
                domain={matchDomain}
                onDomainChange={setMatchDomain}
                timeline={matchTimeline}
                onTimelineChange={setMatchTimeline}
                budgetBand={matchBudgetBand}
                onBudgetBandChange={setMatchBudgetBand}
                onSubmit={() => void runFirstOrRetrySubmit()}
                isSubmitting={isSubmitting}
              />
            </motion.div>
          </div>
        </div>
      </div>

      <Sheet open={mobileSessionsOpen} onOpenChange={setMobileSessionsOpen}>
        <SheetContent
          side="left"
          className="bg-zinc-950 border-white/10 text-white w-[min(100vw-2rem,320px)]"
        >
          <SheetHeader>
            <SheetTitle className="text-white">Chat history</SheetTitle>
          </SheetHeader>
          <div className="mt-6">{sidebar}</div>
        </SheetContent>
      </Sheet>

      {activeSessionId && (
        <AiMatchChatDock
          value={dockText}
          onChange={setDockText}
          onSend={() => void runFollowUp()}
          disabled={isSubmitting}
          isWorking={isSubmitting}
          variant="compose"
          minLength={8}
          placeholder="Send your project brief or refine with more detail…"
          refinementFocus={refinementFocus}
          onClearRefinement={() => setRefinementFocus(null)}
        />
      )}
    </div>
  );
}
