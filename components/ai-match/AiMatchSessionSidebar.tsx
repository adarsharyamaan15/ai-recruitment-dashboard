"use client";

import { useEffect, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ChevronDown, MessageSquare, Plus } from "lucide-react";

export type SessionListItem = {
  id: string;
  title: string;
  updatedAt: string;
};

export type AiMatchSessionSidebarProps = {
  sessions: SessionListItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onNewSearch: () => void;
  loading?: boolean;
  className?: string;
  /**
   * When true (e.g. user is inside a session), the chat list can be collapsed via the header toggle.
   * Starts expanded; only hides after the user collapses it.
   */
  collapsibleHistory?: boolean;
};

export default function AiMatchSessionSidebar({
  sessions,
  selectedId,
  onSelect,
  onNewSearch,
  loading,
  className,
  collapsibleHistory = false,
}: AiMatchSessionSidebarProps) {
  const [historyOpen, setHistoryOpen] = useState(true);

  /** Landing view (no session): always show full list in non-collapsible layout; ensure open when returning */
  useEffect(() => {
    if (!collapsibleHistory) {
      setHistoryOpen(true);
    }
  }, [collapsibleHistory]);

  const historyBody =
    loading ? (
      <div className="px-3 py-6 text-sm text-zinc-500">Loading…</div>
    ) : sessions.length === 0 ? (
      <div className="px-3 py-6 text-sm text-zinc-500">
        No chats yet. Start a new search to create your first thread.
      </div>
    ) : (
      <ul className="max-h-[min(60vh,28rem)] overflow-y-auto divide-y divide-white/5">
        {sessions.map((s) => {
          const active = s.id === selectedId;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onSelect(s.id)}
                className={cn(
                  "w-full text-left px-3 py-2.5 flex gap-2 items-start transition-colors",
                  active
                    ? "bg-violet-500/15 text-white shadow-[inset_0_0_0_1px_rgba(167,139,250,0.2)]"
                    : "text-zinc-300 hover:bg-white/5"
                )}
              >
                <MessageSquare className="h-4 w-4 mt-0.5 shrink-0 text-zinc-500" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium truncate">
                    {s.title}
                  </span>
                  <span className="block text-xs text-zinc-500 mt-0.5">
                    {formatDistanceToNow(new Date(s.updatedAt), {
                      addSuffix: true,
                    })}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    );

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <Button
        type="button"
        variant="outline"
        className="w-full justify-start gap-2 border-white/20 text-white hover:bg-white/10"
        onClick={onNewSearch}
      >
        <Plus className="h-4 w-4 shrink-0" />
        New search
      </Button>

      <div className="rounded-xl border border-violet-500/15 bg-gradient-to-b from-violet-950/20 to-zinc-950/60 overflow-hidden">
        {collapsibleHistory ? (
          <>
            <button
              type="button"
              onClick={() => setHistoryOpen((o) => !o)}
              className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-white/[0.04] transition-colors"
              aria-expanded={historyOpen}
            >
              <span className="text-xs font-medium text-zinc-500 uppercase tracking-wide">
                Chat history
                {selectedId && sessions.length > 0 && (
                  <span className="ml-1.5 font-normal text-zinc-600 normal-case">
                    ({sessions.length})
                  </span>
                )}
              </span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-zinc-500 transition-transform",
                  !historyOpen && "-rotate-90"
                )}
              />
            </button>
            {historyOpen ? historyBody : null}
          </>
        ) : (
          <>
            <p className="px-3 py-2 text-xs font-medium text-zinc-500 uppercase tracking-wide">
              Chat history
            </p>
            {historyBody}
          </>
        )}
      </div>
    </div>
  );
}
