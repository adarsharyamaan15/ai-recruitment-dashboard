"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Bot,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock3,
  DollarSign,
  Gauge,
  Inbox,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";

interface DemoStep {
  id: string;
  title: string;
  description: string;
  duration: number;
  component: ReactNode;
}

export default function ExpertDemo() {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.5 | 2>(1);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const demoSteps: DemoStep[] = [
    {
      id: "expert-command-center",
      title: "Expert Performance Hub",
      description: "See active engagements, monthly earnings, and response health in one view.",
      duration: 2800,
      component: (
        <div className="rounded-2xl border border-white/10 bg-[#0b0f18] p-4 sm:p-5 text-white">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Provider dashboard</p>
            <Badge className="border-violet-500/30 bg-violet-500/10 text-violet-300">Realtime</Badge>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { label: "Current Engagements", value: "5", icon: Briefcase, tone: "text-cyan-300" },
              { label: "High-fit Leads", value: "8", icon: Target, tone: "text-violet-300" },
              { label: "Response Health", value: "98%", icon: CheckCircle2, tone: "text-emerald-300" },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className={`mb-2 flex items-center gap-2 text-xs ${item.tone}`}>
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
      id: "profile-health-onboarding",
      title: "Profile Health + Onboarding Tasks",
      description: "Complete profile steps to improve visibility and unlock better-fit client opportunities.",
      duration: 3400,
      component: (
        <div className="rounded-2xl border border-white/10 bg-[#0b0f18] p-4 sm:p-5 text-white">
          <div className="mb-4 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3">
            <p className="text-xs uppercase tracking-[0.16em] text-cyan-200">Health score</p>
            <p className="mt-1 text-2xl font-semibold">84%</p>
          </div>
          <div className="space-y-3">
            {[
              "Add positioning statement and bio",
              "Set preferred engagement model",
              "Configure availability windows",
            ].map((task, idx) => (
              <div key={task} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3 text-sm">
                <span>{task}</span>
                <span className={idx === 0 ? "text-emerald-300" : "text-amber-300"}>
                  {idx === 0 ? "Done" : "Pending"}
                </span>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: "ai-work-advisor",
      title: "AI Work Advisor",
      description: "Get recommendation cards for pricing, pipeline quality, and account optimization.",
      duration: 3200,
      component: (
        <div className="rounded-2xl border border-white/10 bg-[#0b0f18] p-4 sm:p-5 text-white">
          <div className="mb-3 flex items-center gap-2 text-sm text-violet-300">
            <Bot className="h-4 w-4" />
            Suggestions generated for this week
          </div>
          <div className="space-y-3">
            {[
              "Increase fintech strategy rate band by 8-10%",
              "Prioritize clients with repeat engagement signals",
              "Add case-study clips to improve conversion on profile",
            ].map((tip) => (
              <div key={tip} className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-zinc-200">
                {tip}
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: "inbox-and-timesheets",
      title: "Inbox + Timesheet Flow",
      description: "Reply faster to clients and move approvals with built-in timesheet tracking.",
      duration: 3000,
      component: (
        <div className="rounded-2xl border border-white/10 bg-[#0b0f18] p-4 sm:p-5 text-white">
          <div className="mb-3 flex items-center gap-2 text-sm text-cyan-300">
            <Inbox className="h-4 w-4" />
            Priority client inbox
          </div>
          <div className="space-y-3">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm">
              Product strategy deck approved. Please submit final timesheet.
              <p className="mt-1 text-xs text-zinc-400">Seen 5m ago</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm">
              24h booked this week, 18h approved, 6h pending.
              <p className="mt-1 text-xs text-zinc-400">Auto-synced</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "engagement-calendar",
      title: "Engagement Calendar",
      description: "Balance bookings and project deadlines with timeline-level visibility.",
      duration: 2800,
      component: (
        <div className="rounded-2xl border border-white/10 bg-[#0b0f18] p-4 sm:p-5 text-white">
          <div className="mb-3 flex items-center gap-2 text-sm text-emerald-300">
            <CalendarClock className="h-4 w-4" />
            This week
          </div>
          <div className="space-y-3">
            {[
              { title: "Client review call", time: "Today, 4:00 PM" },
              { title: "Timesheet lock window", time: "Fri, 6:00 PM" },
              { title: "Sprint handoff", time: "Sat, 11:30 AM" },
            ].map((event) => (
              <div key={event.title} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3">
                <span className="text-sm">{event.title}</span>
                <span className="text-xs text-zinc-400">{event.time}</span>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: "earnings-analytics",
      title: "Earnings + Growth Analytics",
      description: "Monitor payout trends, utilization, and high-yield opportunities month over month.",
      duration: 3000,
      component: (
        <div className="rounded-2xl border border-white/10 bg-[#0b0f18] p-4 sm:p-5 text-white">
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <p className="text-xs text-zinc-400">This month</p>
              <p className="text-xl font-semibold">Rs 3.20L</p>
              <p className="mt-1 text-xs text-emerald-300">+14% vs last month</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <p className="text-xs text-zinc-400">Pipeline value</p>
              <p className="text-xl font-semibold">Rs 8.10L</p>
              <p className="mt-1 text-xs text-cyan-300">6 active opportunities</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
            <TrendingUp className="h-4 w-4" />
            Strong growth trajectory based on engagement quality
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
            <h2 className="truncate text-lg font-bold sm:text-xl">Expert Dashboard Walkthrough</h2>
            <p className="truncate text-xs text-zinc-400 sm:text-sm">
              Updated provider flow from onboarding to payouts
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
            className="h-1.5 rounded-full bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-400 sm:h-2"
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
                  ? "border-fuchsia-400/60 bg-fuchsia-500/20 text-fuchsia-200"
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
            <Target className="mr-1 inline h-3 w-3" />
            Profile health
          </span>
          <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1">
            <Bot className="mr-1 inline h-3 w-3" />
            AI advisor
          </span>
          <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1">
            <Clock3 className="mr-1 inline h-3 w-3" />
            Timesheets
          </span>
          <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1">
            <DollarSign className="mr-1 inline h-3 w-3" />
            Payout insights
          </span>
        </div>
      </div>
    </div>
  );
}
