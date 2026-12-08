/**
 * Expert profile view: types, hasContent checks, and JSON normalizers.
 * Used by LandingExpertProfileModal and any profile display that uses ProviderProfile Json fields.
 */

// --- hasContent (never show empty sections) ---

export function hasStr(val: string | null | undefined): boolean {
  return typeof val === "string" && val.trim().length > 0;
}

/** Map mainDomain/coreCapability to display domain: Technology, Strategy, Marketing, Finance, Creative, or Entrepreneurship. Uses raw value (title-cased) when no mapping exists, so Core is shown whenever either field is filled. */
export function getCoreDomainLabel(mainDomain: string | null | undefined, coreCapability: string | null | undefined): string | null {
  const raw = (mainDomain ?? coreCapability ?? "").trim();
  if (!raw) return null;
  const key = raw.toLowerCase();
  const map: Record<string, string> = {
    tech: "Technology",
    technology: "Technology",
    strategy: "Strategy",
    marketing: "Marketing",
    finance: "Finance",
    finances: "Finance",
    financial: "Finance", // mainDomain from vetting is "FINANCIAL"
    creative: "Creative",
    entrepreneurship: "Entrepreneurship",
  };
  const mapped = map[key];
  if (mapped) return mapped;
  // Approved profiles must have core filled; show raw value title-cased so Core is never empty when data exists
  return raw
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export function hasInt(val: number | null | undefined): boolean {
  return typeof val === "number" && !Number.isNaN(val) && val > 0;
}

export function hasJsonArray(val: unknown): boolean {
  return Array.isArray(val) && val.length > 0;
}

export function hasJsonObject(val: unknown): boolean {
  return val != null && typeof val === "object" && !Array.isArray(val) && Object.keys(val as object).length > 0;
}

/** Safe parse: if value is string, try JSON.parse; otherwise return as-is. */
function safeParseJson<T = unknown>(val: unknown): T | null {
  if (val == null) return null;
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as T;
    } catch {
      return null;
    }
  }
  return val as T;
}

// --- Normalized shapes for rendering ---

export type SkillItem = string | { name: string; level?: string };

export type ExperienceItem = {
  company?: string;
  org?: string;
  employer?: string;
  role?: string;
  position?: string;
  startDate?: string;
  start?: string;
  endDate?: string;
  end?: string;
  description?: string;
  details?: string;
  highlights?: string[];
};

export type ProjectItem = {
  title: string;
  name?: string;
  description?: string;
  link?: string;
  projectName?: string;
};

export type EducationItem = {
  school: string;
  institution?: string;
  degree?: string;
  field?: string;
  startYear?: string;
  endYear?: string;
  start?: string;
  end?: string;
};

export type SocialLink = { platform?: string; url?: string; label?: string } | { website?: string; linkedin?: string; twitter?: string; email?: string };

// --- Normalizers (unknown Json -> safe arrays/objects) ---

const MAX_CHIPS = 6;

/** skills OR subSpecialities OR industryExpertise -> string[] for chips; max 6, then "+N more" count. */
export function asSkillChips(
  skills: unknown,
  subSpecialities: unknown,
  industryExpertise: unknown
): { labels: string[]; moreCount: number } {
  const raw: string[] = [];
  if (Array.isArray(skills)) {
    skills.forEach((s) => {
      if (typeof s === "string" && s.trim()) raw.push(s.trim());
      else if (s && typeof s === "object" && "name" in s && typeof (s as { name: string }).name === "string")
        raw.push((s as { name: string }).name.trim());
    });
  }
  if (Array.isArray(subSpecialities)) {
    subSpecialities.forEach((s) => {
      if (typeof s === "string" && s.trim()) raw.push(s.trim());
    });
  }
  if (Array.isArray(industryExpertise)) {
    industryExpertise.forEach((s) => {
      if (typeof s === "string" && s.trim()) raw.push(s.trim());
    });
  }
  const unique = Array.from(new Set(raw));
  const labels = unique.slice(0, MAX_CHIPS);
  const moreCount = Math.max(0, unique.length - MAX_CHIPS);
  return { labels, moreCount };
}

export function hasAnySkillChips(skills: unknown, subSpecialities: unknown, industryExpertise: unknown): boolean {
  const { labels, moreCount } = asSkillChips(skills, subSpecialities, industryExpertise);
  return labels.length > 0 || moreCount > 0;
}

/** experience Json -> ExperienceItem[]. */
export function asExperienceItems(experience: unknown): ExperienceItem[] {
  const parsed = safeParseJson<ExperienceItem | ExperienceItem[]>(experience);
  if (Array.isArray(parsed)) return parsed.filter((e) => e && (typeof e === "object"));
  if (parsed && typeof parsed === "object") return [parsed];
  return [];
}

