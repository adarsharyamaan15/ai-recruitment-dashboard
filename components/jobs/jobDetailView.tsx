"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ExternalJobSource } from "@prisma/client";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  MapPin,
  Clock,
  Briefcase,
  Globe,
  IndianRupee,
  Loader2,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SOURCE_LABELS } from "@/lib/jobs/constants";
import { JobDescription } from "./jobDescription";
import { JobDetailMetaRow } from "./jobDetailMetaRow";

export type RemoteJobDetail = {
  id: string;
  source: ExternalJobSource;
  title: string;
  company: string;
  location: string | null;
  remote: boolean;
  category: string | null;
  salary: string | null;
  descriptionHtml: string | null;
  applyUrl: string | null;
  sourceUrl: string | null;
  postedAt: string | Date | null;
};

type JobDetailViewProps = {
  job: RemoteJobDetail;
  backHref?: string;
};

function formatPostedAt(value: string | Date | null) {
  if (!value) return null;
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

export function JobDetailView({ job, backHref = "/client-jobs" }: JobDetailViewProps) {
  const { data: session } = useSession();
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  const loginHref = `/login?from=${encodeURIComponent(`/jobs/${job.id}`)}`;
  const posted = formatPostedAt(job.postedAt);

  async function handleApply() {
    if (!session?.user) return;
    setApplying(true);
    setApplyError(null);

    try {
      const res = await fetch(`/api/remote-jobs/${job.id}/apply`, { method: "POST" });
      const data = await res.json();

      if (res.status === 401) {
        window.location.href = loginHref;
        return;
      }
      if (!res.ok || !data.applyUrl) {
        setApplyError(data.message || data.error || "Could not start application");
        return;
      }

      window.open(data.applyUrl, "_blank", "noopener,noreferrer");
    } catch {
      setApplyError("Something went wrong. Please try again.");
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#05060c] via-[#090b14] to-[#0b0f1d] text-white">
      <section className="relative overflow-hidden border-b border-white/10 bg-gradient-to-br from-slate-950 via-[#0d1022] to-black">
        <div className="absolute inset-0 opacity-60">
          <div className="pointer-events-none absolute -left-10 top-10 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="pointer-events-none absolute right-[-5%] top-20 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl" />
        </div>

        <div className="relative container mx-auto max-w-screen-xl px-4 py-8 sm:px-6 lg:px-12 md:py-10">
          <Button
            asChild
            variant="ghost"
            className="mb-6 -ml-2 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <Link href={backHref}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to jobs
            </Link>
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="border-violet-500/30 bg-violet-500/10 text-violet-200"
            >
              <Globe className="mr-1 h-3 w-3" />
              Remote job
            </Badge>
            <Badge variant="outline" className="border-white/15 bg-white/5 text-zinc-200">
              {SOURCE_LABELS[job.source]}
            </Badge>
            {job.category && (
              <Badge variant="outline" className="border-white/15 bg-white/5 text-zinc-300">
                {job.category}
              </Badge>
            )}
            {posted && (
              <span className="inline-flex items-center gap-1 text-sm text-zinc-400">
                <Clock className="h-3.5 w-3.5" />
                Posted {posted}
              </span>
            )}
          </div>

          <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            {job.title}
          </h1>
          <p className="mt-3 flex items-center gap-2 text-lg text-zinc-300">
            <Building2 className="h-5 w-5 text-zinc-500" />
            {job.company}
          </p>
        </div>
      </section>

      <section className="container mx-auto max-w-screen-xl px-4 py-10 sm:px-6 lg:px-12">
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">
              <h2 className="mb-5 flex items-center gap-2 text-xl font-semibold text-white">
                <FileText className="h-5 w-5 text-cyan-300" />
                Role overview
              </h2>
              <JobDescription html={job.descriptionHtml} />
            </div>
          </div>

          <div className="lg:sticky lg:top-8 lg:h-fit">
            <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.04] p-6">
              <h3 className="text-lg font-semibold text-white">At a glance</h3>

              <div className="space-y-3">
                <JobDetailMetaRow
                  icon={Building2}
                  label="Company"
                  value={job.company}
                  iconClassName="text-cyan-300"
                />
                {job.location && (
                  <JobDetailMetaRow
                    icon={MapPin}
                    label="Location"
                    value={job.location}
                    iconClassName="text-emerald-300"
                  />
                )}
                <JobDetailMetaRow
                  icon={Briefcase}
                  label="Work style"
                  value={job.remote ? "Remote" : "On-site / hybrid"}
                  iconClassName="text-violet-300"
                />
                {job.salary && (
                  <JobDetailMetaRow
                    icon={IndianRupee}
                    label="Compensation"
                    value={job.salary}
                    iconClassName="text-amber-300"
                  />
                )}
                {job.category && (
                  <JobDetailMetaRow
                    icon={Briefcase}
                    label="Category"
                    value={job.category}
                    iconClassName="text-zinc-400"
                  />
                )}
              </div>

              <div className="space-y-3 border-t border-white/10 pt-5">
                {job.applyUrl ? (
                  session?.user ? (
                    <>
                      <Button
                        className="w-full bg-white text-black hover:bg-zinc-200"
                        size="lg"
                        onClick={handleApply}
                        disabled={applying}
                      >
                        {applying ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Redirecting…
                          </>
                        ) : (
                          <>
                            Apply on employer site
                            <ArrowUpRight className="ml-2 h-4 w-4" />
                          </>
                        )}
                      </Button>
                      <p className="text-center text-xs text-zinc-500">
                        We record your interest here, then open the official application
                        page.
                      </p>
                      {applyError && (
                        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                          {applyError}
                        </p>
                      )}
                    </>
                  ) : (
                    <Button
                      asChild
                      className="w-full bg-white text-black hover:bg-zinc-200"
                      size="lg"
                    >
                      <Link href={loginHref}>Sign in to apply</Link>
                    </Button>
                  )
                ) : (
                  <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-zinc-400">
                    No apply link is available for this listing right now.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
