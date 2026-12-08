import type { SVGProps } from "react";

/**
 * Monoline brand mark: an open "A" whose apex is a coral match point.
 * Strokes use `currentColor`, so the mark follows the surrounding text colour
 * and stays crisp at any size.
 */
export default function BrandMark({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...props}
    >
      <path
        d="M6.5 25.5 14 10.8M25.5 25.5 18 10.8M11.2 19.5h9.6"
        stroke="currentColor"
        strokeWidth={2.1}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={16} cy={6.6} r={2.4} fill="#E76F51" />
    </svg>
  );
}
