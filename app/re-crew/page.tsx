import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Layers,
  Rocket,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import type { ReactNode } from "react";

type EngagementStep = {
  step: string;
  title: string;
  detail: string;
};

type UseCaseCard = {
  title: string;
  description: string;
  icon: ReactNode;
};

const engagementFlow: EngagementStep[] = [
  {
    step: "01",
    title: "Define the outcome",
    detail: "We co-author a crisp project charter: scope, success metrics, guardrails, and constraints.",
  },
  {
    step: "02",
    title: "Assemble the pod",
    detail: "We staff the right mix (lead, ICs, QA, and project owner), aligned to your stack and style.",
  },
  {
    step: "03",
    title: "Deliver in sprints",
    detail: "Transparent cadence with demos, blockers surfaced early, and stakeholder-ready updates.",
  },
  {
    step: "04",
    title: "Hand-off & scale",
    detail: "Documentation, runbooks, and optional ongoing support or transition to your team.",
  },
];

const useCases: UseCaseCard[] = [
  {
    title: "Product builds & feature releases",
    description: "Ship a new product line, critical feature, or AI-enabled experience without pausing your core roadmap.",
    icon: <Sparkles className="h-5 w-5" />,
  },
  {
    title: "Data, infra, and automation",
    description: "Stand up data foundations, observability, integrations, and cost/performance tuning that stick.",
    icon: <Workflow className="h-5 w-5" />,
  },
  {
    title: "RevOps, GTM, and enablement",
    description: "Playbooks, funnels, lifecycle, and sales enablement assets that drive pipeline and conversion.",
    icon: <ClipboardCheck className="h-5 w-5" />,
  },
];

