"use client";

import { motion } from "framer-motion";
import { Sparkles, Bot, Mic, Clock } from "lucide-react";
import AtlasInlineOrb from "@/components/AtlasInlineOrb";

export default function AiInterviewSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#05070f] via-[#04040a] to-black text-neutral-100 py-14 md:py-20">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-[#E76F51]/18 blur-3xl" />
        <div className="absolute right-0 bottom-0 h-80 w-80 rounded-full bg-emerald-400/12 blur-3xl" />
        <div className="absolute inset-x-0 top-1/3 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-40" />
      </div>

      <div className="relative z-10 container mx-auto px-4">
        <div className="max-w-6xl mx-auto grid gap-12 lg:grid-cols-[1.1fr_minmax(0,1fr)] items-center">
          {/* Left: copy */}
          <motion.div
            className="space-y-6"
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium uppercase tracking-[0.24em] text-neutral-300">
              <Sparkles className="h-3 w-3 text-cyan-300" />
              AI INTERVIEW COPILOT
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-[2.9rem] font-light leading-[1.1] tracking-tight text-white">
              Our AI interview bot screens every expert{" "}
              <span className="bg-gradient-to-r from-cyan-300 via-sky-300 to-emerald-200 bg-clip-text text-transparent font-semibold">
                before
              </span>{" "}
              they reach your inbox.
            </h2>
            <p className="text-sm sm:text-base md:text-lg text-neutral-300 max-w-xl">
              Structured, role-specific interviews run 24/7 so your team only sees candidates who have already
              cleared case prompts, communication checks, and scenario-based questions tuned to your brief.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-neutral-200">
              <motion.div
                className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.45, ease: "easeOut", delay: 0.12 }}
                whileHover={{ y: -6, scale: 1.03 }}
              >
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-300">
                  <Bot className="h-4 w-4 text-cyan-300" />
                  Depth
                </div>
                <p className="text-neutral-300">
                  Dynamic, role-aware prompts that adapt to each expert’s background.
                </p>
              </motion.div>
              <motion.div
                className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.45, ease: "easeOut", delay: 0.18 }}
                whileHover={{ y: -6, scale: 1.03 }}
              >
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-300">
                  <Mic className="h-4 w-4 text-cyan-300" />
                  Signals
                </div>
                <p className="text-neutral-300">
                  Scores for clarity, structure, and problem-solving — not just keywords.
                </p>
              </motion.div>
              <motion.div
                className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.45, ease: "easeOut", delay: 0.24 }}
                whileHover={{ y: -6, scale: 1.03 }}
              >
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-300">
                  <Clock className="h-4 w-4 text-cyan-300" />
                  Speed
                </div>
                <p className="text-neutral-300">
                  Shortlists generated in hours, not weeks, without sacrificing quality.
                </p>
              </motion.div>
            </div>

            <div className="text-xs sm:text-sm text-neutral-500">
              Every AI interview is reviewed by a human expert before a profile is shared with you.
            </div>
          </motion.div>

          {/* Right: Atlas bot visual */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="relative"
          >
            <div className="absolute -inset-6 rounded-[32px] bg-[conic-gradient(from_200deg_at_50%_0%,rgba(231,111,81,0.5),rgba(56,189,248,0.4),rgba(94,234,212,0.45),rgba(231,111,81,0.5))] opacity-40 blur-3xl" />
            <div className="relative rounded-[28px] border border-white/12 bg-black/80 shadow-[0_40px_140px_-70px_rgba(0,0,0,1)] px-6 py-8 sm:px-8 sm:py-10 flex flex-col items-center gap-6">
              <AtlasInlineOrb />
              <div className="space-y-3 text-center lg:text-left">
                <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-neutral-400">
                  AI-Powered Screening
                </p>
                <h3 className="text-xl sm:text-2xl font-light text-white">
                  Meet{" "}
                  <span className="bg-gradient-to-r from-cyan-300 via-sky-300 to-emerald-200 bg-clip-text text-transparent font-semibold">
                    Atlas
                  </span>
                </h3>
                <p className="text-sm text-neutral-300">
                  Our interview bot powers the first step of vetting. Atlas runs structured, consistent interviews so
                  we assess every candidate fairly — and at scale.
                </p>
                <p className="text-xs sm:text-sm text-neutral-400">
                  Professional, unbiased, and built to surface the best. That&apos;s how we show the world how serious
                  we are about quality.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

