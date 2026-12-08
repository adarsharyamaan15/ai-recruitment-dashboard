"use client";

import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import QueryInsightPanel from "@/components/ai-match/QueryInsightPanel";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { PricingSummary, QueryInsights } from "@/types/ai-matchmaking";
import type { AiMatchSessionMessage } from "@/types/ai-match-session";
import type { RefinementFocus } from "@/types/ai-match-refinement";

export type AiMatchThreadPanelProps = {
  messages: AiMatchSessionMessage[];
  mergedBrief: string;
  insights: QueryInsights;
  pricing: PricingSummary;
  sessionStartedAt: string | null;
  refinementCount: number;
  className?: string;
  refinementFocus?: RefinementFocus | null;
  onPickRefinement?: (focus: RefinementFocus) => void;
  /** Follow-up / match request in flight */
  isWorking?: boolean;
};

export default function AiMatchThreadPanel({
  messages,
  mergedBrief,
  insights,
  pricing,
  sessionStartedAt,
  refinementCount,
  className,
  refinementFocus,
  onPickRefinement,
  isWorking = false,
}: AiMatchThreadPanelProps) {
  return (
    <div className={cn("space-y-4 min-w-0", className)}>
      {(sessionStartedAt || refinementCount > 0) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
          {sessionStartedAt && (
            <span>
              Started{" "}
              {format(new Date(sessionStartedAt), "MMM d, yyyy · h:mm a")}
            </span>
          )}
          <span>
            {refinementCount} refinement{refinementCount === 1 ? "" : "s"}
          </span>
        </div>
      )}

      {isWorking && (
        <div
          className="flex items-center gap-2 rounded-lg border border-violet-500/30 bg-violet-950/40 px-3 py-2.5 text-xs text-violet-100/95"
          role="status"
          aria-live="polite"
        >
          <Loader2
            className="h-4 w-4 shrink-0 animate-spin text-fuchsia-300"
            aria-hidden
          />
          <span>
            Hang tight — we&apos;re applying your message. The page will update
            when the response is ready.
          </span>
        </div>
      )}

      {messages.length > 0 && (
        <Card className="bg-gradient-to-br from-violet-950/20 to-zinc-950/70 border border-violet-500/15 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-white">Thread</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ScrollArea className="h-[min(40vh,320px)] pr-3">
              <ul className="space-y-3">
                {messages.map((m) => (
                  <li
                    key={m.id}
                    className={cn(
                      "rounded-lg px-3 py-2 text-sm",
                      m.role === "user"
                        ? "bg-fuchsia-500/10 border border-fuchsia-500/25 ml-4 shadow-[0_0_20px_-8px_rgba(217,70,239,0.25)]"
                        : "bg-zinc-900/80 border border-violet-500/10 mr-4"
                    )}
                  >
                    <div className="text-[10px] uppercase tracking-wide text-zinc-500 mb-1">
                      {m.role === "user" ? "You" : "Assistant"} ·{" "}
                      {format(new Date(m.createdAt), "h:mm a")}
                    </div>
                    <p className="text-zinc-200 whitespace-pre-wrap leading-relaxed">
                      {m.content}
                    </p>
                  </li>
                ))}
              </ul>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      <div
        className={cn(
          "lg:sticky lg:top-6 space-y-4 transition-opacity duration-300",
          isWorking && "opacity-[0.88] pointer-events-none"
        )}
      >
        <QueryInsightPanel
          insights={insights}
          pricing={pricing}
          mergedBrief={mergedBrief}
          refinementFocus={refinementFocus}
          onPickRefinement={onPickRefinement}
        />
      </div>
    </div>
  );
}
