"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ExpertsLoadingCarousel from "@/components/experts/ExpertsLoadingCarousel";

function FindingExpertsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryParam = searchParams?.get("query") ?? "";
  const nextParam = searchParams?.get("next") ?? "";

  useEffect(() => {
    try {
      const q = (queryParam || "").trim();
      if (q) {
        const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toUTCString();
        document.cookie = `pending_browse_search=${encodeURIComponent(q)}; expires=${expires}; path=/; SameSite=Lax`;
      }
    } catch {}

    const durationMs = 6000;
    const timeoutId = setTimeout(() => {
      if (nextParam) {
        router.replace(nextParam);
      } else {
        router.replace(`/experts?query=${encodeURIComponent(queryParam)}`);
      }
    }, durationMs);

    return () => clearTimeout(timeoutId);
  }, [router, queryParam, nextParam]);

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center px-4">
      <ExpertsLoadingCarousel />
    </div>
  );
}

export default function FindingExpertsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-black text-white flex items-center justify-center px-4">
          <ExpertsLoadingCarousel />
        </div>
      }
    >
      <FindingExpertsContent />
    </Suspense>
  );
}


