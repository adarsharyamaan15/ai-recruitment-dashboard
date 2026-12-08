"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { PricingSummary, QueryInsights } from "@/types/ai-matchmaking";
import {
  FALLBACK_DELIVERABLES,
  FALLBACK_MARKET,
  FALLBACK_TIMELINE,
} from "@/lib/ai-match-query-insights";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  REFINEMENT_SCOPE_IDS,
  type RefinementFocus,
} from "@/types/ai-match-refinement";

function RefinementLink({
  active,
  onPick,
  id,
  label,
}: {
  active: boolean;
  onPick?: (f: RefinementFocus) => void;
  id: string;
  label: string;
}) {
  if (!onPick) return null;
  return (
    <button
      type="button"
      onClick={() => onPick({ id, label })}
      className={cn(
        "text-left text-xs font-medium mb-2 w-full rounded-lg px-2 py-2 transition-colors border border-transparent",
        active
          ? "bg-violet-500/20 text-violet-100 border-fuchsia-500/35"
          : "text-violet-400/95 hover:bg-white/[0.06] hover:text-fuchsia-300 border-white/5"
      )}
    >
      {active
        ? "Selected — type in the bar below (expert list stays the same)"
        : "Refine only this block — won’t rerun full match"}
    </button>
  );
}

const DOMAIN_LABELS: Record<string, string> = {
  tech: "Technology",
  strategy: "Strategy & growth",
  finance: "Finance",
  marketing: "Marketing",
  entrepreneurship: "Entrepreneurship",
  creative: "Creative",
  general: "General",
};

const BRIEF_COLLAPSE_LEN = 320;

export type QueryInsightPanelProps = {
  insights: QueryInsights;
  pricing: PricingSummary;
  /** Full working brief (merged project description) */
  mergedBrief: string;
  /** When set, highlights which section is targeted for scoped follow-up */
  refinementFocus?: RefinementFocus | null;
  onPickRefinement?: (focus: RefinementFocus) => void;
};

