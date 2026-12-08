import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import type { ReactNode } from "react";

type ScenarioCard = {
  title: string;
  description: string;
  icon: ReactNode;
};

const timeline = [
  { time: "0-10 min", label: "Rapid context", detail: "We frame the problem, constraints, and what success must look like." },
  { time: "10-30 min", label: "Expert diagnosis", detail: "A senior specialist pressure-tests assumptions and maps the smartest next move." },
  { time: "30-45 min", label: "Action blueprint", detail: "Clear steps, critical risks, and what to do in the next 48 hours." },
  { time: "45-60 min", label: "Follow-ups & assets", detail: "Decision notes, templates, and async follow-up to keep momentum." },
];

const deliverables: string[] = [
  "A concise recommendation you can act on the same day",
  "Red flags, must-do mitigations, and the cost of delay",
  "A 48-hour mini-plan with owners, checkpoints, and metrics",
  "Optional written recap you can forward to stakeholders",
];

const scenarios: ScenarioCard[] = [
  {
    title: "Product & GTM",
    description: "Feature prioritization, pricing moves, messaging sharpness, or channel tests that pay back fast.",
    icon: <Sparkles className="h-5 w-5" />,
  },
  {
    title: "Architecture & AI",
    description: "Make-or-break system calls, AI integration choices, cost/performance tuning, and security guardrails.",
    icon: <ShieldCheck className="h-5 w-5" />,
  },
  {
    title: "Finance & Ops",
    description: "Unit economics, runway-sensitive decisions, vendor renegotiations, and process fixes that unblock delivery.",
    icon: <Clock3 className="h-5 w-5" />,
  },
];

