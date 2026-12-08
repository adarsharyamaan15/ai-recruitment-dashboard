"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  Loader2,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  ClipboardList,
  LineChart,
  TrendingUp,
  Search,
  Clock,
  Briefcase,
  DollarSign,
} from "lucide-react";
import type { MatchmakingDomainId } from "@/lib/inferMatchmakingDomain";
import {
  FALLBACK_DELIVERABLES,
  FALLBACK_MARKET,
  FALLBACK_SIMILAR,
  FALLBACK_TIMELINE,
} from "@/lib/ai-match-query-insights";
import {
  MATCH_BUDGET_OPTIONS,
  MATCH_COMPOSER_DOMAINS,
  MATCH_TIMELINE_OPTIONS,
  type MatchBudgetOption,
  type MatchComposerDomain,
  type MatchTimelineOption,
} from "@/components/ai-match/matchmakingIntakeFieldOptions";

type DemoExpert = {
  id: string;
  name: string;
  role: string;
  domainLabel: string;
  yearsExperience: number;
  location: string;
  matchPercent: number;
  reasons: string[];
};

type DemoProjectInsights = {
  summary: string;
  detectedThemes: string[];
  similarQueries: string[];
  suggestedEngagement: string;
  marketAnalysis: string;
  marketTrends: string[];
  suggestedDeliverables: string[];
  suggestedTimeline: string;
};

type DemoPricingPreview = {
  rateMin: number;
  rateMax: number;
  currency: string;
  expertCount: number;
  budgetLabel: string;
  disclaimer: string;
};

const EXPERT_POOL: DemoExpert[] = [
  {
    id: "e1",
    name: "Maya Chen",
    role: "Fractional CTO",
    domainLabel: "Technology",
    yearsExperience: 14,
    location: "Singapore",
    matchPercent: 96,
    reasons: [
      "Strong overlap with cloud modernization and team leadership",
      "Recent work with similar stage companies in your space",
    ],
  },
  {
    id: "e2",
    name: "Jordan Okonkwo",
    role: "Principal Strategist",
    domainLabel: "Strategy",
    yearsExperience: 11,
    location: "Lagos · Remote",
    matchPercent: 93,
    reasons: [
      "Matches stated goals around GTM clarity and pricing experiments",
      "Experience with regulated-adjacent markets",
    ],
  },
  {
    id: "e3",
    name: "Elena Vasquez",
    role: "Finance Lead",
    domainLabel: "Finance",
    yearsExperience: 9,
    location: "Mexico City",
    matchPercent: 91,
    reasons: [
      "Aligned with runway planning and investor narrative needs",
      "Hands-on with SaaS metrics and cohort reporting",
    ],
  },
  {
    id: "e4",
    name: "Samir Patel",
    role: "Growth & Performance",
    domainLabel: "Marketing",
    yearsExperience: 10,
    location: "London",
    matchPercent: 90,
    reasons: [
      "Deep on paid + organic loops for B2B pipelines",
      "Comfortable owning experiments end-to-end",
    ],
  },
  {
    id: "e5",
    name: "Riley Brooks",
    role: "Brand & Creative Director",
    domainLabel: "Creative",
    yearsExperience: 12,
    location: "Toronto",
    matchPercent: 89,
    reasons: [
      "Portfolio shows narrative systems for complex products",
      "Works well embedded with product and marketing teams",
    ],
  },
  {
    id: "e6",
    name: "Alex Morgan",
    role: "Operating Partner",
    domainLabel: "General",
    yearsExperience: 16,
    location: "Austin · Remote",
    matchPercent: 88,
    reasons: [
      "Generalist operator for ambiguous 0→1 programs",
      "Repeat pattern of stabilizing delivery under tight timelines",
    ],
  },
];

function hashString(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) {
    h = Math.imul(31, h) + input.charCodeAt(i);
  }
  return Math.abs(h);
}

function nextSeed(seed: number): number {
  return Math.imul(seed, 1103515245) + 12345;
}

