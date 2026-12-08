"use client";
import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, Code2, DollarSign, HeartPulse, GraduationCap, Megaphone, Palette, Users, Wrench, Database, Monitor, Globe, MapPin, Clock, Home, Cloud, UserCheck, TrendingUp, Lightbulb, Rocket, BarChart3, Building, Handshake, Timer, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import React from "react";

// ServiceTypeCard component for collapsible cards
const ServiceTypeCard = ({ plan, isSelected, onSelect, isExpanded, onToggleExpand }: { 
  plan: any; 
  isSelected: boolean; 
  onSelect: () => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
}) => {

  return (
    <motion.div
      whileHover={{ y: -2, scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      className={cn(
        "relative text-left rounded-2xl border-2 p-8 transition-all backdrop-blur flex flex-col h-full",
        "bg-zinc-900/80 border-white/10 hover:border-white/40 hover:shadow-lg",
        isSelected && "border-blue-400 ring-2 ring-blue-500/40"
      )}
    >
      {plan.badge && (
        <span className="absolute top-4 -right-2 rotate-45 origin-top-right bg-blue-600 text-white text-[10px] px-2 py-1 shadow-md rounded-sm">
          {plan.badge}
        </span>
      )}
      
      {/* Header with icon, title, and price */}
      <div 
        className="flex items-start gap-4 mb-4 cursor-pointer"
        onClick={onSelect}
      >
        <div className={`h-12 w-12 rounded-xl shadow-md grid place-items-center bg-gradient-to-br ${plan.gradient} flex-shrink-0`}>
          {plan.icon}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-semibold text-white mb-1">{plan.title}</h3>
          <p className="text-sm text-zinc-300 mb-2">{plan.summary}</p>
          <div className="flex items-center justify-between">
            {plan.price ? (
              <div>
                <div className="text-lg font-bold text-white">{plan.price}</div>
                <div className="text-xs text-zinc-400">{plan.priceSub}</div>
              </div>
            ) : (
              <div className="text-sm text-zinc-400">Click to select</div>
            )}
            <div
              onClick={(e) => {
                e.stopPropagation();
                onToggleExpand();
              }}
              className="p-2 hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
            >
              <motion.div
                animate={{ rotate: isExpanded ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <svg className="w-4 h-4 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Collapsible content */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="space-y-4 pt-4 border-t border-white/10">
              {/* What we help with */}
              <div>
                <h4 className="text-sm font-medium text-zinc-200 mb-2">How We Can Help:</h4>
                <ul className="space-y-1 text-sm text-zinc-300">
                  {plan.desc.map((d: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-emerald-400 mt-0.5">✓</span>
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* What we provide */}
              {plan.includes && (
                <div>
                  <h4 className="text-sm font-medium text-zinc-200 mb-2">What We Provide:</h4>
                  <ul className="space-y-1 text-sm text-zinc-300">
                    {plan.includes.map((item: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-blue-400 mt-0.5">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  {plan.timeline && (
                    <div className="mt-2 text-xs text-zinc-300 bg-zinc-900/80 border border-white/10 px-3 py-2 rounded-lg">
                      <strong className="text-white">Timeline:</strong> {plan.timeline}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const DOMAIN_PLANS = [
  {
    id: "tech",
    title: "Technology",
    summary: "Software development, infrastructure, and digital transformation",
    desc: [
      "Build scalable, secure software solutions",
      "Modernize legacy systems and infrastructure",
      "Implement best practices and code quality standards",
    ],
    expertTypes: ["Senior Engineers", "Tech Leads", "DevOps Specialists"],
    includes: [
      "Custom software development and architecture design",
      "Cloud migration and infrastructure optimization",
      "Code reviews and technical debt reduction",
      "Security audits and compliance implementation",
      "Performance optimization and scalability planning",
    ],
    icon: <Code2 className="h-6 w-6 text-white" />,
    gradient: "from-blue-500 to-indigo-600",
  },
  {
    id: "strategy",
    title: "Strategy & Growth",
    summary: "Roadmaps, growth, and go-to-market strategies",
    desc: [
      "Develop comprehensive growth strategies",
      "Create actionable roadmaps for market expansion",
      "Build sustainable competitive advantages",
    ],
    expertTypes: ["Strategy Consultants", "Growth Experts", "Business Analysts"],
    includes: [
      "Market analysis and competitive positioning",
      "Growth strategy development and implementation",
      "Go-to-market planning and execution",
      "Business model optimization and pivoting",
      "Strategic planning and goal setting",
    ],
    icon: <Briefcase className="h-6 w-6 text-white" />,
    gradient: "from-yellow-500 to-orange-600",
  },
  {
    id: "finance",
    title: "Finances",
    summary: "Budgeting, runway, and financial planning",
    desc: [
      "Optimize financial structure and cash flow",
      "Develop funding strategies and investor relations",
      "Create sustainable financial models and forecasts",
    ],
    expertTypes: ["CFOs", "Financial Analysts", "Investment Advisors"],
    includes: [
      "Financial modeling and forecasting",
      "Budget optimization and cost management",
      "Fundraising strategy and investor preparation",
      "Financial risk assessment and mitigation",
      "Cash flow management and runway planning",
    ],
    icon: <DollarSign className="h-6 w-6 text-white" />,
    gradient: "from-green-500 to-emerald-600",
  },
  {
    id: "marketing",
    title: "Marketing",
    summary: "Campaigns, SEO, and content marketing",
    desc: [
      "Reach and engage your target audience effectively",
      "Develop data-driven marketing strategies",
      "Build brand awareness and customer acquisition",
    ],
    expertTypes: ["Marketing Directors", "SEO Specialists", "Content Strategists"],
    includes: [
      "Digital marketing strategy and campaign development",
      "SEO optimization and content marketing",
      "Social media strategy and community building",
      "Marketing analytics and ROI optimization",
      "Brand positioning and messaging development",
    ],
    icon: <Megaphone className="h-6 w-6 text-white" />,
    gradient: "from-pink-500 to-rose-600",
  },
  {
    id: "entrepreneurship",
    title: "Entrepreneurship",
    summary: "Startup guidance and business building",
    desc: [
      "Validate business ideas and achieve product-market fit",
      "Scale operations and build sustainable growth",
      "Navigate funding and investor relationships",
    ],
    expertTypes: ["Startup Advisors", "Business Coaches", "Serial Entrepreneurs"],
    includes: [
      "Business model validation and refinement",
      "Product-market fit analysis and optimization",
      "Scaling strategy and operational excellence",
      "Investor pitch preparation and fundraising",
      "Team building and leadership development",
    ],
    icon: <Users className="h-6 w-6 text-white" />,
    gradient: "from-orange-500 to-red-600",
  },
  {
    id: "creative",
    title: "Creative",
    summary: "Branding, UI/UX, and creative design",
    desc: [
      "Build strong brand identity and visual presence",
      "Create engaging user experiences and interfaces",
      "Develop creative campaigns and content strategies",
    ],
    expertTypes: ["Brand Strategists", "UI/UX Designers", "Creative Directors"],
    includes: [
      "Brand identity development and visual design",
      "User experience and interface design",
      "Creative campaign development and execution",
      "Content strategy and creative direction",
      "Brand positioning and messaging design",
    ],
    icon: <Palette className="h-6 w-6 text-white" />,
    gradient: "from-purple-500 to-pink-600",
  },
];

const COMPANY_STAGE_PLANS = [
  {
    id: "idea",
    title: "Idea Stage",
    summary: "Early concept validation, market research, business model development",
    desc: [
      "Validate your business concept and market opportunity",
      "Develop a solid business model and value proposition",
      "Conduct thorough market research and competitive analysis",
    ],
    expertTypes: ["Business Strategists", "Market Researchers", "Startup Advisors"],
    includes: [
      "Market validation and opportunity assessment",
      "Business model canvas development",
      "Customer persona and journey mapping",
      "Competitive landscape analysis",
      "Value proposition design and testing",
    ],
    icon: <Lightbulb className="h-6 w-6 text-white" />,
    gradient: "from-yellow-500 to-amber-500",
  },
  {
    id: "early",
    title: "Early Stage",
    summary: "Product development, initial traction, seed funding preparation",
    desc: [
      "Build and launch your MVP with market feedback",
      "Acquire your first customers and establish traction",
      "Prepare for seed funding and investor presentations",
    ],
    expertTypes: ["Product Managers", "Growth Hackers", "Fundraising Advisors"],
    includes: [
      "MVP development and rapid prototyping",
      "Customer acquisition and retention strategies",
      "Fundraising preparation and pitch development",
      "Team building and early hiring strategies",
      "Product-market fit validation and iteration",
    ],
    icon: <Rocket className="h-6 w-6 text-white" />,
    gradient: "from-green-500 to-emerald-500",
  },
  {
    id: "growth",
    title: "Growth Stage",
    summary: "Scaling operations, expanding markets, Series A/B funding",
    desc: [
      "Scale your operations and team efficiently",
      "Expand to new markets and customer segments",
      "Optimize growth metrics and prepare for Series A/B",
    ],
    expertTypes: ["Growth Experts", "Operations Specialists", "Market Expansion Advisors"],
    includes: [
      "Scaling strategy and operational excellence",
      "Market expansion and international growth",
      "Advanced fundraising and investor relations",
      "Team scaling and organizational development",
      "Growth optimization and performance metrics",
    ],
    icon: <BarChart3 className="h-6 w-6 text-white" />,
    gradient: "from-blue-500 to-cyan-500",
  },
  {
    id: "enterprise",
    title: "Enterprise",
    summary: "Mature operations, optimization, digital transformation",
    desc: [
      "Optimize mature operations and processes",
      "Implement digital transformation initiatives",
      "Maintain competitive advantage and market position",
    ],
    expertTypes: ["Operations Directors", "Digital Transformation Experts", "Strategic Consultants"],
    includes: [
      "Process optimization and efficiency improvement",
      "Digital transformation and technology modernization",
      "Strategic planning and competitive positioning",
      "Performance improvement and KPI optimization",
      "Change management and organizational development",
    ],
    icon: <Building className="h-6 w-6 text-white" />,
    gradient: "from-purple-500 to-pink-500",
  },
];

const SERVICE_TYPE_PLANS = [
  {
    id: "consult-now",
    title: "Direct advisory",
    summary: "Get the exact expertise you need, within the hour, not the quarter.",
    price: "Starting @ ₹2000",
    priceSub: "per hour",
    desc: [
      "Immediate clarity on high-stakes decisions that can't wait",
      "Precise direction from top-tier experts without long consulting cycles",
      "Zero-commitment access: pay only for the time you actually need",
    ],
    expertTypes: ["Strategy Advisor", "Principal Engineer", "Growth Lead"],
    includes: [
      "Structured discovery sessions with your key stakeholders",
      "Quantitative and qualitative analysis of your current funnel/operations",
      "Prioritized list of fixes and experiments with expected outcomes",
    ],
    timeline: "10–14 days",
    icon: <Timer className="h-6 w-6 text-white" />,
    gradient: "from-sky-500 via-blue-600 to-indigo-600",
  },
  {
    id: "crew-connect",
    title: "Fractional deployment",
    summary: "Your next unfair advantage: a full-time expert who scales your company from day one.",
    price: "₹ 2,40,000–₹ 4,80,000",
    priceSub: "per sprint",
    desc: [
      "Fill critical roles fast with vetted professionals ready to execute immediately",
      "Consistent, hands-on execution with far less risk than traditional hiring",
      "Far more ROI than agencies: instant capability upgrade from day one",
    ],
    expertTypes: ["Product Strategist", "Head of Growth", "Ops Lead"],
    includes: [
      "Design, build or run a tightly scoped initiative (product, GTM, ops)",
      "Collaborative backlog and milestone planning",
      "Weekly progress reviews with clear decisions and trade‑offs",
    ],
    timeline: "4–6 weeks",
    icon: <Users className="h-6 w-6 text-white" />,
    gradient: "from-emerald-500 via-teal-500 to-cyan-500",
  },
  {
    id: "re-crew",
    title: "Talent acquisition",
    summary: "We build the solution while you build the business.",
    price: "₹ 1,60,000–₹ 4,00,000",
    priceSub: "per month (custom retainer)",
    desc: [
      "Clear scopes, reliable timelines, and measurable results without payroll growth",
      "Experts own complete initiatives from start to finish. No internal disruption",
      "Specialized execution when your team is stretched thin and timelines are tight",
    ],
    expertTypes: ["Fractional CTO/PM", "Principal Architect", "Growth Lead"],
    includes: [
      "Monthly and quarterly planning with you and your leadership team",
      "Regular review of metrics, experiments and delivery progress",
      "Partnering on key decisions such as hires, vendors and major bets",
    ],
    timeline: "3–6 month minimum engagement",
    icon: <Handshake className="h-6 w-6 text-white" />,
    gradient: "from-fuchsia-500 via-pink-500 to-rose-500",
  },
];

interface ClientIntakeFormNewProps {
  onSubmit?: (data: any) => void;
  hideSubmit?: boolean;
  submitLabel?: string;
  isSubmitting?: boolean;
  theme?: "light" | "dark";
}

export default function ClientIntakeFormNew({ 
  onSubmit, 
  hideSubmit = false, 
  submitLabel = "Find My Experts",
  isSubmitting = false,
  theme = "light"
}: ClientIntakeFormNewProps) {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [isCardsExpanded, setIsCardsExpanded] = useState(false);
  const [formData, setFormData] = useState({
    domain: "",
    companyStage: "",
    serviceType: "",
    projectDescription: "",
    projectTitle: "",
    deliverables: "",
    budgetInr: "",
    primaryGoals: "",
    targetAudience: "",
    companyName: "",
    techStack: "",
    links: "",
    startDate: "",
    endDate: "",
    // Step 3 data from signup flow
    workStyle: "",
    priceRange: "",
    priceSub: ""
  });

  const steps = [
    {
      key: "domain",
      label: "What do you need help with?",
      description: "Choose one to continue. You can refine later.",
      type: "domain"
    },
    {
      key: "companyStage",
      label: "What's your company stage?",
      description: "This helps us match you with experts who understand your specific challenges.",
      type: "companyStage"
    },
    {
      key: "serviceType",
      label: "What type of engagement are you looking for?",
      description: "Choose the engagement type that best fits your needs.",
      type: "serviceType"
    },
    {
      key: "projectDetails",
      label: "Share your goals and timeline so we can match you with the right experts.",
      description: "The more details you provide, the better we can match you.",
      type: "form"
    }
  ];

  const handleOptionSelect = (stepKey: string, value: string | string[]) => {
    setFormData(prev => {
      const newData = { ...prev, [stepKey]: value };
      
      // If selecting serviceType, also set the corresponding price data
      if (stepKey === 'serviceType') {
        const selectedPlan = SERVICE_TYPE_PLANS.find(plan => plan.id === value);
        if (selectedPlan) {
          newData.workStyle = Array.isArray(value) ? value[0] : value;
          newData.priceRange = selectedPlan.price;
          newData.priceSub = selectedPlan.priceSub;
        }
      }
      
      return newData;
    });
  };

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSubmit = () => {
    if (onSubmit) {
      onSubmit(formData);
    } else {
      // Default behavior - redirect to AI matchmaking with form data
      const queryParams = new URLSearchParams();
      Object.entries(formData).forEach(([key, value]) => {
        if (value) {
          queryParams.append(key, value.toString());
        }
      });
      router.push(`/consumer-dashboard/ai-match?${queryParams.toString()}`);
    }
  };

  const currentStepData = steps[currentStep];
  const progress = ((currentStep + 1) / steps.length) * 100;

  return (
    <div className="w-full py-8">
      <div className="w-full px-4">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-white mb-2">Tell us about your needs</h1>
        </div>

        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span
              className={cn(
                "text-sm font-medium",
                theme === "dark" ? "text-zinc-300" : "text-gray-700"
              )}
            >
              Step {currentStep + 1} of {steps.length}
            </span>
            <span
              className={cn(
                "text-sm",
                theme === "dark" ? "text-zinc-400" : "text-gray-500"
              )}
            >
              {Math.round(progress)}% Complete
            </span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-2 text-center">
            {currentStepData.label}
          </h2>
          {currentStepData.description && (
            <p className="text-gray-400 text-center mb-8">
              {currentStepData.description}
            </p>
          )}

          {currentStepData.type === "domain" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-none">
              {DOMAIN_PLANS.map((plan) => (
                <ServiceTypeCard
                  key={plan.id}
                  plan={plan}
                  isSelected={formData.domain === plan.id}
                  onSelect={() => handleOptionSelect("domain", plan.id)}
                  isExpanded={isCardsExpanded}
                  onToggleExpand={() => setIsCardsExpanded(!isCardsExpanded)}
                />
              ))}
            </div>
          ) : currentStepData.type === "companyStage" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-none">
              {COMPANY_STAGE_PLANS.map((plan) => (
                <ServiceTypeCard
                  key={plan.id}
                  plan={plan}
                  isSelected={formData.companyStage === plan.id}
                  onSelect={() => handleOptionSelect("companyStage", plan.id)}
                  isExpanded={isCardsExpanded}
                  onToggleExpand={() => setIsCardsExpanded(!isCardsExpanded)}
                />
              ))}
            </div>
          ) : currentStepData.type === "serviceType" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-none">
              {SERVICE_TYPE_PLANS.map((plan) => (
                <ServiceTypeCard
                  key={plan.id}
                  plan={plan}
                  isSelected={formData.serviceType === plan.id}
                  onSelect={() => handleOptionSelect("serviceType", plan.id)}
                  isExpanded={isCardsExpanded}
                  onToggleExpand={() => setIsCardsExpanded(!isCardsExpanded)}
                />
              ))}
            </div>
          ) : currentStepData.type === "form" ? (
            <div className="space-y-8 max-w-7xl mx-auto">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2 bg-zinc-950/80 border border-white/10">
                  <CardHeader>
                    <CardTitle className="text-xl font-semibold text-white">
                      Project overview
                    </CardTitle>
                    <p className="text-sm text-zinc-400">
                      Give us a clear snapshot of what you&apos;re building and why now. This helps us route you to the right experts instantly.
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-zinc-200 mb-2">
                        Project description
                      </label>
                      <textarea
                        value={formData.projectDescription}
                        onChange={(e) => handleOptionSelect("projectDescription", e.target.value)}
                        placeholder="What are you trying to accomplish? Include goals, audience, constraints, and success criteria."
                        className="w-full h-32 p-3 border border-white/10 bg-black/40 text-white placeholder:text-zinc-500 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-zinc-200 mb-2">
                          Primary goals
                        </label>
                        <textarea
                          value={formData.primaryGoals}
                          onChange={(e) => handleOptionSelect("primaryGoals", e.target.value)}
                          placeholder="What outcomes do you want? e.g., launch MVP, improve conversion by 20%, migrate infra."
                          className="w-full h-28 p-3 border border-white/10 bg-black/40 text-white placeholder:text-zinc-500 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-zinc-200 mb-2">
                          Deliverables
                        </label>
                        <textarea
                          value={formData.deliverables}
                          onChange={(e) => handleOptionSelect("deliverables", e.target.value)}
                          placeholder="List expected deliverables. One per line."
                          className="w-full h-28 p-3 border border-white/10 bg-black/40 text-white placeholder:text-zinc-500 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-zinc-200 mb-2">
                          Company name
                        </label>
                        <Input
                          value={formData.companyName}
                          onChange={(e) => handleOptionSelect("companyName", e.target.value)}
                          placeholder="Your company"
                          className="w-full bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-zinc-200 mb-2">
                          Project title
                        </label>
                        <Input
                          value={formData.projectTitle}
                          onChange={(e) => handleOptionSelect("projectTitle", e.target.value)}
                          placeholder="Give your project a concise name"
                          className="w-full bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-zinc-200 mb-2">
                          Target audience
                        </label>
                        <Input
                          value={formData.targetAudience}
                          onChange={(e) => handleOptionSelect("targetAudience", e.target.value)}
                          placeholder="Who is this for? e.g., SMB retailers, Gen-Z consumers"
                          className="w-full bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-zinc-200 mb-2">
                          Tech stack / tools (optional)
                        </label>
                        <Input
                          value={formData.techStack}
                          onChange={(e) => handleOptionSelect("techStack", e.target.value)}
                          placeholder="e.g., React, Node, Postgres, AWS, HubSpot"
                          className="w-full bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-zinc-900/80 border border-white/10">
                  <CardHeader>
                    <CardTitle className="text-base font-semibold text-white">
                      Tips for a premium brief
                    </CardTitle>
                    <p className="text-xs text-zinc-400">
                      Strong briefs get better, faster matches. Use these prompts to sharpen yours.
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm text-zinc-300">
                    <div className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 bg-blue-400 rounded-full mt-2 flex-shrink-0" />
                      <p>Start with the problem and the desired outcome in 1–2 crisp lines.</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 bg-blue-400 rounded-full mt-2 flex-shrink-0" />
                      <p>Describe your ideal customers and any key segments or edge cases.</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 bg-blue-400 rounded-full mt-2 flex-shrink-0" />
                      <p>Call out constraints: budget bands, deadlines, compliance, dependencies.</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 bg-blue-400 rounded-full mt-2 flex-shrink-0" />
                      <p>List systems and tools we must plug into (CRM, data, infra, analytics).</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 bg-blue-400 rounded-full mt-2 flex-shrink-0" />
                      <p>Prefer measurable goals: “increase activation +15%” over “improve onboarding”.</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 bg-blue-400 rounded-full mt-2 flex-shrink-0" />
                      <p>Note stakeholders and decision cadence so experts can plan around it.</p>
                    </div>
                    <p className="text-xs text-gray-400 pt-2 border-t border-white/10 mt-4">
                      You can always refine details with your expert after matching. A sharper brief
                      reduces discovery time and gets you to impact faster.
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Card className="bg-zinc-950/80 border border-white/10">
                <CardHeader>
                  <CardTitle className="text-base font-semibold text-white">
                    Budget, timing & links
                  </CardTitle>
                  <p className="text-xs text-zinc-400">
                    This stays private to your expert. It helps them scope effort and propose the right
                    engagement.
                  </p>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-zinc-200">
                      Budget (INR)
                    </label>
                    <Input
                      value={formData.budgetInr}
                      onChange={(e) =>
                        handleOptionSelect("budgetInr", e.target.value.replace(/[^0-9]/g, ""))
                      }
                      placeholder="e.g., 250000"
                      className="w-full bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                      inputMode="numeric"
                    />
                    <p className="text-[11px] text-gray-400">
                      Exclusive of 18% GST and platform fees.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-zinc-200">
                      Ideal start date
                    </label>
                    <Input
                      type="date"
                      value={formData.startDate}
                      onChange={(e) => handleOptionSelect("startDate", e.target.value)}
                      className="w-full bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-zinc-200">
                      Target completion
                    </label>
                    <Input
                      type="date"
                      value={formData.endDate}
                      onChange={(e) => handleOptionSelect("endDate", e.target.value)}
                      className="w-full bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                    />
                  </div>

                  <div className="md:col-span-3 space-y-2">
                    <label className="block text-sm font-medium text-zinc-200">
                      Links (optional, comma separated)
                    </label>
                    <Input
                      value={formData.links}
                      onChange={(e) => handleOptionSelect("links", e.target.value)}
                      placeholder="Share docs, repos, designs or reference material"
                      className="w-full bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="text-center text-gray-500">
              <p>No options available for this step.</p>
            </div>
          )}
        </div>

        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentStep === 0}
            className="border-white/20 text-white hover:bg-white hover:text-black disabled:text-zinc-500 disabled:border-zinc-700"
          >
            Back
          </Button>
          
          {currentStep === steps.length - 1 ? (
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Finding Experts...
                </>
              ) : (
                submitLabel
              )}
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              disabled={!formData[currentStepData.key as keyof typeof formData]}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Next
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
