"use client";

import type { RefObject } from "react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Briefcase, Loader2, Send, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  REFINEMENT_SCOPE_IDS,
  type RefinementFocus,
} from "@/types/ai-match-refinement";

function workingStatusLine(
  isWorking: boolean,
  variant: "compose" | "results",
  refinementFocus: RefinementFocus | null | undefined
): string | null {
  if (!isWorking) return null;
  if (variant === "compose") return "Sending your brief…";
  if (!refinementFocus) return "Re-running expert matchmaking…";
  if (refinementFocus.id === REFINEMENT_SCOPE_IDS.workingBrief) {
    return "Updating your brief (matches stay the same)…";
  }
  if (refinementFocus.id === REFINEMENT_SCOPE_IDS.pricing) {
    return "Preparing a quick note…";
  }
  return "Refreshing insights (expert list unchanged)…";
}

export type AiMatchChatDockProps = {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  disabled?: boolean;
  /** True while the follow-up / match request is in flight. */
  isWorking?: boolean;
  /** Where the dock is shown — drives loading copy. */
  variant?: "compose" | "results";
  minLength?: number;
  placeholder?: string;
  refinementFocus?: RefinementFocus | null;
  onClearRefinement?: () => void;
  /** Save current AI match as a ClientProject (opens confirm / dates / budget). */
  onSaveAsProject?: () => void;
  saveAsProjectDisabled?: boolean;
  saveAsProjectTriggerRef?: RefObject<HTMLButtonElement | null>;
};

export default function AiMatchChatDock({
  value,
  onChange,
  onSend,
  disabled,
  isWorking = false,
  variant = "results",
  minLength = 8,
  placeholder = "Refine your brief or add constraints…",
  refinementFocus,
  onClearRefinement,
  onSaveAsProject,
  saveAsProjectDisabled,
  saveAsProjectTriggerRef,
}: AiMatchChatDockProps) {
  const [focused, setFocused] = useState(false);
  const canSend = value.trim().length >= minLength && !disabled && !isWorking;

  const submit = useCallback(() => {
    if (!canSend || isWorking) return;
    onSend();
  }, [canSend, isWorking, onSend]);

  const statusLine = workingStatusLine(isWorking, variant, refinementFocus);

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 sm:px-4",
        "bottom-[max(1.25rem,env(safe-area-inset-bottom))]"
      )}
    >
      <div
        className={cn(
          "pointer-events-auto w-full max-w-3xl rounded-[1.75rem]",
          "bg-[#100818]/88 backdrop-blur-2xl backdrop-saturate-150 border border-violet-500/15",
          "shadow-[0_12px_48px_-8px_rgba(0,0,0,0.55),0_4px_24px_-4px_rgba(0,0,0,0.35),0_0_48px_-12px_rgba(139,92,246,0.2)]",
          "p-3 sm:p-4 transition-shadow duration-300",
          isWorking &&
            "shadow-[0_12px_48px_-8px_rgba(167,139,250,0.28),0_0_0_1px_rgba(217,70,239,0.35)] ring-1 ring-fuchsia-400/35"
        )}
        aria-busy={isWorking}
      >
        {refinementFocus && (
          <div className="flex items-center gap-2 mb-2 pr-1">
            <span className="text-[11px] text-zinc-500 shrink-0">Refining</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/25 text-violet-100 text-xs font-medium pl-3 pr-1 py-1 max-w-[85%]">
              <span className="truncate">{refinementFocus.label}</span>
              {onClearRefinement && (
                <button
                  type="button"
                  onClick={onClearRefinement}
                  className="p-1 rounded-full hover:bg-white/10 text-fuchsia-200 shrink-0"
                  aria-label="Clear refinement target"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </span>
          </div>
        )}
        <div className="flex gap-2.5 items-end">
          {onSaveAsProject && (
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    ref={saveAsProjectTriggerRef}
                    type="button"
                    variant="ghost"
                    size="icon"
                    className={cn(
                      "h-12 w-12 shrink-0 rounded-xl border border-white/10 bg-white/[0.06]",
                      "text-fuchsia-300 hover:text-fuchsia-200 hover:bg-fuchsia-500/15",
                      "disabled:opacity-40"
                    )}
                    disabled={Boolean(
                      saveAsProjectDisabled || disabled || isWorking
                    )}
                    onClick={onSaveAsProject}
                    aria-label="Save as project in My Work"
                  >
                    <Briefcase className="h-5 w-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent
                  side="top"
                  className="max-w-[220px] border-white/10 bg-zinc-900 text-zinc-100"
                >
                  Turn this match into a saved project (My Work → Projects)
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          <Textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={
              refinementFocus
                ? `Note for “${refinementFocus.label}”…`
                : placeholder
            }
            disabled={disabled || isWorking}
            rows={focused ? 3 : 2}
            className={cn(
              "min-h-[48px] max-h-40 resize-none rounded-xl border border-violet-500/20 bg-black/30 text-white",
              "placeholder:text-zinc-500",
              "shadow-none ring-0 focus-visible:ring-2 focus-visible:ring-violet-500/35 focus-visible:ring-offset-0 focus-visible:ring-offset-transparent",
              "focus-visible:bg-violet-950/30 transition-colors"
            )}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
          />
          <Button
            type="button"
            size="icon"
            className={cn(
              "h-12 w-12 shrink-0 rounded-xl border-0 shadow-lg",
              "bg-gradient-to-br from-violet-600 to-fuchsia-600",
              "hover:from-violet-500 hover:to-fuchsia-500",
              "disabled:opacity-40 disabled:shadow-none",
              isWorking && "cursor-wait disabled:opacity-100"
            )}
            disabled={!canSend}
            onClick={submit}
            aria-label={
              isWorking ? "Working on your request" : "Send follow-up"
            }
          >
            {isWorking ? (
              <Loader2
                className="h-5 w-5 text-white animate-spin"
                aria-hidden
              />
            ) : (
              <Send className="h-4 w-4 text-white" />
            )}
          </Button>
        </div>
        {statusLine && (
          <p className="mt-2.5 flex items-center justify-center gap-2 text-[11px] text-violet-200/95 text-center px-1">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-fuchsia-400 opacity-40" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-fuchsia-400" />
            </span>
            {statusLine}
          </p>
        )}
      </div>
    </div>
  );
}
