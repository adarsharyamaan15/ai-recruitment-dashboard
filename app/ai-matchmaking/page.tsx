"use client";

import React from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowRight, Cpu, Layers, LineChart, Shield } from "lucide-react";
import AiMatchmakingDemo from "@/components/AiMatchmakingDemo";

const AiMatchmakingPage: React.FC = () => {
  return (
    <main className="min-h-screen bg-[#0a0614] text-white">
      <section className="relative min-h-[88vh] flex flex-col overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(139,92,246,0.35),transparent_55%),radial-gradient(ellipse_60%_50%_at_100%_40%,rgba(217,70,239,0.2),transparent_50%),radial-gradient(ellipse_50%_40%_at_0%_80%,rgba(59,130,246,0.12),transparent_45%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent,rgba(10,6,20,0.92))]" />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
          aria-hidden
        />

        <div className="container mx-auto px-4 md:px-6 lg:px-8 pt-16 md:pt-20 pb-10 relative z-10 flex-1 flex flex-col">
          <div className="max-w-4xl mx-auto flex flex-col items-center text-center flex-1 justify-center min-h-[48vh]">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
            >
              <span className="inline-block text-xs font-semibold tracking-[0.22em] text-violet-300/80 uppercase mb-6">
                AI Matchmaking
              </span>
              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-6xl xl:text-7xl font-serif font-light leading-[1.08] tracking-tight mb-6">
                Experts ranked for your brief,{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-300 via-fuchsia-300 to-violet-200">
                  not just keywords
                </span>
              </h1>
              <p className="text-lg md:text-xl text-violet-200/65 max-w-2xl mx-auto mb-4">
                Hybrid scoring blends domain fit, outcomes, availability, and working style. Below, explore a
                standalone demo that mirrors the live flow with sample matches.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="relative py-14 md:py-20 border-y border-violet-500/10">
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0614] via-violet-950/20 to-[#0a0614]" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-5xl mx-auto grid sm:grid-cols-3 gap-6 md:gap-8">
            {[
              {
                stat: "< 3s",
                label: "Typical ranking pass",
                detail: "Structured signals evaluated in one cohesive pass",
              },
              {
                stat: "Multi-signal",
                label: "Beyond résumé keywords",
                detail: "Goals, constraints, and domain depth shape the shortlist",
              },
              {
                stat: "Explainable",
                label: "Why each expert fits",
                detail: "Plain-language reasons you can share with your team",
              },
            ].map((item, i) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06 }}
                className="rounded-2xl border border-violet-500/15 bg-violet-950/20 px-5 py-6 text-center sm:text-left"
              >
                <p className="text-3xl md:text-4xl font-light text-fuchsia-200/95 mb-1">{item.stat}</p>
                <p className="text-sm font-semibold text-white tracking-tight">{item.label}</p>
                <p className="text-sm text-violet-300/55 mt-2 leading-relaxed">{item.detail}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative py-16 md:py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto mb-10 text-center md:text-left">
            <span className="inline-block text-xs font-semibold tracking-[0.28em] text-violet-400/70 uppercase mb-4">
              [ Live preview ]
            </span>
            <h2 className="text-3xl md:text-4xl font-light text-white leading-tight">
              Walk through the same questions clients answer, then see a{" "}
              <span className="text-fuchsia-300">ranked shortlist</span>.
            </h2>
          </div>
          <div className="max-w-4xl mx-auto">
            <AiMatchmakingDemo />
          </div>
        </div>
      </section>

      <section className="relative py-20 md:py-28 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0614] via-[#10081f] to-[#0a0614]" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-[1fr_1.05fr] gap-12 lg:gap-16 items-start">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <span className="inline-block text-xs font-semibold tracking-[0.28em] text-violet-400/70 uppercase mb-6">
                [ Under the hood ]
              </span>
              <h2 className="text-4xl md:text-5xl font-light text-white leading-[1.12] tracking-tight">
                A <span className="text-fuchsia-400">mesh</span> of models, rules, and human vetting, not a single
                black box.
              </h2>
              <p className="text-violet-200/55 text-lg mt-6 max-w-xl">
                Live matchmaking runs on your real profile and our verified expert graph. This marketing page only
                ships a cosmetic simulator so you can feel the pacing and explanations.
              </p>
            </motion.div>

            <div className="space-y-4">
              {[
                {
                  icon: Cpu,
                  title: "Structured intake",
                  desc: "Captures goals, constraints, stack, and timeline in a consistent schema for scoring.",
                },
                {
                  icon: Layers,
                  title: "Hybrid retrieval",
                  desc: "Combines semantic similarity with hard requirements like budget bands and domains.",
                },
                {
                  icon: LineChart,
                  title: "Ranked shortlist",
                  desc: "Surfaces a small set of high-confidence experts with transparent fit narratives.",
                },
                {
                  icon: Shield,
                  title: "Vetted supply",
                  desc: "Every live recommendation draws from experts who passed the platform's screening. See How We Vet.",
                },
              ].map((step, i) => (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.07 }}
                  className="rounded-2xl border border-violet-500/15 bg-gradient-to-br from-violet-950/30 to-transparent p-5 md:p-6"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 w-11 h-11 rounded-xl bg-fuchsia-500/15 border border-fuchsia-500/35 flex items-center justify-center text-fuchsia-300">
                      <step.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-1">{step.title}</h3>
                      <p className="text-violet-200/55 text-sm leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="relative py-20 border-t border-violet-500/10">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl font-light text-white mb-4">Ready for real matches?</h2>
            <p className="text-violet-200/55 mb-8 max-w-md mx-auto">
              Create an account to run matchmaking on your actual project and message vetted experts.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                className="gap-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white border-0 shadow-lg shadow-violet-900/35"
                asChild
              >
                <Link href="/select-role?mode=signup">
                  Get started
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="gap-2 border-violet-400/30 text-violet-100 hover:bg-violet-500/10 hover:border-violet-300/40"
                asChild
              >
                <Link href="/how-we-vet">
                  How we vet experts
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

export default AiMatchmakingPage;
