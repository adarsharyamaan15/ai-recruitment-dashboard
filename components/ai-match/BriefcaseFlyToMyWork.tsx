"use client";

import type { RefObject } from "react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Briefcase } from "lucide-react";

const NAV_TRIGGER_ID = "consumer-nav-my-work-trigger";

type BriefcaseFlyToMyWorkProps = {
  active: boolean;
  /** Element to fly from (e.g. dock “Save to My Work” control). */
  fromRef: RefObject<HTMLButtonElement | null>;
  onComplete: () => void;
};

function readTargetRect(): DOMRect | null {
  if (typeof document === "undefined") return null;
  const el = document.getElementById(NAV_TRIGGER_ID);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) return null;
  return r;
}

function fallbackTargetRect(): DOMRect {
  const w = typeof window !== "undefined" ? window.innerWidth : 400;
  return {
    x: w - 140,
    y: 20,
    width: 44,
    height: 40,
    top: 20,
    right: w - 96,
    bottom: 60,
    left: w - 140,
    toJSON() {
      return this;
    },
  };
}

/**
 * Full-screen overlay: briefcase flies from the dock into the My Work nav control.
 */
export function BriefcaseFlyToMyWork({
  active,
  fromRef,
  onComplete,
}: BriefcaseFlyToMyWorkProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!active) return;
    const fromEl = fromRef.current;
    const r = fromEl?.getBoundingClientRect();
    const delay = !r || r.width < 2 ? 50 : 1100;
    const t = window.setTimeout(() => onComplete(), delay);
    return () => window.clearTimeout(t);
  }, [active, fromRef, onComplete]);

  if (!mounted || typeof document === "undefined" || !active) return null;

  const fromEl = fromRef.current;
  const from = fromEl?.getBoundingClientRect() ?? null;
  const to = readTargetRect() ?? fallbackTargetRect();

  if (!from || from.width < 2) return null;

  const size = 48;
  const half = size / 2;
  const fx = from.left + from.width / 2 - half;
  const fy = from.top + from.height / 2 - half;
  const tx = to.left + to.width / 2 - half;
  const ty = to.top + to.height / 2 - half;

  return createPortal(
    <AnimatePresence>
      {active && (
        <motion.div
          className="fixed pointer-events-none z-[240] flex items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-[0_12px_40px_-8px_rgba(14,165,233,0.55)] border border-white/20"
          style={{ width: size, height: size, left: fx, top: fy }}
          initial={{ x: 0, y: 0, scale: 1, opacity: 1, rotate: -8 }}
          animate={{
            x: tx - fx,
            y: ty - fy,
            scale: 0.55,
            opacity: 0.92,
            rotate: 6,
          }}
          exit={{ opacity: 0, scale: 0.3 }}
          transition={{
            duration: 0.88,
            ease: [0.22, 0.9, 0.28, 1],
          }}
        >
          <Briefcase className="w-6 h-6" strokeWidth={2} />
          <motion.span
            className="absolute inset-0 rounded-xl bg-white/30"
            initial={{ opacity: 0.5, scale: 1 }}
            animate={{ opacity: 0, scale: 1.8 }}
            transition={{ duration: 0.65, ease: "easeOut" }}
          />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
