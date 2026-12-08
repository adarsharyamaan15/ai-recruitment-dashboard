"use client"

import { Suspense, useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { motion } from "framer-motion"
import { Lightbulb, Rocket, TrendingUp, Building2, Timer, Layers, Handshake, Sparkles } from "lucide-react"
import BrandLogo from "@/components/BrandLogo"
import ClientIntakeForm from "@/components/forms/ClientIntakeForm"
import DomainDropdownSelector from "@/components/ui/DomainDropdownSelector"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import ExpertsGrid, { type ExpertCard } from "@/components/experts/ExpertsGrid"
import { trackEvent } from "@/lib/metaClientTracking"

const STORAGE_KEYS = {
  CURRENT_STEP: "ard_current_step",
  PROJECT_DATA: "ard_project_data",
}

function ConsumerSignupInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialStep = Number(searchParams?.get("step") || "1")
  const [step, setStep] = useState<number>(isNaN(initialStep) ? 1 : initialStep)
  const [intakeData, setIntakeData] = useState<any>(null)
  const [companyStage, setCompanyStage] = useState<string>("")
  const [workStyle, setWorkStyle] = useState<string>("")
  const [progressStep2, setProgressStep2] = useState<number>(0)
  const [progressStep3, setProgressStep3] = useState<number>(0)

  // Hydrate intake data from localStorage on mount
  useEffect(() => {
    try {
      const localData = localStorage.getItem("client-intake-form");
      if (localData) {
        const parsed = JSON.parse(localData);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          setIntakeData(parsed);
        }
      }
    } catch {}
  }, []);

  // persist and reflect step in URL for browser back/forward behavior
  useEffect(() => {
    // Hydrate selections from cookies if present
    try {
      const getCookie = (key: string) => {
        const m = document.cookie.match(new RegExp(`(?:^|; )${key}=([^;]*)`));
        return m ? decodeURIComponent(m[1]) : "";
      }
      const cs = getCookie("company_stage");
      const ws = getCookie("work_style");
      if (cs) setCompanyStage(cs);
      if (ws) setWorkStyle(ws);
    } catch {}
    try {
      localStorage.setItem(STORAGE_KEYS.CURRENT_STEP, String(step))
      const url = new URL(window.location.href)
      const current = url.searchParams.get("step")
      if (current !== String(step)) {
        url.searchParams.set("step", String(step))
        window.history.pushState({}, "", url.toString())
      }
    } catch {}
  }, [step])

  // Animate progress on step 2 mount
  useEffect(() => {
    if (step === 2) {
      setProgressStep2(0)
      const id = setTimeout(() => setProgressStep2(50), 100)
      return () => clearTimeout(id)
    }
  }, [step])

  // Animate progress on step 3 mount
  useEffect(() => {
    if (step === 3) {
      setProgressStep3(0)
      const id = setTimeout(() => setProgressStep3(75), 120)
      return () => clearTimeout(id)
    }
  }, [step])

  useEffect(() => {
    function onPop() {
      try {
        const url = new URL(window.location.href)
        const s = Number(url.searchParams.get("step") || "1")
        setStep(isNaN(s) ? 1 : s)
      } catch {}
    }
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [])

  // Step 1 - Intake (Domains only)
  if (step === 1) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-black via-[#05060b] to-[#050814] relative overflow-hidden text-neutral-50">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
          className="pointer-events-none absolute inset-0"
        >
          <div className="absolute -top-32 -left-24 h-80 w-80 rounded-full bg-[radial-gradient(circle_at_center,rgba(231,111,81,0.25),transparent_65%)] blur-3xl" />
          <div className="absolute top-40 -right-24 h-96 w-96 rounded-full bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.24),transparent_60%)] blur-3xl" />
          <div className="absolute bottom-[-140px] left-1/3 h-[260px] w-[420px] rounded-full bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.18),transparent_60%)] blur-3xl" />
        </motion.div>

        <div className="relative z-10 container mx-auto px-4 py-8 md:py-10">
          <div className="flex flex-col items-center mb-6 md:mb-8">
            <BrandLogo variant="light" />
          </div>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-light tracking-tight text-center text-neutral-50 mb-4 md:mb-6">
            Tell us about your needs
          </h2>
          <p className="text-sm md:text-base text-neutral-400 text-center mb-6 md:mb-8 max-w-xl mx-auto">
            What do you need help with? Choose one to continue. You can refine later.
          </p>
          <div className="max-w-5xl mx-auto">
            <ClientIntakeForm
              initialData={intakeData || {}}
              onSubmit={(data: any) => {
                setIntakeData(data)
                try {
                  const prev = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROJECT_DATA) || '{}')
                  localStorage.setItem(STORAGE_KEYS.PROJECT_DATA, JSON.stringify({ ...prev, intake: data }))
                } catch {}

                trackEvent("Lead", {
                  source: "signup_consumer_step1",
                });

                setStep(2)
              }}
              hideSubmit={false}
              hideSkip={true}
              submitLabel="Next"
            />
          </div>
        </div>
      </div>
    )
  }

  // Step 2 - Company Stage
  if (step === 2) {
    const iconClass = "h-6 w-6 md:h-7 md:w-7 text-slate-800"
    const stages = [
      { 
        id: "idea", 
        title: "Idea Stage", 
        desc: "Early concept validation, market research, business model development", 
        employees: "0–10 employees", 
        icon: <Lightbulb className={iconClass} />, 
        gradient: "from-amber-300 via-yellow-300 to-orange-300",
        benefits: [
          "Validate your business concept and market opportunity",
          "Develop a solid business model and value proposition",
          "Conduct thorough market research and competitive analysis"
        ],
        services: [
          "Market validation and opportunity assessment",
          "Business model canvas development",
          "Customer persona and journey mapping",
          "Competitive landscape analysis",
          "Value proposition design and testing"
        ]
      },
      { 
        id: "early", 
        title: "Early Stage", 
        desc: "Product development, initial traction, seed funding preparation", 
        employees: "10–50 employees", 
        icon: <Rocket className={iconClass} />, 
        gradient: "from-emerald-300 via-green-300 to-teal-300",
        benefits: [
          "Build and launch your MVP with market feedback",
          "Acquire your first customers and establish traction",
          "Prepare for seed funding and investor presentations"
        ],
        services: [
          "MVP development and rapid prototyping",
          "Customer acquisition and retention strategies",
          "Fundraising preparation and pitch development",
          "Team building and early hiring strategies",
          "Product-market fit validation and iteration"
        ]
      },
      { 
        id: "growth", 
        title: "Growth Stage", 
        desc: "Scaling operations, expanding markets, Series A/B funding", 
        employees: "50–200 employees", 
        icon: <TrendingUp className={iconClass} />, 
        gradient: "from-sky-300 via-blue-300 to-indigo-300",
        benefits: [
          "Scale your operations and team efficiently",
          "Expand to new markets and customer segments",
          "Optimize growth metrics and prepare for Series A/B"
        ],
        services: [
          "Scaling strategy and operational excellence",
          "Market expansion and international growth",
          "Advanced fundraising and investor relations",
          "Team scaling and organizational development",
          "Growth optimization and performance metrics"
        ]
      },
      { 
        id: "enterprise", 
        title: "Enterprise", 
        desc: "Mature operations, optimization, digital transformation", 
        employees: "200+ employees", 
        icon: <Building2 className={iconClass} />, 
        gradient: "from-fuchsia-300 via-pink-300 to-rose-300",
        benefits: [
          "Optimize mature operations and processes",
          "Implement digital transformation initiatives",
          "Maintain competitive advantage and market position"
        ],
        services: [
          "Process optimization and efficiency improvement",
          "Digital transformation and technology modernization",
          "Strategic planning and competitive positioning",
          "Performance improvement and KPI optimization",
          "Change management and organizational development"
        ]
      },
    ]

    return (
      <div className="min-h-screen bg-gradient-to-b from-black via-[#05060b] to-[#050814] text-neutral-50">
        <div className="container mx-auto px-4 py-8 md:py-10">
          <div className="flex flex-col items-center mb-6 md:mb-8">
            <BrandLogo variant="light" />
          </div>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-light tracking-tight text-center text-neutral-50 mb-6">
            Tell us about your needs
          </h2>
          <div className="w-full max-w-md mx-auto mt-4 mb-10">
            <Progress
              value={progressStep2}
              className="h-2 bg-white/10 [&>div]:bg-gradient-to-r [&>div]:from-[#E76F51] [&>div]:via-[#f4a261] [&>div]:to-sky-400"
            />
          </div>
          <h2 className="text-balance text-center text-2xl font-semibold tracking-tight text-neutral-50 md:text-3xl">
            What’s your company stage?
          </h2>
          <p className="text-center text-neutral-400 text-sm mt-3">
            This helps us match you with experts who understand your specific challenges.
          </p>

          <div className="max-w-5xl mx-auto mt-8">
            <DomainDropdownSelector
              options={stages.map(s => ({
                label: s.title,
                value: s.id,
                icon: s.icon,
                description: s.desc,
                color: s.gradient,
                helpText: s.desc,
                benefits: s.benefits,
                services: s.services
              }))}
              selectedValue={companyStage}
              variant="dark"
              onSelect={(value) => {
                setCompanyStage(value)
                try {
                  const expires = new Date(Date.now() + 30*24*60*60*1000).toUTCString()
                  document.cookie = `company_stage=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`
                } catch {}
              }}
            />
          </div>

          <div className="flex items-center justify-between max-w-5xl mx-auto mt-10">
            <Button
              variant="outline"
              onClick={() => setStep(1)}
              className="border-white/25 text-neutral-200 hover:bg-white/5 hover:text-neutral-50"
            >
              Back
            </Button>
            <Button
              disabled={!companyStage}
              onClick={() => setStep(3)}
              className="relative overflow-hidden rounded-xl px-6 py-3 text-sm md:text-base font-semibold transition-all duration-300 bg-gradient-to-r from-[#E76F51] via-[#f4a261] to-sky-400 text-black shadow-[0_16px_60px_rgba(231,111,81,0.55)] hover:shadow-[0_20px_70px_rgba(231,111,81,0.7)] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Step 3 - Work Style
  if (step === 3) {
    const iconClass = "h-6 w-6 text-slate-900"
    const plans = [
      {
        id: "diagnostic-sprint",
        title: "Direct advisory",
        badge: "Best Seller",
        summary: "Get the exact expertise you need, within the hour, not the quarter.",
        // Underlying pricing remains in USD for matching logic; display is INR
        priceRangeUsd: "$1,800–$2,500",
        price: "Starting @ ₹2000",
        priceSub: "per hour",
        desc: [
          "A rapid, on-demand advisory model that delivers instant access to top-tier experts: no contracts, no delays, no inflated consulting cycles.",
          "Founders and SMBs turn to this when a high-stakes decision can't wait, internal expertise is limited, and the cost of guessing is too high. Hourly advice delivers immediate clarity, precise direction, and zero-commitment access to specialists, so you can avoid expensive missteps while paying only for the time you actually need.",
        ],
        expertTypes: ["Strategy Expert", "Domain Specialist"],
        includes: [
          "Deep‑dive review by a senior domain + strategy expert",
          "Root‑cause analysis of what's slowing growth or blocking progress",
          "A 45‑day action roadmap with clear priorities and metrics",
          "2 follow‑up calls plus a written implementation brief",
        ],
        icon: <Lightbulb className={iconClass} />,
        gradient: "from-amber-200 via-yellow-200 to-orange-200",
        benefits: [
          "Immediate clarity on high-stakes decisions that can't wait",
          "Precise direction from top-tier experts without long consulting cycles",
          "Zero-commitment access: pay only for the time you actually need",
          "Avoid expensive missteps with expert guidance when internal expertise is limited"
        ],
        services: [
          "Structured discovery sessions with your key stakeholders",
          "Quantitative and qualitative analysis of your current funnel/operations",
          "Prioritized list of fixes and experiments with expected outcomes",
          "Written summary that you can share with your leadership or board"
        ],
        timeline: "10–14 days"
      },
      {
        id: "impact-sprint",
        title: "Fractional deployment",
        summary: "Your next unfair advantage: a full-time expert who scales your company from day one.",
        priceRangeUsd: "$3,000–$6,000",
        price: "₹ 2,40,000–₹ 4,80,000",
        priceSub: "per sprint",
        desc: [
          "High-caliber operators and specialists join your team full-time, filling critical roles fast with vetted professionals ready to execute immediately.",
          "Perfect when hiring cycles drag, niche roles stay unfilled, and growth stalls without senior-level expertise. Embedded experts provide consistent, hands-on execution with far less risk than traditional hiring and far more ROI than agencies, giving founders and SMBs an instant capability upgrade and a competitive edge from day one.",
        ],
        expertTypes: ["Product Strategist", "Design/UX", "Senior Engineer"],
        includes: [
          "Clear scope, milestones and success metrics agreed up‑front",
          "Weekly check‑ins with progress updates and blockers surfaced early",
          "Hands‑on implementation by senior experts, not junior generalists",
          "Final handover with documentation and next‑step recommendations",
        ],
        icon: <Layers className={iconClass} />,
        gradient: "from-emerald-200 via-teal-200 to-cyan-200",
        benefits: [
          "Fill critical roles fast with vetted professionals ready to execute immediately",
          "Consistent, hands-on execution with far less risk than traditional hiring",
          "Far more ROI than agencies: instant capability upgrade from day one",
          "Competitive edge when hiring cycles drag and niche roles stay unfilled"
        ],
        services: [
          "Design, build or run a tightly scoped initiative (product, GTM, ops)",
          "Collaborative backlog and milestone planning",
          "Weekly progress reviews with clear decisions and trade‑offs",
          "End‑of‑sprint review with what worked, what didn't, and what's next"
        ],
        timeline: "4–6 weeks"
      },
      {
        id: "embedded-growth-lead",
        title: "Talent acquisition",
        summary: "We build the solution while you build the business.",
        priceRangeUsd: "$2,000–$5,000",
        price: "₹ 1,60,000–₹ 4,00,000",
        priceSub: "per month (custom retainer)",
        desc: [
          "Structured, outcome-focused engagements where experts design, execute, and deliver full projects, without requiring you to hire or manage new teams.",
          "Ideal when your team is stretched thin, timelines are tight, and you need experts who can own a complete initiative from start to finish. Project-based work provides clear scopes, reliable timelines, and measurable results, giving founders and SMBs the specialized execution they need, without payroll growth, internal disruption, or the risk of underqualified hires.",
        ],
        expertTypes: ["Fractional CTO/PM", "Head of Growth", "Principal Architect"],
        includes: [
          "Fractional leadership (typically 10–20 hrs/week, tailored to your stage)",
          "Goal setting, OKR ownership and regular performance reviews",
          "Hands‑on coaching for your existing team members",
          "Strategic oversight across experiments, roadmaps and delivery",
        ],
        icon: <Handshake className={iconClass} />,
        gradient: "from-fuchsia-200 via-pink-200 to-rose-200",
        benefits: [
          "Clear scopes, reliable timelines, and measurable results without payroll growth",
          "Experts own complete initiatives from start to finish. No internal disruption",
          "Specialized execution when your team is stretched thin and timelines are tight",
          "Avoid the risk of underqualified hires with vetted project-based experts"
        ],
        services: [
          "Monthly and quarterly planning with you and your leadership team",
          "Regular review of metrics, experiments and delivery progress",
          "Partnering on key decisions such as hires, vendors and major bets"
        ],
        timeline: "3–6 month minimum engagement"
      },
    ]

    const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } }
    const item = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } }

    return (
      <div className="min-h-screen bg-gradient-to-b from-black via-[#05060b] to-[#050814] text-neutral-50">
        <div className="container mx-auto px-4 py-8 md:py-10">
          <div className="flex flex-col items-center mb-6 md:mb-8">
            <BrandLogo variant="light" />
          </div>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-light tracking-tight text-center text-neutral-50 mb-6">
            How would you like to work?
          </h2>
          <div className="w-full max-w-md mx-auto mb-10 mt-4">
            <Progress
              value={progressStep3}
              className="h-2 bg-white/10 [&>div]:bg-gradient-to-r [&>div]:from-[#E76F51] [&>div]:via-[#f4a261] [&>div]:to-sky-400"
            />
          </div>
          <p className="text-center text-neutral-400 mb-8">
            Choose the engagement model that best fits your project needs.
          </p>

          <div className="max-w-5xl mx-auto">
            <DomainDropdownSelector
              options={plans.map(p => ({
                label: p.title,
                value: p.id,
                badge: p.badge,
                icon: p.icon,
                description: p.summary,
                color: p.gradient,
                helpText: p.summary,
                benefits: p.benefits,
                services: p.services,
                timeline: p.timeline,
                price: p.price,
                priceSub: p.priceSub
              }))}
              selectedValue={workStyle}
              className="grid-cols-1 gap-4"
              forceExpanded
              showToggle={false}
              variant="dark"
              onSelect={(value) => {
                setWorkStyle(value)
                try {
                  const expires = new Date(Date.now() + 30*24*60*60*1000).toUTCString()
                  document.cookie = `work_style=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`
                  // Store price range in localStorage for AI matchmaking
                  const plan = plans.find(p => p.id === value)
                  if (plan) {
                    const existingData = JSON.parse(localStorage.getItem('ard_project_data') || '{}')
                    localStorage.setItem('ard_project_data', JSON.stringify({
                      ...existingData,
                      workStyle: value,
                      // Keep USD range for downstream matchmaking while showing INR
                      priceRange: plan.priceRangeUsd || plan.price,
                      priceSub: plan.priceSub
                    }))
                  }
                } catch {}
              }}
            />
          </div>

          <div className="flex items-center justify-between max-w-5xl mx-auto mt-10">
            <Button
              variant="outline"
              onClick={() => setStep(2)}
              className="border-white/25 text-neutral-200 hover:bg-white/5 hover:text-neutral-50"
            >
              Back
            </Button>
            <Button
              disabled={!workStyle}
              onClick={() => setStep(4)}
              className="relative overflow-hidden rounded-xl px-6 py-3 text-sm md:text-base font-semibold transition-all duration-300 bg-gradient-to-r from-[#E76F51] via-[#f4a261] to-sky-400 text-black shadow-[0_16px_60px_rgba(231,111,81,0.55)] hover:shadow-[0_20px_70px_rgba(231,111,81,0.7)] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Step 4 - Project Details
  if (step === 4) {
    return <ProjectDetails onBack={() => setStep(3)} onDone={(project) => {
      try {
        localStorage.setItem(STORAGE_KEYS.PROJECT_DATA, JSON.stringify({ intake: intakeData, companyStage, workStyle, project }))
      } catch {}
      // Navigation is handled inside ProjectDetails after showing loading state
    }} />
  }

  return null
}

