 "use client";
 
 import { useState, useEffect, useRef, ReactNode } from "react";
 import { cn } from "@/lib/utils";
 import HeroSearch from "@/components/HeroSearch";
 
 // Custom useMediaQuery hook
 function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    if (media.matches !== matches) {
      setMatches(media.matches);
    }

    const listener = () => setMatches(media.matches);
    window.addEventListener("resize", listener);
    return () => window.removeEventListener("resize", listener);
  }, [matches, query]);

  return matches;
}

type HeroSectionProps = {
  children?: ReactNode;
};

export default function HeroSection({ children }: HeroSectionProps) {
  const [isVisible, setIsVisible] = useState(false);
  const isMobile = useMediaQuery("(max-width: 768px)");
  const heroRef = useRef<HTMLDivElement>(null);

  // Set visibility after component mounts for entrance animation
  useEffect(() => {
    setIsVisible(true);
  }, []);

   return (
     <section ref={heroRef} className="w-full min-h-[100vh] flex items-center bg-black relative overflow-hidden">
       {/* Background video */}
       <video
         className="absolute inset-0 w-full h-full object-cover"
         src="/videos/Homepage.mp4"
         autoPlay
         loop
         muted
         playsInline
         preload="auto"
         aria-hidden="true"
       />
       {/* Dark overlay for readability */}
       <div className="absolute inset-0 bg-gradient-to-b from-black via-black/80 to-black/70 pointer-events-none" />
  
      {/* Main content container */}
      <div className="w-full px-4 md:px-10 lg:px-16 xl:px-24 py-12 relative z-10 mt-0 sm:-mt-6 md:-mt-10 lg:-mt-16">
        <div className="flex flex-col items-center justify-center text-center w-full">
           {/* Headline and intro */}
           <div
             className={cn(
               "transition-all duration-1000 w-full",
               isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-12",
             )}
           >
            {/* Heading block */}
            <div className="flex flex-col items-center gap-4 sm:gap-5 mb-8 max-w-3xl mx-auto">
              <span className="inline-flex items-center rounded-full border border-white/30 bg-white/5 px-4 py-1 text-[11px] font-medium tracking-[0.18em] uppercase rainbow-text">
                AI-Driven Expert Matching
              </span>
              <h1 className="hero-heading-gradient text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-serif font-light leading-[1.15] tracking-tight">
                Hire Verified Experts
              </h1>
            </div>

             <p className="text-base sm:text-lg text-white/60 mb-6 sm:mb-8 leading-relaxed max-w-2xl mx-auto">
                
             </p>
             {/* Search box as a separate, wider block */}
             <div
               className={cn(
                  "transition-all duration-1000 delay-300 mt-12 sm:mt-14 w-full max-w-6xl mx-auto",
                 isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6",
               )}
             >
               {children ? children : <HeroSearch />}
             </div>
           </div>
         </div>
       </div>
     </section>
   );
} 