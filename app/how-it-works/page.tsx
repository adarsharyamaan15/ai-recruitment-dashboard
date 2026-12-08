"use client";

import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  FileCheck,
  MessageSquare,
  Search,
  Shield,
  Star,
  User,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import DemoModal from "@/components/demos/DemoModal";

const benefitCards = [
  {
    icon: Clock,
    title: "Fast Matching",
    desc: "Get AI-ranked shortlists of experts or projects.",
    accent: "text-cyan-400",
    glow: "bg-cyan-500/15 border-cyan-500/30",
  },
  {
    icon: Shield,
    title: "Vetted Quality",
    desc: "Every expert clears a rigorous, multi-stage review.",
    accent: "text-emerald-400",
    glow: "bg-emerald-500/15 border-emerald-500/30",
  },
  {
    icon: Star,
    title: "Guaranteed Outcomes",
    desc: "Outcome-driven engagement with transparent milestones.",
    accent: "text-violet-400",
    glow: "bg-violet-500/15 border-violet-500/30",
  },
];

const stats = [
  { value: "2-stage", label: "Hybrid AI matching" },
  { value: "4-step", label: "Expert vetting" },
  { value: "3", label: "Role-based dashboards" },
  { value: "MIT", label: "Open-source license" },
];

const clientSteps = [
  {
    icon: Search,
    title: "Share Your Requirement",
    desc: "Tell us what you need: domain, duration, expertise, and budget.",
  },
  {
    icon: Users,
    title: "AI + Human Matching",
    desc: "Our system and team shortlist the best experts for your project.",
  },
  {
    icon: FileCheck,
    title: "Receive Curated Profiles",
    desc: "Get pre-vetted experts ranked against your brief, with match reasons.",
  },
  {
    icon: MessageSquare,
    title: "Interview & Finalise",
    desc: "Meet your matches, select the best fit, and confirm engagement.",
  },
  {
    icon: CheckCircle2,
    title: "Start Project",
    desc: "Your expert starts work: fast, secure, and outcome-driven.",
  },
];

const talentSteps = [
  {
    icon: User,
    title: "Apply & Get Vetted",
    desc: "Submit your profile and go through our multi-stage vetting process.",
  },
  {
    icon: Award,
    title: "Get Matched to Projects",
    desc: "Our platform matches you to high-fit, high-impact projects.",
  },
  {
    icon: MessageSquare,
    title: "Client Interaction",
    desc: "Engage with clients, discuss project scope, and align expectations.",
  },
  {
    icon: Briefcase,
    title: "Deliver & Earn",
    desc: "Work on exciting projects, deliver results, and get paid on time.",
  },
];

