"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";

type StoryCard = {
  id: string;
  subtitle: string;
  title: string;
  description: string;
  tone: string;
  image: string;
};

type ExpertCard = {
  id: string;
  name: string;
  role: string;
  image: string;
};

const storyCards: StoryCard[] = [
  {
    id: "philosophy",
    subtitle: "OUR PHILOSOPHY",
    title: "Redefining How You Hire",
    description:
      "Traditional hiring is broken: slow, risky, and frustrating. This platform solves this with a curated, vetted talent network ranked against your brief and managed end to end in one workspace.",
    tone: "from-sky-500/20 via-cyan-500/10 to-transparent",
    image: "/images/split1.png",
  },
  {
    id: "difference",
    subtitle: "WHAT MAKES US DIFFERENT",
    title: "We’re Not A Marketplace",
    description:
      "Here, hiring shouldn’t be a gamble. Unlike platforms that flood you with unvetted profiles, we take accountability for every consultant we deliver. We combine AI precision with human expertise to ensure speed, quality, and peace of mind. Our role doesn’t end with matching. We stay with you until delivery, ensuring projects succeed, not just start.",
    tone: "from-[#E76F51]/25 via-[#E76F51]/10 to-transparent",
    image:
      "https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=1600&q=80",
  },
  {
    id: "promise",
    subtitle: "OUR PROMISE",
    title: "No Chaos. No Compromises.",
    description: "No chaos. No compromises. Just results, delivered.",
    tone: "from-violet-500/20 via-fuchsia-500/10 to-transparent",
    image:
      "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1600&q=80",
  },
  {
    id: "screening",
    subtitle: "OUR 4 STEP SCREENING",
    title: "Vetted. Verified. Trusted.",
    description:
      "Initial Screening: Every journey begins with a thorough review of credentials, experience, and past achievements.\n\nTechnical Assessment: Candidates undergo rigorous practical evaluations and in-depth interviews.\n\nReference Verification: We conduct detailed checks with previous clients and colleagues.\n\nFinal Approval: Only after passing all stages do experts join our premium network.",
    tone: "from-emerald-500/20 via-teal-500/10 to-transparent",
    image: "/images/person3.png",
  },
];

const featuredExperts: ExpertCard[] = [
  {
    id: "ai-agent-architect",
    name: "Nora Patel",
    role: "AI Agent Architect",
    image:
      "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "mlops-lead",
    name: "Ethan Brooks",
    role: "MLOps Lead",
    image:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "product-growth",
    name: "Mina Shah",
    role: "Product Growth Lead",
    image:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "fractional-cto",
    name: "Daniel Wu",
    role: "Fractional CTO",
    image:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "revops-strategist",
    name: "Aisha Khan",
    role: "RevOps Strategist",
    image:
      "https://images.unsplash.com/photo-1544723795-3fb6469f5b39?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "llm-engineer",
    name: "Lucas Bennett",
    role: "LLM Engineer",
    image:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=80",
  },
];

const marketplaceExperts: ExpertCard[] = [
  {
    id: "marketplace-lillian",
    name: "Lillian",
    role: "Website Developer",
    image:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "marketplace-dan",
    name: "Danica",
    role: "Content Strategist",
    image:
      "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "marketplace-jared",
    name: "Jared",
    role: "Growth Operator",
    image:
      "https://images.unsplash.com/photo-1504593811423-6dd665756598?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "marketplace-priya",
    name: "Priya",
    role: "Brand Designer",
    image:
      "https://images.unsplash.com/photo-1521119989659-a83eee488004?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "marketplace-kofi",
    name: "Kofi",
    role: "AI Product Manager",
    image:
      "https://images.unsplash.com/photo-1568602471122-7832951cc4c5?auto=format&fit=crop&w=900&q=80",
  },
];

const executionMetrics = [
  { label: "Matching stages (filter + AI rank)", value: "2", color: "from-cyan-400 to-sky-500" },
  { label: "Expert vetting steps", value: "4", color: "from-emerald-400 to-teal-500" },
  { label: "Engagement models supported", value: "3", color: "from-violet-400 to-fuchsia-500" },
];

