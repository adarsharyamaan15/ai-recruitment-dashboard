"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import ExpertsGrid, { type ExpertCard } from "@/components/experts/ExpertsGrid";

type ApiExpert = {
  id: string;
  name: string;
  title: string;
  description: string;
  positioningStatement?: string | null;
  achievements: string[];
  imageUrl: string;
  match: number;
  // Enriched provider fields
  coreCapability?: string;
  subSpecialities?: string[];
  industryExpertise?: string[];
  yearsOfExperience?: number;
  languages?: string[];
  engagementType?: string | null;
  generalAvailability?: string | null;
  experience?: any;
  topExperiences?: any[];
};

export default function ExpertsResults({ query }: { query: string }) {
  const [experts, setExperts] = useState<ExpertCard[] | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`/api/ai/landing-search?query=${encodeURIComponent(query || "")}`, {
          method: "GET",
          headers: { "Accept": "application/json" },
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        const data = await res.json();
        if (!cancelled) {
          const mapped: ExpertCard[] = (data?.experts as ApiExpert[]).map((e) => ({
            id: e.id,
            name: e.name,
            title: e.title,
            description: e.description,
            positioningStatement: e.positioningStatement ?? undefined,
            achievements: e.achievements,
            imageUrl: e.imageUrl,
            match: e.match,
            // Enriched provider fields
            coreCapability: e.coreCapability,
            subSpecialities: e.subSpecialities,
            industryExpertise: e.industryExpertise,
            yearsOfExperience: e.yearsOfExperience,
            languages: e.languages,
            engagementType: e.engagementType,
            generalAvailability: e.generalAvailability,
            experience: e.experience,
            topExperiences: e.topExperiences,
          }));
          setExperts(mapped);
        }
      } catch (err: any) {
        if (!cancelled) setError(err?.message || "Failed to load results");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [query]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-72 sm:h-80 rounded-2xl bg-white/60 animate-pulse border border-gray-200" />
        ))}
      </div>
    );
  }

  // Always show experts if available, even if empty array (will show loading state)
  // Never show "No experts found" message - always show closest matches
  if (error) {
    // On error, show loading state to retry
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-72 sm:h-80 rounded-2xl bg-white/60 animate-pulse border border-gray-200" />
        ))}
      </div>
    );
  }

  // If no experts returned, show loading state (API should always return experts)
  if (!experts || experts.length === 0) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-72 sm:h-80 rounded-2xl bg-white/60 animate-pulse border border-gray-200" />
        ))}
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      <ExpertsResultsReveal key={query || "default"} experts={experts} />
    </AnimatePresence>
  );
}

const springTransition = { type: "spring" as const, stiffness: 180, damping: 22 };
const reducedMotionTransition = { duration: 0.2 };

function ExpertsResultsReveal({ experts }: { experts: ExpertCard[] }) {
  const reducedMotion = useReducedMotion();

  const initial = reducedMotion
    ? { opacity: 0 }
    : { y: "80%", opacity: 0, filter: "blur(8px)" };
  const animate = reducedMotion
    ? { opacity: 1 }
    : { y: 0, opacity: 1, filter: "blur(0px)" };
  const exit = reducedMotion
    ? { opacity: 0 }
    : { y: "80%", opacity: 0, filter: "blur(8px)" };
  const transition = reducedMotion ? reducedMotionTransition : springTransition;

  return (
    <motion.div
      className="mt-10 w-full"
      initial={initial}
      animate={animate}
      exit={exit}
      transition={transition}
    >
      <ExpertsGrid experts={experts} />
    </motion.div>
  );
}



