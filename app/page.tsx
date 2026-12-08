"use client";
import BrandMark from "@/components/BrandMark";
import { AUTHOR, BRAND } from "@/lib/brand";
import { useEffect } from "react";
import HeroSection from "@/components/heroSection";
import HeroSearch from "@/components/HeroSearch";
import CaseStudySplitSection from "@/components/CaseStudySplitSection";
import AiInterviewSection from "@/components/AiInterviewSection";
import ForClientsTalent from "@/components/forClientsTalent";
import HowItWorksSection from "@/components/howItWorksSection";
import FAQSection from "@/components/faqSection";
import Link from "next/link";
import Image from "next/image";
import { Github, Mail } from "lucide-react";
import { trackPageView } from "@/lib/metaClientTracking";

export default function Home() {
  // Open-source stack this project is built on (plain text: no third-party logos are bundled).
  const techStack = [
    "Next.js",
    "React",
    "TypeScript",
    "PostgreSQL",
    "Prisma",
    "OpenAI",
    "Tailwind CSS",
  ];

  useEffect(() => {
    trackPageView({ content_name: "Landing", page_category: "marketing" });
  }, []);

  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Landing Sections */}
      <HeroSection>
        <HeroSearch />
      </HeroSection>
      {/* Soft dark fade between hero and vetting section */}
      <div
        aria-hidden
        className="h-16 bg-gradient-to-b from-black via-[#05070f] to-[#070b14]"
      />
      <CaseStudySplitSection />

      {/* Fade into AI interview bot section */}
      <div
        aria-hidden
        className="h-12 bg-gradient-to-b from-[#070b14] via-[#05070f] to-black"
      />
      <AiInterviewSection />

      {/* Fade between AI interview and how-it-works sections */}
      <div
        aria-hidden
        className="h-10 bg-gradient-to-b from-black via-[#05070f] to-[#05060b]"
      />

      <div id="how-it-works">
        <HowItWorksSection />
      </div>

      {/* Fade between how-it-works and for-clients sections */}
      <div
        aria-hidden
        className="h-16 bg-gradient-to-b from-[#05060b] via-[#05070f] to-[#05060b]"
      />

      <div id="for-clients">
        <div id="for-talents">
          <ForClientsTalent />
        </div>
      </div>

      {/* Fade between for-clients and FAQ sections */}
      <div
        aria-hidden
        className="h-16 bg-gradient-to-b from-[#05060b] via-[#05060b] to-[#05070f]"
      />
      {/* FAQ Section */}
      <FAQSection />
      {/* Fade between FAQ and footer */}
      <div
        aria-hidden
        className="h-14 bg-gradient-to-b from-[#05060c] via-[#05060b] to-[#05060b]"
      />
      {/* Footer */}
      <footer className="relative overflow-hidden mt-0 bg-gradient-to-b from-[#05060b] via-[#070914] to-[#05060b] text-neutral-100">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-32 top-0 h-72 w-72 bg-[radial-gradient(circle_at_center,rgba(231,111,81,0.2),transparent_60%)] blur-3xl opacity-70" />
          <div className="absolute right-0 bottom-0 h-80 w-80 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.18),transparent_60%)] blur-3xl opacity-70" />
        </div>
        <div className="relative z-10 container mx-auto px-4 py-16 sm:py-20">
          <div className="max-w-7xl mx-auto rounded-[32px] border border-white/10 bg-[#050814]/95 px-6 py-10 sm:px-12 sm:py-14 shadow-[0_40px_120px_-70px_rgba(0,0,0,1)]">
            <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
              {/* Left: navigation columns */}
              <div className="grid grid-cols-2 gap-8 sm:gap-10 lg:grid-cols-3 text-sm">
                <div className="space-y-3">
                  <p className="text-[11px] font-semibold tracking-[0.28em] uppercase text-neutral-400">
                    Product
                  </p>
                  <ul className="space-y-2 text-neutral-300">
                    <li>
                      <Link href="/how-it-works" className="hover:text-[#E76F51] transition-colors">
                        How it works
                      </Link>
                    </li>
                    <li>
                      <Link href="/select-role?mode=signup" className="hover:text-[#E76F51] transition-colors">
                        For clients
                      </Link>
                    </li>
                    <li>
                      <Link href="/select-role?mode=signup" className="hover:text-[#E76F51] transition-colors">
                        For experts
                      </Link>
                    </li>
                    <li>
                      <Link href="/why-us" className="hover:text-[#E76F51] transition-colors">
                        Why us
                      </Link>
                    </li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <p className="text-[11px] font-semibold tracking-[0.28em] uppercase text-neutral-400">
                    Project
                  </p>
                  <ul className="space-y-2 text-neutral-300">
                    <li>
                      <Link href="/about-us" className="hover:text-[#E76F51] transition-colors">
                        About us
                      </Link>
                    </li>
                    <li>
                      <Link href="/help-center" className="hover:text-[#E76F51] transition-colors">
                        Help center
                      </Link>
                    </li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <p className="text-[11px] font-semibold tracking-[0.28em] uppercase text-neutral-400">
                    Legal
                  </p>
                  <ul className="space-y-2 text-neutral-300">
                    <li>
                      <Link href="/privacy-policy" className="hover:text-[#E76F51] transition-colors">
                        Privacy policy
                      </Link>
                    </li>
                    <li>
                      <Link href="/terms" className="hover:text-[#E76F51] transition-colors">
                        Terms of service
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Center: headline */}
              <div className="flex-1 flex flex-col items-start lg:items-center gap-6 text-left lg:text-center">
                <Link
                  href="/"
                  className="flex items-center gap-2 text-xl font-semibold text-white"
                >
                  <BrandMark className="h-6 w-6 shrink-0" />
                  {BRAND.name}
                </Link>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-light leading-tight tracking-tight">
                  Never miss the <span className="text-[#E76F51]">right expert</span> for your next move.
                </h2>
                <p className="text-sm sm:text-base text-neutral-400 max-w-md">
                  Describe the work and get an AI-ranked shortlist of vetted experts, with reasons for every
                  match.
                </p>
              </div>

              {/* Right: connect */}
              <div className="space-y-3 text-sm w-full max-w-[180px] lg:text-right">
                <p className="text-[11px] font-semibold tracking-[0.28em] uppercase text-neutral-400">
                  Connect
                </p>
                <div className="flex gap-3 lg:justify-end">
                  <a
                    href={BRAND.repositoryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Source code on GitHub"
                    className="text-neutral-300 hover:text-white inline-flex items-center justify-center transition-colors"
                  >
                    <Github className="w-[22px] h-[22px]" />
                  </a>
                </div>
                <p className="text-xs text-neutral-400">
                  Built by{" "}
                  <a
                    href={AUTHOR.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-neutral-200 hover:text-[#E76F51] transition-colors"
                  >
                    {AUTHOR.name}
                  </a>
                </p>
              </div>
            </div>

            {/* Tech carousel */}
            <div className="mt-8 sm:mt-10">
              <div className="relative overflow-hidden py-2 sm:py-3">
                <div className="flex items-center gap-6 sm:gap-8 md:gap-10 whitespace-nowrap animate-infinite-scroll">
                  {[0, 1, 2].map((group) =>
                    techStack.map((item) => (
                      <span
                        key={`${group}-${item}`}
                        className="flex-shrink-0 text-xs sm:text-sm md:text-base font-semibold tracking-[0.24em] uppercase text-[#E76F51]"
                      >
                        {item}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
              <p>
                © {new Date().getFullYear()} {AUTHOR.name}. Open source under the MIT License.
              </p>
              <a
                href={BRAND.repositoryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-neutral-300 transition-colors"
              >
                github.com/{AUTHOR.githubHandle}/ai-recruitment-dashboard
              </a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