export default function ConsumerSignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen grid place-items-center text-slate-600">Loading…</div>}>
      <ConsumerSignupInner />
    </Suspense>
  )
}

function ProjectDetails({ onBack, onDone }: { onBack: () => void; onDone: (data: any) => void }) {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const today = useMemo(() => new Date().toISOString().split('T')[0], [])
  const [audience, setAudience] = useState("")
  const [techStack, setTechStack] = useState("")
  const [links, setLinks] = useState("")
  const [companyName, setCompanyName] = useState("")
  const [aiFillingDesc, setAiFillingDesc] = useState(false)
  const valid = useMemo(() => {
    if (!(startDate && endDate && new Date(endDate) >= new Date(startDate))) return false
    return true
  }, [startDate, endDate])
  const [progressStep4, setProgressStep4] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [overlayProgress, setOverlayProgress] = useState(0)
  const PROJECT_COOKIE = "project_details"
  const COOKIE_MAX_AGE_DAYS = 30

  useEffect(() => {
    setProgressStep4(0)
    const id = setTimeout(() => setProgressStep4(100), 120)
    return () => clearTimeout(id)
  }, [])


  // Hydrate from cookie
  useEffect(() => {
    try {
      const m = document.cookie.match(new RegExp(`(?:^|; )${PROJECT_COOKIE}=([^;]*)`))
      if (m) {
        const parsed = JSON.parse(decodeURIComponent(m[1]))
        if (parsed && typeof parsed === 'object') {
          setTitle(parsed.title || "")
          setDescription(parsed.description || "")
          setAudience(parsed.audience || "")
          setTechStack(parsed.techStack || "")
          setLinks(parsed.links ? (Array.isArray(parsed.links) ? parsed.links.join(', ') : String(parsed.links)) : "")
          setCompanyName(parsed.companyName || "")
          setStartDate(parsed.startDate || "")
          setEndDate(parsed.endDate || "")
        }
      }
    } catch {}
  }, [])

  // Keep dates consistent: startDate <= endDate, and no past dates
  useEffect(() => {
    if (startDate && endDate && endDate < startDate) {
      setEndDate(startDate)
    }
  }, [startDate, endDate])

  useEffect(() => {
    if (startDate && endDate && startDate > endDate) {
      setStartDate(endDate)
    }
  }, [startDate, endDate])

  // Animate overlay progress while submitting
  useEffect(() => {
    if (!submitting) return
    setOverlayProgress(0)
    const stepMs = 100
    const increment = 100 / (4000 / stepMs) // match 4s redirect
    const interval = setInterval(() => {
      setOverlayProgress((p) => {
        const next = p + increment
        return next >= 100 ? 100 : next
      })
    }, stepMs)
    return () => clearInterval(interval)
  }, [submitting])

  // Persist to cookie on changes
  useEffect(() => {
    try {
      const payload = {
        title,
        description,
        audience,
        techStack,
        links: links.split(',').map(l => l.trim()).filter(Boolean),
        companyName,
        startDate,
        endDate
      }
      const value = encodeURIComponent(JSON.stringify(payload))
      const expires = new Date(Date.now() + COOKIE_MAX_AGE_DAYS*24*60*60*1000).toUTCString()
      document.cookie = `${PROJECT_COOKIE}=${value}; expires=${expires}; path=/; SameSite=Lax`
    } catch {}
  }, [title, description, audience, techStack, links, companyName, startDate, endDate])

  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-[#05060b] to-[#050814] text-neutral-50">
      <div className="container mx-auto px-4 py-10 md:py-12">
        <div className="flex flex-col items-center mb-6 md:mb-8">
          <BrandLogo variant="light" />
        </div>
        <h2 className="text-3xl md:text-4xl lg:text-5xl font-light tracking-tight text-center text-neutral-50 mb-4">
          Tell us about your project
        </h2>
        <div className="w-full max-w-2xl mx-auto mb-6">
          <Progress
            value={progressStep4}
            className="h-2 bg-white/10 [&>div]:bg-gradient-to-r [&>div]:from-[#E76F51] [&>div]:via-[#f4a261] [&>div]:to-sky-400"
          />
        </div>
        <p className="text-center text-neutral-400 mb-10">
          Share your goals and timeline so we can match you with the right experts.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          <div className="lg:col-span-2 bg-white/5 border border-white/10 rounded-2xl shadow-sm p-6 md:p-8 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="title">Project title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Give your project a concise name"
                className="bg-white/[0.02] border border-white/15 text-neutral-50 placeholder:text-neutral-500 rounded-xl focus:border-[#E76F51]/70 focus:ring-2 focus:ring-[#E76F51]/30 focus:ring-offset-0 focus-visible:outline-none"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="desc">Project description</Label>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="gap-2"
                  disabled={aiFillingDesc || !title.trim()}
                  onClick={async () => {
                    if (!title.trim()) return
                    setAiFillingDesc(true)
                    try {
                      const res = await fetch('/api/ai/project-description/suggest', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ title: title.trim() }),
                      })
                      if (!res.ok) {
                        const error = await res.json().catch(() => ({ error: 'Failed to generate description' }))
                        throw new Error(error.error || 'Failed to generate description')
                      }
                      const data = await res.json()
                      if (data.description) {
                        setDescription(data.description)
                      }
                    } catch (error) {
                      console.error('Error generating project description:', error)
                      // Fallback to a simple template if AI fails
                      const fallback = `Project Overview:\nThis project focuses on ${title.trim()}. The goal is to [describe main objective here].\n\nGoals:\n- [Primary goal]\n- [Secondary goal]\n- [Tertiary goal]\n\nTarget Audience:\n[Describe who this project is for]\n\nConstraints:\n[Any key constraints, deadlines, or requirements]\n\nSuccess Criteria:\n[How will you measure success?]`
                      setDescription(fallback)
                    } finally {
                      setAiFillingDesc(false)
                    }
                  }}
                >
                  <Sparkles className="h-4 w-4" />
                  {aiFillingDesc ? "Filling…" : "Fill using AI"}
                </Button>
              </div>
              <Textarea
                id="desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What are you trying to accomplish? Include goals, audience, constraints, and success criteria."
                className="min-h-40 bg-white/[0.02] border border-white/15 text-neutral-50 placeholder:text-neutral-500 rounded-xl focus:border-[#E76F51]/70 focus:ring-2 focus:ring-[#E76F51]/30 focus:ring-offset-0 focus-visible:outline-none"
              />
              <p className="text-xs text-neutral-400">
                Using AI fill can give you a starting template description for your project.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="audience">Target audience</Label>
              <Input
                id="audience"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="Who is this for? e.g., SMB retailers, Gen‑Z consumers"
                className="bg-white/[0.02] border border-white/15 text-neutral-50 placeholder:text-neutral-500 rounded-xl focus:border-[#E76F51]/70 focus:ring-2 focus:ring-[#E76F51]/30 focus:ring-offset-0 focus-visible:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
              <div className="space-y-2">
                <Label htmlFor="companyName">Company name</Label>
                <Input
                  id="companyName"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Your company"
                  className="bg-white/[0.02] border border-white/15 text-neutral-50 placeholder:text-neutral-500 rounded-xl focus:border-[#E76F51]/70 focus:ring-2 focus:ring-[#E76F51]/30 focus:ring-offset-0 focus-visible:outline-none"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tech">Tech stack / tools (optional)</Label>
              <Input
                id="tech"
                value={techStack}
                onChange={(e) => setTechStack(e.target.value)}
                placeholder="Optional: e.g., React, Node, Postgres, AWS, HubSpot"
                className="bg-white/[0.02] border border-white/15 text-neutral-50 placeholder:text-neutral-500 rounded-xl focus:border-[#E76F51]/70 focus:ring-2 focus:ring-[#E76F51]/30 focus:ring-offset-0 focus-visible:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="links">Links (optional, comma separated)</Label>
                <Input
                  id="links"
                  value={links}
                  onChange={(e) => setLinks(e.target.value)}
                  placeholder="Optional: Share docs, repos, designs or references"
                  className="bg-white/[0.02] border border-white/15 text-neutral-50 placeholder:text-neutral-500 rounded-xl focus:border-[#E76F51]/70 focus:ring-2 focus:ring-[#E76F51]/30 focus:ring-offset-0 focus-visible:outline-none"
                />
              </div>
              <div></div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start">When would you like to start?</Label>
                <Input
                  id="start"
                  type="date"
                  min={today}
                  max={endDate || undefined}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-white/[0.02] border border-white/15 text-neutral-50 placeholder:text-neutral-500 rounded-xl focus:border-[#E76F51]/70 focus:ring-2 focus:ring-[#E76F51]/30 focus:ring-offset-0 focus-visible:outline-none"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end">When do you expect to complete?</Label>
                <Input
                  id="end"
                  type="date"
                  min={startDate || today}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-white/[0.02] border border-white/15 text-neutral-50 placeholder:text-neutral-500 rounded-xl focus:border-[#E76F51]/70 focus:ring-2 focus:ring-[#E76F51]/30 focus:ring-offset-0 focus-visible:outline-none"
                />
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="outline"
                onClick={onBack}
                className="border-white/25 text-neutral-200 hover:bg-white/5 hover:text-neutral-50"
              >
                Back
              </Button>
              <Button
                disabled={!valid}
                  onClick={() => {
                  setSubmitting(true)
                  onDone({
                    title,
                    description,
                    audience,
                    techStack,
                    links: links.split(',').map(l => l.trim()).filter(Boolean),
                    company: { name: companyName },
                    startDate,
                    endDate,
                  })
                  setTimeout(() => {
                    window.location.href = "/signup/consumer/matches"
                  }, 4000)
                }}
                className="relative overflow-hidden rounded-xl px-6 py-3 text-sm md:text-base font-semibold transition-all duration-300 bg-gradient-to-r from-[#E76F51] via-[#f4a261] to-sky-400 text-black shadow-[0_16px_60px_rgba(231,111,81,0.55)] hover:shadow-[0_20px_70px_rgba(231,111,81,0.7)] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Finish
              </Button>
            </div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl shadow-sm p-6 md:p-8">
            <div className="text-neutral-50 font-semibold mb-3">Tips for a great brief</div>
            <ul className="space-y-3 text-neutral-300 text-sm">
              <li>• Start with the problem and the desired outcome (1–2 lines).</li>
              <li>• Describe your users/customers and any important segments.</li>
              <li>• Call out constraints: budget bands, deadlines, compliance, dependencies.</li>
              <li>• List systems and tools we must integrate with (CRM, data, infra).</li>
              <li>• Share existing assets: decks, repos, mockups, metrics dashboards.</li>
              <li>• Prefer measurable goals ("increase activation +15%", "reduce costs 20%").</li>
              <li>• Note stakeholders and decision cadence for faster execution.</li>
              <li>• If unsure, write 3 bullets of “must‑haves” and 3 of “nice‑to‑haves”.</li>
            </ul>
            <div className="mt-6 text-xs text-neutral-400">
              You can refine details with your expert after matching. A clear brief speeds up matching and reduces discovery time.
            </div>
          </div>
        </div>
        {submitting && (
          <div className="fixed inset-0 z-50 grid place-items-center backdrop-blur-sm bg-white/60">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border bg-white/90 p-8 shadow-xl max-w-md w-full text-center"
            >
              <div className="mx-auto mb-4 h-14 w-14 rounded-full bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-600 animate-pulse" />
              <div className="text-xl font-semibold text-slate-900">Finding the best experts for you…</div>
              <p className="mt-2 text-sm text-slate-700">We’re scanning our network to match your goals, domain and timelines.</p>
              <div className="mt-6">
                <Progress value={overlayProgress} className="h-2" />
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  )
} 