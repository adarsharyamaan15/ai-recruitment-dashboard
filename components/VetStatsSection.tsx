"use client";

import { useRef, useState, useEffect } from "react";
import { motion } from "framer-motion";

const STATS = [
  { label: "Pass rate (top talent only)", platform: 5, others: 45, unit: "%", max: 50 },
  { label: "Avg. verification steps", platform: 4, others: 1.5, unit: " steps", max: 5 },
  { label: "Client satisfaction score", platform: 98, others: 72, unit: "%", max: 100 },
  { label: "Time to verified match", platform: 72, others: 168, unit: "hrs", max: 200 },
];

/**
 * Statistics section: platform experts vs. typical marketplaces (illustrative sample figures), with animated bar chart.
 */
export default function VetStatsSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimated) setHasAnimated(true);
        });
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasAnimated]);

  return (
    <section
      ref={sectionRef}
      className="relative py-16 md:py-24 overflow-hidden border-y border-white/5"
    >
      <div className="container mx-auto px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center space-y-3 mb-12"
        >
          <span className="text-xs font-semibold tracking-[0.24em] text-neutral-400 uppercase">
            The Numbers
          </span>
          <h2 className="text-3xl md:text-4xl font-light text-white">
            Structured vetting vs. open marketplaces
          </h2>
          <p className="text-neutral-400 max-w-2xl mx-auto">
            Illustrative sample figures comparing a structured vetting pipeline with an unvetted
            marketplace. Replace them with metrics from your own deployment.
          </p>
        </motion.div>

        <div className="max-w-6xl mx-auto grid lg:grid-cols-[1fr_1.4fr] gap-10 lg:gap-16 items-center">
          {/* Left: circular expert collage */}
          <div className="relative mx-auto w-full max-w-[360px] aspect-square">
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.6,
                  ease: "easeOut",
                  x: { duration: 6, repeat: Infinity, ease: "easeInOut" },
                }}
                animate={{ x: [0, 4, 0, -4, 0] }}
                whileHover={{ scale: 1.14, y: -6, transition: { duration: 0.15 } }}
                className="w-40 h-40 rounded-full bg-neutral-800/80 border border-white/10 shadow-2xl flex items-center justify-center overflow-hidden"
              >
                <img
                  src="https://i.pravatar.cc/200?img=5"
                  alt="Expert"
                  className="w-32 h-32 rounded-full object-cover border border-white/10"
                  loading="lazy"
                />
              </motion.div>
            </div>
            {[
              { pos: "top-2 left-6 w-12 h-12", src: "https://i.pravatar.cc/120?img=12" },
              { pos: "top-10 right-6 w-10 h-10", src: "https://i.pravatar.cc/120?img=32" },
              { pos: "top-1/2 -translate-y-1/2 left-0 w-14 h-14", src: "https://i.pravatar.cc/120?img=7" },
              { pos: "top-1/2 -translate-y-1/2 right-0 w-12 h-12", src: "https://i.pravatar.cc/120?img=45" },
              { pos: "bottom-6 left-10 w-10 h-10", src: "https://i.pravatar.cc/120?img=18" },
              { pos: "bottom-3 right-10 w-12 h-12", src: "https://i.pravatar.cc/120?img=51" },
              { pos: "bottom-20 left-2 w-9 h-9", src: "https://i.pravatar.cc/120?img=24" },
              { pos: "top-20 right-2 w-9 h-9", src: "https://i.pravatar.cc/120?img=39" },
            ].map((item, idx) => (
              <motion.div
                key={item.pos}
                initial={{ opacity: 0, scale: 0.7 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.45,
                  delay: 0.08 * idx,
                  ease: "easeOut",
                  x: { duration: 5 + idx * 0.4, repeat: Infinity, ease: "easeInOut" },
                }}
                animate={{ x: [0, 3, 0, -3, 0] }}
                whileHover={{ scale: 1.2, y: -6, transition: { duration: 0.15 } }}
                className={`absolute ${item.pos} rounded-full border border-white/10 shadow-lg overflow-hidden bg-neutral-700/80`}
              >
                <img
                  src={item.src}
                  alt="Expert"
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </motion.div>
            ))}
            <div className="absolute inset-0 rounded-full border border-white/5" />
          </div>

          {/* Right: comparisons + graphs */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 md:p-8 space-y-8">
            {STATS.map((item, i) => {
              const max = item.max;
              const platformWidth = Math.min(100, (item.platform / max) * 100);
              const othersWidth = Math.min(100, (item.others / max) * 100);

              return (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-neutral-300">{item.label}</span>
                    <span className="text-neutral-500 text-xs">
                      Platform {item.platform}{item.unit} · Others {item.others}{item.unit}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex justify-between text-xs text-neutral-400 mb-1">
                        <span className="uppercase tracking-[0.12em]">Platform</span>
                        <span className="text-[#E76F51]/90">{item.platform}{item.unit}</span>
                      </div>
                      <div className="h-7 rounded-lg bg-white/5 overflow-hidden">
                        <motion.div
                          className="h-full rounded-lg bg-gradient-to-r from-emerald-500 to-lime-400 flex items-center justify-end pr-2"
                          initial={{ width: 0 }}
                          animate={{ width: hasAnimated ? `${platformWidth}%` : 0 }}
                          transition={{ duration: 1, delay: 0.2 + i * 0.1, ease: "easeOut" }}
                        >
                          <span className="text-xs font-medium text-white drop-shadow-sm hidden sm:inline">
                            {item.platform}{item.unit}
                          </span>
                        </motion.div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs text-neutral-500 mb-1">
                        <span className="uppercase tracking-[0.12em]">Other platforms</span>
                        <span>{item.others}{item.unit}</span>
                      </div>
                      <div className="h-7 rounded-lg bg-white/5 overflow-hidden">
                        <motion.div
                          className="h-full rounded-lg bg-white/10 flex items-center justify-end pr-2"
                          initial={{ width: 0 }}
                          animate={{ width: hasAnimated ? `${othersWidth}%` : 0 }}
                          transition={{ duration: 1, delay: 0.3 + i * 0.1, ease: "easeOut" }}
                        >
                          <span className="text-xs font-medium text-neutral-400 hidden sm:inline">
                            {item.others}{item.unit}
                          </span>
                        </motion.div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
