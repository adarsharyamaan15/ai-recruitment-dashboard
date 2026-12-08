"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import Image from "next/image";
import { motion, type Variants, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import LandingExpertProfileModal from "./LandingExpertProfileModal";

const CARD_PRESS_DELAY_MS = 180;

/** L-shaped corner bracket for card frame (dark theme) — smaller on mobile */
function CornerBracket({ position }: { position: "tl" | "tr" | "bl" | "br" }) {
  const pos = position === "tl" ? "top-3 left-3 sm:top-4 sm:left-4" : position === "tr" ? "top-3 right-3 sm:top-4 sm:right-4" : position === "bl" ? "bottom-3 left-3 sm:bottom-4 sm:left-4" : "bottom-3 right-3 sm:bottom-4 sm:right-4";
  const border =
    position === "tl" ? "border-t-2 border-l-2 border-white/40 rounded-tl" :
    position === "tr" ? "border-t-2 border-r-2 border-white/40 rounded-tr" :
    position === "bl" ? "border-b-2 border-l-2 border-white/40 rounded-bl" :
    "border-b-2 border-r-2 border-white/40 rounded-br";
  return <div className={`absolute w-4 h-4 sm:w-5 sm:h-5 ${pos} ${border} pointer-events-none border-transparent`} style={{ borderColor: "inherit" }} />;
}

export type ExpertCard = {
  id: string;
  name: string;
  title: string;
  description: string;
  positioningStatement?: string;
  achievements: string[];
  imageUrl: string;
  match: number; // 0-100
  // Enriched provider fields
  coreCapability?: string;
  subSpecialities?: string[];
  industryExpertise?: string[];
  yearsOfExperience?: number;
  languages?: string[];
  engagementType?: string | null;
  generalAvailability?: string | null;
};

type ExpertsGridProps = {
  experts: ExpertCard[];
  /** Optional custom handler when user chooses to match with an expert (overrides default signup route) */
  onMatchOverride?: (expertId: string) => void;
  /** Optional override for grid columns/classes */
  gridClassName?: string;
  /** Layout style for cards */
  layout?: 'default' | 'horizontal' | 'vertical';
};

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.11,
      delayChildren: 0.05,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.98 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", damping: 22, stiffness: 200 } as const,
  },
};

