"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ScanSearch } from "lucide-react";

const STEPS = [
  "Parsing your request",
  "Scoring experts on fit",
  "Preparing insights and pricing context",
];

export default function MatchmakingAnalyzingView() {
  const reduceMotion = useReducedMotion();
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const id = window.setInterval(() => {
      setStepIndex((i) => (i + 1) % STEPS.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, [reduceMotion]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-16">
      <div className="relative mb-10">
        {!reduceMotion ? (
          <>
            <motion.div
              className="absolute inset-0 rounded-full bg-gradient-to-tr from-violet-600/25 to-fuchsia-500/20 blur-3xl scale-150"
              animate={{ opacity: [0.4, 0.75, 0.4], scale: [1, 1.08, 1] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div
              className="relative h-24 w-24 rounded-2xl border border-violet-400/45 bg-zinc-950/80 flex items-center justify-center shadow-[0_0_40px_-8px_rgba(167,139,250,0.5)]"
              animate={{ rotate: [0, 2, -2, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            >
              <ScanSearch className="h-11 w-11 text-fuchsia-400" />
            </motion.div>
            <motion.div
              className="absolute -inset-3 rounded-3xl border border-fuchsia-500/25"
              animate={{ rotate: 360 }}
              transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
            />
          </>
        ) : (
          <div className="relative h-24 w-24 rounded-2xl border border-violet-400/45 bg-zinc-950/80 flex items-center justify-center shadow-[0_0_32px_-8px_rgba(167,139,250,0.45)]">
            <ScanSearch className="h-11 w-11 text-fuchsia-400" />
          </div>
        )}
      </div>

      <h2 className="text-2xl sm:text-3xl font-semibold text-white text-center mb-2">
        Finding your best matches
      </h2>
      <p className="text-violet-300/70 text-center text-sm sm:text-base max-w-md mb-8">
        Our matcher compares your brief with expert profiles, rates, and experience.
      </p>

      <div className="h-8 flex items-center justify-center">
        <p className="text-fuchsia-200/90 text-sm font-medium" key={stepIndex}>
          {STEPS[stepIndex]}
        </p>
      </div>

      {!reduceMotion && (
        <div className="mt-10 flex gap-1.5">
          {STEPS.map((_, i) => (
            <motion.span
              key={i}
              className="h-1.5 rounded-full bg-zinc-700"
              animate={{
                width: i === stepIndex ? 28 : 8,
                backgroundColor:
                  i === stepIndex ? "rgb(192 132 252)" : "rgb(63 63 70)",
              }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