function demoDomainToMatchmakingId(domain: MatchComposerDomain): MatchmakingDomainId {
  return domain as MatchmakingDomainId;
}

function excerptBrief(text: string, maxLen: number): string {
  const t = text.trim().replace(/\s+/g, " ");
  if (t.length <= maxLen) return t;
  const cut = t.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

function pickRotated<T>(items: readonly T[], seed: number, take: number): T[] {
  if (items.length === 0 || take <= 0) return [];
  const start = seed % items.length;
  const out: T[] = [];
  for (let i = 0; i < take; i += 1) {
    out.push(items[(start + i) % items.length]);
  }
  return out;
}

function themesFromBrief(text: string, seed: number, pad: string[]): string[] {
  const words = text
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 4);
  const unique = [...new Set(words)];
  const fromBrief = unique.slice(0, 6);
  if (fromBrief.length >= 3) return fromBrief;
  return [...fromBrief, ...pickRotated(pad, seed, 4 - fromBrief.length)];
}

const THEME_PAD_BY_DOMAIN: Record<MatchComposerDomain, string[]> = {
  tech: ["platform reliability", "delivery velocity", "security posture", "technical debt"],
  strategy: ["growth levers", "market positioning", "prioritization", "stakeholder alignment"],
  finance: ["forecasting", "unit economics", "reporting clarity", "capital efficiency"],
  marketing: ["pipeline attribution", "creative throughput", "channel mix", "experimentation"],
  creative: ["design systems", "brand consistency", "handoff quality", "iteration speed"],
  general: ["scope clarity", "milestones", "communication rhythm", "outcomes"],
};

const ENGAGEMENT_OPTIONS = [
  "Diagnostic sprint or focused advisory hours to validate scope",
  "Embedded fractional lead with weekly steering and written recaps",
  "Milestone-based pod with clear deliverables and handoff",
  "Workshop + async follow-through for stakeholder alignment",
] as const;

function budgetToRateBand(budget: MatchBudgetOption): { min: number; max: number } {
  switch (budget) {
    case "< ₹10k":
      return { min: 3000, max: 10000 };
    case "₹10k – ₹20k":
      return { min: 10000, max: 20000 };
    case "₹30k – ₹50k":
      return { min: 30000, max: 50000 };
    case "₹50k+":
      return { min: 50000, max: 120000 };
    default:
      return { min: 10000, max: 20000 };
  }
}

function plainTextNoLongDashes(value: string): string {
  return value.replaceAll("—", ", ").replaceAll("–", " to ");
}

function buildDemoProjectInsights(
  seed: number,
  description: string,
  domain: MatchComposerDomain,
  timeline: MatchTimelineOption
): DemoProjectInsights {
  const domainId = demoDomainToMatchmakingId(domain);
  const market = FALLBACK_MARKET[domainId] ?? FALLBACK_MARKET.general;
  const deliverablesPool = FALLBACK_DELIVERABLES[domainId] ?? FALLBACK_DELIVERABLES.general;
  const similarPool = FALLBACK_SIMILAR[domainId] ?? FALLBACK_SIMILAR.general;
  const baseTimeline = FALLBACK_TIMELINE[domainId] ?? FALLBACK_TIMELINE.general;

  const summary =
    excerptBrief(description, 320) ||
    "Your request will be matched using the details you provided in this demo.";
  const detectedThemes = themesFromBrief(description, seed, THEME_PAD_BY_DOMAIN[domain]);
  const similarQueries = pickRotated(similarPool, nextSeed(seed), 4);
  const marketTrends = pickRotated(market.trends, nextSeed(seed + 3), 4);
  const suggestedDeliverables = pickRotated(deliverablesPool, nextSeed(seed + 7), 5);
  const suggestedEngagement = ENGAGEMENT_OPTIONS[seed % ENGAGEMENT_OPTIONS.length] ?? ENGAGEMENT_OPTIONS[0];
  const suggestedTimeline = `You selected “${timeline}” as your horizon. ${baseTimeline}`;

  return {
    summary,
    detectedThemes,
    similarQueries,
    suggestedEngagement,
    marketAnalysis: market.analysis,
    marketTrends,
    suggestedDeliverables,
    suggestedTimeline,
  };
}

