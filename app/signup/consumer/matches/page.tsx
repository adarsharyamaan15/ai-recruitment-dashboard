"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Progress } from "@/components/ui/progress"
import ExpertsGrid from "@/components/experts/ExpertsGrid"

type MatchCard = {
  id: string
  name: string
  title: string
  description: string
  achievements: string[]
  imageUrl: string
  match: number
  coreCapability?: string
  subSpecialities?: string[]
  industryExpertise?: string[]
  yearsOfExperience?: number
  languages?: string[]
  engagementType?: string | null
  generalAvailability?: string | null
  experience?: string | null
  topExperiences?: any[]
}

export default function ConsumerMatchesPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [progress, setProgress] = useState(0)
  const [experts, setExperts] = useState<MatchCard[]>([])
  const [error, setError] = useState<string | null>(null)

  // Animate progress for the matchmaking feel
  useEffect(() => {
    setProgress(0)
    const totalMs = 1600
    const stepMs = 80
    const increment = 100 / (totalMs / stepMs)
    const timer = setInterval(() => {
      setProgress((p) => {
        const n = p + increment
        return n >= 100 ? 100 : n
      })
    }, stepMs)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    // Read project data from multiple possible sources
    let formData: any = null
    try {
      // Try to get data from ard_project_data first (legacy flow)
      let raw = localStorage.getItem("ard_project_data")
      if (raw) {
        const parsed = JSON.parse(raw)
        const project = parsed?.project || {}
        const intake = parsed?.intake || {}

        // Map detailed workStyle selection to a high-level service type
        const rawWorkStyle = parsed?.workStyle || ""
        let mappedServiceType = rawWorkStyle
        if (rawWorkStyle === "diagnostic-sprint") {
          mappedServiceType = "consulting"
        } else if (rawWorkStyle === "impact-sprint") {
          mappedServiceType = "development"
        } else if (rawWorkStyle === "embedded-growth-lead") {
          mappedServiceType = "consulting"
        }

        formData = {
          // Domain / field chosen in step 1 (fall back to project domain if needed)
          domain:
            intake?.domains ||
            intake?.domain ||
            intake?.mainDomain ||
            project?.domain ||
            "",
          companyStage: parsed?.companyStage || "",
          // High-level service type that the matcher understands
          serviceType: mappedServiceType,
          // Preserve raw work style selection for downstream logic
          workStyle: rawWorkStyle,
          // Project details from step 4
          projectDescription: project?.description || "",
          techStack: project?.techStack || "",
          startDate: project?.startDate || "",
          endDate: project?.endDate || "",
          // Pricing and engagement metadata from step 3
          priceRange: parsed?.priceRange || "",
          priceSub: parsed?.priceSub || "",
          // Goals & audience: prefer explicit project fields, then fall back to intake
          primaryGoals: project?.goals || intake?.primaryGoals || "",
          targetAudience: project?.audience || intake?.targetAudience || "",
          // Optional extra constraints if present in intake
          constraints: intake?.constraints || "",
          companyName: project?.company?.name || intake?.companyName || "",
        }
      } else {
        // Try to get data from intake-form-data (new intake-quick flow)
        const intakeDataRaw = localStorage.getItem("intake-form-data")
        if (intakeDataRaw) {
          const intakeData = JSON.parse(intakeDataRaw)
          formData = {
            domain: intakeData.domain || "",
            companyStage: intakeData.companyStage || "",
            serviceType: intakeData.serviceType || "",
            projectDescription: intakeData.projectDescription || "",
            techStack: intakeData.techStack || "",
            startDate: intakeData.startDate || "",
            endDate: intakeData.endDate || "",
            priceRange: intakeData.priceRange || "",
            priceSub: intakeData.priceSub || "",
            primaryGoals: intakeData.primaryGoals || "",
            targetAudience: intakeData.targetAudience || "",
          }
        }
      }
      
      console.log('Form data for matchmaking:', formData)
    } catch (error) {
      console.error('Error parsing project data:', error)
    }

    async function run() {
      try {
        setLoading(true)
        setError(null)
        
        // Ensure we have at least a domain for the API call
        if (!formData || !formData.domain) {
          console.log('No form data or domain found, using default values')
          formData = {
            domain: "general",
            companyStage: "early",
            serviceType: "advisory",
            projectDescription: "Looking for expert assistance",
            techStack: "",
            startDate: "",
            endDate: "",
            priceRange: "",
            priceSub: "",
            primaryGoals: "",
            targetAudience: "",
          }
        }
        
        console.log('Making API call with formData:', formData)
        const res = await fetch("/api/ai/match-preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ formData, limit: 4 }),
        })
        
        console.log('API response status:', res.status)
        const data = await res.json()
        console.log('API response data:', data)
        console.log('Number of matches received:', data?.matches?.length || 0)
        
        if (!res.ok) throw new Error(data?.error || "Failed to fetch matches")

        const mapped: MatchCard[] = (data?.matches || [])
          .filter((m: any) => {
            // Filter out matches without a valid provider ID
            const hasProviderId = m.provider?.id || m.providerId;
            if (!hasProviderId) {
              console.warn('Skipping match without provider ID:', m);
              return false;
            }
            return true;
          })
          .map((m: any) => ({
            id: m.provider?.id || m.providerId,
            name: m.provider?.name || "Expert",
            title: m.provider?.profile?.coreCapability || m.provider?.profile?.positioningStatement || "Consultant",
            description: m.provider?.profile?.positioningStatement || m.reasons?.[0] || "Strong match",
            achievements: (m.reasons || []).slice(0, 2),
            imageUrl: m.provider?.profile?.profileImageUrl || "/images/person1.png",
            match: Math.round((m.breakdown?.total || m.score || 0.75) * 100),
            coreCapability: m.provider?.profile?.coreCapability,
            subSpecialities: m.provider?.profile?.subSpecialities || [],
            industryExpertise: m.provider?.profile?.industryExpertise || [],
            yearsOfExperience: m.provider?.profile?.yearsOfExperience,
            languages: m.provider?.profile?.languages || [],
            engagementType: m.provider?.profile?.engagementType || null,
            generalAvailability: m.provider?.profile?.generalAvailability || null,
            experience: m.provider?.profile?.experience || null,
            topExperiences: m.provider?.profile?.topExperiences || [],
          }))
        
        console.log('Mapped matches count:', mapped.length)
        // Ensure we show all matches up to 4, but don't slice if we have fewer
        setExperts(mapped.slice(0, 4))
        
        // Store matches in localStorage for saving after account creation
        try {
          localStorage.setItem("ard_signup_matches", JSON.stringify(mapped.slice(0, 4)));
          console.log('💾 Matches stored in localStorage for saving after account creation:', mapped.slice(0, 4).length, 'matches');
        } catch (error) {
          console.error('❌ Error storing matches in localStorage:', error);
        }
      } catch (e: any) {
        setError(e?.message || "Failed to load matches")
      } finally {
        setLoading(false)
      }
    }

    run()
  }, [])

  // Note: Matches are automatically stored in localStorage and will be saved after account creation
  // No manual save button needed - matches are saved automatically during signup flow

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

      <div className="relative z-10 mx-auto px-4 py-10 md:py-14 max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 0.61, 0.36, 1] }}
          className="max-w-2xl mx-auto text-center mb-8 md:mb-10"
        >
          <motion.h1
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05 }}
            className="text-3xl md:text-4xl font-semibold tracking-tight text-neutral-50"
          >
            Your top expert matches
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.12 }}
            className="text-sm md:text-base text-neutral-400 mt-2"
          >
            We analyzed your project details to surface a curated shortlist of best-fit experts.
          </motion.p>
        </motion.div>

        <div className="max-w-3xl mx-auto mb-8 md:mb-10">
          <Progress value={progress} className="h-2 bg-white/10 [&>div]:bg-gradient-to-r [&>div]:from-[#E76F51] [&>div]:via-[#f4a261] [&>div]:to-sky-400" />
          <div className="mt-2 flex items-center justify-between text-[11px] text-neutral-500">
            <span>Calibrating your matches</span>
            <span>{Math.round(progress)}%</span>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15, ease: [0.22, 0.61, 0.36, 1] }}
          className="rounded-3xl border border-white/10 bg-[#050814]/90 backdrop-blur-2xl px-4 py-6 sm:px-6 sm:py-7 md:px-8 md:py-8 shadow-[0_32px_120px_-60px_rgba(0,0,0,1)]"
        >
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-72 rounded-2xl bg-white/[0.04] border border-white/10 animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="text-center text-sm md:text-base text-neutral-300 py-6">
              {error}
            </div>
          ) : experts.length === 0 ? (
            <div className="text-center text-sm md:text-base text-neutral-300 py-6">
              No matches yet. Try refining your project details and we’ll rerun the search.
            </div>
          ) : (
            <ExpertsGrid
              experts={experts}
              gridClassName="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 w-full"
              layout="horizontal"
              onMatchOverride={(expertId) => {
              // If signed in: open specific expert conversation and send proposal; else route via intake-quick
              (async () => {
                const getIntake = () => {
                  try {
                    const raw = localStorage.getItem('ard_project_data')
                    if (!raw) return null
                    const parsed = JSON.parse(raw)
                    const project = parsed?.project || {}
                    return {
                      companyName: project?.company?.name || '',
                      projectDescription: project?.description || '',
                      companyStage: parsed?.companyStage || '',
                      serviceType: parsed?.workStyle || '',
                      primaryGoals: project?.goals || '',
                      targetAudience: project?.audience || '',
                      techStack: project?.techStack || '',
                      constraints: project?.constraints || '',
                      links: project?.links || '',
                      startDate: project?.startDate || '',
                      endDate: project?.endDate || '',
                      priceRange: parsed?.priceRange || '',
                      priceSub: parsed?.priceSub || '',
                      intake: parsed?.intake || null,
                    }
                  } catch { return null }
                }

                const intakeData = getIntake()

                try {
                  const sessionRes = await fetch('/api/auth/session', { cache: 'no-store' })
                  const session = sessionRes.ok ? await sessionRes.json() : null
                  if (session?.user?.id) {
                    // Create or fetch the conversation with this expert
                    const convoRes = await fetch('/api/conversations', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ expertId })
                    })
                    let conversationId: string | null = null
                    if (convoRes.ok) {
                      const convo = await convoRes.json()
                      conversationId = convo.id
                    }

                    // Send project proposal if we have intake data
                    if (intakeData) {
                      try {
                        const title = `${intakeData.companyName || 'Project'} Proposal`
                        const description = intakeData.projectDescription || 'Project created from client intake form'
                        const timeline = intakeData.startDate && intakeData.endDate
                          ? `${intakeData.startDate} → ${intakeData.endDate}`
                          : 'Flexible'
                        const budget = intakeData.priceRange || 'TBD'
                        await fetch('/api/project-proposals', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            providerId: expertId,
                            title,
                            description,
                            timeline,
                            budget,
                            // Include all intake form fields
                            domain: intakeData.serviceType || '',
                            companyStage: intakeData.companyStage || '',
                            serviceType: intakeData.serviceType || '',
                            primaryGoals: intakeData.primaryGoals || '',
                            targetAudience: intakeData.targetAudience || '',
                            techStack: intakeData.techStack || '',
                            constraints: intakeData.constraints || '',
                            links: intakeData.links || '',
                            startDate: intakeData.startDate || '',
                            endDate: intakeData.endDate || '',
                            intakeData,
                          })
                        })
                      } catch {}
                    }
                    // Navigate to match details page instead of directly to chat
                    router.push(`/consumer-dashboard/match-details/${encodeURIComponent(expertId)}`)
                    return
                  }
                } catch {}

                // Not signed in → go through intake-quick to sign up, passing intake data
                try {
                  const params = new URLSearchParams()
                  params.set('expertId', expertId)
                  if (intakeData) params.set('intakeData', encodeURIComponent(JSON.stringify(intakeData)))
                  router.push(`/signup/consumer/intake-quick?${params.toString()}`)
                } catch {
                  router.push(`/signup/consumer/intake-quick?expertId=${encodeURIComponent(expertId)}`)
                }
              })()
              }}
            />
          )}
        </motion.div>
      </div>
    </div>
  )
}


