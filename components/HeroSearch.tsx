"use client";

import { useCallback, useMemo, useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Search, TrendingUp } from "lucide-react";
import { trackEvent } from "@/lib/metaClientTracking";

type QuickFilter = {
  label: string;
  query: string;
};

type Suggestion = {
  text: string;
  type: "expert" | "capability" | "domain" | "skill";
  id?: string;
};

const QUICK_FILTERS: QuickFilter[] = [
  { label: "AI Agent Engineer for startup", query: "AI Agent Engineer for startup" },
  { label: "LLM Application Engineer for SaaS", query: "LLM Application Engineer for SaaS" },
  { label: "Prompt Engineer for AI workflows", query: "Prompt Engineer for AI workflows" },
  { label: "AI Automation Specialist for operations", query: "AI Automation Specialist for operations" },
  { label: "Founding Product Designer for AI app", query: "Founding Product Designer for AI app" },
  { label: "Head of Growth for PLG startup", query: "Head of Growth for PLG startup" },
  { label: "Creator Partnerships Manager for UGC brand", query: "Creator Partnerships Manager for UGC brand" },
  { label: "TikTok & Reels Performance Marketer", query: "TikTok & Reels Performance Marketer" },
  { label: "Community Lead for Web3 product", query: "Community Lead for Web3 product" },
  { label: "RevOps Manager for B2B SaaS", query: "RevOps Manager for B2B SaaS" },
  { label: "Customer Success Lead for early-stage SaaS", query: "Customer Success Lead for early-stage SaaS" },
  { label: "Fractional CTO for AI roadmap", query: "Fractional CTO for AI roadmap" },
  { label: "Fractional CMO for launch strategy", query: "Fractional CMO for launch strategy" },
  { label: "Product Lead for 0→1 SaaS", query: "Product Lead for 0→1 SaaS" },
  { label: "Growth Data Analyst for paid acquisition", query: "Growth Data Analyst for paid acquisition" },
  { label: "No-code Builder for rapid MVP delivery", query: "No-code Builder for rapid MVP delivery" },
  { label: "MLOps Engineer for model deployment", query: "MLOps Engineer for model deployment" },
  { label: "DevRel Engineer for developer tooling", query: "DevRel Engineer for developer tooling" },
  { label: "Brand Strategist for viral launch", query: "Brand Strategist for viral launch" },
  { label: "Lifecycle Marketer for activation funnels", query: "Lifecycle Marketer for activation funnels" },
];

const DEMO_QUERIES: string[] = [
  "I want to find a full stack developer for my startup.",
  "I need a fractional CFO to help with financial planning.",
  "I am looking for a growth marketing expert for user acquisition.",
  "I want a product strategy consultant for a new launch.",
];

// Debounce function
function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

const ROTATING_CHIP_COUNT = 6;
const QUICK_FILTER_ROTATE_MS = 60000;

