import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock3,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

type BlueprintStep = {
  phase: string;
  title: string;
  detail: string;
};

const blueprint: BlueprintStep[] = [
  {
    phase: "Day 0-7",
    title: "Role precision & matching",
    detail: "We clarify outcomes, must-have skills, and working style. You meet pre-vetted experts with matching playbooks.",
  },
  {
    phase: "Day 8-30",
    title: "Embed & accelerate",
    detail: "Expert integrates into standups, delivery rhythm, and metrics. Quick wins surface in the first two weeks.",
  },
  {
    phase: "Day 31-90",
    title: "Compound impact",
    detail: "Expanded scope, documented systems, and measurable deltas across velocity, quality, or revenue KPIs.",
  },
];

export default function CrewConnectPage() {
  return (
    <main className="bg-black text-slate-100">
      <section className="relative overflow-hidden bg-black">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_15%,rgba(99,102,241,0.16),transparent_32%),radial-gradient(circle_at_80%_10%,rgba(236,72,153,0.12),transparent_30%),radial-gradient(circle_at_50%_80%,rgba(16,185,129,0.12),transparent_35%)]" />
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-10 py-20 sm:py-24 lg:py-28 relative">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/90 backdrop-blur">
                <BadgeCheck className="h-4 w-4" />
                Fractional deployment: Full-Time Expert Hiring
              </div>
              <div className="space-y-4">
                <h1 className="font-light text-2xl sm:text-3xl md:text-4xl lg:text-5xl text-white leading-[1.1] tracking-tight mb-2">
                  Hire impact, not headcount. Your expert, fully embedded.
                </h1>
                <p className="text-lg text-slate-300 leading-relaxed">
                  Bring in a top-tier operator who ships with your team from day one. No hiring stalls, no agency drag. Just embedded expertise aligned to the metrics that matter.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button asChild size="lg" className="bg-white text-black hover:bg-white/90 font-semibold px-6">
                  <Link href="/signup/consumer/quick">
                    Start a role intake
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="border-white/30 text-white hover:bg-white/10 px-6"
                >
                  <Link href="/how-it-works">View the process</Link>
                </Button>
              </div>
            </div>
            <div className="relative">
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/10 via-white/5 to-white/0 shadow-2xl backdrop-blur">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.16),transparent_35%),radial-gradient(circle_at_80%_60%,rgba(56,189,248,0.12),transparent_40%)]" />
                <div className="relative p-6 sm:p-8 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-[0.2em] text-slate-300">Fractional deployment</span>
                    <div className="flex items-center gap-2 text-slate-200">
                      <Clock3 className="h-4 w-4" />
                      <span className="text-sm">Deploy in days</span>
                    </div>
                  </div>
                  <div className="relative aspect-[16/11] overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-950 to-black">
                    <Image
                      src="/images/abstract_3d_glass_cube_with_subtle_golden_glow.png"
                      alt="Embedded expert visual"
                      fill
                      sizes="(min-width: 1024px) 480px, 100vw"
                      className="object-cover opacity-70"
                      priority
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-sm text-white">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs uppercase tracking-[0.18em] text-white/70">Embedded delivery</span>
                        <span className="text-lg font-semibold">Owns roadmap & rituals</span>
                      </div>
                      <ShieldCheck className="h-6 w-6 text-emerald-300" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm text-slate-200">
                    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-3">
                      <div className="text-xs text-slate-400">Engagement</div>
                      <div className="text-lg font-semibold text-white">Full-time embedded</div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-3">
                      <div className="text-xs text-slate-400">Onboarding</div>
                      <div className="text-lg font-semibold text-white">Under 7 days</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#0b0d14] py-16 sm:py-20 lg:py-24 border-t border-white/5">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col lg:flex-row items-start justify-between gap-6 lg:gap-10 mb-10">
            <div className="space-y-3">
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Embedded blueprint</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">Day-one to day-ninety plan</h2>
              <p className="text-slate-400 max-w-2xl">
                Every placement is tied to specific outcomes and measured along a 30/60/90 plan. You see progress, learnings, and compounding impact, not vague promises.
              </p>
            </div>
            <Button asChild className="bg-white text-black hover:bg-white/90">
              <Link href="/signup/consumer/quick">
                Share your role
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {blueprint.map((step) => (
              <div
                key={step.phase}
                className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 via-white/5 to-transparent p-4 backdrop-blur-sm"
              >
                <div className="flex items-center justify-between text-slate-300 text-sm">
                  <span>{step.phase}</span>
                  <div className="h-2 w-2 rounded-full bg-emerald-300" />
                </div>
                <h3 className="mt-3 text-lg font-semibold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#0b0d14] py-16 sm:py-20 lg:py-24 border-t border-white/5">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-10">
          <div className="grid lg:grid-cols-2 gap-10 items-start">
            <div className="space-y-5">
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Assurance & fit</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">Built to de-risk your hire</h2>
              <p className="text-slate-400 leading-relaxed">
                We remove hiring friction: aligned outcomes, seamless replacement if the fit isn’t perfect, and continuous success checkpoints.
              </p>
              <div className="space-y-3">
                <div className="flex items-start gap-3 text-slate-200">
                  <ShieldCheck className="h-5 w-5 text-emerald-300 mt-0.5" />
                  <span className="leading-relaxed">Outcome-aligned agreements, not open-ended retainers.</span>
                </div>
                <div className="flex items-start gap-3 text-slate-200">
                  <Users className="h-5 w-5 text-emerald-300 mt-0.5" />
                  <span className="leading-relaxed">Culture and working-style matching baked into the intake.</span>
                </div>
                <div className="flex items-start gap-3 text-slate-200">
                  <Clock3 className="h-5 w-5 text-emerald-300 mt-0.5" />
                  <span className="leading-relaxed">Fast swap guarantee if the first fit isn’t perfect.</span>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <Button asChild className="bg-white text-black hover:bg-white/90">
                  <Link href="/signup/consumer/quick">
                    Start your match
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="border-white/20 text-white hover:bg-white/10">
                  <Link href="/help-center">Talk to us</Link>
                </Button>
              </div>
            </div>
            <div className="relative">
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-950 to-black p-6 sm:p-8 shadow-xl">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(56,189,248,0.12),transparent_30%),radial-gradient(circle_at_80%_60%,rgba(236,72,153,0.12),transparent_28%)]" />
                <div className="relative space-y-4">
                  <div className="flex items-center justify-between text-sm text-slate-300">
                    <span>Confidence layer</span>
                    <ShieldCheck className="h-5 w-5 text-emerald-300" />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Pre-vetted</p>
                      <p className="mt-2 text-white text-lg font-semibold leading-tight">Signal-rich profiles</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Embedded</p>
                      <p className="mt-2 text-white text-lg font-semibold leading-tight">Your stack & rituals</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Swap-ready</p>
                      <p className="mt-2 text-white text-lg font-semibold leading-tight">Fast replacement option</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Measured</p>
                      <p className="mt-2 text-white text-lg font-semibold leading-tight">Shared scorecards & KPIs</p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-50">
                    <div className="flex items-center gap-2">
                      <ArrowRight className="h-4 w-4" />
                      <span>Transitioning from an agency?</span>
                    </div>
                    <p className="mt-1 text-emerald-100">We’ll handle knowledge transfer and protect delivery continuity.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-black py-16 sm:py-20 lg:py-24">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-10 flex flex-col gap-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Ready to embed</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">Start with Fractional deployment</h2>
              <p className="mt-2 text-slate-400">Share the role, outcomes, and working cadence. We pair you with a vetted expert ready to execute.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild className="bg-white text-black hover:bg-white/90">
                <Link href="/signup/consumer/quick">
                  Begin intake
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="border-white/20 text-white hover:bg-white/10">
                <Link href="/why-us">Why teams choose us</Link>
              </Button>
            </div>
          </div>
          <div className="rounded-3xl border border-white/10 bg-gradient-to-r from-white/5 via-white/10 to-white/5 px-6 sm:px-8 py-6 sm:py-8 backdrop-blur">
            <div className="grid sm:grid-cols-3 gap-6 text-sm text-slate-200">
              <div>
                <div className="text-xs uppercase tracking-[0.25em] text-slate-400">Placement speed</div>
                <div className="text-xl font-semibold text-white mt-1">AI-ranked shortlist</div>
              </div>
              <div className="border-l border-white/10 pl-6">
                <div className="text-xs uppercase tracking-[0.25em] text-slate-400">Engagement type</div>
                <div className="text-xl font-semibold text-white mt-1">Full-time embedded</div>
              </div>
              <div className="border-l border-white/10 pl-6">
                <div className="text-xs uppercase tracking-[0.25em] text-slate-400">Risk cover</div>
                <div className="text-xl font-semibold text-white mt-1">Swap guarantee</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