export default function CaseStudySplitSection() {
  const headerRef = useRef<HTMLDivElement | null>(null);
  const [activeExpertIndex, setActiveExpertIndex] = useState(0);
  const { scrollYProgress } = useScroll({
    target: headerRef,
    offset: ["start 80%", "end 10%"],
  });

  const headerY = useTransform(scrollYProgress, [0, 1], [40, -30]);
  const headerOpacity = useTransform(scrollYProgress, [0, 0.2], [0, 1]);
  const headerScale = useTransform(scrollYProgress, [0, 1], [0.98, 1.02]);
  const activeFeaturedExpert = featuredExperts[activeExpertIndex] ?? featuredExperts[0];

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveExpertIndex((prev) => (prev + 1) % featuredExperts.length);
    }, 2400);

    return () => window.clearInterval(id);
  }, []);

  return (
    <section
      className="relative z-0 overflow-hidden bg-[#070b14] py-12 sm:py-16 lg:py-20 text-neutral-100"
      id="case-study-split"
      data-nav-theme="dark"
      data-nav-color="#070b14"
    >
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-0 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-[#E76F51]/12 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-[360px] w-[360px] rounded-full bg-sky-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <motion.div
          ref={headerRef}
          style={{ y: headerY, opacity: headerOpacity, scale: headerScale }}
          className="mb-8 sm:mb-10 max-w-3xl mx-auto space-y-3 sm:space-y-4 text-center"
        >
          <motion.p
            className="text-xs font-semibold tracking-[0.28em] uppercase text-neutral-400"
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            viewport={{ once: true, amount: 0.7 }}
          >
            Premium consultant network
          </motion.p>
          <motion.h2
            className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-serif font-light leading-[1.15] tracking-tight text-white"
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut", delay: 0.08 }}
            viewport={{ once: true, amount: 0.7 }}
          >
            Built for teams that care about
            <br className="hidden sm:block" />
            <span className="bg-gradient-to-r from-[#F97316] via-[#FDBA74] to-[#F97316] bg-clip-text text-transparent">
              speed, quality, and reliable outcomes.
            </span>
          </motion.h2>
          <motion.p
            className="text-base sm:text-lg text-neutral-400 max-w-2xl mx-auto"
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, ease: "easeOut", delay: 0.16 }}
            viewport={{ once: true, amount: 0.7 }}
          >
            Build your bench with consultants who are vetted for real-world delivery, not just profiles on a page.
          </motion.p>
        </motion.div>

        <div className="rounded-[24px] sm:rounded-[28px] lg:rounded-[32px] border border-white/10 bg-[#05070f]/95 px-3 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10 shadow-[0_30px_90px_-60px_rgba(0,0,0,1)]">
          <div className="space-y-6 sm:space-y-8 lg:space-y-12">
            {storyCards.map((card, index) => {
              const imageOnRight = index % 2 === 0;
              return (
                <motion.article
                  key={card.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.45, ease: "easeOut", delay: index * 0.05 }}
                  className="relative border-b border-white/5 last:border-b-0 pb-8 sm:pb-10 last:pb-0"
                >
                  <div
                    className={`flex min-h-[260px] flex-col gap-5 sm:gap-6 lg:min-h-[360px] lg:items-stretch ${
                      imageOnRight ? "lg:flex-row" : "lg:flex-row-reverse"
                    }`}
                  >
                    {/* Text */}
                    <div className="flex w-full flex-col justify-start lg:justify-center gap-3 sm:gap-4 lg:w-1/2">
                      <div className="flex items-center justify-between gap-4">
                        <p className="text-[11px] sm:text-xs font-semibold tracking-[0.28em] uppercase text-neutral-400">
                          {card.subtitle}
                        </p>
                        <span className="text-xs sm:text-sm font-medium text-neutral-400">
                          0{index + 1}/04
                        </span>
                      </div>
                      <h3 className="text-2xl sm:text-3xl lg:text-[1.9rem] font-light leading-[1.15] tracking-tight text-white">
                        {card.title}
                      </h3>
                      <p className="text-sm sm:text-base leading-relaxed text-neutral-400 whitespace-pre-line">
                        {card.description}
                      </p>
                    </div>

                    {/* Image / visual */}
                    <div className="w-full lg:w-1/2">
                      <div className="relative h-full w-full">
                        <div className="absolute inset-0 -m-2 rounded-[32px] bg-black/40 blur-3xl" />
                        <div className="relative h-full min-h-[220px] rounded-[28px] border border-white/10 bg-[#02030a] shadow-[0_32px_90px_-50px_rgba(0,0,0,1)] overflow-hidden">
                          <div className="absolute inset-0 rounded-[28px] bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.12),transparent_55%)]" />
                          <div className="relative m-2.5 sm:m-3 h-full rounded-3xl bg-black/60 overflow-hidden">
                            {card.id === "philosophy" ? (
                              <div className="relative h-full w-full min-h-[220px] sm:min-h-[300px]">
                                <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/35 to-black/70" />
                                <div className="relative h-full w-full lg:hidden flex items-center justify-center overflow-hidden px-3 py-3">
                                  <div className="relative w-[68%] max-w-[210px] aspect-[3/4] rounded-2xl border border-white/25 overflow-hidden bg-black/50 shadow-[0_20px_55px_rgba(0,0,0,0.7)]">
                                    <Image
                                      src={activeFeaturedExpert.image}
                                      alt={`${activeFeaturedExpert.name} - ${activeFeaturedExpert.role}`}
                                      fill
                                      className="object-cover"
                                      sizes="70vw"
                                      priority
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                                    <div className="absolute inset-x-0 bottom-0 p-2.5">
                                      <p className="text-xs font-semibold text-white truncate">
                                        {activeFeaturedExpert.name}
                                      </p>
                                      <p className="text-[10px] text-neutral-300 truncate">
                                        {activeFeaturedExpert.role}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                                <div className="relative h-full w-full hidden lg:flex items-center justify-center overflow-hidden px-1.5 sm:px-4">
                                  {featuredExperts.map((expert, expertIndex) => {
                                    let offset = expertIndex - activeExpertIndex;
                                    const half = Math.floor(featuredExperts.length / 2);
                                    if (offset > half) offset -= featuredExperts.length;
                                    if (offset < -half) offset += featuredExperts.length;

                                    const clamped = Math.max(-2, Math.min(2, offset));
                                    const isCenter = clamped === 0;

                                    return (
                                      <div
                                        key={expert.id}
                                        className="absolute inset-0 flex items-center justify-center pointer-events-none"
                                        style={{ zIndex: 10 - Math.abs(clamped) }}
                                      >
                                        <motion.div
                                          className="relative w-[62%] max-w-[170px] lg:w-[30%] lg:min-w-[132px] lg:max-w-[182px] aspect-[3/4] rounded-2xl border border-white/25 overflow-hidden bg-black/50 shadow-[0_20px_55px_rgba(0,0,0,0.7)]"
                                          animate={{
                                            x: clamped * 76,
                                            scale: isCenter ? 1 : clamped === 1 || clamped === -1 ? 0.88 : 0.74,
                                            opacity: Math.abs(clamped) >= 2 ? 0.42 : isCenter ? 1 : 0.72,
                                            filter: isCenter ? "blur(0px)" : "blur(0.5px)",
                                          }}
                                          transition={{ duration: 0.55, ease: "easeInOut" }}
                                        >
                                          <Image
                                            src={expert.image}
                                            alt={`${expert.name} - ${expert.role}`}
                                            fill
                                            className="object-cover"
                                            sizes="(min-width: 1024px) 180px, 35vw"
                                            priority={expertIndex < 2}
                                          />
                                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                                          <div className="absolute inset-x-0 bottom-0 p-2 sm:p-3">
                                            <p className="text-[10px] sm:text-xs font-semibold text-white truncate">
                                              {expert.name}
                                            </p>
                                            <p className="text-[9px] sm:text-[11px] text-neutral-300 truncate">
                                              {expert.role}
                                            </p>
                                          </div>
                                        </motion.div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : card.id === "difference" ? (
                              <div className="relative h-full w-full min-h-[220px] sm:min-h-[300px]">
                                <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/30 via-emerald-600/15 to-transparent" />
                                <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(16,185,129,0.45),transparent_50%)]" />

                                <motion.div
                                  className="absolute left-3 top-2.5 z-20 rounded-full border border-emerald-200/50 bg-emerald-700/80 px-3 py-1 text-white shadow-[0_12px_24px_rgba(6,78,59,0.45)] sm:left-4 sm:top-3 sm:px-4 sm:py-1.5"
                                  animate={{ y: [0, -3, 0] }}
                                  transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                                >
                                  <span className="tracking-[0.2em] text-[9px] sm:text-[10px]">...</span>
                                </motion.div>

                                <div className="relative h-full w-full lg:hidden flex items-center justify-center overflow-hidden px-3 py-3">
                                  <div className="relative w-[72%] max-w-[230px] aspect-[3/4] rounded-[22px] border border-emerald-100/55 overflow-hidden bg-black/50 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
                                    <Image
                                      src={marketplaceExperts[0].image}
                                      alt={`${marketplaceExperts[0].name} - ${marketplaceExperts[0].role}`}
                                      fill
                                      className="object-cover"
                                      sizes="72vw"
                                      priority
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
                                    <div className="absolute left-2.5 bottom-2.5 flex items-center gap-2">
                                      <div className="relative h-8 w-8 rounded-full border border-white/55 overflow-hidden">
                                        <Image
                                          src={marketplaceExperts[0].image}
                                          alt={`${marketplaceExperts[0].name} avatar`}
                                          fill
                                          className="object-cover"
                                          sizes="32px"
                                        />
                                      </div>
                                      <div>
                                        <p className="text-white text-lg leading-none font-semibold tracking-tight">
                                          {marketplaceExperts[0].name}
                                        </p>
                                        <p className="text-neutral-200 text-xs leading-tight">
                                          {marketplaceExperts[0].role}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="absolute right-2.5 bottom-2.5 h-10 w-10 rounded-xl border border-emerald-200/65 bg-emerald-300/35 backdrop-blur-md">
                                      <div className="absolute inset-0 flex items-center justify-center text-emerald-100 text-lg">
                                        ▶
                                      </div>
                                    </div>
                                  </div>
                                </div>
                                <div className="relative h-full w-full hidden lg:flex items-center justify-center overflow-hidden px-1.5 sm:px-4">
                                  {marketplaceExperts.slice(0, 3).map((expert, expertIndex) => {
                                    const clamped = expertIndex === 0 ? 0 : expertIndex === 1 ? -1 : 1;
                                    const isCenter = expertIndex === 0;

                                    return (
                                      <div
                                        key={expert.id}
                                        className="absolute inset-0 flex items-center justify-center pointer-events-none"
                                        style={{ zIndex: 14 - Math.abs(clamped) }}
                                      >
                                        <motion.div
                                          className="relative w-[65%] max-w-[210px] lg:w-[46%] lg:min-w-[138px] lg:max-w-[230px] aspect-[3/4] rounded-[22px] lg:rounded-[26px] border border-emerald-100/55 overflow-hidden bg-black/50 shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
                                          initial={false}
                                          animate={{ x: clamped * 118, scale: isCenter ? 1 : 0.84, opacity: isCenter ? 1 : 0.56 }}
                                          transition={{ duration: 0.25, ease: "easeOut" }}
                                        >
                                          <Image
                                            src={expert.image}
                                            alt={`${expert.name} - ${expert.role}`}
                                            fill
                                            className="object-cover"
                                            sizes="(min-width: 1024px) 250px, 55vw"
                                            priority={expertIndex < 2}
                                          />
                                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />

                                          {isCenter && (
                                            <>
                                              <div className="absolute left-2.5 bottom-2.5 sm:left-3 sm:bottom-3 flex items-center gap-2 sm:gap-2.5">
                                                <div className="relative h-8 w-8 sm:h-11 sm:w-11 rounded-full border border-white/55 overflow-hidden">
                                                  <Image
                                                    src={expert.image}
                                                    alt={`${expert.name} avatar`}
                                                    fill
                                                    className="object-cover"
                                                    sizes="44px"
                                                  />
                                                </div>
                                                <div>
                                                  <p className="text-white text-lg sm:text-[26px] leading-none font-semibold tracking-tight">
                                                    {expert.name}
                                                  </p>
                                                  <p className="text-neutral-200 text-xs sm:text-lg leading-tight">
                                                    {expert.role}
                                                  </p>
                                                </div>
                                              </div>
                                              <motion.div
                                                className="absolute right-2.5 bottom-2.5 sm:right-4 sm:bottom-4 h-10 w-10 sm:h-14 sm:w-14 rounded-xl sm:rounded-2xl border border-emerald-200/65 bg-emerald-300/35 backdrop-blur-md"
                                                animate={{ scale: [1, 1.06, 1], rotate: [0, -6, 0] }}
                                                transition={{ duration: 2.1, repeat: Infinity, ease: "easeInOut" }}
                                              >
                                                <div className="absolute inset-0 flex items-center justify-center text-emerald-100 text-lg sm:text-2xl">
                                                  ▶
                                                </div>
                                              </motion.div>
                                            </>
                                          )}
                                        </motion.div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : card.id === "promise" ? (
                              <div className="relative h-full w-full min-h-[240px] sm:min-h-[300px]">
                                <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(6,182,212,0.2),transparent_45%),radial-gradient(circle_at_80%_78%,rgba(168,85,247,0.22),transparent_50%)]" />
                                <div className="absolute inset-0 bg-gradient-to-br from-slate-900/65 via-[#080b18]/70 to-black/80" />

                                <div className="relative z-10 h-full w-full px-4 py-4 sm:px-5 sm:py-5">
                                  <div className="grid h-full grid-cols-1 gap-3">
                                    {executionMetrics.map((metric, metricIndex) => (
                                      <motion.div
                                        key={metric.label}
                                        className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/5 backdrop-blur-md px-4 py-3"
                                        initial={{ opacity: 0, y: 12 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true, amount: 0.6 }}
                                        transition={{ duration: 0.45, delay: metricIndex * 0.08, ease: "easeOut" }}
                                      >
                                        <div className="absolute left-0 top-0 h-full w-1.5 bg-white/30" />
                                        <div className="pl-2">
                                          <p className="text-[10px] sm:text-[11px] font-mono font-medium tracking-[0.24em] uppercase text-neutral-300/90">
                                            {metric.label}
                                          </p>
                                          <div className="mt-1 flex items-end justify-between gap-3">
                                            <p className="text-3xl sm:text-4xl leading-none font-serif font-semibold tracking-tight text-white/95 drop-shadow-[0_2px_10px_rgba(255,255,255,0.12)]">
                                              {metric.value}
                                            </p>
                                            <motion.div
                                              className="h-2.5 w-2.5 rounded-full bg-white/55"
                                              animate={{ scale: [1, 1.3, 1], opacity: [0.65, 1, 0.65] }}
                                              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                                            />
                                          </div>
                                        </div>
                                      </motion.div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="relative h-full w-full min-h-[200px]">
                                <Image
                                  src={card.image}
                                  alt={card.title}
                                  fill
                                  className="object-cover"
                                  sizes="(min-width: 1024px) 480px, 100vw"
                                  priority={index === 0}
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

