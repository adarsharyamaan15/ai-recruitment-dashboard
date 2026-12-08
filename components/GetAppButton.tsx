"use client";

import { usePathname } from "next/navigation";
import { Github } from "lucide-react";
import { BRAND } from "@/lib/brand";

// Pages that already pin their own controls to the bottom-right corner.
const RAISED_ON = [/^\/admin-dashboard\/?$/, /^\/provider-dashboard\/?$/];

/** Small floating link to the GitHub repository, shown on every page. */
export default function GetAppButton() {
  const pathname = usePathname() ?? "";
  const raised = RAISED_ON.some((pattern) => pattern.test(pathname));

  return (
    <a
      href={BRAND.repositoryUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Get ${BRAND.name} on GitHub`}
      className={`group fixed right-4 z-40 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/80 px-3 py-1.5 text-xs font-medium text-white/90 shadow-lg shadow-black/30 backdrop-blur-md transition-all duration-200 hover:border-[#E76F51]/60 hover:text-white print:hidden ${
        raised ? "bottom-24" : "bottom-4"
      }`}
    >
      <Github className="h-3.5 w-3.5" aria-hidden="true" />
      Get the app
      <span className="h-1.5 w-1.5 rounded-full bg-[#E76F51] transition-transform duration-200 group-hover:scale-125" aria-hidden="true" />
    </a>
  );
}