function buildDemoPricingPreview(
  seed: number,
  budget: MatchBudgetOption,
  expertCount: number
): DemoPricingPreview {
  const { min, max } = budgetToRateBand(budget);
  const jitter = (seed % 9) - 4;
  return {
    rateMin: Math.max(60, min + jitter),
    rateMax: Math.max(min + 20, max + jitter),
    currency: "INR",
    expertCount,
    budgetLabel: budget,
    disclaimer:
      "Illustrative hourly band for this preview only. Real quotes depend on scope, seniority, and expert rates after you sign up.",
  };
}

function pickExperts(seed: number, domain: MatchComposerDomain, count: number): DemoExpert[] {
  const domainMap: Record<MatchComposerDomain, string> = {
    tech: "Technology",
    strategy: "Strategy",
    finance: "Finance",
    marketing: "Marketing",
    creative: "Creative",
    general: "General",
  };
  const label = domainMap[domain];
  const preferred = EXPERT_POOL.filter((e) => e.domainLabel === label);
  const rest = EXPERT_POOL.filter((e) => e.domainLabel !== label);
  let s = seed;
  const ordered: DemoExpert[] = [];
  const pool = preferred.length >= count ? [...preferred] : [...preferred, ...rest];
  const copy = [...pool];
  while (ordered.length < count && copy.length > 0) {
    s = nextSeed(s);
    const idx = s % copy.length;
    const [picked] = copy.splice(idx, 1);
    if (picked) ordered.push(picked);
  }
  return ordered.slice(0, count).map((e, i) => {
    const bump = (s + i * 17) % 7;
    s = nextSeed(s);
    return {
      ...e,
      matchPercent: Math.min(97, Math.max(84, e.matchPercent + bump - 3)),
    };
  });
}

type DemoPhase = "form" | "running" | "results";

