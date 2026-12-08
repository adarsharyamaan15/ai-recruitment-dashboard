"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  ArrowUpRight,
  Building2,
  MapPin,
  Clock,
  IndianRupee,
  Shield,
  Briefcase,
  Globe,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { UnifiedJobListing } from "@/lib/jobs/browse";

type UnifiedJobCardProps = {
  job: UnifiedJobListing;
  detailPathPrefix: string;
};

function formatPostedAt(value: string | null) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function getDetailPath(job: UnifiedJobListing, prefix: string): string {
  const isProvider = prefix.includes("provider-dashboard");

  if (job.kind === "client") {
    return isProvider ? `${prefix}/${job.id}` : `/client-jobs/${job.id}`;
  }

  return isProvider ? `${prefix}/remote/${job.id}` : `/jobs/${job.id}`;
}

export function UnifiedJobCard({ job, detailPathPrefix }: UnifiedJobCardProps) {
  const { data: session } = useSession();
  const posted = formatPostedAt(job.postedAt);
  const detailPath = getDetailPath(job, detailPathPrefix);
  const href = session?.user
    ? detailPath
    : `/login?from=${encodeURIComponent(detailPath)}`;

  const kindLabel = job.kind === "client" ? "Client job" : "Remote job";
  const kindClass =
    job.kind === "client"
      ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-200"
      : "border-violet-500/30 bg-violet-500/10 text-violet-200";

  return (
    <Card className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/40 transition-colors hover:border-white/25">
      <CardContent className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className={`text-xs font-medium ${kindClass}`}>
            {job.kind === "client" ? (
              <Briefcase className="mr-1 h-3 w-3" />
            ) : (
              <Globe className="mr-1 h-3 w-3" />
            )}
            {kindLabel}
          </Badge>
          {job.sourceLabel && (
            <Badge variant="outline" className="border-white/15 bg-white/5 text-xs text-zinc-300">
              {job.sourceLabel}
            </Badge>
          )}
          {job.category && (
            <span className="text-xs text-zinc-500 truncate max-w-[140px]">{job.category}</span>
          )}
        </div>

        <div className="space-y-2">
          <h3 className="text-lg font-semibold leading-snug text-white line-clamp-2">
            {job.title}
          </h3>
          <p className="flex items-center gap-2 text-sm text-zinc-300">
            <Building2 className="h-4 w-4 shrink-0 text-zinc-500" />
            <span className="truncate">{job.company}</span>
          </p>
        </div>

        {job.excerpt && (
          <p className="text-sm leading-relaxed text-zinc-400 line-clamp-2">{job.excerpt}</p>
        )}

        <div className="mt-auto space-y-3 border-t border-white/10 pt-4">
          <div className="grid grid-cols-1 gap-2 text-xs text-zinc-400 sm:grid-cols-2">
            {job.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{job.location}</span>
              </span>
            )}
            {posted && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                {posted}
              </span>
            )}
            {job.remote && (
              <span className="text-emerald-400/90">Remote-friendly</span>
            )}
            {job.yearsOfExperience != null && (
              <span>{job.yearsOfExperience}+ yrs experience</span>
            )}
            {job.ndaRequired && (
              <span className="inline-flex items-center gap-1 text-amber-200/90">
                <Shield className="h-3.5 w-3.5" />
                NDA required
              </span>
            )}
          </div>

          {job.salary && (
            <p className="flex items-center gap-1.5 text-sm font-medium text-white">
              <IndianRupee className="h-4 w-4 text-zinc-500" />
              {job.salary}
            </p>
          )}

          <Button asChild size="sm" className="w-full bg-white text-black hover:bg-zinc-200 sm:w-auto">
            <Link href={href}>
              {session?.user ? "View job" : "Sign in to view"}
              <ArrowUpRight className="ml-1.5 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
