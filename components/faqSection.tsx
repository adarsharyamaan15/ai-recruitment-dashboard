"use client";
import { BRAND } from "@/lib/brand";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { motion } from "framer-motion";

// Answers describe how this software works. Operators of a deployment should
// adapt them to their own policies (pricing, guarantees, payout terms).
const clientFaqs = [
  {
    q: "How do I hire an expert here?",
    a: (
      <span>
        <b>1. Describe the work</b><br/>
        Use the AI matchmaking intake (or post a job) to capture the domain, scope, duration, seniority and budget.<br/>
        <b>2. Review AI-ranked matches</b><br/>
        A hybrid scorer combines structured filters (domain, skills, rate, availability) with an LLM relevance pass and explains each match.<br/>
        <b>3. Shortlist and talk</b><br/>
        Save experts, open a chat, and share a project proposal with deliverables and terms.<br/>
        <b>4. Run the engagement</b><br/>
        Track timesheets, worksheets and deliverables from the client dashboard.<br/><br/>
      </span>
    ),
  },
  {
    q: "What types of experts can I find?",
    a: (
      <span>
        Expert profiles use five core capabilities (<b>Technology</b>, <b>Strategy</b>, <b>Financial</b>,{" "}
        <b>Marketing</b> and <b>Data and Analytics</b>), each with detailed sub-specialities and industries captured
        during vetting. Service pages also cover creative and entrepreneurship engagements.<br/><br/>
      </span>
    ),
  },
  {
    q: "How are matches ranked?",
    a: (
      <span>
        Matching runs in two stages: a deterministic pre-filter over approved expert profiles, then an AI scoring
        step that returns a match percentage and specific reasons. If no OpenAI key is configured the deterministic
        ranking is used on its own.<br/><br/>
      </span>
    ),
  },
  {
    q: "What engagement models are supported?",
    a: (
      <span>
        Projects can be <b>fixed-scope</b>, <b>monthly retainers</b>, or <b>hourly / daily</b> engagements. Rates,
        platform fee and tax percentages are configurable through environment variables.<br/><br/>
      </span>
    ),
  },
  {
    q: "Do I have to pay through the platform?",
    a: (
      <span>
        Online payments use Razorpay and are optional. Without Razorpay credentials, checkout and payout actions
        return a &quot;payments not configured&quot; error, while the rest of the workflow (matching, chat, proposals,
        timesheets) keeps working.<br/><br/>
      </span>
    ),
  },
];

const providerFaqs = [
  {
    q: "Who can join as an expert?",
    a: (
      <span>
        Any professional can register. Applicants complete a multi-step vetting form (experience, domains, skills,
        CV upload, rates and availability) and an administrator approves or rejects each profile from the admin
        dashboard.<br/><br/>
      </span>
    ),
  },
  {
    q: "What is the vetting process like?",
    a: (
      <span>
        1. <b className='font-bold'>Registration and email verification</b><br/>
        2. <b className='font-bold'>Vetting form</b> covering experience, domain expertise and engagement preferences<br/>
        3. <b className='font-bold'>AI screening interview</b> (optional): a voice or text interview that asks role-specific questions and summarises the answers<br/>
        4. <b className='font-bold'>Admin review</b> before the profile becomes visible to clients<br/><br/>
      </span>
    ),
  },
  {
    q: "How are experts paid?",
    a: (
      <span>
        Clients approve submitted timesheets or deliverables; when Razorpay Route is configured, approved amounts are
        released to the expert&apos;s linked account. Operators can also handle payouts outside the platform.<br/><br/>
      </span>
    ),
  },
  {
    q: "Can I work on multiple projects?",
    a: (
      <span>
        Yes. The expert dashboard lists every active engagement with its own timesheets, deliverables and chat.<br/><br/>
      </span>
    ),
  },
  {
    q: "Can I self-host this platform?",
    a: (
      <span>
        Yes. {BRAND.name} is open source under the MIT License. See the{" "}
        <a href={BRAND.repositoryUrl} target="_blank" rel="noopener noreferrer" className="underline">
          repository
        </a>{" "}
        for installation instructions.<br/><br/>
      </span>
    ),
  },
];

export default function FAQSection() {
  return (
    <section className="w-full py-12 md:py-16 relative overflow-hidden bg-gradient-to-b from-[#05060b] via-[#080a12] to-[#05060c] text-neutral-100">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -left-32 top-10 w-64 h-64 bg-[radial-gradient(circle_at_center,rgba(231,111,81,0.16),transparent_55%)] blur-3xl opacity-70" />
        <div className="absolute right-0 bottom-0 w-80 h-80 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.14),transparent_55%)] blur-3xl opacity-70" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,rgba(255,255,255,0.04),transparent_40%),radial-gradient(circle_at_80%_10%,rgba(231,111,81,0.08),transparent_45%)]" />
      </div>
      <div className="relative z-10 container mx-auto px-4">
        <h2 className="font-light text-2xl sm:text-3xl md:text-4xl lg:text-5xl text-white leading-[1.1] tracking-tight text-center mb-10">
          <span className="font-semibold">Frequently Asked Questions</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* Client FAQs */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm shadow-[0_18px_70px_-40px_rgba(0,0,0,0.9)]"
          >
            <h3 className="font-bold text-xl sm:text-2xl md:text-3xl text-white leading-[1.1] tracking-tight mb-4 text-center">
              For <span className="text-[#E76F51]">Clients</span>
            </h3>
            <Accordion type="single" collapsible className="w-full text-neutral-100">
              {clientFaqs.map((faq, i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 0.98, opacity: 0.8 }}
                  whileInView={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20, duration: 0.5, delay: i * 0.05 }}
                >
                  <AccordionItem value={`client-faq-${i}`} className="border-b border-white/10">
                    <AccordionTrigger className="text-left text-base text-white hover:text-[#E76F51]">
                      {faq.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-neutral-200">{faq.a}</AccordionContent>
                  </AccordionItem>
                </motion.div>
              ))}
            </Accordion>
          </motion.div>
          {/* Provider FAQs */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 50 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.7, ease: "easeOut", delay: 0.1 }}
            className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm shadow-[0_18px_70px_-40px_rgba(0,0,0,0.9)]"
          >
            <h3 className="font-bold text-xl sm:text-2xl md:text-3xl text-white leading-[1.1] tracking-tight mb-4 text-center">
              For <span className="text-[#7C3AED]">Experts</span>
            </h3>
            <Accordion type="single" collapsible className="w-full text-neutral-100">
              {providerFaqs.map((faq, i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 0.98, opacity: 0.8 }}
                  whileInView={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20, duration: 0.5, delay: i * 0.05 }}
                >
                  <AccordionItem value={`provider-faq-${i}`} className="border-b border-white/10">
                    <AccordionTrigger className="text-left text-base text-white hover:text-[#7C3AED]">
                      {faq.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-neutral-200">{faq.a}</AccordionContent>
                  </AccordionItem>
                </motion.div>
              ))}
            </Accordion>
          </motion.div>
        </div>
      </div>
    </section>
  );
}