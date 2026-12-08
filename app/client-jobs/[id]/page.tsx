import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  ArrowUpRight,
  Sparkles,
  MapPin,
  Clock,
  Shield,
  User,
  IndianRupee,
  Palette,
  Building2,
  FileText,
} from "lucide-react";

export const revalidate = 0;
export const dynamic = "force-dynamic";

const numberFormat = new Intl.NumberFormat("en-IN");

function formatCompensation(min?: number | null, max?: number | null) {
  if (min && max) return `₹${numberFormat.format(min)}–₹${numberFormat.format(max)} / yr`;
  if (min) return `₹${numberFormat.format(min)}+ / yr`;
  return "Compensation not specified";
}

function toSkillArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v));
  return [];
}

function formatDate(value?: Date | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" }).format(value);
}

async function getJob(id: string) {
  try {
    const job = await prisma.job.findFirst({
      where: {
        id,
        status: "ACTIVE",
        visibility: "PUBLIC",
      },
      select: {
        id: true,
        title: true,
        category: true,
        subcategory: true,
        description: true,
        preferredSkills: true,
        skills: true,
        compensationMin: true,
        compensationMax: true,
        location: true,
        aboutCompany: true,
        yearsOfExperience: true,
        postedAt: true,
        ndaRequired: true,
        requireCvPortfolio: true,
        attachments: true,
      },
    });
    return job;
  } catch (error) {
    console.error("Failed to fetch job:", error);
    return null;
  }
}

