"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { Bot, Briefcase, ClipboardCheck, MessagesSquare, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AUTHOR, BRAND } from "@/lib/brand";

const capabilities = [
  {
    icon: Sparkles,
    title: "AI matchmaking",
    body: "Clients describe the work in plain language; a hybrid scorer filters approved expert profiles and an LLM ranks them with specific reasons.",
  },
  {
    icon: ClipboardCheck,
    title: "Structured vetting",
    body: "A multi-step expert application captures experience, domains, skills, rates and a CV, followed by admin approval.",
  },
  {
    icon: Bot,
    title: "AI screening interviews",
    body: "Voice or text interviews that ask role-specific questions, apply guardrails and summarise answers for reviewers.",
  },
  {
    icon: Briefcase,
    title: "Jobs board",
    body: "Client-posted roles alongside remote listings aggregated from public job APIs, with applications tracked in one place.",
  },
  {
    icon: MessagesSquare,
    title: "Engagement workspace",
    body: "Real-time chat, project proposals, deliverables, timesheets and worksheets shared between clients and experts.",
  },
  {
    icon: ShieldCheck,
    title: "Admin console",
    body: "Approve experts, manage users and projects, review CVs, send email broadcasts and monitor payments.",
  },
];

const AboutUsPage = () => {
  return (
    <main className="min-h-screen bg-[#05070f] text-white">
      <section className="relative min-h-[70vh] flex flex-col overflow-hidden">
        <motion.div
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.4, ease: "easeOut" }}
        >
          <Image
            src="/images/world-map.jpg"
            alt=""
            fill
            priority
            className="object-cover object-center"
          />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/80 to-[#05070f]/95" />

        <div className="container mx-auto px-4 md:px-6 lg:px-8 pt-28 md:pt-32 pb-12 relative z-10 flex-1">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto text-center"
          >
            <span className="inline-block text-xs font-semibold tracking-[0.24em] text-neutral-400 uppercase mb-6">
              About this project
            </span>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-serif font-light leading-[1.08] tracking-tight mb-6">
              {BRAND.name}
            </h1>
            <p className="text-lg md:text-xl text-neutral-300 max-w-2xl mx-auto mb-8">
              An open-source platform for matching clients with vetted experts, from the first brief to
              screening, engagement and payout. Free to download, modify and self-host.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" className="gap-2 bg-[#facc15] hover:bg-[#eab308] text-black border-0" asChild>
                <Link href="/ai-matchmaking">Try AI matchmaking</Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="gap-2 border-white/20 text-white hover:bg-white/10 hover:border-white/30"
                asChild
              >
                <a href={BRAND.repositoryUrl} target="_blank" rel="noopener noreferrer">
                  View source on GitHub
                </a>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="relative py-20 border-t border-white/5">
        <div className="container mx-auto px-4 md:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-light leading-tight mb-4">What is included</h2>
            <p className="text-neutral-400 max-w-2xl mb-12">
              Three role-based workspaces (client, expert and administrator) built on Next.js, PostgreSQL and
              optional AI, email, real-time and payment providers.
            </p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {capabilities.map(({ icon: Icon, title, body }, index) => (
                <motion.div
                  key={title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.05 }}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-6"
                >
                  <Icon className="h-6 w-6 text-amber-300 mb-4" />
                  <h3 className="text-lg font-medium mb-2">{title}</h3>
                  <p className="text-sm text-neutral-400 leading-relaxed">{body}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="relative py-20 border-t border-white/5">
        <div className="container mx-auto px-4 md:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <span className="inline-block text-xs font-semibold tracking-[0.24em] text-neutral-400 uppercase mb-4">
              Created by{" "}
              <a href={AUTHOR.githubUrl} target="_blank" rel="noopener noreferrer" className="text-amber-300 hover:text-amber-200">
                {AUTHOR.name}
              </a>
            </span>
            <h2 className="text-3xl md:text-4xl font-light leading-tight mb-4">Built in the open</h2>
            <p className="text-neutral-400 mb-8">
              The project is released under the MIT License. Issues, feature ideas and pull requests are welcome.
              Optional third-party services (OpenAI, Resend, Pusher, Razorpay) are billed by their providers and
              can be left unconfigured.
            </p>
            <Button
              size="lg"
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10 hover:border-white/30"
              asChild
            >
              <a href={BRAND.issuesUrl} target="_blank" rel="noopener noreferrer">Open an issue on GitHub</a>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
};

export default AboutUsPage;