export default function ReCrewPage() {
  return (
    <main className="bg-black text-slate-100">
      <section className="relative overflow-hidden bg-black">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(99,102,241,0.14),transparent_32%),radial-gradient(circle_at_80%_10%,rgba(236,72,153,0.12),transparent_30%),radial-gradient(circle_at_50%_80%,rgba(16,185,129,0.12),transparent_35%)]" />
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-10 py-20 sm:py-24 lg:py-28 relative">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/90 backdrop-blur">
                <Rocket className="h-4 w-4" />
                Talent acquisition: Project-Based Engagements
              </div>
              <div className="space-y-4">
                <h1 className="font-light text-2xl sm:text-3xl md:text-4xl lg:text-5xl text-white leading-[1.1] tracking-tight mb-2">
                  We build the solution while you build the business.
                </h1>
                <p className="text-lg text-slate-300 leading-relaxed">
                  Expert-led pods design, execute, and deliver projects end-to-end: clear scopes, reliable timelines, and measurable outcomes without growing headcount.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button asChild size="lg" className="bg-white text-black hover:bg-white/90 font-semibold px-6">
                  <Link href="/signup/consumer/quick">
                    Start a project intake
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="border-white/30 text-white hover:bg-white/10 px-6"
                >
                  <Link href="/how-it-works">See delivery model</Link>
                </Button>
              </div>
            </div>
            <div className="relative">
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/10 via-white/5 to-white/0 shadow-2xl backdrop-blur">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.16),transparent_35%),radial-gradient(circle_at_70%_70%,rgba(56,189,248,0.12),transparent_40%)]" />
                <div className="relative p-6 sm:p-8 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-[0.2em] text-slate-300">Talent acquisition</span>
                    <div className="flex items-center gap-2 text-slate-200">
                      <Clock3 className="h-4 w-4" />
                      <span className="text-sm">Timeline-led</span>
                    </div>
                  </div>
                  <div className="relative aspect-[16/11] overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-950 to-black">
                    <Image
                      src="/images/abstract_3d_network_nodes_silver_and_blue_glass.png"
                      alt="Project delivery visual"
                      fill
                      sizes="(min-width: 1024px) 480px, 100vw"
                      className="object-cover opacity-70"
                      priority
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-sm text-white">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs uppercase tracking-[0.18em] text-white/70">Outcome pods</span>
                        <span className="text-lg font-semibold">Scoped, sprinted, delivered</span>
                      </div>
                      <ShieldCheck className="h-6 w-6 text-emerald-300" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm text-slate-200">
                    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-3">
                      <div className="text-xs text-slate-400">Project start</div>
                      <div className="text-lg font-semibold text-white">Under 10 days</div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-3">
                      <div className="text-xs text-slate-400">Visibility</div>
                      <div className="text-lg font-semibold text-white">Weekly demos</div>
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
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Project cadence</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">Clear, accountable delivery</h2>
              <p className="text-slate-400 max-w-2xl">
                A structured engagement that keeps timelines predictable and outcomes measurable. You get clarity on who does what, when, and how progress is tracked.
              </p>
            </div>
            <Button asChild className="bg-white text-black hover:bg-white/90">
              <Link href="/signup/consumer/quick">
                Scope your project
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {engagementFlow.map((step) => (
              <div
                key={step.step}
                className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 via-white/5 to-transparent p-4 backdrop-blur-sm"
              >
                <div className="flex items-center justify-between text-slate-300 text-sm">
                  <span>{step.step}</span>
                  <div className="h-2 w-2 rounded-full bg-emerald-300" />
                </div>
                <h3 className="mt-3 text-lg font-semibold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-black py-16 sm:py-20 lg:py-24">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-10 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Where Talent acquisition fits</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">Projects we own end-to-end</h2>
            </div>
            <Button asChild variant="outline" className="border-white/20 text-white hover:bg-white/10">
              <Link href="/help-center">Ask about a different project</Link>
            </Button>
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            {useCases.map((item) => (
              <div
                key={item.title}
                className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/10 via-white/5 to-transparent p-6 backdrop-blur"
              >
                <div className="flex items-center gap-3 text-slate-200">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                    {item.icon}
                  </div>
                  <h3 className="text-xl font-semibold text-white">{item.title}</h3>
                </div>
                <p className="mt-3 text-slate-400 leading-relaxed">{item.description}</p>
                <div className="mt-4 flex items-center gap-2 text-emerald-300 text-sm">
                  <CheckCircle2 className="h-4 w-4" />
                  Clear scope + delivery KPIs.
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#0b0d14] py-16 sm:py-20 lg:py-24 border-t border-white/5">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-10">
          <div className="grid lg:grid-cols-2 gap-10 items-start">
            <div className="space-y-5">
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Confidence layer</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">Risk removed, momentum protected</h2>
              <p className="text-slate-400 leading-relaxed">
                Projects are managed for speed and quality. If priorities shift or you need to extend, we flex the pod without losing context.
              </p>
              <div className="space-y-3">
                <div className="flex items-start gap-3 text-slate-200">
                  <ShieldCheck className="h-5 w-5 text-emerald-300 mt-0.5" />
                  <span className="leading-relaxed">Milestone-based visibility with weekly demos and burn-down.</span>
                </div>
                <div className="flex items-start gap-3 text-slate-200">
                  <Layers className="h-5 w-5 text-emerald-300 mt-0.5" />
                  <span className="leading-relaxed">Documentation, runbooks, and QA baked into every sprint.</span>
                </div>
                <div className="flex items-start gap-3 text-slate-200">
                  <Sparkles className="h-5 w-5 text-emerald-300 mt-0.5" />
                  <span className="leading-relaxed">Optional handover to your team or ongoing maintenance.</span>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <Button asChild className="bg-white text-black hover:bg-white/90">
                  <Link href="/signup/consumer/quick">
                    Kick off a project
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="border-white/20 text-white hover:bg-white/10">
                  <Link href="/why-us">See why founders choose us</Link>
                </Button>
              </div>
            </div>
            <div className="relative">
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-950 to-black p-6 sm:p-8 shadow-xl">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(56,189,248,0.12),transparent_30%),radial-gradient(circle_at_80%_60%,rgba(236,72,153,0.12),transparent_28%)]" />
                <div className="relative space-y-4">
                  <div className="flex items-center justify-between text-sm text-slate-300">
                    <span>Project assurance</span>
                    <ShieldCheck className="h-5 w-5 text-emerald-300" />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Scope control</p>
                      <p className="mt-2 text-white text-lg font-semibold leading-tight">Change guardrails</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Continuity</p>
                      <p className="mt-2 text-white text-lg font-semibold leading-tight">Pod scaling up/down</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Quality</p>
                      <p className="mt-2 text-white text-lg font-semibold leading-tight">QA + security checks</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Hand-off</p>
                      <p className="mt-2 text-white text-lg font-semibold leading-tight">Docs & training</p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-50">
                    <div className="flex items-center gap-2">
                      <ArrowRight className="h-4 w-4" />
                      <span>Need to extend?</span>
                    </div>
                    <p className="mt-1 text-emerald-100">We flex the pod to keep momentum without losing context.</p>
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
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Ready to ship</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">Start with Talent acquisition</h2>
              <p className="mt-2 text-slate-400">Tell us the outcome and constraints. We’ll scope fast, staff the pod, and kick off delivery.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild className="bg-white text-black hover:bg-white/90">
                <Link href="/signup/consumer/quick">
                  Kick off
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="border-white/20 text-white hover:bg-white/10">
                <Link href="/why-us">Why teams trust us</Link>
              </Button>
            </div>
          </div>
          <div className="rounded-3xl border border-white/10 bg-gradient-to-r from-white/5 via-white/10 to-white/5 px-6 sm:px-8 py-6 sm:py-8 backdrop-blur">
            <div className="grid sm:grid-cols-3 gap-6 text-sm text-slate-200">
              <div>
                <div className="text-xs uppercase tracking-[0.25em] text-slate-400">Project kickoff</div>
                <div className="text-xl font-semibold text-white mt-1">Under 10 days</div>
              </div>
              <div className="border-l border-white/10 pl-6">
                <div className="text-xs uppercase tracking-[0.25em] text-slate-400">Visibility</div>
                <div className="text-xl font-semibold text-white mt-1">Weekly demos</div>
              </div>
              <div className="border-l border-white/10 pl-6">
                <div className="text-xs uppercase tracking-[0.25em] text-slate-400">Support</div>
                <div className="text-xl font-semibold text-white mt-1">Optional run-state</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