export default function ExpertsGrid({ experts, onMatchOverride, gridClassName, layout = 'default' }: ExpertsGridProps) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [selectedExpert, setSelectedExpert] = useState<ExpertCard | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const pressTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const formatDisplayName = (fullName: string): string => {
    const parts = (fullName || '').trim().split(/\s+/);
    if (parts.length === 0) return '';
    if (parts.length === 1) return parts[0];
    const first = parts[0];
    const last = parts.slice(-1)[0];
    return `${first.charAt(0)}. ${last}`;
  };

  const clearPressTimeout = useCallback(() => {
    if (pressTimeoutRef.current) {
      clearTimeout(pressTimeoutRef.current);
      pressTimeoutRef.current = null;
    }
  }, []);

  const handleCardClick = useCallback((expert: ExpertCard) => {
    clearPressTimeout();
    setActiveCardId(expert.id);
    pressTimeoutRef.current = setTimeout(() => {
      pressTimeoutRef.current = null;
      setSelectedExpert(expert);
      setIsModalOpen(true);
      setActiveCardId(null);
    }, CARD_PRESS_DELAY_MS);
  }, [clearPressTimeout]);

  const handleCardKeyDown = useCallback((e: React.KeyboardEvent, expert: ExpertCard) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleCardClick(expert);
    }
  }, [handleCardClick]);

  useEffect(() => {
    return () => clearPressTimeout();
  }, [clearPressTimeout]);

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedExpert(null);
    clearPressTimeout();
    setActiveCardId(null);
  };

  const handleMatch = (expertId: string) => {
    if (onMatchOverride) {
      onMatchOverride(expertId);
      return;
    }
    // Build intake data payload from stored signup flow if available
    let intakeData: Record<string, any> | null = null;
    try {
      const raw = localStorage.getItem('ard_project_data');
      if (raw) {
        const parsed = JSON.parse(raw);
        const project = parsed?.project || {};
        intakeData = {
          companyName: project?.company?.name || '',
          projectDescription: project?.description || '',
          companyStage: parsed?.companyStage || '',
          serviceType: parsed?.workStyle || '',
          primaryGoals: project?.goals || '',
          targetAudience: project?.audience || '',
          techStack: project?.techStack || '',
          constraints: project?.constraints || '',
          links: project?.links || '',
          startDate: project?.startDate || '',
          endDate: project?.endDate || '',
          // Optional carry-over from intake step if present
          intake: parsed?.intake || null,
        };
      } else {
        // Fallback: legacy cookie used by older intake
        const m = document.cookie.match(/(?:^|; )client_intake_form=([^;]*)/);
        if (m) {
          intakeData = JSON.parse(decodeURIComponent(m[1]));
        }
      }
    } catch {}

    const params = new URLSearchParams();
    params.set('expertId', expertId);
    if (intakeData) {
      try {
        params.set('intakeData', encodeURIComponent(JSON.stringify(intakeData)));
      } catch {}
    }
    router.push(`/signup/consumer/intake-quick?${params.toString()}`);
  };

  const isActive = (id: string) => activeCardId === id;
  const cardTapScale = reducedMotion ? 1 : 1.02;
  const cardTapY = reducedMotion ? 0 : -4;
  const cardLiftShadow = reducedMotion ? "0 4px 6px -1px rgb(0 0 0 / 0.1)" : "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)";
  const inactiveOpacity = 0.6;
  const inactiveScale = reducedMotion ? 1 : 0.995;

  const cardHeightClass =
    layout === "horizontal"
      ? "min-h-[300px] h-[320px] sm:min-h-[340px] sm:h-[382px] md:h-[382px] w-full"
      : layout === "vertical"
        ? "min-h-[380px] h-[400px] sm:min-h-[420px] sm:h-[488px] md:h-[488px] w-full"
        : "min-h-[280px] sm:min-h-[320px] h-full w-full";

  return (
    <>
    <motion.div
      className={cn(
        "w-full",
        gridClassName ?? "grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-4 md:gap-5 lg:grid-cols-4"
      )}
      variants={containerVariants}
      initial="hidden"
      animate="show"
    >
      {experts.map((e) => (
        <motion.div key={e.id} variants={itemVariants} className={cardHeightClass}>
          <motion.div
            role="button"
            tabIndex={0}
            aria-label={`View profile of ${e.name}`}
            className="h-full w-full rounded-2xl sm:rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 cursor-pointer touch-manipulation"
            onClick={() => handleCardClick(e)}
            onKeyDown={(ev) => handleCardKeyDown(ev, e)}
            initial={false}
            animate={{
              scale: isActive(e.id) ? cardTapScale : activeCardId != null ? inactiveScale : 1,
              y: isActive(e.id) ? cardTapY : 0,
              opacity: activeCardId != null && !isActive(e.id) ? inactiveOpacity : 1,
              boxShadow: isActive(e.id) ? cardLiftShadow : "0 1px 3px 0 rgb(0 0 0 / 0.1)",
            }}
            transition={{ type: "spring", stiffness: 400, damping: 30, opacity: { duration: 0.15 } }}
            whileHover={reducedMotion ? undefined : { scale: 1.01, y: -2 }}
            whileTap={reducedMotion ? undefined : { scale: 1.02, y: -2 }}
          >
          <div className="group relative h-full w-full rounded-xl sm:rounded-2xl overflow-hidden border border-white/10 bg-zinc-900/90 backdrop-blur-sm shadow-xl cursor-pointer min-h-[260px] sm:min-h-[340px] md:min-h-[380px]">
            {/* Corner brackets */}
            <CornerBracket position="tl" />
            <CornerBracket position="tr" />
            <CornerBracket position="bl" />
            <CornerBracket position="br" />

            <div className="relative h-full flex flex-col gap-2 sm:gap-3 md:gap-4 p-4 sm:p-5 lg:p-6">
              {/* Row: Expert label + first name (left) | Image (right) */}
              {(() => {
                const parts = (e.name || "").trim().split(/\s+/).filter(Boolean);
                const firstName = parts[0] ?? "";
                const lastName = parts.slice(1).join(" ");
                return (
                  <>
                    <div className="flex flex-row items-end justify-between gap-3 sm:gap-4 flex-shrink-0 min-h-[72px] sm:min-h-24 md:min-h-28 lg:min-h-32">
                      <div className="flex flex-col justify-between flex-1 min-w-0 pr-2 min-h-[72px] sm:min-h-24 md:min-h-28 lg:min-h-32">
                        <p className="text-[10px] sm:text-xs uppercase tracking-[0.15em] sm:tracking-[0.2em] text-gray-400 font-medium">
                          Expert
                        </p>
                        {(firstName || !lastName) ? (
                          <h3 className="text-base sm:text-lg md:text-xl lg:text-2xl font-bold text-white uppercase tracking-wide sm:tracking-widest leading-tight mt-auto line-clamp-1">
                            {firstName || "Expert"}
                          </h3>
                        ) : null}
                      </div>
                      <div className="relative flex-shrink-0 w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-32 lg:h-32 rounded-xl sm:rounded-2xl overflow-hidden bg-zinc-800/80 border border-white/10 flex items-center justify-center">
                        {(() => {
                          const safeSrc = (e.imageUrl && e.imageUrl.trim() && e.imageUrl !== "/images/person1.png")
                            ? e.imageUrl
                            : "/images/person1.png";
                          return (
                            <Image
                              src={safeSrc}
                              alt={e.name}
                              fill
                              sizes="(max-width: 640px) 96px, (max-width: 1024px) 112px, 128px"
                              className="object-cover transition-transform duration-300 group-hover:scale-105"
                              priority={false}
                            />
                          );
                        })()}
                      </div>
                    </div>
                    {/* Last name below the image */}
                    {lastName ? (
                      <h3 className="text-base sm:text-lg md:text-xl lg:text-2xl font-bold text-white uppercase tracking-wide sm:tracking-widest leading-tight line-clamp-2 w-full flex-shrink-0">
                        {lastName}
                      </h3>
                    ) : null}
                  </>
                );
              })()}
              {/* Positioning statement snippet (short pitch) */}
              <p className="text-xs sm:text-sm text-gray-400 leading-relaxed line-clamp-3 sm:line-clamp-4 w-full flex-1 min-h-0">
                {(e.positioningStatement || e.description || e.title || "Experienced professional.").trim()}
              </p>
            </div>
          </div>
          </motion.div>
        </motion.div>
      ))}
    </motion.div>
    
    {/* Expert Profile Modal */}
    <LandingExpertProfileModal
      isOpen={isModalOpen}
      onClose={handleCloseModal}
      expert={selectedExpert}
      onMatch={handleMatch}
    />
    </>
  );
}


