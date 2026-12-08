"use client";

import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Sparkles, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  MATCH_BUDGET_OPTIONS,
  MATCH_COMPOSER_DOMAINS,
  MATCH_TIMELINE_OPTIONS,
  type MatchBudgetOption,
  type MatchComposerDomain,
  type MatchTimelineOption,
} from "@/components/ai-match/matchmakingIntakeFieldOptions";

const MAX_LEN = 4000;
const MIN_LEN = 24;

export type QuickMatchComposerProps = {
  value: string;
  onChange: (value: string) => void;
  domain: MatchComposerDomain;
  onDomainChange: (domain: MatchComposerDomain) => void;
  timeline: MatchTimelineOption;
  onTimelineChange: (timeline: MatchTimelineOption) => void;
  budgetBand: MatchBudgetOption;
  onBudgetBandChange: (band: MatchBudgetOption) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  disabled?: boolean;
};

export default function QuickMatchComposer({
  value,
  onChange,
  domain,
  onDomainChange,
  timeline,
  onTimelineChange,
  budgetBand,
  onBudgetBandChange,
  onSubmit,
  isSubmitting,
  disabled,
}: QuickMatchComposerProps) {
  const len = value.trim().length;
  const canSubmit = len >= MIN_LEN && !isSubmitting && !disabled;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-violet-300/90">
        <Sparkles className="w-4 h-4 shrink-0" aria-hidden />
        <span className="text-xs font-semibold tracking-[0.2em] uppercase">Your brief</span>
      </div>

      <div className="space-y-2">
        <Label htmlFor="quick-match-request" className="text-violet-100/90 text-base">
          What do you need, and what are you looking for in an expert?
        </Label>
        <Textarea
          id="quick-match-request"
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, MAX_LEN))}
          placeholder="Describe your goals, context, timeline, and what kind of help you want (e.g. hands-on execution vs advisory). One or two short paragraphs is enough."
          className="min-h-[200px] sm:min-h-[240px] bg-black/40 border-violet-500/25 text-neutral-100 placeholder:text-neutral-500 text-base leading-relaxed resize-y focus-visible:ring-violet-500/40"
          disabled={isSubmitting || disabled}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-violet-300/50">
          <span>
            {len < MIN_LEN ? `Add at least ${MIN_LEN - len} more characters` : "Ready to match"}
          </span>
          <span>
            {len}/{MAX_LEN}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-sm font-medium text-violet-100/90">Primary domain</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {MATCH_COMPOSER_DOMAINS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              disabled={isSubmitting || disabled}
              onClick={() => onDomainChange(opt.value)}
              className={cn(
                "rounded-xl border px-3 py-3 text-left transition-all text-sm disabled:opacity-50",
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
                disabled={isSubmitting || disabled}
                onClick={() => onTimelineChange(t)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-medium border transition-colors disabled:opacity-50",
                  timeline === t
                    ? "border-violet-400/60 bg-violet-500/20 text-white"
                    : "border-violet-500/20 text-violet-200/70 hover:border-violet-400/40"
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <Label className="text-violet-100/90">Budget band</Label>
          <div className="flex flex-wrap gap-2">
            {MATCH_BUDGET_OPTIONS.map((b) => (
              <button
                key={b}
                type="button"
                disabled={isSubmitting || disabled}
                onClick={() => onBudgetBandChange(b)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-medium border transition-colors disabled:opacity-50",
                  budgetBand === b
                    ? "border-fuchsia-400/50 bg-fuchsia-500/15 text-white"
                    : "border-violet-500/20 text-violet-200/70 hover:border-fuchsia-400/35"
                )}
              >
                {b}
              </button>
            ))}
          </div>
        </div>
      </div>

      <Button
        type="button"
        size="lg"
        disabled={!canSubmit}
        onClick={onSubmit}
        className="w-full sm:w-auto gap-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white border-0 shadow-lg shadow-violet-900/40"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Matching…
          </>
        ) : (
          <>
            <Sparkles className="h-5 w-5" />
            Find experts
          </>
        )}
      </Button>
    </div>
  );
}
