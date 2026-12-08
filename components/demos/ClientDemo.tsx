"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Activity,
  Bot,
  Briefcase,
  CheckCircle2,
  Clock3,
  CreditCard,
  Gauge,
  Play,
  Pause,
  Search,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Sparkles,
  Users,
} from "lucide-react";

interface DemoStep {
  id: string;
  title: string;
  description: string;
  duration: number;
  component: ReactNode;
}

export default function ClientDemo() {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.5 | 2>(1);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const demoSteps: DemoStep[] = [
    {
      id: "client-command-center",
      title: "Client Command Center",
      description: "Track active projects, chats, and spend from one live dashboard view.",
      duration: 2800,
      component: (
        <div className="rounded-2xl border border-white/10 bg-[#0b0f18] p-4 sm:p-5 text-white">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Dashboard snapshot</p>
            <Badge className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              Live
            </Badge>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { label: "Active Projects", value: "4", icon: Briefcase, color: "text-cyan-300" },
              { label: "Open Chats", value: "11", icon: Activity, color: "text-violet-300" },
              { label: "AI Match Success", value: "93%", icon: Sparkles, color: "text-amber-300" },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className={`mb-2 flex items-center gap-2 text-xs ${item.color}`}>
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </div>
                <p className="text-xl font-semibold">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: "browse-ai-match",
      title: "Browse + AI Match",
      description:
        "Search experts instantly, then refine with AI-ranked matches based on skills, rates, and availability.",
      duration: 3400,
      component: (
        <div className="rounded-2xl border border-white/10 bg-[#0b0f18] p-4 sm:p-5 text-white">
          <div className="mb-4 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-zinc-300">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-zinc-500" />
              Search: Growth strategist for B2B SaaS
            </div>
          </div>
          <div className="mb-3 flex items-center gap-2 text-sm text-violet-300">
            <Bot className="h-4 w-4" />
            AI Matchmaking suggests top profiles
          </div>
          <div className="space-y-3">
            {[
              { name: "Aarav Menon", match: "97% match", meta: "Go-to-market, RevOps" },
              { name: "Sana Qureshi", match: "94% match", meta: "Product marketing, PLG" },
            ].map((profile) => (
              <div key={profile.name} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="mb-1 flex items-center justify-between">
                  <p className="font-medium">{profile.name}</p>
                  <Badge className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300">
                    {profile.match}
                  </Badge>
                </div>
                <p className="text-xs text-zinc-400">{profile.meta}</p>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: "project-execution",
      title: "Project + Security Workflow",
      description:
        "Follow delivery milestones, handle approvals, and complete secure payment checkpoints in-flow.",
      duration: 3600,
      component: (
        <div className="rounded-2xl border border-white/10 bg-[#0b0f18] p-4 sm:p-5 text-white">
          <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            Security deposit required to start project execution.
          </div>
          <div className="space-y-3">
            {[
              { title: "Discovery complete", status: "Done", tone: "text-emerald-300" },
              { title: "Sprint 2 delivery", status: "In review", tone: "text-cyan-300" },
              { title: "Final handover", status: "Pending", tone: "text-zinc-400" },
            ].map((item) => (
              <div key={item.title} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  <span className="text-sm">{item.title}</span>
                </div>
                <span className={`text-xs ${item.tone}`}>{item.status}</span>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: "realtime-updates",
      title: "Real-time Activity + Collaboration",
      description: "Get project updates, chat with experts, and review delivery files without leaving the dashboard.",
      duration: 3000,
      component: (
        <div className="rounded-2xl border border-white/10 bg-[#0b0f18] p-4 sm:p-5 text-white">
          <div className="mb-3 flex items-center gap-2 text-sm text-cyan-300">
            <Users className="h-4 w-4" />
            Collaboration feed
          </div>
          <div className="space-y-3">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm">
              Expert shared sprint demo recording and QA notes.
              <p className="mt-1 text-xs text-zinc-400">2 minutes ago</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm">
              Contract amendment signed. Timeline auto-updated.
              <p className="mt-1 text-xs text-zinc-400">1 hour ago</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm">
              Payment milestone 2 released successfully.
              <p className="mt-1 text-xs text-zinc-400">Yesterday</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "secure-closeout",
      title: "Secure Payments + Closeout",
      description: "Review paid milestones, pending invoices, and compliance steps before project completion.",
      duration: 2600,
      component: (
        <div className="rounded-2xl border border-white/10 bg-[#0b0f18] p-4 sm:p-5 text-white">
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <p className="text-xs text-zinc-400">Released</p>
              <p className="text-lg font-semibold text-emerald-300">Rs 4.20L</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <p className="text-xs text-zinc-400">Pending</p>
              <p className="text-lg font-semibold text-amber-300">Rs 1.10L</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3 text-sm text-cyan-200">
            <ShieldCheck className="h-4 w-4" />
            Escrow-secured and audit-ready payment flow
          </div>
        </div>
      ),
    },
  ];

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(() => {
      if (currentStep < demoSteps.length - 1) {
        setCurrentStep((prev) => prev + 1);
        return;
      }
      setIsPlaying(false);
      setCurrentStep(0);
    }, demoSteps[currentStep].duration / playbackRate);

    return () => clearTimeout(timer);
  }, [currentStep, isPlaying, playbackRate, demoSteps]);

  const handleGoToStep = (index: number) => {
    setCurrentStep(index);
    setIsPlaying(false);
  };

  const handleTouchEnd = (endX: number) => {
    if (touchStartX === null) return;
    const delta = endX - touchStartX;
    if (Math.abs(delta) < 45) return;
    if (delta < 0 && currentStep < demoSteps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    }
    if (delta > 0 && currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
    setTouchStartX(null);
    setIsPlaying(false);
  };

  const handleNext = () => {
    if (currentStep < demoSteps.length - 1) setCurrentStep((prev) => prev + 1);
  };

  const handlePrevious = () => {
    if (currentStep > 0) setCurrentStep((prev) => prev - 1);
  };

  const handleRestart = () => {
    setCurrentStep(0);
    setIsPlaying(false);
  };

  return (
    <div className="flex w-full flex-col bg-[#070a12] text-white">
      <div className="flex-none border-b border-white/10 bg-[#0c101a] p-3 sm:p-4">
        <div className="mb-3 flex flex-col justify-between gap-3 sm:mb-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold sm:text-xl">Client Dashboard Walkthrough</h2>
            <p className="truncate text-xs text-zinc-400 sm:text-sm">
              Updated experience across matching, delivery, and payments
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 pr-8 sm:gap-2 sm:pr-12">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrevious}
              disabled={currentStep === 0}
              className="h-8 w-8 border-white/20 bg-transparent p-0 text-white hover:bg-white/10 sm:h-9 sm:w-auto sm:px-3"
            >
              <SkipBack className="h-3 w-3 sm:h-4 sm:w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPlaying((prev) => !prev)}
              className="h-8 w-8 border-white/20 bg-transparent p-0 text-white hover:bg-white/10 sm:h-9 sm:w-auto sm:px-3"
            >
              {isPlaying ? <Pause className="h-3 w-3 sm:h-4 sm:w-4" /> : <Play className="h-3 w-3 sm:h-4 sm:w-4" />}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleNext}
              disabled={currentStep === demoSteps.length - 1}
              className="h-8 w-8 border-white/20 bg-transparent p-0 text-white hover:bg-white/10 sm:h-9 sm:w-auto sm:px-3"
            >
              <SkipForward className="h-3 w-3 sm:h-4 sm:w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRestart}
              className="h-8 border-white/20 bg-transparent px-2 text-xs text-white hover:bg-white/10 sm:h-9 sm:px-3 sm:text-sm"
            >
              Restart
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPlaybackRate((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1))}
              className="h-8 border-white/20 bg-transparent px-2 text-xs text-white hover:bg-white/10 sm:h-9 sm:px-3 sm:text-sm"
            >
              <Gauge className="mr-1 h-3.5 w-3.5" />
              {playbackRate}x
            </Button>
          </div>
        </div>

        <div className="h-1.5 w-full rounded-full bg-white/10 sm:h-2">
          <motion.div
            className="h-1.5 rounded-full bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 sm:h-2"
            initial={{ width: 0 }}
            animate={{ width: `${((currentStep + 1) / demoSteps.length) * 100}%` }}
            transition={{ duration: 0.25 }}
          />
        </div>
        <div className="mt-2 flex flex-col gap-1 text-xs text-zinc-400 sm:flex-row sm:justify-between">
          <span>
            Step {currentStep + 1} of {demoSteps.length}
          </span>
          <span className="truncate">{demoSteps[currentStep].title}</span>
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {demoSteps.map((step, idx) => (
            <button
              key={step.id}
              type="button"
              onClick={() => handleGoToStep(idx)}
              className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] transition ${
                idx === currentStep
                  ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-200"
                  : "border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10"
              }`}
            >
              {idx + 1}. {step.title}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col bg-[#070a12] p-3 sm:p-6">
        <div className="mb-3 flex-shrink-0 sm:mb-4">
          <h3 className="mb-1 text-base font-semibold sm:mb-2 sm:text-lg">
            {demoSteps[currentStep].title}
          </h3>
          <p className="text-sm text-zinc-300 sm:text-base">{demoSteps[currentStep].description}</p>
        </div>

        <div
          className="min-h-0 flex-1 overflow-auto"
          onTouchStart={(e) => setTouchStartX(e.changedTouches[0].clientX)}
          onTouchEnd={(e) => handleTouchEnd(e.changedTouches[0].clientX)}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={demoSteps[currentStep].id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="h-full w-full"
            >
              {demoSteps[currentStep].component}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 text-xs text-zinc-300 sm:mt-4">
          <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1">
            <Sparkles className="mr-1 inline h-3 w-3" />
            AI matching
          </span>
          <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1">
            <Clock3 className="mr-1 inline h-3 w-3" />
            Live updates
          </span>
          <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1">
            <ShieldCheck className="mr-1 inline h-3 w-3" />
            Secure payment
          </span>
        </div>
      </div>
    </div>
  );
}