const AiMatchmakingDemo: React.FC = () => {
  const timersRef = useRef<{ interval: number | null; timeout: number | null }>({
    interval: null,
    timeout: null,
  });

  useEffect(() => {
    return () => {
      if (timersRef.current.interval) clearInterval(timersRef.current.interval);
      if (timersRef.current.timeout) clearTimeout(timersRef.current.timeout);
    };
  }, []);

  const [phase, setPhase] = useState<DemoPhase>("form");
  const [description, setDescription] = useState("");
  const [domain, setDomain] = useState<MatchComposerDomain | null>(null);
  const [timeline, setTimeline] = useState<MatchTimelineOption>("2–4 weeks");
  const [budget, setBudget] = useState<MatchBudgetOption>("₹10k – ₹20k");
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<DemoExpert[]>([]);
  const [projectInsights, setProjectInsights] = useState<DemoProjectInsights | null>(null);
  const [pricingPreview, setPricingPreview] = useState<DemoPricingPreview | null>(null);
  const [statusLine, setStatusLine] = useState("");
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [leadCaptured, setLeadCaptured] = useState(false);
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadForm, setLeadForm] = useState({ name: "", email: "", phone: "" });

  const canSubmit = description.trim().length >= 24 && domain !== null;

  const statusMessages = useMemo(
    () => [
      "Parsing your brief and goals...",
      "Scoring experts across domains and outcomes...",
      "Drafting project insights, deliverables, and market context...",
      "Blending fit signals (skills, availability, working style)...",
      "Ranking the strongest matches for you...",
    ],
    []
  );

  const runDemo = useCallback(() => {
    if (!domain || !canSubmit) return;
    setPhase("running");
    setProgress(8);
    setStatusLine(statusMessages[0] ?? "");

    const seed = hashString(`${description}|${domain}|${timeline}|${budget}`);
    const matches = pickExperts(seed, domain, 3);
    const insights = buildDemoProjectInsights(seed, description, domain, timeline);
    const pricing = buildDemoPricingPreview(seed, budget, matches.length);

    if (timersRef.current.interval) clearInterval(timersRef.current.interval);
    if (timersRef.current.timeout) clearTimeout(timersRef.current.timeout);

    let step = 0;
    timersRef.current.interval = window.setInterval(() => {
      step += 1;
      setProgress((p) => Math.min(92, p + 18));
      setStatusLine(statusMessages[step % statusMessages.length] ?? "");
    }, 520);

    timersRef.current.timeout = window.setTimeout(() => {
      if (timersRef.current.interval) clearInterval(timersRef.current.interval);
      timersRef.current.interval = null;
      timersRef.current.timeout = null;
      setProgress(100);
      setStatusLine("Here are project insights and three high-confidence preview matches.");
      setProjectInsights(insights);
      setPricingPreview(pricing);
      setResults(matches);
      setPhase("results");
    }, 2400);
  }, [budget, canSubmit, description, domain, statusMessages, timeline]);

  const handleDemoButtonClick = useCallback(() => {
    if (!canSubmit || !domain) return;
    if (leadCaptured) {
      runDemo();
      return;
    }
    setShowLeadModal(true);
  }, [canSubmit, domain, leadCaptured, runDemo]);

  const handleLeadFormChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;
      setLeadForm((prev) => ({ ...prev, [name]: value }));
    },
    []
  );

  const handleLeadSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setLeadSubmitting(true);
      try {
        await fetch("/api/demo-lead", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...leadForm, type: "client" }),
        });
      } catch {}
      setLeadSubmitting(false);
      setLeadCaptured(true);
      setShowLeadModal(false);
      runDemo();
    },
    [leadForm, runDemo]
  );

  const handleLeadSkip = useCallback(() => {
    setLeadCaptured(true);
    setShowLeadModal(false);
    runDemo();
  }, [runDemo]);

  const reset = useCallback(() => {
    if (timersRef.current.interval) clearInterval(timersRef.current.interval);
    if (timersRef.current.timeout) clearTimeout(timersRef.current.timeout);
    timersRef.current.interval = null;
    timersRef.current.timeout = null;
    setPhase("form");
    setProgress(0);
    setResults([]);
    setProjectInsights(null);
    setPricingPreview(null);
    setStatusLine("");
  }, []);

  return (
    <div className="rounded-2xl border border-violet-500/25 bg-gradient-to-br from-violet-950/40 via-[#0c0618]/90 to-fuchsia-950/30 p-5 sm:p-8 shadow-[0_0_0_1px_rgba(139,92,246,0.08),0_24px_80px_-40px_rgba(109,40,217,0.45)]">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 text-violet-300/90 mb-1">
            <Sparkles className="w-4 h-4" aria-hidden />
            <span className="text-xs font-semibold tracking-[0.2em] uppercase">Interactive preview</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-light text-white tracking-tight">
            Try the matchmaking flow
          </h3>
          <p className="text-sm text-violet-200/65 mt-2 max-w-xl">
            No account or API calls, sample insights and matches only, mirroring the live experience.
          </p>
        </div>
        {phase === "results" && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={reset}
            className="shrink-0 border-violet-400/30 text-violet-100 hover:bg-violet-500/15 hover:text-white"
          >
            <RotateCcw className="w-4 h-4 mr-2" aria-hidden />
            Reset demo
          </Button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {phase === "form" && (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="space-y-6"
          >
            <div className="space-y-2">
              <Label htmlFor="demo-brief" className="text-violet-100/90">
                What are you trying to accomplish?
              </Label>
              <Textarea
                id="demo-brief"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Example: We need to harden our AWS stack, cut infra spend by ~20%, and mentor two senior engineers through the migration…"
                className="min-h-[120px] bg-black/40 border-violet-500/25 text-neutral-100 placeholder:text-neutral-500 focus-visible:ring-violet-500/40"
              />
              <p className="text-xs text-violet-300/50">
                {description.trim().length < 24
                  ? `${24 - description.trim().length} more characters for a realistic demo`
                  : "Ready to run"}
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-sm font-medium text-violet-100/90">Primary domain</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {MATCH_COMPOSER_DOMAINS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDomain(opt.value)}
                    className={cn(
                      "rounded-xl border px-3 py-3 text-left transition-all text-sm",
                      domain === opt.value
                        ? "border-fuchsia-400/50 bg-fuchsia-500/15 text-white shadow-[0_0_24px_-8px_rgba(217,70,239,0.5)]"
                        : "border-violet-500/20 bg-black/25 text-violet-100/80 hover:border-violet-400/35 hover:bg-violet-500/10"
                    )}
                  >
                    <span className="font-semibold block">{opt.label}</span>
                    <span className="text-xs text-violet-300/60">{opt.hint}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-violet-100/90">Timeline</Label>
                <div className="flex flex-wrap gap-2">
                  {MATCH_TIMELINE_OPTIONS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTimeline(t)}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-xs font-medium border transition-colors",
                        timeline === t
                          ? "border-violet-400/60 bg-violet-500/20 text-white"
                          : "border-violet-500/20 text-violet-200/70 hover:border-violet-400/40"
                      )}
                    >
                      {plainTextNoLongDashes(t)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-violet-100/90">Budget band (demo)</Label>
                <div className="flex flex-wrap gap-2">
                  {MATCH_BUDGET_OPTIONS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBudget(b)}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-xs font-medium border transition-colors",
                        budget === b
                          ? "border-fuchsia-400/50 bg-fuchsia-500/15 text-white"
                          : "border-violet-500/20 text-violet-200/70 hover:border-fuchsia-400/35"
                      )}
                    >
                      {plainTextNoLongDashes(b)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <Button
              type="button"
              disabled={!canSubmit}
              onClick={handleDemoButtonClick}
              className="w-full sm:w-auto gap-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white border-0 shadow-lg shadow-violet-900/40"
            >
              <Sparkles className="w-4 h-4" aria-hidden />
              Run demo match
            </Button>
          </motion.div>
        )}

        {phase === "running" && (
          <motion.div
            key="running"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="py-10 flex flex-col items-center text-center gap-4"
          >
            <Loader2 className="w-10 h-10 text-fuchsia-400 animate-spin" aria-hidden />
            <p className="text-violet-100/90 text-sm max-w-md min-h-[40px]">{statusLine}</p>
            <Progress
              value={progress}
              className="w-full max-w-md h-2 bg-violet-950 [&>div]:bg-gradient-to-r [&>div]:from-violet-500 [&>div]:to-fuchsia-500"
            />
          </motion.div>
        )}

        {phase === "results" && (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            <p className="text-sm text-violet-200/75">{statusLine}</p>

            {projectInsights && (
              <div className="space-y-4">
                <h4 className="text-xs font-semibold tracking-[0.2em] uppercase text-fuchsia-300/80">
                  Project insights
                </h4>
                <div className="grid gap-4 lg:grid-cols-2">
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 }}
                    className="lg:col-span-2 rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-950/50 to-black/40 p-4 sm:p-5"
                  >
                    <div className="flex items-center gap-2 text-violet-200/90 mb-3">
                      <ClipboardList className="w-4 h-4 text-fuchsia-300 shrink-0" aria-hidden />
                      <span className="text-sm font-semibold text-white">Your brief, distilled</span>
                    </div>
                    <p className="text-sm text-violet-100/85 leading-relaxed">{projectInsights.summary}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {projectInsights.detectedThemes.map((theme, idx) => (
                        <Badge
                          key={`${theme}-${idx}`}
                          variant="secondary"
                          className="bg-violet-500/15 text-violet-100 border-violet-400/25 font-normal"
                        >
                          {theme}
                        </Badge>
                      ))}
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="rounded-2xl border border-violet-500/20 bg-black/35 p-4 sm:p-5"
                  >
                    <div className="flex items-center gap-2 text-violet-200/90 mb-3">
                      <LineChart className="w-4 h-4 text-violet-300 shrink-0" aria-hidden />
                      <span className="text-sm font-semibold text-white">Market context</span>
                    </div>
                    <p className="text-sm text-violet-200/70 leading-relaxed">{projectInsights.marketAnalysis}</p>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.12 }}
                    className="rounded-2xl border border-violet-500/20 bg-black/35 p-4 sm:p-5"
                  >
                    <div className="flex items-center gap-2 text-violet-200/90 mb-3">
                      <TrendingUp className="w-4 h-4 text-fuchsia-300 shrink-0" aria-hidden />
                      <span className="text-sm font-semibold text-white">Trends in this space</span>
                    </div>
                    <ul className="space-y-2">
                      {projectInsights.marketTrends.map((t, idx) => (
                        <li key={`${t}-${idx}`} className="flex gap-2 text-sm text-neutral-300 leading-relaxed">
                          <span className="text-fuchsia-400/80 mt-1.5 h-1 w-1 rounded-full bg-fuchsia-400 shrink-0" aria-hidden />
                          {t}
                        </li>
                      ))}
                    </ul>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.14 }}
                    className="rounded-2xl border border-violet-500/20 bg-black/35 p-4 sm:p-5"
                  >
                    <div className="flex items-center gap-2 text-violet-200/90 mb-3">
                      <Briefcase className="w-4 h-4 text-violet-300 shrink-0" aria-hidden />
                      <span className="text-sm font-semibold text-white">Suggested deliverables</span>
                    </div>
                    <ul className="space-y-2">
                      {projectInsights.suggestedDeliverables.map((d, idx) => (
                        <li key={`${d}-${idx}`} className="flex gap-2 text-sm text-neutral-300 leading-relaxed">
                          <CheckCircle2 className="w-4 h-4 text-violet-400/80 shrink-0 mt-0.5" aria-hidden />
                          {d}
                        </li>
                      ))}
                    </ul>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.16 }}
                    className="rounded-2xl border border-violet-500/20 bg-black/35 p-4 sm:p-5"
                  >
                    <div className="flex items-center gap-2 text-violet-200/90 mb-3">
                      <Clock className="w-4 h-4 text-fuchsia-300 shrink-0" aria-hidden />
                      <span className="text-sm font-semibold text-white">Suggested phasing</span>
                    </div>
                    <p className="text-sm text-violet-200/70 leading-relaxed">{projectInsights.suggestedTimeline}</p>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.18 }}
                    className="rounded-2xl border border-violet-500/20 bg-black/35 p-4 sm:p-5"
                  >
                    <div className="flex items-center gap-2 text-violet-200/90 mb-3">
                      <Search className="w-4 h-4 text-violet-300 shrink-0" aria-hidden />
                      <span className="text-sm font-semibold text-white">Similar ways clients frame this</span>
                    </div>
                    <ul className="space-y-2">
                      {projectInsights.similarQueries.map((q, idx) => (
                        <li
                          key={`${q}-${idx}`}
                          className="text-sm text-violet-200/65 pl-3 border-l-2 border-fuchsia-500/35 leading-relaxed"
                        >
                          {q}
                        </li>
                      ))}
                    </ul>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="lg:col-span-2 rounded-2xl border border-fuchsia-500/25 bg-fuchsia-950/15 p-4 sm:p-5"
                  >
                    <div className="flex items-center gap-2 text-fuchsia-200/90 mb-2">
                      <Sparkles className="w-4 h-4 shrink-0" aria-hidden />
                      <span className="text-sm font-semibold text-white">Engagement shape</span>
                    </div>
                    <p className="text-sm text-violet-100/80 leading-relaxed">{projectInsights.suggestedEngagement}</p>
                  </motion.div>

                  {pricingPreview && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.22 }}
                      className="lg:col-span-2 rounded-2xl border border-violet-400/20 bg-black/40 p-4 sm:p-5"
                    >
                      <div className="flex items-center gap-2 text-violet-200/90 mb-3">
                        <DollarSign className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden />
                        <span className="text-sm font-semibold text-white">Pricing preview (demo)</span>
                      </div>
                      <p className="text-sm text-violet-100/85">
                        For your selected budget band{" "}
                        <span className="text-white font-medium">
                          {plainTextNoLongDashes(pricingPreview.budgetLabel)}
                        </span>, similar engagements
                        here often involve roughly{" "}
                        <span className="text-white font-medium">
                          ₹{pricingPreview.rateMin.toLocaleString("en-IN")} to ₹
                          {pricingPreview.rateMax.toLocaleString("en-IN")}/hr
                        </span>{" "}
                        across the {pricingPreview.expertCount} experts shown, before scope is finalized with a
                        specialist.
                      </p>
                      <p className="text-xs text-violet-400/60 mt-3 leading-relaxed">{pricingPreview.disclaimer}</p>
                    </motion.div>
                  )}
                </div>
              </div>
            )}

            <h4 className="text-xs font-semibold tracking-[0.2em] uppercase text-fuchsia-300/80 pt-2">
              Top expert matches
            </h4>
            <ul className="space-y-4">
              {results.map((expert, i) => (
                <motion.li
                  key={expert.id}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="rounded-2xl border border-violet-500/20 bg-black/35 p-4 sm:p-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600/40 to-fuchsia-600/30 border border-violet-400/30 text-lg font-semibold text-white">
                      {expert.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 gap-y-1">
                        <h4 className="text-lg font-semibold text-white">{expert.name}</h4>
                        <Badge
                          variant="secondary"
                          className="bg-fuchsia-500/20 text-fuchsia-100 border-fuchsia-400/30"
                        >
                          {expert.matchPercent}% match
                        </Badge>
                      </div>
                      <p className="text-violet-200/80 text-sm mt-0.5">
                        {expert.role} · {expert.yearsExperience}+ yrs · {expert.location}
                      </p>
                      <p className="text-xs text-violet-400/70 mt-2">{expert.domainLabel}</p>
                      <ul className="mt-3 space-y-2">
                        {expert.reasons.map((r, idx) => (
                          <li key={`${r}-${idx}`} className="flex gap-2 text-sm text-neutral-300 leading-relaxed">
                            <CheckCircle2 className="w-4 h-4 text-fuchsia-400/90 shrink-0 mt-0.5" aria-hidden />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </motion.li>
              ))}
            </ul>
            <p className="text-xs text-violet-400/60 border-t border-violet-500/15 pt-4">
              Names, scores, reasons, insights, and pricing bands are sample output for this preview. After you sign
              up, the platform uses your real intake, hybrid scoring, vetted expert profiles, and live model output.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <Dialog open={showLeadModal} onOpenChange={setShowLeadModal}>
        <DialogContent className="max-w-md bg-[#0b0f18] text-white border border-white/10">
          <DialogHeader>
            <DialogTitle>Before you run the demo...</DialogTitle>
            <DialogDescription className="text-neutral-400">
              Please share your details. This helps us track demo interest. (You can skip.)
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLeadSubmit} className="space-y-4">
            <Input
              name="name"
              placeholder="Your Name"
              value={leadForm.name}
              onChange={handleLeadFormChange}
              autoComplete="name"
              className="bg-white/5 border-white/10 text-white placeholder:text-white/40"
            />
            <Input
              name="email"
              type="email"
              placeholder="Your Email"
              value={leadForm.email}
              onChange={handleLeadFormChange}
              autoComplete="email"
              className="bg-white/5 border-white/10 text-white placeholder:text-white/40"
            />
            <Input
              name="phone"
              type="tel"
              placeholder="Your Phone Number"
              value={leadForm.phone}
              onChange={handleLeadFormChange}
              autoComplete="tel"
              className="bg-white/5 border-white/10 text-white placeholder:text-white/40"
            />
            <DialogFooter className="flex flex-row gap-2 justify-end">
              <Button type="button" variant="ghost" onClick={handleLeadSkip} disabled={leadSubmitting}>
                Skip
              </Button>
              <Button
                type="submit"
                className="bg-[#facc15] hover:bg-[#eab308] text-black"
                disabled={leadSubmitting}
              >
                {leadSubmitting ? "Submitting..." : "Submit & Run Demo"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AiMatchmakingDemo;