/** projectDetails Json -> ProjectItem[]. */
export function asProjectItems(projectDetails: unknown): ProjectItem[] {
  const parsed = safeParseJson<ProjectItem[]>(projectDetails);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((p) => p && (typeof p.title === "string" || typeof (p as { projectName?: string }).projectName === "string"));
}

/** industry or industryExpertise Json -> string[] (industry names). Handles string[] or array of {name/label}. */
export function asIndustryList(industry: unknown): string[] {
  const parsed = safeParseJson<unknown>(industry);
  if (Array.isArray(parsed)) {
    return parsed
      .map((item) => {
        if (typeof item === "string" && item.trim()) return item.trim();
        if (item && typeof item === "object" && "name" in item && typeof (item as { name: string }).name === "string")
          return (item as { name: string }).name.trim();
        if (item && typeof item === "object" && "label" in item && typeof (item as { label: string }).label === "string")
          return (item as { label: string }).label.trim();
        return null;
      })
      .filter((s): s is string => s != null && s.length > 0);
  }
  return [];
}

/** Combined industries for display: industryExpertise (must-fill in vetting) + industry. Deduplicated. */
export function getIndustriesForProfile(industry: unknown, industryExpertise: unknown): string[] {
  const fromExpertise = asIndustryList(industryExpertise);
  const fromIndustry = asIndustryList(industry);
  return Array.from(new Set([...fromExpertise, ...fromIndustry]));
}

/** education Json -> EducationItem[]. */
export function asEducationItems(education: unknown): EducationItem[] {
  const parsed = safeParseJson<EducationItem | EducationItem[]>(education);
  if (Array.isArray(parsed)) return parsed.filter((e) => e && (e.school || (e as { institution?: string }).institution));
  if (parsed && typeof parsed === "object" && (parsed.school || (parsed as { institution?: string }).institution)) return [parsed];
  return [];
}

/** socials Json -> list of { platform, url } or { label, url } for link row. */
export function asSocialLinks(socials: unknown): { platform?: string; label?: string; url: string }[] {
  const parsed = safeParseJson<SocialLink | SocialLink[]>(socials);
  const out: { platform?: string; label?: string; url: string }[] = [];
  if (Array.isArray(parsed)) {
    parsed.forEach((s) => {
      if (!s || typeof s !== "object") return;
      const url = (s as { url?: string }).url ?? (s as { linkedin?: string }).linkedin ?? (s as { website?: string }).website ?? (s as { twitter?: string }).twitter ?? (s as { email?: string }).email;
      if (typeof url === "string" && url.trim()) {
        out.push({
          platform: (s as { platform?: string }).platform,
          label: (s as { label?: string }).label,
          url: url.trim(),
        });
      }
    });
  } else if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, string | undefined>;
    ["website", "linkedin", "twitter", "email"].forEach((key) => {
      if (typeof obj[key] === "string" && obj[key]!.trim()) out.push({ platform: key, url: obj[key]!.trim() });
    });
  }
  return out;
}

// --- Tab content checks (only show tab if section has content) ---

export type TabId = "my-story" | "experience" | "projects" | "education";

export interface ProfileForTabs {
  bio?: string | null;
  positioningStatement?: string | null;
  tonePreference?: string | null;
  mainDomain?: string | null;
  coreCapability?: string | null;
  subdomains?: unknown;
  subdomainLevels?: unknown;
  skills?: unknown;
  industryExpertise?: unknown;
  subSpecialities?: unknown;
  experience?: unknown;
  topExperiences?: unknown;
  industry?: unknown;
  projectDetails?: unknown;
  education?: unknown;
}

export function hasMyStoryContent(p: ProfileForTabs): boolean {
  return hasStr(p.bio) || hasStr(p.positioningStatement);
}

export function hasExperienceContent(p: ProfileForTabs): boolean {
  const expItems = asExperienceItems(p.experience);
  const hasTop = hasJsonArray(p.topExperiences);
  const hasIndustry = hasJsonArray(p.industry);
  const hasIndustryExpertise = hasJsonArray(p.industryExpertise);
  return expItems.length > 0 || hasTop || hasIndustry || hasIndustryExpertise;
}

export function hasProjectsContent(p: ProfileForTabs): boolean {
  return asProjectItems(p.projectDetails).length > 0;
}

export function hasEducationContent(p: ProfileForTabs): boolean {
  return asEducationItems(p.education).length > 0;
}

export function buildVisibleTabs(p: ProfileForTabs): { id: TabId; label: string }[] {
  const tabs: { id: TabId; label: string }[] = [];
  if (hasMyStoryContent(p)) tabs.push({ id: "my-story", label: "Why me?" });
  if (hasExperienceContent(p)) tabs.push({ id: "experience", label: "Experience" });
  if (hasProjectsContent(p)) tabs.push({ id: "projects", label: "Projects" });
  if (hasEducationContent(p)) tabs.push({ id: "education", label: "Education" });
  return tabs;
}
