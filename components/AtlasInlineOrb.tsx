"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";

const AudioWaveVisualizer = dynamic(
  () => import("@/components/interview/AudioWaveVisualizer").then((m) => m.default),
  { ssr: false }
);

/**
 * AtlasInlineOrb – compact orb + "Click me" bubble for landing sections.
 * Reuses the Atlas bot visual and simple speech behaviour without its own section/copy.
 */
export default function AtlasInlineOrb() {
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

  // Subtle idle pulse so the visualizer feels alive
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
    const text = "Hi, I'm Atlas. Ready for an interview?";
    let spoke = false;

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
    <div
      ref={orbRef}
      className="relative flex-shrink-0 cursor-pointer flex items-center justify-center"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleSpeak}
    >
      <motion.div
        className="relative w-44 h-44 sm:w-52 sm:h-52 rounded-full overflow-hidden border border-[#E76F51]/30 shadow-[0_0_40px_rgba(231,111,81,0.18)]"
        initial={{ scale: 0.9, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        whileHover={{ scale: 1.05 }}
      >
        <div className="absolute inset-0 bg-[#0a0e14]" />
        <div className="absolute inset-0 w-full h-full">
          <AudioWaveVisualizer state="idle" audioLevel={idlePulse} className="w-full h-full" />
        </div>
      </motion.div>

      <AnimatePresence>
        {showHi && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.9 }}
            transition={{ duration: 0.25 }}
            className="absolute -top-3 left-1/2 -translate-x-1/2 -translate-y-full whitespace-nowrap"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E76F51]/20 border border-[#E76F51]/40 px-4 py-2 text-white text-xs sm:text-sm font-medium shadow-lg">
              {isSpeaking ? "Speaking..." : "Click to talk"}
            </span>
            <span
              className="absolute left-1/2 -translate-x-1/2 -bottom-1.5 w-0 h-0 border-l-8 border-r-8 border-t-8 border-l-transparent border-r-transparent border-t-[#E76F51]/30"
              aria-hidden
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

