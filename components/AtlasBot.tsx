"use client";

import { useRef, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";
const AudioWaveVisualizer = dynamic(
  () => import("@/components/interview/AudioWaveVisualizer").then((m) => m.default),
  { ssr: false }
);

/**
 * Atlas – Our AI interview bot. Circular orb with AudioWaveVisualizer inside.
 * Says "Hi" when the user scrolls into view or hovers over the orb.
 */
export default function AtlasBot() {
  const orbRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [idlePulse, setIdlePulse] = useState(0);
  const showHi = isVisible || isHovered;
  const [isSpeaking, setIsSpeaking] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const el = orbRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setIsVisible(entry.isIntersecting);
        });
      },
      { threshold: 0.4, rootMargin: "0px 0px -10% 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Subtle idle pulse so the visualizer feels alive (no real audio on landing)
  useEffect(() => {
    const start = Date.now();
    const tick = () => {
      const t = (Date.now() - start) / 2000;
      setIdlePulse(0.03 + 0.06 * Math.sin(t) * Math.sin(t * 0.7));
      requestAnimationFrame(tick);
    };
    const id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);

  const handleSpeak = async () => {
    if (typeof window === "undefined") return;
    const text = "Hi! Are you ready for an interview?";
    let spoke = false;

    // Ensure any previous audio is stopped before starting a new one
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    setIsSpeaking(true);

    try {
      const response = await fetch("/api/public/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      if (response.ok) {
        const data: { audioDataUrl?: string } = await response.json();
        if (data.audioDataUrl) {
          const audio = new Audio(data.audioDataUrl);
          audioRef.current = audio;
          setIsSpeaking(true);
          audio.onended = () => setIsSpeaking(false);
          audio.onerror = () => setIsSpeaking(false);
          await audio.play();
          spoke = true;
          return;
        }
      }
    } catch {
      // Fallback to browser speech
    }

    const synth = window.speechSynthesis;
    if (!synth) return;
    if (synth.speaking) synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    synth.speak(utterance);
    spoke = true;

    if (!spoke) {
      setIsSpeaking(false);
    }
  };

  return (
    <section className="relative py-16 md:py-24 overflow-hidden" id="atlas">
      <div className="container mx-auto px-4">
        <div className="max-w-5xl mx-auto flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
          {/* Copy */}
          <div className="lg:max-w-md text-center lg:text-left order-2 lg:order-1">
            <span className="inline-block text-xs font-semibold tracking-[0.2em] text-neutral-400 uppercase mb-4">
              AI-Powered Screening
            </span>
            <h2 className="text-3xl md:text-4xl font-light text-white mb-4">
              Meet <span className="text-cyan-400">Atlas</span>
            </h2>
            <p className="text-neutral-300 leading-relaxed mb-4">
              Our interview bot powers the first step of vetting. Atlas runs structured,
              consistent interviews so we assess every candidate fairly—and at scale.
            </p>
            <p className="text-neutral-400 text-sm leading-relaxed">
              Professional, unbiased, and built to surface the best. That&apos;s how we
              show the world how serious we are about quality.
            </p>
          </div>

          {/* Orb + Hi */}
          <div
            ref={orbRef}
            className="relative flex-shrink-0 order-1 lg:order-2 lg:translate-x-10 cursor-pointer"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={handleSpeak}
          >
            <motion.div
              className="relative w-48 h-48 md:w-56 md:h-56 rounded-full overflow-hidden border border-[#E76F51]/30 shadow-[0_0_40px_rgba(231,111,81,0.12)]"
              initial={{ scale: 0.9, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              whileHover={{ scale: 1.05 }}
            >
              {/* Dark fill behind visualizer */}
              <div className="absolute inset-0 bg-[#0a0e14]" />
              {/* Bot visualizer – wave grid inside orb */}
              <div className="absolute inset-0 w-full h-full">
                <AudioWaveVisualizer
                  state="idle"
                  audioLevel={idlePulse}
                  className="w-full h-full"
                />
              </div>
            </motion.div>

            {/* "Hi" bubble when in view or hovered */}
            <AnimatePresence>
              {showHi && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.9 }}
                  transition={{ duration: 0.25 }}
                  className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E76F51]/20 border border-[#E76F51]/40 px-4 py-2 text-white font-medium shadow-lg">
                    {isSpeaking ? "Speaking..." : "Click me!!"}
                  </span>
                  {/* speech tail */}
                  <span
                    className="absolute left-1/2 -translate-x-1/2 -bottom-1.5 w-0 h-0 border-l-8 border-r-8 border-t-8 border-l-transparent border-r-transparent border-t-[#E76F51]/30"
                    aria-hidden
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