export default function QueryInsightPanel({
  insights,
  pricing,
  mergedBrief,
  refinementFocus,
  onPickRefinement,
}: QueryInsightPanelProps) {
  const domainLabel =
    DOMAIN_LABELS[insights.inferredDomain] ?? insights.inferredDomain;

  const [briefOpen, setBriefOpen] = useState(false);
  const longBrief = mergedBrief.length > BRIEF_COLLAPSE_LEN;

  const marketFallback =
    FALLBACK_MARKET[insights.inferredDomain] ?? FALLBACK_MARKET.general;
  const marketAnalysis =
    insights.marketAnalysis?.trim() || marketFallback.analysis;
  const marketTrends =
    insights.marketTrends && insights.marketTrends.length > 0
      ? insights.marketTrends
      : marketFallback.trends;

  const deliverablesFallback =
    FALLBACK_DELIVERABLES[insights.inferredDomain] ??
    FALLBACK_DELIVERABLES.general;
  const suggestedDeliverables =
    insights.suggestedDeliverables &&
    insights.suggestedDeliverables.length > 0
      ? insights.suggestedDeliverables
      : deliverablesFallback;

  const timelineFallback =
    FALLBACK_TIMELINE[insights.inferredDomain] ?? FALLBACK_TIMELINE.general;
  const suggestedTimeline =
    insights.suggestedTimeline?.trim() || timelineFallback;

  const formatInr = (n: number | null) =>
    n == null || !Number.isFinite(n)
      ? "—"
      : new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 0,
        }).format(n);

  const activeId = refinementFocus?.id ?? null;

  return (
    <div className="space-y-4 lg:sticky lg:top-6">
      <Card
        className={cn(
          "bg-gradient-to-br from-violet-950/25 to-zinc-950/70 border text-white transition-shadow",
          activeId === REFINEMENT_SCOPE_IDS.workingBrief ||
            activeId === REFINEMENT_SCOPE_IDS.howWeRead
            ? "border-fuchsia-500/40 shadow-[0_0_0_1px_rgba(217,70,239,0.22)]"
            : "border-violet-500/15"
        )}
      >
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-lg text-white">Your project brief</CardTitle>
            <Badge variant="secondary" className="text-xs capitalize">
              {domainLabel}
            </Badge>
            {insights.source === "openai" && (
              <Badge
                variant="outline"
                className="text-xs border-fuchsia-500/40 text-fuchsia-300"
              >
                AI summary
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-5 text-sm text-zinc-300">
          <div>
            <RefinementLink
              onPick={onPickRefinement}
              active={activeId === REFINEMENT_SCOPE_IDS.workingBrief}
              id={REFINEMENT_SCOPE_IDS.workingBrief}
              label="Working brief"
            />
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 mb-2">
              Working brief
            </p>
            {longBrief ? (
              <button
                type="button"
                onClick={() => setBriefOpen((o) => !o)}
                className="flex w-full items-start justify-between gap-2 text-left rounded-lg -mx-1 px-1 py-0.5 hover:bg-white/[0.04] transition-colors"
              >
                <p
                  className={cn(
                    "leading-relaxed whitespace-pre-wrap flex-1 min-w-0",
                    !briefOpen && "line-clamp-5 text-zinc-400"
                  )}
                >
                  {mergedBrief || "—"}
                </p>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-zinc-500 shrink-0 mt-0.5 transition-transform",
                    briefOpen && "rotate-180"
                  )}
                />
              </button>
            ) : (
              <p className="leading-relaxed whitespace-pre-wrap">
                {mergedBrief || "—"}
              </p>
            )}
          </div>

          <div className="border-t border-white/10 pt-4">
            <RefinementLink
              onPick={onPickRefinement}
              active={activeId === REFINEMENT_SCOPE_IDS.howWeRead}
              id={REFINEMENT_SCOPE_IDS.howWeRead}
              label="How we read your request"
            />
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 mb-2">
              How we read your request
            </p>
            <p className="leading-relaxed text-zinc-300">{insights.summary}</p>
          </div>
        </CardContent>
      </Card>

      <Card
        className={cn(
          "bg-gradient-to-br from-violet-950/20 to-zinc-950/70 border text-white",
          activeId === REFINEMENT_SCOPE_IDS.themes
            ? "border-fuchsia-500/40 shadow-[0_0_0_1px_rgba(217,70,239,0.22)]"
            : "border-violet-500/15"
        )}
      >
        <CardHeader className="pb-2">
          <RefinementLink
            onPick={onPickRefinement}
            active={activeId === REFINEMENT_SCOPE_IDS.themes}
            id={REFINEMENT_SCOPE_IDS.themes}
            label="Themes we picked up"
          />
          <CardTitle className="text-lg text-white">Themes we picked up</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {insights.detectedThemes.map((t) => (
            <Badge
              key={t}
              variant="secondary"
              className="text-xs font-normal bg-violet-500/15 text-violet-100 border-violet-400/25"
            >
              {t}
            </Badge>
          ))}
        </CardContent>
      </Card>

      <Card
        className={cn(
          "bg-gradient-to-br from-violet-950/20 to-zinc-950/70 border text-white",
          activeId === REFINEMENT_SCOPE_IDS.deliverables
            ? "border-fuchsia-500/45 shadow-[0_0_0_1px_rgba(217,70,239,0.2)]"
            : "border-violet-500/20"
        )}
      >
        <CardHeader className="pb-2">
          <RefinementLink
            onPick={onPickRefinement}
            active={activeId === REFINEMENT_SCOPE_IDS.deliverables}
            id={REFINEMENT_SCOPE_IDS.deliverables}
            label="Suggested deliverables"
          />
          <CardTitle className="text-lg text-white">Suggested deliverables</CardTitle>
          <p className="text-xs text-zinc-500 font-normal mt-1">
            Illustrative outputs from your brief — finalize scope with your expert
          </p>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2.5 text-sm text-zinc-300">
            {suggestedDeliverables.map((item, i) => (
              <li
                key={`${item}-${i}`}
                className="pl-3 border-l-2 border-violet-500/35 leading-snug"
              >
                {item}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card
        className={cn(
          "bg-gradient-to-br from-violet-950/20 to-zinc-950/70 border text-white",
          activeId === REFINEMENT_SCOPE_IDS.timeline
            ? "border-fuchsia-500/45 shadow-[0_0_0_1px_rgba(217,70,239,0.2)]"
            : "border-amber-500/20"
        )}
      >
        <CardHeader className="pb-2">
          <RefinementLink
            onPick={onPickRefinement}
            active={activeId === REFINEMENT_SCOPE_IDS.timeline}
            id={REFINEMENT_SCOPE_IDS.timeline}
            label="Suggested timeline"
          />
          <CardTitle className="text-lg text-white">Suggested timeline</CardTitle>
          <p className="text-xs text-zinc-500 font-normal mt-1">
            Phased weeks are indicative until you agree dates and depth
          </p>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">
            {suggestedTimeline}
          </p>
        </CardContent>
      </Card>

      <Card
        className={cn(
          "bg-gradient-to-br from-violet-950/20 to-zinc-950/70 border text-white",
          activeId === REFINEMENT_SCOPE_IDS.marketAnalysis
            ? "border-fuchsia-500/45 shadow-[0_0_0_1px_rgba(217,70,239,0.2)]"
            : "border-violet-500/15"
        )}
      >
        <CardHeader className="pb-2">
          <RefinementLink
            onPick={onPickRefinement}
            active={activeId === REFINEMENT_SCOPE_IDS.marketAnalysis}
            id={REFINEMENT_SCOPE_IDS.marketAnalysis}
            label="Market analysis"
          />
          <CardTitle className="text-lg text-white">Market analysis</CardTitle>
          <p className="text-xs text-zinc-500 font-normal mt-1">
            Domain-level context — not specific claims about your company
          </p>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-zinc-300 leading-relaxed">{marketAnalysis}</p>
        </CardContent>
      </Card>

      <Card
        className={cn(
          "bg-gradient-to-br from-violet-950/20 to-zinc-950/70 border text-white",
          activeId === REFINEMENT_SCOPE_IDS.industryTrends
            ? "border-fuchsia-500/45 shadow-[0_0_0_1px_rgba(217,70,239,0.2)]"
            : "border-fuchsia-500/15"
        )}
      >
        <CardHeader className="pb-2">
          <RefinementLink
            onPick={onPickRefinement}
            active={activeId === REFINEMENT_SCOPE_IDS.industryTrends}
            id={REFINEMENT_SCOPE_IDS.industryTrends}
            label="Industry trends"
          />
          <CardTitle className="text-lg text-white">Industry trends</CardTitle>
          <p className="text-xs text-zinc-500 font-normal mt-1">
            Patterns we see in this space right now
          </p>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2.5 text-sm text-zinc-300">
            {marketTrends.map((t, i) => (
              <li
                key={i}
                className="pl-3 border-l-2 border-fuchsia-500/35 leading-snug"
              >
                {t}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card
        className={cn(
          "bg-gradient-to-br from-violet-950/20 to-zinc-950/70 border text-white",
          activeId === REFINEMENT_SCOPE_IDS.similarSearches
            ? "border-fuchsia-500/40 shadow-[0_0_0_1px_rgba(217,70,239,0.22)]"
            : "border-violet-500/15"
        )}
      >
        <CardHeader className="pb-2">
          <RefinementLink
            onPick={onPickRefinement}
            active={activeId === REFINEMENT_SCOPE_IDS.similarSearches}
            id={REFINEMENT_SCOPE_IDS.similarSearches}
            label="Similar searches"
          />
          <CardTitle className="text-lg text-white">Similar searches</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-zinc-400">
            {insights.similarQueries.map((q, i) => (
              <li
                key={i}
                className="pl-3 border-l-2 border-violet-500/40 leading-snug"
              >
                {q}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {(insights.suggestedEngagement || onPickRefinement) && (
        <Card
          className={cn(
            "bg-gradient-to-br from-violet-950/20 to-zinc-950/70 border text-white",
            activeId === REFINEMENT_SCOPE_IDS.suggestedEngagement
              ? "border-fuchsia-500/40 shadow-[0_0_0_1px_rgba(217,70,239,0.22)]"
              : "border-violet-500/15"
          )}
        >
          <CardHeader className="pb-2">
            <RefinementLink
              onPick={onPickRefinement}
              active={activeId === REFINEMENT_SCOPE_IDS.suggestedEngagement}
              id={REFINEMENT_SCOPE_IDS.suggestedEngagement}
              label="Suggested engagement"
            />
            <CardTitle className="text-lg text-white">Suggested engagement</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-zinc-300">
              {insights.suggestedEngagement ?? "—"}
            </p>
          </CardContent>
        </Card>
      )}

      <Card
        className={cn(
          "bg-gradient-to-br from-violet-950/20 to-zinc-950/70 border text-white",
          activeId === REFINEMENT_SCOPE_IDS.pricing
            ? "border-fuchsia-500/40 shadow-[0_0_0_1px_rgba(217,70,239,0.22)]"
            : "border-violet-500/25"
        )}
      >
        <CardHeader className="pb-2">
          <RefinementLink
            onPick={onPickRefinement}
            active={activeId === REFINEMENT_SCOPE_IDS.pricing}
            id={REFINEMENT_SCOPE_IDS.pricing}
            label="Pricing context"
          />
          <CardTitle className="text-lg text-white">Pricing context</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div>
            <p className="text-zinc-400 text-xs uppercase tracking-wide mb-2">
              Matched experts (rate range)
            </p>
            {pricing.expertCount === 0 ? (
              <p className="text-zinc-500">No rate data for current matches.</p>
            ) : (
              <dl className="grid grid-cols-2 gap-2 text-zinc-200">
                <div>
                  <dt className="text-zinc-500 text-xs">Low</dt>
                  <dd className="font-medium">{formatInr(pricing.rateMin)}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500 text-xs">High</dt>
                  <dd className="font-medium">{formatInr(pricing.rateMax)}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-zinc-500 text-xs">Midpoint (avg of min/max)</dt>
                  <dd className="font-medium">{formatInr(pricing.rateAvg)}</dd>
                </div>
              </dl>
            )}
          </div>
          <div className="border-t border-white/10 pt-3">
            <p className="text-zinc-400 text-xs uppercase tracking-wide mb-1">
              Default search band (no budget given)
            </p>
            <p className="text-zinc-300">
              {new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency: "INR",
                maximumFractionDigits: 0,
              }).format(pricing.searchBandMin)}{" "}
              –{" "}
              {new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency: "INR",
                maximumFractionDigits: 0,
              }).format(pricing.searchBandMax)}
            </p>
          </div>
          <p className="text-xs text-zinc-500 leading-relaxed">{pricing.disclaimer}</p>
        </CardContent>
      </Card>
    </div>
  );
}