export default async function JobDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect(`/login?from=${encodeURIComponent(`/client-jobs/${id}`)}`);
  }

  const job = await getJob(id);

  if (!job) {
    notFound();
  }

  const applyHref =
    session.user.role === "PROVIDER"
      ? `/provider-dashboard/jobs/${job.id}`
      : `/signup/provider?source=client-jobs-details&jobId=${job.id}`;

  const skills = toSkillArray(job.preferredSkills ?? job.skills);
  const attachments = Array.isArray(job.attachments) ? job.attachments : [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#05060c] via-[#090b14] to-[#0b0f1d] text-white">
      {/* Header */}
      <section
        data-nav-theme="dark"
        className="relative overflow-hidden border-b border-white/10 bg-gradient-to-br from-slate-950 via-[#0d1022] to-black"
      >
        <div className="absolute inset-0 opacity-60">
          <div className="pointer-events-none absolute -left-10 top-10 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="pointer-events-none absolute right-[-5%] top-20 h-72 w-72 rounded-full bg-purple-500/25 blur-3xl" />
        </div>

        <div className="relative container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-12 py-8 md:py-12">
          <Button
            asChild
            variant="ghost"
            className="mb-6 text-white hover:bg-white/10 border-white/20"
          >
            <Link href="/client-jobs">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to jobs
            </Link>
          </Button>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge className="bg-white/10 text-white border-white/20">
                {job.category || "General"}
              </Badge>
              {job.subcategory && (
                <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-zinc-300 border border-white/10">
                  {job.subcategory}
                </span>
              )}
              {job.postedAt && (
                <span className="flex items-center gap-1 text-sm text-zinc-400">
                  <Clock className="h-4 w-4" />
                  Posted {formatDate(job.postedAt)}
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">
              {job.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-300">
              {job.location && (
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-cyan-200" />
                  {job.location}
                </span>
              )}
              {job.yearsOfExperience !== null && job.yearsOfExperience !== undefined && (
                <span className="inline-flex items-center gap-2">
                  <User className="h-4 w-4 text-emerald-200" />
                  {job.yearsOfExperience}+ years experience
                </span>
              )}
              <span className="inline-flex items-center gap-2">
                <IndianRupee className="h-4 w-4 text-amber-200" />
                {formatCompensation(job.compensationMin, job.compensationMax)}
              </span>
              {job.ndaRequired && (
                <span className="inline-flex items-center gap-2">
                  <Shield className="h-4 w-4 text-purple-200" />
                  NDA required
                </span>
              )}
              {job.requireCvPortfolio && (
                <span className="inline-flex items-center gap-2">
                  <Palette className="h-4 w-4 text-pink-200" />
                  Portfolio requested
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="relative container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-12 py-12 md:py-16">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Job Description */}
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/5 via-white/3 to-white/5 p-6 md:p-8 shadow-[0_20px_80px_-40px_rgba(0,0,0,0.6)]">
              <h2 className="text-2xl font-semibold text-white mb-4 flex items-center gap-2">
                <FileText className="h-5 w-5 text-cyan-300" />
                Job Description
              </h2>
              <div className="prose prose-invert max-w-none">
                <p className="text-zinc-300 leading-relaxed whitespace-pre-wrap">{job.description}</p>
              </div>
            </div>

            {/* Preferred Skills */}
            {skills.length > 0 && (
              <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/5 via-white/3 to-white/5 p-6 md:p-8 shadow-[0_20px_80px_-40px_rgba(0,0,0,0.6)]">
                <h2 className="text-2xl font-semibold text-white mb-4 flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-amber-300" />
                  Required Skills
                </h2>
                <div className="flex flex-wrap gap-3">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-white/15 via-white/5 to-white/15 px-4 py-2 text-sm text-white border border-white/10"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-amber-200" />
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* About Company */}
            {job.aboutCompany && (
              <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/5 via-white/3 to-white/5 p-6 md:p-8 shadow-[0_20px_80px_-40px_rgba(0,0,0,0.6)]">
                <h2 className="text-2xl font-semibold text-white mb-4 flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-emerald-300" />
                  About Company
                </h2>
                <p className="text-zinc-300 leading-relaxed whitespace-pre-wrap">{job.aboutCompany}</p>
              </div>
            )}

            {/* Attachments */}
            {attachments.length > 0 && (
              <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/5 via-white/3 to-white/5 p-6 md:p-8 shadow-[0_20px_80px_-40px_rgba(0,0,0,0.6)]">
                <h2 className="text-2xl font-semibold text-white mb-4 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-blue-300" />
                  Attachments
                </h2>
                <div className="flex flex-col gap-3">
                  {attachments.map((file: any, idx: number) => (
                    <a
                      key={idx}
                      href={file.url || "#"}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-sm text-cyan-300 hover:text-cyan-200 hover:underline transition-colors"
                    >
                      <FileText className="h-4 w-4" />
                      {file.name || file.url || `Attachment ${idx + 1}`}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:sticky lg:top-8 h-max">
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/5 via-white/3 to-white/5 p-6 shadow-[0_20px_80px_-40px_rgba(0,0,0,0.6)]">
              <h3 className="text-xl font-semibold text-white mb-6">Job Summary</h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3 p-3 rounded-xl border border-white/10 bg-white/5">
                  <IndianRupee className="h-5 w-5 text-amber-200 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="text-xs text-zinc-400 mb-1">Compensation</div>
                    <div className="text-white font-medium">
                      {formatCompensation(job.compensationMin, job.compensationMax)}
                    </div>
                  </div>
                </div>

                {job.location && (
                  <div className="flex items-start gap-3 p-3 rounded-xl border border-white/10 bg-white/5">
                    <MapPin className="h-5 w-5 text-cyan-200 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-xs text-zinc-400 mb-1">Location</div>
                      <div className="text-white font-medium">{job.location}</div>
                    </div>
                  </div>
                )}

                {job.yearsOfExperience !== null && job.yearsOfExperience !== undefined && (
                  <div className="flex items-start gap-3 p-3 rounded-xl border border-white/10 bg-white/5">
                    <User className="h-5 w-5 text-emerald-200 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-xs text-zinc-400 mb-1">Experience Required</div>
                      <div className="text-white font-medium">{job.yearsOfExperience}+ years</div>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3 p-3 rounded-xl border border-white/10 bg-white/5">
                  <Sparkles className="h-5 w-5 text-purple-200 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="text-xs text-zinc-400 mb-1">Category</div>
                    <div className="text-white font-medium">
                      {job.category}
                      {job.subcategory && ` / ${job.subcategory}`}
                    </div>
                  </div>
                </div>

                {job.ndaRequired && (
                  <div className="flex items-start gap-3 p-3 rounded-xl border border-white/10 bg-white/5">
                    <Shield className="h-5 w-5 text-purple-200 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-xs text-zinc-400 mb-1">Confidentiality</div>
                      <div className="text-white font-medium">NDA Required</div>
                    </div>
                  </div>
                )}

                {job.requireCvPortfolio && (
                  <div className="flex items-start gap-3 p-3 rounded-xl border border-white/10 bg-white/5">
                    <Palette className="h-5 w-5 text-pink-200 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-xs text-zinc-400 mb-1">Requirements</div>
                      <div className="text-white font-medium">Portfolio/CV Required</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Apply Button Section */}
        <div className="mt-12 rounded-3xl border border-white/10 bg-gradient-to-br from-white/5 via-white/3 to-white/5 p-8 shadow-[0_20px_80px_-40px_rgba(0,0,0,0.6)]">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center sm:text-left">
              <h3 className="text-2xl font-semibold text-white">Ready to apply?</h3>
              <p className="text-zinc-300 max-w-2xl">
                Join as a vetted expert and apply for this role. Our team will review your profile and match you with the client.
              </p>
            </div>
            <Button
              asChild
              size="lg"
              className="bg-white text-black hover:bg-zinc-200 shadow-lg shadow-white/20 text-lg px-8 py-6"
            >
              <Link href={applyHref}>
                Apply for this job
                <ArrowUpRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

