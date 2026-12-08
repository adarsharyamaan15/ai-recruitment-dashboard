import { Button } from "@/components/ui/button";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import Link from "next/link";

/**
 * ForClientsTalent: Animated two-column section with parallax and hover effects.
 */
export default function ForClientsTalent() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  // Parallax: For Clients moves slower, For Talent moves faster
  const clientsY = useTransform(scrollYProgress, [0, 1], [0, 40]);

  return (
    <section
      className="w-full py-12 md:py-18 bg-gradient-to-b from-[#0b0b0f] via-[#0d0d12] to-[#0a0b0f] text-neutral-100"
      ref={ref}
    >
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 rounded-2xl overflow-hidden border border-white/10 bg-neutral-900/50 backdrop-blur-sm divide-y md:divide-y-0 md:divide-x divide-white/10 shadow-[0_18px_80px_-40px_rgba(0,0,0,0.9)]">
          {/* For Clients */}
          <motion.div
            className="flex flex-col gap-6 p-8 md:p-10 bg-gradient-to-br from-[#121218] via-[#0f0f15] to-[#0c0c12]"
            style={{ y: clientsY }}
            initial={{ opacity: 0, x: -60 }}
            whileInView={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -60 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          >
            <span className="text-xs font-semibold text-neutral-400 mb-1 uppercase tracking-[0.24em]">
              For Clients
            </span>
            <h2 className="font-light text-2xl sm:text-3xl md:text-4xl lg:text-5xl text-white leading-[1.1] tracking-tight mb-2">
              Hire with Confidence.<br className='hidden md:block'/><span className="text-xl sm:text-2xl md:text-3xl lg:text-4xl">Scale with Expertise</span>
            </h2>
            <p className="text-lg md:text-xl text-neutral-300 mb-2">
              Get access to top-tier talent: domain specialists and industry experts, all vetted through a rigorous multi-stage process. Whether it's a strategic project or urgent intervention.
            </p>
            <ul className="list-disc pl-5 space-y-1 text-base text-neutral-300 mb-2">
              <li>Handpicked consultants across domains</li>
              <li>Strict vetting & background checks</li>
              <li>Project-based or part-time engagement</li>
              <li>Transparent pricing & flexible engagement models</li>
            </ul>
            <Button
              className="mt-2 w-full sm:w-auto bg-[#facc15] hover:bg-[#eab308] text-black font-semibold rounded-lg shadow-lg shadow-[#facc15]/30 border border-white/10 text-base px-8 py-3 transition-all duration-300 hover:scale-[1.04] hover:shadow-xl"
              asChild
            >
              <Link href="/signup/consumer">
                Post a Requirement
              </Link>
            </Button>
          </motion.div>
          {/* For Talent */}
          <motion.div
            className="flex flex-col gap-6 p-8 md:p-10 md:mt-5 bg-gradient-to-bl from-[#0f0f14] via-[#0c0c12] to-[#0a0a10]"
            initial={{ opacity: 0, x: 60 }}
            whileInView={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 60 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          >
            <span className="text-xs font-semibold text-neutral-400 mb-1 uppercase tracking-[0.24em]">
              For Expert
            </span>
            <h2 className="font-light text-2xl sm:text-3xl md:text-4xl lg:text-5xl text-white leading-[1.1] tracking-tight mb-2">
              A Platform Built for Experienced Professionals
            </h2>
            <p className="text-lg md:text-xl text-neutral-300 mb-2">
              You've built your expertise. Now get the opportunities you deserve. The platform connects experienced consultants with high-value projects from top businesses, startups, and global clients easily with a few clicks.
            </p>
            <ul className="list-disc pl-5 space-y-1 text-base text-neutral-300 mb-2">
              <li>Invite only or rigorous application process</li>
              <li>Setting terms and availability</li>
              <li>Backed by NDAs and fair compensation</li>
              <li>Get matched with premium clients</li>
            </ul>
            <Button
              className="mt-3 w-full sm:w-auto bg-white/10 hover:bg-white/15 text-white font-semibold rounded-lg shadow-lg shadow-black/40 border border-white/20 text-base px-8 py-3 transition-all duration-300 hover:scale-[1.04] hover:shadow-xl"
              asChild
            >
              <Link href="/signup/provider">
                Apply to Join
              </Link>
            </Button>
          </motion.div>
        </div>
      </div>
    </section>
  );
} 