export default function ConsultNowPage() {
  return (
    <main className="bg-black text-slate-100">
      <section className="relative overflow-hidden bg-black">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(99,102,241,0.18),transparent_35%),radial-gradient(circle_at_80%_0%,rgba(236,72,153,0.14),transparent_32%),radial-gradient(circle_at_50%_80%,rgba(56,189,248,0.12),transparent_35%)]" />
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-10 py-20 sm:py-24 lg:py-28 relative">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/90 backdrop-blur">
                <Sparkles className="h-4 w-4" />
                Hourly Expert Advice: Direct advisory
              </div>
              <div className="space-y-4">
                <h1 className="font-light text-2xl sm:text-3xl md:text-4xl lg:text-5xl text-white leading-[1.1] tracking-tight mb-2">
                  Get the exact expertise you need, within the hour, not the quarter.
                </h1>
                <p className="text-lg text-slate-300 leading-relaxed">
                  Instant, no-commitment access to top-tier operators for your most urgent decisions. Clarity in 60 minutes, with a forwardable action plan that keeps you moving today.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button asChild size="lg" className="bg-white text-black hover:bg-white/90 font-semibold px-6">
                  <Link href="/signup/consumer/quick">
                    Book a direct advisory
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="border-white/30 text-white hover:bg-white/10 px-6"
                >
                  <Link href="/chat">
                    Ask a quick question
                    <MessageSquare className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>

            <div className="relative">
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/10 via-white/5 to-white/0 shadow-2xl backdrop-blur">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.18),transparent_35%),radial-gradient(circle_at_70%_70%,rgba(56,189,248,0.14),transparent_40%)]" />
                <div className="relative p-6 sm:p-8 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-[0.2em] text-slate-300">Direct advisory</span>
                    <div className="flex items-center gap-2 text-slate-200">
                      <Clock3 className="h-4 w-4" />
                      <span className="text-sm">Under 60 minutes</span>
                    </div>
                  </div>
                  <div className="relative aspect-[16/11] overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-950 to-black">
                    <Image
                      src="/images/abstract_3d_flowing_liquid_glass_shape_purple_tint.png"
                      alt="Futuristic expert session visual"
                      fill
                      sizes="(min-width: 1024px) 480px, 100vw"
                      className="object-cover opacity-70"
                      priority
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-sm text-white">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs uppercase tracking-[0.18em] text-white/70">Live expert room</span>
                        <span className="text-lg font-semibold">Real-time answers, recorded notes</span>
                      </div>
                      <Zap className="h-6 w-6 text-amber-300" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm text-slate-200">
                    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-3">
                      <div className="text-xs text-slate-400">Response time</div>
                      <div className="text-lg font-semibold text-white">Under 2 hours</div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-3">
                      <div className="text-xs text-slate-400">Follow-up</div>
                      <div className="text-lg font-semibold text-white">Async summary</div>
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
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Clarity in 60 minutes</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">How the consult flows</h2>
              <p className="text-slate-400 max-w-2xl">
                Designed for founders and operators who need a decisive path forward. One focused hour, zero fluff, and a forwardable recap that aligns stakeholders fast.
              </p>
            </div>
            <Button asChild className="bg-white text-black hover:bg-white/90">
              <Link href="/signup/consumer/quick">
                Schedule your slot
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {timeline.map((step) => (
              <div
                key={step.time}
                className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 via-white/5 to-transparent p-4 backdrop-blur-sm"
              >
                <div className="flex items-center justify-between text-slate-300 text-sm">
                  <span>{step.time}</span>
                  <div className="h-2 w-2 rounded-full bg-emerald-300" />
                </div>
                <h3 className="mt-3 text-lg font-semibold text-white">{step.label}</h3>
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
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Precision guidance</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">Where founders use Direct advisory</h2>
            </div>
            <Button asChild variant="outline" className="border-white/20 text-white hover:bg-white/10">
              <Link href="/signup/consumer/quick">Talk with an operator</Link>
            </Button>
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            {scenarios.map((item) => (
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
                  Ready with templates and quick examples.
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
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">What you leave with</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">Concrete outputs, not a chat</h2>
              <p className="text-slate-400 leading-relaxed">
                Each session is built for immediate execution. You will get a crisp, decision-ready summary, next steps, and the guardrails that keep you from costly reroutes.
              </p>
              <div className="space-y-3">
                {deliverables.map((item) => (
                  <div key={item} className="flex items-start gap-3 text-slate-200">
                    <CheckCircle2 className="h-5 w-5 text-emerald-300 mt-0.5" />
                    <span className="leading-relaxed">{item}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-sm text-slate-200">Recorded notes</span>
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-sm text-slate-200">Stakeholder-ready recap</span>
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-sm text-slate-200">Optional async follow-up</span>
              </div>
            </div>
            <div className="relative">
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-950 to-black p-6 sm:p-8 shadow-xl">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(56,189,248,0.12),transparent_30%),radial-gradient(circle_at_80%_60%,rgba(236,72,153,0.12),transparent_28%)]" />
                <div className="relative space-y-4">
                  <div className="flex items-center justify-between text-sm text-slate-300">
                    <span>Assurance Layer</span>
                    <ShieldCheck className="h-5 w-5 text-emerald-300" />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Vetted specialists</p>
                      <p className="mt-2 text-white text-lg font-semibold leading-tight">Domain-matched to your ask</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Time-boxed</p>
                      <p className="mt-2 text-white text-lg font-semibold leading-tight">No overrun, no padded hours</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Confidential</p>
                      <p className="mt-2 text-white text-lg font-semibold leading-tight">NDA-ready, safe to share details</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Momentum</p>
                      <p className="mt-2 text-white text-lg font-semibold leading-tight">Next 48-hour plan included</p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-50">
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4" />
                      <span>Need it faster?</span>
                    </div>
                    <p className="mt-1 text-emerald-100">We can spin up an expert within two hours for urgent situations.</p>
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
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Ready when you are</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-white">Start with Direct advisory</h2>
              <p className="mt-2 text-slate-400">Book a slot, share context, and get paired to the right expert. No contracts, just precision guidance when it matters.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild className="bg-white text-black hover:bg-white/90">
                <Link href="/signup/consumer/quick">
                  Book now
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="border-white/20 text-white hover:bg-white/10">
                <Link href="/how-it-works">See how it works</Link>
              </Button>
            </div>
          </div>
          <div className="rounded-3xl border border-white/10 bg-gradient-to-r from-white/5 via-white/10 to-white/5 px-6 sm:px-8 py-6 sm:py-8 backdrop-blur">
            <div className="grid sm:grid-cols-3 gap-6 text-sm text-slate-200">
              <div>
                <div className="text-xs uppercase tracking-[0.25em] text-slate-400">Typical response</div>
                <div className="text-xl font-semibold text-white mt-1">Under 2 hours</div>
              </div>
              <div className="border-l border-white/10 pl-6">
                <div className="text-xs uppercase tracking-[0.25em] text-slate-400">Session format</div>
                <div className="text-xl font-semibold text-white mt-1">Live + written recap</div>
              </div>
              <div className="border-l border-white/10 pl-6">
                <div className="text-xs uppercase tracking-[0.25em] text-slate-400">Effort from you</div>
                <div className="text-xl font-semibold text-white mt-1">10 minutes of prep</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

