"use client";
import BrandMark from "@/components/BrandMark";

import Image from "next/image";
import { Github } from "lucide-react";
import { AUTHOR, BRAND } from "@/lib/brand";

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-gradient-to-b from-[#05060b] via-[#070914] to-[#05060b] border-t border-white/10 text-neutral-100 mt-8">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-0 w-64 h-64 bg-[radial-gradient(circle_at_center,rgba(231,111,81,0.14),transparent_60%)] blur-3xl opacity-70" />
        <div className="absolute right-0 bottom-0 w-72 h-72 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.12),transparent_60%)] blur-3xl opacity-70" />
      </div>
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandMark className="h-6 w-6 shrink-0" />
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-white">{BRAND.name}</h3>
              <p className="text-xs sm:text-sm text-neutral-400">{BRAND.tagline}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-6 text-neutral-300">
            <a
              href={AUTHOR.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs sm:text-sm hover:text-white transition-colors"
            >
              Built by <span className="text-white">{AUTHOR.name}</span>
            </a>
            <a
              href={BRAND.repositoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs sm:text-sm hover:text-white transition-colors"
            >
              <Github className="h-4 w-4 shrink-0" />
              Source code
            </a>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-white/10 text-center text-xs text-neutral-400">
          © {new Date().getFullYear()} {AUTHOR.name}. Open source under the MIT License.
        </div>
      </div>
    </footer>
  );
}
