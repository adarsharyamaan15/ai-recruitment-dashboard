"use client";

import { Suspense } from "react";
import { UnifiedJobsBoard } from "./unifiedJobsBoard";

type ClientJobsListingSectionProps = {
  basePath?: string;
  detailPathPrefix?: string;
};

export function ClientJobsListingSection({
  basePath = "/client-jobs",
  detailPathPrefix = "/client-jobs",
}: ClientJobsListingSectionProps) {
  return (
    <section className="relative container mx-auto max-w-screen-xl space-y-6 px-4 py-12 sm:px-6 md:py-14 lg:px-12">
      <div className="space-y-2">
        <p className="text-sm uppercase tracking-[0.3em] text-zinc-400">Live openings</p>
        <h2 className="text-2xl font-semibold text-white sm:text-3xl">Browse all jobs</h2>
        <p className="max-w-2xl text-sm text-zinc-400">
          Client-posted roles and remote listings from trusted boards — filter by type,
          category, or location. Sign in to view details and apply.
        </p>
      </div>
      <Suspense fallback={null}>
        <UnifiedJobsBoard basePath={basePath} detailPathPrefix={detailPathPrefix} />
      </Suspense>
    </section>
  );
}