export default function HowItWorksPage() {
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [showClientDemo, setShowClientDemo] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });

  function handleOpenDemo() {
    setShowDemoModal(true);
  }
  function handleCloseModal() {
    setShowDemoModal(false);
    setShowClientDemo(true);
  }
  function handleFormChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }
  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Send form data to backend (client type)
    try {
      await fetch("/api/demo-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, type: "client" }),
      });
    } catch {}
    setShowDemoModal(false);
    setShowClientDemo(true);
  }

  const [showExpertDemoModal, setShowExpertDemoModal] = useState(false);
  const [showExpertDemo, setShowExpertDemo] = useState(false);
  const [expertForm, setExpertForm] = useState({ name: "", email: "", phone: "" });

  function handleOpenExpertDemo() {
    setShowExpertDemoModal(true);
  }
  function handleCloseExpertModal() {
    setShowExpertDemoModal(false);
    setShowExpertDemo(true);
  }
  function handleExpertFormChange(e: React.ChangeEvent<HTMLInputElement>) {
    setExpertForm({ ...expertForm, [e.target.name]: e.target.value });
  }
  async function handleExpertFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Send form data to backend (expert type)
    try {
      await fetch("/api/demo-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...expertForm, type: "expert" }),
      });
    } catch {}
    setShowExpertDemoModal(false);
    setShowExpertDemo(true);
  }

  return (
    <main className="min-h-screen bg-[#05070f] text-white">
      {/* Hero – squiggly line background */}
      <section className="min-h-[85vh] sm:min-h-screen bg-black relative overflow-hidden flex items-start">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="absolute inset-0 pointer-events-none"
        >
          <svg
            className="absolute left-1/2 top-[70%] h-[120%] w-[200%] -translate-x-1/2 -translate-y-1/2 sm:top-1/2 sm:h-full sm:w-full"
            viewBox="0 0 1280 600"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <motion.g
              animate={{ x: [0, 12, 0], y: [0, -6, 0] }}
              transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            >
              <motion.path
                d="M0,320 Q220,220 440,320 T880,320 T1280,320"
                stroke="url(#squigglyGradient)"
                strokeWidth="14"
                strokeLinecap="round"
                opacity="0.2"
                strokeDasharray="2000"
                initial={{ strokeDashoffset: 2000 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 2.1, ease: "easeInOut" }}
                filter="url(#softGlow)"
              />
              <motion.path
                d="M0,340 Q220,240 440,340 T880,340 T1280,340"
                stroke="url(#squigglyGradient)"
                strokeWidth="10"
                strokeLinecap="round"
                opacity="0.35"
                strokeDasharray="2000"
                initial={{ strokeDashoffset: 2000 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 2.15, ease: "easeInOut", delay: 0.05 }}
                filter="url(#softGlow)"
              />
              <motion.path
                d="M0,360 Q220,260 440,360 T880,360 T1280,360"
                stroke="url(#squigglyGradient)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray="2000"
                initial={{ strokeDashoffset: 2000 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 2.2, ease: "easeInOut", delay: 0.1 }}
                className="squiggly-line"
              />
            </motion.g>
            <defs>
              <linearGradient id="squigglyGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.9" />
                <stop offset="50%" stopColor="#EC4899" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.9" />
              </linearGradient>
              <filter id="softGlow" x="-20%" y="-50%" width="140%" height="200%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feColorMatrix
                  type="matrix"
                  values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"
                />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
          </svg>
        </motion.div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 lg:pt-14 pb-10 sm:pb-12 relative z-10">
          <div className="max-w-4xl mx-auto flex flex-col items-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center"
            >
              <span className="inline-block text-[0.65rem] sm:text-xs font-semibold tracking-[0.22em] text-neutral-400 uppercase mb-4 sm:mb-6">
                How It Works
              </span>
              <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-6xl xl:text-7xl font-serif font-light leading-[1.12] sm:leading-[1.08] tracking-tight mb-4 sm:mb-6">
                <span className="block">A guided, transparent</span>
                <span className="hidden sm:block">path to elite outcomes</span>
                <span className="block sm:hidden">path to elite outcomes</span>
              </h1>
              <p className="text-base sm:text-lg md:text-xl text-neutral-400 max-w-2xl mx-auto mb-6 sm:mb-10">
                From first brief to final delivery, every step is designed to be clear,
                fast, and aligned with outcomes for both clients and experts.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center w-full sm:w-auto">
                <Button
                  size="lg"
                  className="gap-2 bg-[#facc15] hover:bg-[#eab308] text-black border-0 w-full sm:w-auto"
                  asChild
                >
                  <Link href="#client-journey">
                    For Clients
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="gap-2 border-white/20 text-white hover:bg-white/10 hover:border-white/30 w-full sm:w-auto"
                  asChild
                >
                  <Link href="#expert-journey">
                    For Experts
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="relative py-12 sm:py-16 md:py-20">
        <div className="absolute inset-0 bg-gradient-to-b from-[#05070f] via-[#0a0f18] to-[#05070f]" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-5xl mx-auto text-center mb-8 sm:mb-12">
            <span className="inline-block text-[0.65rem] sm:text-xs font-semibold tracking-[0.26em] text-neutral-400 uppercase mb-3 sm:mb-4">
              [ The Advantage ]
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-light text-white leading-tight">
              Designed for speed, trust, and <span className="text-cyan-400">clarity</span>.
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {benefitCards.map((card, i) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6"
              >
                <div className="flex items-center gap-4 mb-4">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center border ${card.glow}`}
                  >
                    <card.icon className={`w-5 h-5 ${card.accent}`} />
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-white">{card.title}</h3>
                </div>
                <p className="text-neutral-400 text-sm leading-relaxed">{card.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-8 sm:py-10 md:py-12 border-y border-white/5">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap justify-center gap-6 sm:gap-8 text-center">
            {stats.map((stat) => (
              <div key={stat.label}>
                <div className="text-xl sm:text-3xl md:text-4xl font-semibold text-white mb-1">
                  {stat.value}
                </div>
                <div className="text-[0.65rem] sm:text-sm text-neutral-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Client Journey */}
      <section id="client-journey" className="relative py-14 sm:py-20 md:py-28 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#05070f] via-[#070b12] to-[#05070f]" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-[1.05fr_1fr] gap-10 sm:gap-12 lg:gap-16 items-start">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <span className="inline-block text-[0.65rem] sm:text-xs font-semibold tracking-[0.26em] text-neutral-400 uppercase mb-4 sm:mb-6">
                [ For Clients ]
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-light text-white leading-[1.16] sm:leading-[1.12] tracking-tight">
                A guided <span className="text-cyan-400">matching</span> experience,
                built around outcomes.
              </h2>
              <p className="text-neutral-400 text-base sm:text-lg mt-4 sm:mt-6 max-w-xl">
                Tell us what you need. We handle the rest with transparent steps and
                curated shortlists, so you can move fast with confidence.
              </p>

              <Card className="mt-6 sm:mt-8 border border-white/10 bg-white/[0.03]">
                <CardContent className="p-4 sm:p-5 md:p-6">
                  <div className="w-full aspect-video rounded-xl overflow-hidden bg-white/[0.06] relative">
                    <div
                      aria-hidden
                      className="absolute inset-0 flex items-end bg-[radial-gradient(circle_at_25%_25%,rgba(79,70,229,0.6),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(14,165,233,0.45),transparent_55%)] p-5"
                    >
                      <span className="text-lg sm:text-2xl font-semibold text-white/90">How clients hire experts</span>
                    </div>
                    <button
                      className="absolute inset-0 flex h-full w-full items-center justify-center bg-black/30 transition hover:bg-black/45 group"
                      onClick={handleOpenDemo}
                      aria-label="Watch client demo"
                    >
                      <svg
                        className="h-16 w-16 text-white transition-transform group-hover:scale-110"
                        fill="none"
                        viewBox="0 0 64 64"
                      >
                        <circle cx="32" cy="32" r="32" fill="currentColor" fillOpacity="0.5" />
                        <polygon points="26,20 48,32 26,44" fill="white" />
                      </svg>
                    </button>
                  </div>
                  <div className="text-neutral-400 text-xs sm:text-sm mt-3">
                    Watch a quick demo of the client journey.
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <div className="mt-4 sm:mt-6 space-y-3 sm:space-y-4">
              {clientSteps.map((step, i) => (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 md:p-6"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                      <step.icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-semibold text-white mb-1">
                        {step.title}
                      </h3>
                      <p className="text-neutral-400 text-xs sm:text-sm leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        <Dialog
          open={showDemoModal}
          onOpenChange={(open) => {
            if (!open) handleCloseModal();
          }}
        >
          <DialogContent className="max-w-md bg-[#0b0f18] text-white border border-white/10">
            <DialogHeader>
              <DialogTitle>Before you watch the demo...</DialogTitle>
              <DialogDescription className="text-neutral-400">
                Please share your details. This helps us understand our audience. (You can
                skip this step.)
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleFormSubmit} className="space-y-4">
              <Input
                name="name"
                placeholder="Your Name"
                value={form.name}
                onChange={handleFormChange}
                autoComplete="name"
                className="bg-white/5 border-white/10 text-white placeholder:text-white/40"
              />
              <Input
                name="email"
                type="email"
                placeholder="Your Email"
                value={form.email}
                onChange={handleFormChange}
                autoComplete="email"
                className="bg-white/5 border-white/10 text-white placeholder:text-white/40"
              />
              <Input
                name="phone"
                type="tel"
                placeholder="Your Phone Number"
                value={form.phone}
                onChange={handleFormChange}
                autoComplete="tel"
                className="bg-white/5 border-white/10 text-white placeholder:text-white/40"
              />
              <DialogFooter className="flex flex-row gap-2 justify-end">
                <Button type="button" variant="ghost" onClick={handleCloseModal}>
                  Skip
                </Button>
                <Button type="submit" className="bg-[#facc15] hover:bg-[#eab308] text-black">
                  Submit & Watch Demo
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </section>

      {/* Expert Journey */}
      <section id="expert-journey" className="relative py-14 sm:py-20 md:py-28 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#05070f] via-[#0a0f18] to-[#05070f]" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-[1fr_1.05fr] gap-10 sm:gap-12 lg:gap-16 items-start">
            <div className="mt-4 sm:mt-6 space-y-3 sm:space-y-4 order-2 lg:order-1">
              {talentSteps.map((step, i) => (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 md:p-6"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                      <step.icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-semibold text-white mb-1">
                        {step.title}
                      </h3>
                      <p className="text-neutral-400 text-xs sm:text-sm leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="order-1 lg:order-2"
            >
              <span className="inline-block text-[0.65rem] sm:text-xs font-semibold tracking-[0.26em] text-neutral-400 uppercase mb-4 sm:mb-6">
                [ For Experts ]
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-light text-white leading-[1.16] sm:leading-[1.12] tracking-tight">
                Showcase your <span className="text-emerald-400">impact</span>, access
                premium projects.
              </h2>
              <p className="text-neutral-400 text-base sm:text-lg mt-4 sm:mt-6 max-w-xl">
                Your profile is vetted once, then matched to opportunities where your
                experience makes the difference.
              </p>

              <Card className="mt-6 sm:mt-8 border border-white/10 bg-white/[0.03]">
                <CardContent className="p-4 sm:p-5 md:p-6">
                  <div className="w-full aspect-video rounded-xl overflow-hidden bg-white/[0.06] relative">
                    <div
                      aria-hidden
                      className="absolute inset-0 flex items-end bg-[radial-gradient(circle_at_25%_25%,rgba(16,185,129,0.5),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(79,70,229,0.5),transparent_55%)] p-5"
                    >
                      <span className="text-lg sm:text-2xl font-semibold text-white/90">Expert dashboard walkthrough</span>
                    </div>
                    <button
                      className="absolute inset-0 flex h-full w-full items-center justify-center bg-black/30 transition hover:bg-black/45 group"
                      onClick={handleOpenExpertDemo}
                      aria-label="Watch expert demo"
                    >
                      <svg
                        className="h-16 w-16 text-white transition-transform group-hover:scale-110"
                        fill="none"
                        viewBox="0 0 64 64"
                      >
                        <circle cx="32" cy="32" r="32" fill="currentColor" fillOpacity="0.5" />
                        <polygon points="26,20 48,32 26,44" fill="white" />
                      </svg>
                    </button>
                  </div>
                  <div className="text-neutral-400 text-xs sm:text-sm mt-3">
                    Watch a quick demo of the expert journey.
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>

        <Dialog
          open={showExpertDemoModal}
          onOpenChange={(open) => {
            if (!open) handleCloseExpertModal();
          }}
        >
          <DialogContent className="max-w-md bg-[#0b0f18] text-white border border-white/10">
            <DialogHeader>
              <DialogTitle>Before you watch the demo...</DialogTitle>
              <DialogDescription className="text-neutral-400">
                Please share your details. This helps us understand our audience. (You can
                skip this step.)
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleExpertFormSubmit} className="space-y-4">
              <Input
                name="name"
                placeholder="Your Name"
                value={expertForm.name}
                onChange={handleExpertFormChange}
                autoComplete="name"
                className="bg-white/5 border-white/10 text-white placeholder:text-white/40"
              />
              <Input
                name="email"
                type="email"
                placeholder="Your Email"
                value={expertForm.email}
                onChange={handleExpertFormChange}
                autoComplete="email"
                className="bg-white/5 border-white/10 text-white placeholder:text-white/40"
              />
              <Input
                name="phone"
                type="tel"
                placeholder="Your Phone Number"
                value={expertForm.phone}
                onChange={handleExpertFormChange}
                autoComplete="tel"
                className="bg-white/5 border-white/10 text-white placeholder:text-white/40"
              />
              <DialogFooter className="flex flex-row gap-2 justify-end">
                <Button type="button" variant="ghost" onClick={handleCloseExpertModal}>
                  Skip
                </Button>
                <Button type="submit" className="bg-[#facc15] hover:bg-[#eab308] text-black">
                  Submit & Watch Demo
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </section>

      {/* CTA */}
      <section className="relative py-14 sm:py-20 border-t border-white/5">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-2xl sm:text-3xl font-light text-white mb-3 sm:mb-4">
              Ready to start your next engagement?
            </h2>
            <p className="text-neutral-400 text-sm sm:text-base mb-6 sm:mb-8 max-w-md mx-auto">
              Whether you need vetted experts or you are one, we are here.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
              <Button
                size="lg"
                className="gap-2 bg-[#facc15] hover:bg-[#eab308] text-black border-0 w-full sm:w-auto"
                asChild
              >
                <Link href="/signup/consumer">
                  For Clients
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="gap-2 border-white/20 text-white hover:bg-white/10 hover:border-white/30 w-full sm:w-auto"
                asChild
              >
                <Link href="/signup/provider">
                  For Experts
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      <DemoModal isOpen={showClientDemo} onClose={() => setShowClientDemo(false)} type="client" />
      <DemoModal isOpen={showExpertDemo} onClose={() => setShowExpertDemo(false)} type="expert" />
    </main>
  );
} 