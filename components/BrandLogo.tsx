import Link from "next/link";
import BrandMark from "@/components/BrandMark";
import { BRAND } from "@/lib/brand";

interface BrandLogoProps {
  /** "dark" renders dark text for light backgrounds; "light" the reverse. */
  variant?: "light" | "dark";
}

/** Absolutely positioned logo used at the top-left of auth and onboarding screens. */
export default function BrandLogo({ variant = "dark" }: BrandLogoProps) {
  return (
    <Link
      href="/"
      aria-label={`${BRAND.name} home`}
      className={`absolute top-6 left-6 sm:left-10 z-50 flex items-center gap-2 ${
        variant === "dark" ? "text-neutral-900" : "text-white"
      }`}
    >
      <BrandWordmark />
    </Link>
  );
}

/** Mark plus name, sized for navigation bars. Inherits text colour. */
export function BrandWordmark({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <BrandMark className="h-6 w-6 shrink-0" />
      <span className="text-[15px] font-medium tracking-tight whitespace-nowrap leading-none">
        {compact ? BRAND.shortName : BRAND.name}
      </span>
    </span>
  );
}