function shuffleArray<T>(items: T[]): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function HeroSearch() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [userInteracted, setUserInteracted] = useState(false);
  const [demoIndex, setDemoIndex] = useState(0);
  const [demoCharIndex, setDemoCharIndex] = useState(0);
  const [demoText, setDemoText] = useState("");
  const [rotatingQuickFilters, setRotatingQuickFilters] = useState<QuickFilter[]>(
    () => QUICK_FILTERS.slice(0, ROTATING_CHIP_COUNT)
  );
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const quickFilterQueueRef = useRef<QuickFilter[]>([]);
  const lastQuickFiltersRef = useRef<QuickFilter[]>([]);

  const nextQuickFilterBatch = useCallback((count: number): QuickFilter[] => {
    const nextBatch: QuickFilter[] = [];

    while (nextBatch.length < count) {
      if (quickFilterQueueRef.current.length === 0) {
        const lastLabels = new Set(lastQuickFiltersRef.current.map((chip) => chip.label));
        const fresh = shuffleArray(QUICK_FILTERS).filter((chip) => !lastLabels.has(chip.label));
        const fallback = shuffleArray(QUICK_FILTERS).filter((chip) => lastLabels.has(chip.label));
        quickFilterQueueRef.current = [...fresh, ...fallback];
      }

      const nextChip = quickFilterQueueRef.current.shift();
      if (!nextChip) break;

      if (!nextBatch.some((chip) => chip.label === nextChip.label)) {
        nextBatch.push(nextChip);
      }
    }

    lastQuickFiltersRef.current = nextBatch;
    return nextBatch;
  }, []);

  useEffect(() => {
    const initial = nextQuickFilterBatch(ROTATING_CHIP_COUNT);
    if (initial.length > 0) {
      setRotatingQuickFilters(initial);
    }

    const intervalId = window.setInterval(() => {
      setRotatingQuickFilters(nextQuickFilterBatch(ROTATING_CHIP_COUNT));
    }, QUICK_FILTER_ROTATE_MS);

    return () => window.clearInterval(intervalId);
  }, [nextQuickFilterBatch]);

  // Auto-typing demo queries as background text until the user interacts
  useEffect(() => {
    if (userInteracted) return;

    const current = DEMO_QUERIES[demoIndex] ?? "";

    if (demoCharIndex <= current.length) {
      setDemoText(current.slice(0, demoCharIndex));
      const timeout = setTimeout(() => {
        setDemoCharIndex((prev) => prev + 1);
      }, 120);
      return () => clearTimeout(timeout);
    }

    const timeout = setTimeout(() => {
      setDemoCharIndex(0);
      setDemoIndex((prev) => (prev + 1) % DEMO_QUERIES.length);
    }, 1400);

    return () => clearTimeout(timeout);
  }, [demoIndex, demoCharIndex, userInteracted]);

  const placeholder = useMemo(
    () => 'e.g. AI consultant, Fractional CFO, Marketing',
    []
  );
  const activePlaceholder = userInteracted ? placeholder : "";

  const suggestionChips = useMemo(() => {
    const trimmed = search.trim();
    if (trimmed.length >= 1 && suggestions.length > 0) {
      const seen = new Set<string>();
      return suggestions
        .filter((s) => {
          const key = s.text.toLowerCase();
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .slice(0, 8)
        .map((s) => ({ label: s.text, query: s.text }));
    }
    return rotatingQuickFilters;
  }, [search, suggestions, rotatingQuickFilters]);

  const fetchSuggestions = useCallback(
    debounce(async (query: string) => {
      if (!query || query.trim().length < 1) {
        setSuggestions([]);
        return;
      }
      try {
        const res = await fetch(`/api/search/suggestions?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data.suggestions || []);
        } else {
          setSuggestions([]);
        }
      } catch {
        setSuggestions([]);
      }
    }, 300),
    []
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (!userInteracted) {
      setUserInteracted(true);
    }
    setSearch(value);
    if (value.trim().length >= 1) {
      fetchSuggestions(value);
    } else {
      setSuggestions([]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submit(search);
    }
  };

  const handleSuggestionClick = (value: string) => {
    const query = (value ?? "").trim();
    if (!query) return;
    setUserInteracted(true);
    setSearch(query);
    inputRef.current?.focus();
    // Submit so the search is saved and user is taken to results (same as pressing Enter)
    submit(query);
  };

  const submit = useCallback(
    async (value: string) => {
      const query = (value ?? "").trim();
      if (!query) return;
      setSuggestions([]);
      try {
        const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toUTCString();
        document.cookie = `pending_browse_search=${encodeURIComponent(query)}; expires=${expires}; path=/; SameSite=Lax`;
      } catch {}
      const url = `/finding-experts?query=${encodeURIComponent(query)}`;
      trackEvent("Search", {
        search_string: query,
        placement: "landing_hero",
      });
      // Fire-and-forget logging that survives navigation
      try {
        const payload = JSON.stringify({
          query,
          placement: "landing_hero",
          landingPath: typeof window !== "undefined" ? window.location.pathname : "/",
        });

        if (typeof navigator !== "undefined" && "sendBeacon" in navigator) {
          const blob = new Blob([payload], { type: "application/json" });
          navigator.sendBeacon("/api/landing-search-leads", blob);
        } else {
          void fetch("/api/landing-search-leads", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: payload,
            keepalive: true,
          }).catch((err) => {
            console.error("Landing search lead save error (fallback):", err);
          });
        }
      } catch (err) {
        console.error("Landing search lead save error (beacon wrapper):", err);
      }
      router.push(url);
    },
    [router]
  );

  return (
    <div
      className="relative z-30 w-full max-w-none mx-auto"
      ref={searchRef}
    >
      {/* Single clean card: search + suggestions */}
      <div className="relative rounded-3xl bg-gradient-to-br from-[#0f172a]/78 via-[#0b1223]/72 to-[#050814]/78 backdrop-blur-2xl shadow-[0_24px_80px_rgba(2,6,23,0.75)] border border-white/15 overflow-hidden">
        {/* Search row */}
        <form
          className="p-3 sm:p-4"
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            submit(search);
          }}
        >
          <div className="relative flex items-center">
            {!userInteracted && !search && (
              <span className="pointer-events-none absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-sm sm:text-base text-neutral-400">
                {demoText}
              </span>
            )}
            <Input
              ref={inputRef}
              value={search}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onFocus={() => {
                if (!userInteracted) {
                  setUserInteracted(true);
                }
              }}
              name="landing-search"
              placeholder={activePlaceholder}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
              className="h-12 sm:h-14 w-full bg-transparent border-2 border-white/50 text-neutral-100 placeholder:text-neutral-400 rounded-full text-sm sm:text-base pr-14 sm:pr-16 pl-4 sm:pl-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_8px_24px_rgba(2,6,23,0.45)] focus-visible:ring-2 focus-visible:ring-[#3B82F6]/35 focus-visible:ring-offset-0 focus-visible:border-white/80"
            />
            <button
              type="submit"
              className="absolute right-1.5 sm:right-2 top-1/2 -translate-y-1/2 h-10 w-10 sm:h-11 sm:w-11 rounded-full bg-gradient-to-br from-[#38BDF8] via-[#3B82F6] to-[#1D4ED8] text-white shadow-lg shadow-[#3B82F6]/35 hover:shadow-[#3B82F6]/45 hover:opacity-95 transition-all flex items-center justify-center"
              aria-label="Search"
            >
              <Search className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </div>
        </form>

        {/* See What Others Are Hiring */}
        <div className="border-t border-white/10 px-3 sm:px-4 py-4 sm:py-5 bg-gradient-to-r from-white/5 via-white/[0.03] to-transparent">
          <div className="flex items-center gap-2 mb-3 sm:mb-4">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-white/10">
              <TrendingUp className="h-4 w-4 text-green-500" aria-hidden />
            </span>
            <h3 className="text-sm font-semibold text-neutral-100 tracking-tight">
              See What Others Are Hiring
            </h3>
          </div>
          <div className="rounded-2xl border-2 border-white/15 bg-black/20/50 backdrop-blur-xl px-3 sm:px-4 py-3 sm:py-4 shadow-[0_18px_55px_rgba(0,0,0,0.85)]">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {suggestionChips.map((chip) => (
                <button
                  key={chip.label}
                  onClick={() => handleSuggestionClick(chip.query)}
                  type="button"
                  className="group w-full text-left px-3.5 py-2.5 rounded-full text-xs sm:text-sm text-neutral-100 bg-transparent hover:bg-white/5 hover:text-white transition-all border-2 border-white/10 hover:border-white/30 shadow-[0_0_0_rgba(0,0,0,0)] hover:shadow-[0_14px_40px_rgba(0,0,0,0.85)] hover:-translate-y-0.5"
                >
                  <span className="block w-full truncate">{chip.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-b from-transparent to-black/60" />
      </div>
    </div>
  );
}
