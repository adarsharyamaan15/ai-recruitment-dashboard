 "use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FileCheck, Users, Award } from "lucide-react";
import AtlasBot from "@/components/AtlasBot";
import VetStatsSection from "@/components/VetStatsSection";
import Image from "next/image";

const HowWeVetPage = () => {
  return (
    <main className="min-h-screen bg-[#05070f] text-white">
      {/* Hero – orb light background */}
      <section className="relative min-h-[90vh] flex flex-col overflow-hidden">
        <motion.div
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.6, ease: "easeOut" }}
        >
          <Image
            src="/images/orb.png"
            alt="Orb light background"
            fill
            priority
            className="object-cover object-[50%_80%]"
          />
        </motion.div>
        <div className="absolute inset-0 bg-black/40" />

        <div className="container mx-auto px-4 md:px-6 lg:px-8 pt-16 md:pt-20 pb-8 relative z-10 flex-1">
          <div className="max-w-4xl mx-auto flex flex-col items-center min-h-[50vh]">
            {/* Left: headline + subtext */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center"
            >
              <span className="inline-block text-xs font-semibold tracking-[0.2em] text-neutral-400 uppercase mb-6">
                How We Vet
              </span>
              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-6xl xl:text-7xl font-serif font-light leading-[1.08] tracking-tight mb-6">
                Experience vetting <br className="hidden sm:block" />
                like never before
              </h1>
              <p className="text-lg md:text-xl text-neutral-400 max-w-xl mx-auto lg:mx-0 mb-8">
                Manage risk, quality, and outcomes through a structured, consistent, and
                transparent expert screening process.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats + bar chart */}
      <VetStatsSection />

      {/* Atlas – interview bot */}
      <AtlasBot />

      {/* 4-step journey – editorial layout */}
      <section className="relative py-20 md:py-28 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#05070f] via-[#070b12] to-[#05070f]" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-[1.1fr_1fr] gap-12 lg:gap-16 items-start">
            {/* Left: large editorial heading */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <span className="inline-block text-xs font-semibold tracking-[0.28em] text-neutral-400 uppercase mb-6">
                [ The Process ]
              </span>
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-light text-white leading-[1.12] tracking-tight">
                The <span className="text-cyan-400">framework</span> for vetting,
                built for <span className="text-cyan-400">trust</span> and outcomes.
              </h2>
              <p className="text-neutral-400 text-lg mt-6 max-w-xl">
                Every expert passes a consistent, multi-stage review designed to surface
                real-world performance, not just credentials.
              </p>
            </motion.div>

            {/* Right: stacked cards */}
            <div className="space-y-4">
              {[
                {
                  icon: FileCheck,
                  title: "Initial Screening",
                  desc: "We review credentials, experience, and past achievements so every candidate meets our bar.",
                },
                {
                  icon: Award,
                  title: "Technical Assessment",
                  desc: "Rigorous evaluations and in-depth interviews test knowledge, problem-solving, and real-world application.",
                },
                {
                  icon: Users,
                  title: "Reference Verification",
                  desc: "We speak with previous clients and colleagues to verify experience and working style.",
                },
                {
                  icon: CheckCircle2,
                  title: "Final Approval",
                  desc: "Only after passing all stages do experts join the platform. No shortcuts.",
                },
              ].map((step, i) => (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 md:p-6"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                      <step.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-1">{step.title}</h3>
                      <p className="text-neutral-400 text-sm leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative py-20 border-t border-white/5">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl font-light text-white mb-4">
              Ready to join our elite network?
            </h2>
            <p className="text-neutral-400 mb-8 max-w-md mx-auto">
              Whether you need vetted experts or you are one, we're here.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                className="gap-2 bg-[#facc15] hover:bg-[#eab308] text-black border-0"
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
                className="gap-2 border-white/20 text-white hover:bg-white/10 hover:border-white/30"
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

export default HowWeVetPage;
