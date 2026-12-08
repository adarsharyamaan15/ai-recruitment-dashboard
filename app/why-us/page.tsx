"use client";

import { motion } from "framer-motion";
import { ArrowRight, Clock, Shield, Star, Users, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

const valueProps = [
  {
    icon: Clock,
    title: "Fast Matching",
    desc: "AI-ranked shortlists of experts or roles, without the back and forth.",
    accent: "text-cyan-400",
    glow: "bg-cyan-500/15 border-cyan-500/30",
  },
  {
    icon: Shield,
    title: "Vetted Quality",
    desc: "Structured evaluation ensures real-world expertise, not just credentials.",
    accent: "text-emerald-400",
    glow: "bg-emerald-500/15 border-emerald-500/30",
  },
  {
    icon: Star,
    title: "Outcome Focused",
    desc: "Clear milestones, transparent delivery, and measurable impact.",
    accent: "text-violet-400",
    glow: "bg-violet-500/15 border-violet-500/30",
  },
];

const clientBenefits = [
  {
    icon: Users,
    title: "Curated shortlists",
    desc: "Receive 1 to 3 expert profiles aligned to your goals, not generic resumes.",
  },
  {
    icon: Shield,
    title: "Risk-managed hiring",
    desc: "Background checks, reference verification, and capability screening.",
  },
  {
    icon: Zap,
    title: "Faster time-to-value",
    desc: "Start in days with clear expectations and aligned deliverables.",
  },
];

const expertBenefits = [
  {
    icon: Star,
    title: "Premium opportunities",
    desc: "High-quality projects from ambitious teams and leading brands.",
  },
  {
    icon: Clock,
    title: "Flexible engagements",
    desc: "Choose the projects, timelines, and working styles that fit you.",
  },
  {
    icon: Shield,
    title: "Trusted platform",
    desc: "Secure payments, transparent scope, and ongoing support.",
  },
];

const stats = [
  { value: "5", label: "Core expert capabilities" },
  { value: "3", label: "Role-based dashboards" },
  { value: "4", label: "Public job feeds aggregated" },
  { value: "MIT", label: "Open-source license" },
];

const WhyUsPage = () => {
  return (
    <main className="min-h-screen bg-[#05070f] text-white">
      {/* Hero – layered gradient background */}
      <section className="relative min-h-[85vh] flex flex-col overflow-hidden">
        <motion.div
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.6, ease: "easeOut" }}
        >
          <div className="absolute inset-0 bg-[#05070f]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(56,189,248,0.28),_transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,_rgba(16,185,129,0.22),_transparent_55%)]" />
          <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:80px_80px]" />
          <motion.div
            className="absolute -top-24 left-1/2 h-96 w-[38rem] -translate-x-1/2 rounded-full bg-cyan-500/20 blur-[120px]"
            animate={{ y: [0, 18, 0], scale: [1, 1.05, 1] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute -bottom-28 right-[-6rem] h-96 w-96 rounded-full bg-violet-500/20 blur-[120px]"
            animate={{ y: [0, -14, 0], scale: [1, 1.08, 1] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          />
        </motion.div>
        <div className="absolute inset-0 bg-black/55" />

        <div className="container mx-auto px-4 md:px-6 lg:px-8 pt-16 md:pt-20 pb-10 relative z-10 flex-1">
          <div className="max-w-4xl mx-auto flex flex-col items-center min-h-[50vh]">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center"
            >
              <span className="inline-block text-[0.65rem] sm:text-xs font-semibold tracking-[0.26em] text-neutral-400 uppercase mb-6">
                The Difference
              </span>
              <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-6xl xl:text-7xl font-serif font-light leading-[1.08] tracking-tight mb-6">
                The trusted <span className="text-cyan-400">match</span> between
                <br className="hidden sm:block" /> ambition and elite expertise.
              </h1>
              <p className="text-base sm:text-lg md:text-xl text-neutral-400 max-w-2xl mx-auto mb-8">
                The platform blends rigorous vetting with AI precision to deliver the
                right experts and projects faster, with clear outcomes.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center w-full sm:w-auto">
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
        </div>
      </section>

      {/* Value props */}
      <section className="relative py-12 sm:py-16 md:py-20">
        <div className="absolute inset-0 bg-gradient-to-b from-[#05070f] via-[#0a0f18] to-[#05070f]" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-5xl mx-auto text-center mb-10 sm:mb-12">
            <span className="inline-block text-[0.65rem] sm:text-xs font-semibold tracking-[0.26em] text-neutral-400 uppercase mb-3 sm:mb-4">
              [ The Advantage ]
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-light text-white leading-tight">
              Built for <span className="text-cyan-400">speed</span>, trust, and
              measurable outcomes.
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {valueProps.map((card, i) => (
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

      {/* Client and Expert Benefits */}
      <section className="relative py-14 sm:py-20 md:py-24 overflow-hidden">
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
                Move fast with <span className="text-cyan-400">confidence</span> and
                vetted expertise.
              </h2>
              <p className="text-neutral-400 text-base sm:text-lg mt-4 sm:mt-6 max-w-xl">
                We handle the hard parts: screening, matching, and alignment, so you
                can focus on delivery.
              </p>
            </motion.div>

            <div className="mt-4 sm:mt-6 space-y-3 sm:space-y-4">
              {clientBenefits.map((step, i) => (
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

          <div className="max-w-6xl mx-auto grid lg:grid-cols-[1fr_1.05fr] gap-10 sm:gap-12 lg:gap-16 items-start mt-12 sm:mt-16">
            <div className="mt-4 sm:mt-6 space-y-3 sm:space-y-4 order-2 lg:order-1">
              {expertBenefits.map((step, i) => (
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
                Build your <span className="text-emerald-400">reputation</span> with
                projects that matter.
              </h2>
              <p className="text-neutral-400 text-base sm:text-lg mt-4 sm:mt-6 max-w-xl">
                Join a network that values expertise, consistency, and real-world
                impact across industries.
              </p>
            </motion.div>
          </div>
        </div>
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
    </main>
  );
};

export default WhyUsPage;