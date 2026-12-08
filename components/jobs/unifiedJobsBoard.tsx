"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { UnifiedJobListing } from "@/lib/jobs/browse";
import { UnifiedJobCard } from "./unifiedJobCard";
import { UnifiedJobsFilters, type UnifiedJobsFiltersState } from "./unifiedJobsFilters";
import { NoJobsFoundState } from "./emptyStates";

type BrowseResponse = {
  jobs: UnifiedJobListing[];
  categories: string[];
  locations: string[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

type UnifiedJobsBoardProps = {
  basePath: string;
  detailPathPrefix: string;
};

export function UnifiedJobsBoard({ basePath, detailPathPrefix }: UnifiedJobsBoardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status: sessionStatus } = useSession();

  const [jobs, setJobs] = useState<UnifiedJobListing[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const filters = useMemo<UnifiedJobsFiltersState>(
    () => ({
      q: searchParams?.get("q") ?? "",
      type: searchParams?.get("type") ?? "all",
      location: searchParams?.get("location") ?? "all",
      category: searchParams?.get("category") ?? "all",
    }),
    [searchParams]
  );

  const page = Math.max(1, parseInt(searchParams?.get("page") || "1", 10));

  const updateParams = useCallback(
    (next: Partial<UnifiedJobsFiltersState & { page?: number }>) => {
      const params = new URLSearchParams(searchParams?.toString() ?? "");
      if (next.q !== undefined) (next.q ? params.set("q", next.q) : params.delete("q"));
      if (next.type !== undefined) (next.type !== "all" ? params.set("type", next.type) : params.delete("type"));
      if (next.location !== undefined)
        next.location !== "all" ? params.set("location", next.location) : params.delete("location");
      if (next.category !== undefined)
        next.category !== "all" ? params.set("category", next.category) : params.delete("category");
      if (next.page !== undefined) params.set("page", String(next.page));
      else if (
        "q" in next ||
        "type" in next ||
        "location" in next ||
        "category" in next
      ) {
        params.set("page", "1");
      }
      const qs = params.toString();
      router.push(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
    },
    [basePath, router, searchParams]
  );

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.type !== "all") params.set("type", filters.type);
    if (filters.location !== "all") params.set("location", filters.location);
    if (filters.category !== "all") params.set("category", filters.category);
    params.set("page", String(page));

    try {
      const res = await fetch(`/api/jobs/browse?${params.toString()}`);
      if (!res.ok) throw new Error("fetch failed");
      const data: BrowseResponse = await res.json();
      setJobs(data.jobs);
      setCategories(data.categories ?? []);
      setLocations(data.locations ?? []);
      setPagination({
        page: data.pagination.page,
        totalPages: data.pagination.totalPages,
        total: data.pagination.total,
      });
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  return (
    <div className="space-y-6">
      {!sessionStatus || sessionStatus === "loading" ? null : sessionStatus === "unauthenticated" ? (
        <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-300">
          <span className="text-white font-medium">Sign in</span> to view full job details and apply.
          Listings below are previews only.
        </p>
      ) : null}

      <UnifiedJobsFilters
        filters={filters}
        categories={categories}
        locations={locations}
        onChange={updateParams}
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-2xl bg-zinc-800/50" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <NoJobsFoundState />
      ) : (
        <>
          <p className="text-sm text-zinc-500">
            {pagination.total} {pagination.total === 1 ? "role" : "roles"} found
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {jobs.map((job) => (
              <UnifiedJobCard
                key={`${job.kind}-${job.id}`}
                job={job}
                detailPathPrefix={detailPathPrefix}
              />
            ))}
          </div>
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 pt-2">
              <Button
                variant="outline"
                size="sm"
                className="border-white/20 text-white"
                disabled={page <= 1}
                onClick={() => updateParams({ page: page - 1 })}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <span className="text-sm text-zinc-400">
                Page {page} of {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="border-white/20 text-white"
                disabled={page >= pagination.totalPages}
                onClick={() => updateParams({ page: page + 1 })}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
