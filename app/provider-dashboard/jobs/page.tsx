"use client";

import { Suspense } from "react";
import { Sparkles } from "lucide-react";
import { UnifiedJobsBoard } from "@/components/jobs/unifiedJobsBoard";

export default function ExploreJobsPage() {
  return (
    <div className="min-h-screen bg-black">
      <div className="container mx-auto max-w-screen-xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 2xl:max-w-[1600px] 2xl:px-16">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="rounded-xl border border-white/10 bg-white/10 p-2 backdrop-blur-sm">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl font-[var(--font-space-grotesk)]">
              Explore Jobs
            </h1>
          </div>
          <p className="text-zinc-400">
            Client-posted opportunities and remote listings in one place. Use filters to narrow by
            job type, category, or location.
          </p>
        </div>

        <Suspense fallback={null}>
          <UnifiedJobsBoard
            basePath="/provider-dashboard/jobs"
            detailPathPrefix="/provider-dashboard/jobs"
          />
        </Suspense>
      </div>
    </div>
  );
}
