/**
 * Central product identity.
 *
 * Every user-facing name, URL and contact address should come from here so a
 * self-hosted deployment can be re-branded through environment variables
 * instead of code edits.
 */

const trimSlash = (value: string) => value.replace(/\/+$/, "");

export const BRAND = {
  name: "AI Recruitment Dashboard",
  /** Short label for tight spaces (mobile nav, PWA short_name). */
  shortName: "AI Recruit",
  tagline: "AI-assisted candidate discovery, screening and hiring workflows",
  description:
    "Open-source recruitment dashboard for candidate discovery, AI-assisted matching, structured screening interviews and hiring workflow management.",
  logoPath: "/images/logo.svg",
  ogImagePath: "/og-image.png",
  repositoryUrl: "https://github.com/adarsharyamaan15/ai-recruitment-dashboard",
  /** Where users ask for help or report problems. */
  issuesUrl: "https://github.com/adarsharyamaan15/ai-recruitment-dashboard/issues",
} as const;

/** Creator credit shown across the site. */
export const AUTHOR = {
  name: "Adarsh Aryamaan",
  githubUrl: "https://github.com/adarsharyamaan15",
  githubHandle: "adarsharyamaan15",
} as const;

/** Public base URL of this deployment (no trailing slash). */
export const SITE_URL = trimSlash(
  process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || "http://localhost:3000"
);

/**
 * Sender used for transactional email. Resend's shared `onboarding@resend.dev`
 * sender works without domain verification, but only delivers to the address
 * that owns the Resend account — set EMAIL_FROM to a verified domain sender in
 * production.
 */
export const EMAIL_FROM = process.env.EMAIL_FROM || `${BRAND.name} <onboarding@resend.dev>`;

/**
 * Internal inbox that receives operational alerts (new sign-ups, support
 * tickets, job posts, career applications). Alerts are skipped when unset.
 */
export const ALERTS_EMAIL = process.env.ALERTS_EMAIL || "";

/** Prefix for browser storage keys owned by this app. */
export const STORAGE_PREFIX = "ard_";

/** Build an absolute URL for links that leave the app (emails, OAuth, etc.). */
export const absoluteUrl = (path = "/") => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
