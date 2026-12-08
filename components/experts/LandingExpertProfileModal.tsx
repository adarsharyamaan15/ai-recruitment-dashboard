 "use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Mail, Share2, Star, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";
import { formatMonthDayYear } from "@/lib/date-format";
import {
  hasStr,
  hasInt,
  hasJsonArray,
  asSkillChips,
  hasAnySkillChips,
  asExperienceItems,
  asProjectItems,
  asEducationItems,
  getIndustriesForProfile,
  getCoreDomainLabel,
  buildVisibleTabs,
  hasMyStoryContent,
  hasExperienceContent,
  hasProjectsContent,
  hasEducationContent,
  type ProfileForTabs,
  type ExperienceItem,
  type ProjectItem,
  type EducationItem,
} from "@/lib/expert-profile-utils";

function formatExperienceDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) {
      return formatMonthDayYear(dateStr);
    }
    const day = d.getDate();
    const month = d.toLocaleString("en-US", { month: "short" });
    const year = d.getFullYear();

    const isTeens = day >= 11 && day <= 13;
    let suffix = "th";
    if (!isTeens) {
      const mod = day % 10;
      if (mod === 1) suffix = "st";
      else if (mod === 2) suffix = "nd";
      else if (mod === 3) suffix = "rd";
    }

    return `${month} ${day}${suffix}, ${year}`;
  } catch {
    return formatMonthDayYear(dateStr);
  }
}

/** Expert card from grid (id = userId from landing-search). */
export interface LandingExpertCard {
  id: string;
  name: string;
  title: string;
  description: string;
  achievements: string[];
  imageUrl: string;
  match: number;
  coreCapability?: string;
  subSpecialities?: string[];
  industryExpertise?: string[];
  yearsOfExperience?: number;
  languages?: string[];
  engagementType?: string | null;
  generalAvailability?: string | null;
}

/** Full profile from GET /api/providers/public/[id]. */
export interface FullProfile extends ProfileForTabs {
  id: string;
  userId: string;
  name: string | null;
  profileImageUrl: string | null;
  bio: string;
  experience: unknown;
  education: unknown;
  projectDetails: unknown;
  socials: unknown;
  skills: unknown;
  topExperiences: unknown;
  industry: unknown;
  industryExpertise?: unknown;
  yearsOfExperience?: number | null;
  isApproved?: boolean;
}

function getAllSkillLabels(profile: FullProfile | null): string[] {
  if (!profile) return [];
  const raw: string[] = [];
  const { skills, subSpecialities, industryExpertise } = profile;

  if (Array.isArray(skills)) {
    skills.forEach((s) => {
      if (typeof s === "string" && s.trim()) raw.push(s.trim());
      else if (s && typeof s === "object" && "name" in s && typeof (s as { name: string }).name === "string") {
        raw.push((s as { name: string }).name.trim());
      }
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

  return Array.from(new Set(raw));
}

interface LandingExpertProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  expert: LandingExpertCard | null;
  onMatch?: (expertId: string) => void;
}

function formatDisplayName(name: string | null | undefined): string {
  if (!name || typeof name !== "string") return "Expert";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "Expert";
  if (parts.length === 1) return parts[0];
  const first = parts[0];
  const last = parts[parts.length - 1];
  return `${first.charAt(0)}. ${last}`;
}

export default function LandingExpertProfileModal({
  isOpen,
  onClose,
  expert,
  onMatch,
}: LandingExpertProfileModalProps) {
  const router = useRouter();
  const [profile, setProfile] = useState<FullProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("my-story");
  const [showAllSkills, setShowAllSkills] = useState(false);

  const expertId = expert?.id ?? null;

  const fetchProfile = useCallback(async () => {
    if (!expertId) return;
    setLoading(true);
    setProfile(null);
    try {
      const res = await fetch(`/api/providers/public/${expertId}`);
      if (!res.ok) {
        toast.error("Failed to load profile");
        return;
      }
      const data = await res.json();
      setProfile(data as FullProfile);
      const tabs = buildVisibleTabs(data as ProfileForTabs);
      if (tabs.length > 0) setActiveTab(tabs[0].id);
    } catch {
      toast.error("Failed to load profile");
    } finally {
      setLoading(false);
    }
  }, [expertId]);

  useEffect(() => {
    if (isOpen && expertId) fetchProfile();
    if (!isOpen) {
      setProfile(null);
      setActiveTab("my-story");
      setShowAllSkills(false);
    }
  }, [isOpen, expertId, fetchProfile]);

  const handleShare = useCallback(() => {
    const url = typeof window !== "undefined" ? `${window.location.origin}/consumer-dashboard/browse/${profile?.id ?? expertId}` : "";
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url);
      toast.success("Profile link copied to clipboard");
    } else {
      toast.error("Could not copy link");
    }
  }, [profile?.id, expertId]);

  if (!expert) return null;

  const displayName = profile?.name ?? expert.name;
  const avatarUrl = profile?.profileImageUrl ?? expert.imageUrl;
  const visibleTabs = profile ? buildVisibleTabs(profile) : [];

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="bottom"
        className="h-[95dvh] max-h-[95dvh] sm:h-[90dvh] sm:max-h-[90dvh] max-w-6xl mx-auto left-0 right-0 overflow-hidden p-0 border-0 shadow-2xl rounded-t-2xl bg-transparent [&>button]:text-white [&>button:hover]:text-white [&>button]:top-3 [&>button]:right-3 [&>button]:sm:top-4 [&>button]:sm:right-4 pt-[env(safe-area-inset-top)]"
      >
        <SheetTitle className="sr-only">Expert Profile - {displayName}</SheetTitle>
        <motion.div
          className="flex flex-col h-full max-h-full bg-zinc-900 max-w-6xl w-full mx-auto rounded-t-2xl border border-white/10 border-b-0 shadow-2xl min-h-0 sm:overflow-hidden"
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", stiffness: 400, damping: 36 }}
        >
          {loading ? (
            <ProfileSkeleton />
          ) : (
            <>
              {/* On mobile: single scrollable column (content grows, so scroll reaches tabs); on sm+: fixed header + scrollable body */}
              <div className="flex-1 flex flex-col min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain sm:overflow-hidden" style={{ WebkitOverflowScrolling: 'touch' }}>
                <div className="flex flex-col flex-none sm:flex-1 sm:min-h-0">
              {/* Header card (reference layout) - dark; responsive for mobile/iPad */}
              <Card className="rounded-none rounded-t-2xl border-b border-white/10 shadow-sm bg-zinc-900 flex-shrink-0">
                <CardContent className="p-4 sm:p-5 md:p-6 lg:p-8">
                  <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 md:gap-6 lg:gap-8">
                    {/* Left: Avatar + Looking for Work tag */}
                    <div className="flex flex-col items-center flex-shrink-0 gap-2 sm:gap-3">
                      <div className="flex justify-center w-full min-w-0">
                        <Avatar className="h-20 w-20 sm:h-24 sm:w-24 md:h-28 md:w-28 border-2 border-white/10 flex-shrink-0">
                          <AvatarImage src={avatarUrl || undefined} alt={displayName ?? ""} />
                          <AvatarFallback className="text-lg sm:text-xl md:text-2xl bg-zinc-700 text-gray-200">
                            {(displayName ?? "E").split(/\s+/).map((n) => n[0]).join("").toUpperCase().slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/50 bg-emerald-500/20 px-2.5 py-1 sm:px-3 sm:py-1.5 text-xs sm:text-sm font-medium text-emerald-300">
                        <span className="flex h-3.5 w-3.5 sm:h-4 sm:w-4 items-center justify-center rounded-full bg-emerald-500/40 text-emerald-300">
                          <CheckCircle className="h-2 w-2 sm:h-2.5 sm:w-2.5" strokeWidth={2.5} />
                        </span>
                        Looking for Work
                      </span>
                    </div>

                    {/* Right: Name, actions, stats, chips */}
                    <div className="flex-1 min-w-0 space-y-3 sm:space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
                        <div className="flex items-center gap-2 flex-wrap min-w-0">
                          <h1 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold text-white break-words">
                            {formatDisplayName(displayName)}
                          </h1>
                          {profile?.isApproved === true && (
                            <span className="rounded-full bg-emerald-500/20 p-1 flex-shrink-0" title="Verified">
                              <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-400" />
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0 min-h-[44px]">
                          <TooltipProvider delayDuration={200}>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="inline-flex">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="rounded-full border-white/20 text-gray-200 hover:bg-white/10 hover:text-white min-h-[44px] px-3 sm:px-4"
                                    onClick={() => router.push("/signup/consumer/quick")}
                                  >
                                    <Mail className="h-4 w-4 mr-1 sm:mr-1.5 shrink-0" />
                                    Message
                                  </Button>
                                </span>
                              </TooltipTrigger>
                              <TooltipContent className="bg-zinc-800 border-zinc-600 text-gray-200">
                                Sign up to message experts
                              </TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button variant="outline" size="sm" className="rounded-full border-white/20 text-gray-200 hover:bg-white/10 hover:text-white min-h-[44px] px-3 sm:px-4" onClick={handleShare}>
                                  <Share2 className="h-4 w-4 mr-1 sm:mr-1.5" />
                                  Share
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent className="bg-zinc-800 border-zinc-600 text-gray-200">Copy profile link</TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </div>

                      {/* Stats row: Core (domain), Experience — only if present */}
                      <div className="flex flex-wrap gap-6">
                        {getCoreDomainLabel(profile?.mainDomain, profile?.coreCapability) && (
                          <div>
                            <p className="text-xs text-gray-400 uppercase tracking-wide">Core</p>
                            <p className="text-base font-semibold text-white">
                              {getCoreDomainLabel(profile?.mainDomain, profile?.coreCapability)}
                            </p>
                          </div>
                        )}
                        {hasInt(profile?.yearsOfExperience) && (
                          <div>
                            <p className="text-xs text-gray-400 uppercase tracking-wide">Experience</p>
                            <p className="text-base font-semibold text-white">
                              {profile?.yearsOfExperience} years
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Superpower chips: allow expanding to see all skills */}
                      {profile && hasAnySkillChips(profile.skills, profile.subSpecialities, profile.industryExpertise) && (() => {
                        const { labels, moreCount } = asSkillChips(
                          profile.skills,
                          profile.subSpecialities,
                          profile.industryExpertise
                        );
                        const allLabels = getAllSkillLabels(profile);
                        const visibleLabels = showAllSkills ? allLabels : labels;

                        return (
                          <div>
                            <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Superpower Skills</p>
                            <div className="flex flex-wrap gap-2">
                              {visibleLabels.map((label, i) => (
                                <span
                                  key={i}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/20 bg-white/5 text-sm text-gray-200"
                                >
                                  <Star className="h-3.5 w-3.5 text-amber-400" />
                                  {label}
                                </span>
                              ))}
                              {!showAllSkills && moreCount > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setShowAllSkills(true)}
                                  className="inline-flex items-center px-3 py-1.5 rounded-full border border-white/20 bg-white/5 text-sm text-gray-400 hover:bg-white/10 hover:text-white transition-colors"
                                >
                                  Show all skills (+{moreCount})
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Tabs + content — only if we have profile and at least one tab; on mobile no flex-1 so content height allows scroll */}
              {profile && visibleTabs.length > 0 && (
                <div className="flex flex-col min-h-0 px-4 sm:px-5 md:px-6 lg:px-8 py-4 sm:py-6 sm:flex-1 sm:overflow-hidden">
                  <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col min-h-0 sm:flex-1">
                    <TabsList className="w-full max-w-full sm:w-auto inline-flex h-11 min-h-[44px] rounded-lg bg-white/5 border border-white/10 p-1 mb-4 sm:mb-6 overflow-x-auto flex-nowrap scrollbar-thin flex-shrink-0">
                      {visibleTabs.map((tab) => (
                        <TabsTrigger key={tab.id} value={tab.id} className="rounded-md px-3 sm:px-4 py-2 min-h-[40px] flex-shrink-0 data-[state=active]:bg-white/10 data-[state=active]:text-white text-gray-400 text-sm sm:text-base">
                          {tab.label}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                    <div className="flex-1 min-h-0 overflow-x-hidden sm:overflow-y-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
                      {hasMyStoryContent(profile) && (
                        <TabsContent value="my-story" className="mt-0">
                          <Card className="border-white/10 bg-zinc-800/50 shadow-sm">
                            <CardContent className="p-4 sm:p-5 md:p-6">
                              <h2 className="text-base sm:text-lg font-bold text-white mb-3 sm:mb-4">Why I would be the best fit for you !!</h2>
                              <div className="space-y-3 sm:space-y-4 text-gray-300 text-sm sm:text-base leading-relaxed">
                                {hasStr(profile.bio) && (() => {
                                  const rawBio = (profile.bio ?? "").trim();
                                  const lines = rawBio
                                    .split(/\r?\n/)
                                    .map((line) => line.replace(/^[-•\u2022]\s*/, "").trim())
                                    .filter(Boolean);

                                  if (lines.length >= 2) {
                                    return (
                                      <ul className="list-disc list-inside space-y-1">
                                        {lines.map((line, idx) => (
                                          <li key={idx}>{line}</li>
                                        ))}
                                      </ul>
                                    );
                                  }

                                  return <p>{rawBio}</p>;
                                })()}
                                {hasStr(profile.positioningStatement) && <p>{profile.positioningStatement}</p>}
                              </div>
                            </CardContent>
                          </Card>
                        </TabsContent>
                      )}
                      {hasExperienceContent(profile) && (
                        <TabsContent value="experience" className="mt-0">
                          <Card className="border-white/10 bg-zinc-800/50 shadow-sm">
                            <CardContent className="p-4 sm:p-5 md:p-6">
                              <div className="flex items-center justify-between mb-3 sm:mb-4">
                                <div className="flex items-center gap-2 sm:gap-3">
                                  <span className="h-6 w-1 rounded-full bg-gradient-to-b from-amber-400 via-orange-400 to-rose-500" />
                                  <h2 className="text-base sm:text-xl font-semibold sm:font-bold text-white tracking-tight">
                                    Experience
                                  </h2>
                                </div>
                              </div>
                              <div className="space-y-6">
                                {asExperienceItems(profile.experience).map((exp: ExperienceItem, i: number) => (
                                  <div key={i} className="border-b border-white/10 pb-4 last:border-0 last:pb-0">
                                    <div className="flex flex-wrap justify-between gap-2">
                                      <div>
                                        <p className="font-semibold text-white">
                                          {exp.role ?? exp.position ?? "Role"}
                                          {(exp.company ?? exp.org ?? exp.employer) && ` @ ${exp.company ?? exp.org ?? exp.employer}`}
                                        </p>
                                      </div>
                                      <span className="text-sm text-gray-400">
                                        {(() => {
                                          const startRaw = exp.startDate ?? exp.start;
                                          const endRaw = exp.endDate ?? exp.end;

                                          if (startRaw && endRaw) {
                                            return `${formatExperienceDate(startRaw)} – ${formatExperienceDate(endRaw)}`;
                                          }

                                          if (startRaw && !endRaw) {
                                            return `${formatExperienceDate(startRaw)} onwards`;
                                          }

                                          if (!startRaw && endRaw) {
                                            return formatExperienceDate(endRaw);
                                          }

                                          return "";
                                        })()}
                                      </span>
                                    </div>
                                    {(exp.description ?? exp.details) && (
                                      <p className="text-sm text-gray-400 mt-1">{exp.description ?? exp.details}</p>
                                    )}
                                    {hasJsonArray(exp.highlights) && (
                                      <ul className="list-disc ml-4 mt-2 text-sm text-gray-400 space-y-1">
                                        {(exp.highlights as string[]).map((h, j) => (
                                          <li key={j}>{h}</li>
                                        ))}
                                      </ul>
                                    )}
                                  </div>
                                ))}
                                {hasJsonArray(profile.topExperiences) && (
                                  <div>
                                    <h3 className="text-sm font-semibold text-gray-300 mb-2">Key highlights</h3>
                                    <ul className="list-disc ml-4 space-y-1 text-gray-400">
                                      {(profile.topExperiences as unknown[]).slice(0, 8).map((item: unknown, j: number) => (
                                        <li key={j}>
                                          {typeof item === "string" ? item : (item as { title?: string; summary?: string })?.title ?? (item as { title?: string; summary?: string })?.summary ?? String(item)}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                {getIndustriesForProfile(profile.industry, profile.industryExpertise).length > 0 && (
                                  <div>
                                    <h3 className="text-sm font-semibold text-gray-300 mb-2">Industries</h3>
                                    <p className="text-sm text-gray-400 mb-2">Industries they have worked for</p>
                                    <div className="flex flex-wrap gap-2">
                                      {getIndustriesForProfile(profile.industry, profile.industryExpertise).map((name, j) => (
                                        <span
                                          key={j}
                                          className="inline-flex items-center px-3 py-1.5 rounded-full border border-white/20 bg-white/5 text-sm text-gray-200"
                                        >
                                          {name}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        </TabsContent>
                      )}
                      {hasProjectsContent(profile) && (
                        <TabsContent value="projects" className="mt-0">
                          <Card className="border-white/10 bg-zinc-800/50 shadow-sm">
                            <CardContent className="p-4 sm:p-5 md:p-6">
                              <h2 className="text-base sm:text-lg font-bold text-white mb-3 sm:mb-4">Projects</h2>
                              <div className="space-y-4">
                                {asProjectItems(profile.projectDetails).map((proj: ProjectItem, i: number) => (
                                  <div key={i} className="border border-white/10 rounded-lg p-4">
                                    <p className="font-semibold text-white">{proj.title ?? (proj as { projectName?: string }).projectName ?? "Project"}</p>
                                    {proj.description && <p className="text-sm text-gray-400 mt-1">{proj.description}</p>}
                                    {proj.link && (
                                      <a href={proj.link.startsWith("http") ? proj.link : `https://${proj.link}`} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-400 hover:text-blue-300 hover:underline mt-2 inline-block">
                                        View project
                                      </a>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </CardContent>
                          </Card>
                        </TabsContent>
                      )}
                      {hasEducationContent(profile) && (
                        <TabsContent value="education" className="mt-0">
                          <Card className="border-white/10 bg-zinc-800/50 shadow-sm">
                            <CardContent className="p-4 sm:p-5 md:p-6">
                              <h2 className="text-base sm:text-lg font-bold text-white mb-3 sm:mb-4">Education</h2>
                              <div className="space-y-4">
                                {asEducationItems(profile.education).map((edu: EducationItem, i: number) => (
                                  <div key={i} className="border-b border-white/10 pb-4 last:border-0 last:pb-0">
                                    <p className="font-semibold text-white">{edu.school ?? (edu as { institution?: string }).institution}</p>
                                    {(edu.degree ?? edu.field) && (
                                      <p className="text-sm text-gray-400">
                                        {[edu.degree, edu.field].filter(Boolean).join(" · ")}
                                      </p>
                                    )}
                                    {(edu.startYear ?? edu.start ?? edu.endYear ?? edu.end) && (
                                      <p className="text-xs text-gray-500 mt-1">
                                        {[edu.startYear ?? edu.start, edu.endYear ?? edu.end].filter(Boolean).join(" – ")}
                                      </p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </CardContent>
                          </Card>
                        </TabsContent>
                      )}
                    </div>
                  </Tabs>
                </div>
              )}

              {/* No tabs but profile loaded: show minimal message or Match/Close only */}
              {profile && visibleTabs.length === 0 && (
                <div className="flex-1 min-h-0 px-4 sm:px-5 md:px-6 lg:px-8 py-4 sm:py-6 overflow-y-auto">
                  <p className="text-gray-400 text-sm">No additional sections available.</p>
                </div>
              )}

              {/* Actions — full-width stack on mobile, row on sm+; safe area for home indicator */}
              <div className="border-t border-white/10 px-4 sm:px-5 md:px-6 lg:px-8 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col-reverse sm:flex-row sm:flex-wrap gap-3 flex-shrink-0 bg-zinc-900 relative z-10">
                <Button
                  className="w-full sm:w-auto min-h-[48px] sm:min-h-[44px] bg-white text-zinc-900 hover:bg-gray-200 rounded-full px-6 text-base font-medium"
                  onClick={() => onMatch?.(expert.id)}
                >
                  Match with {formatDisplayName(displayName)}
                </Button>
                <Button variant="outline" className="w-full sm:w-auto min-h-[48px] sm:min-h-[44px] rounded-full border-white/20 text-gray-200 hover:bg-white/10 hover:text-white" onClick={onClose}>
                  Close
                </Button>
              </div>
                </div>
              </div>
            </>
          )}
        </motion.div>
      </SheetContent>
    </Sheet>
  );
}

function ProfileSkeleton() {
  return (
    <div className="flex flex-col h-full p-4 sm:p-5 md:p-6 lg:p-8 bg-zinc-900">
      <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 mb-6 sm:mb-8">
        <Skeleton className="h-20 w-20 sm:h-24 sm:w-24 md:h-28 md:w-28 rounded-full flex-shrink-0 bg-zinc-700 self-center sm:self-auto" />
        <div className="flex-1 space-y-3 min-w-0">
          <Skeleton className="h-6 sm:h-8 w-32 sm:w-48 bg-zinc-700" />
          <Skeleton className="h-4 w-24 sm:w-32 bg-zinc-700" />
          <Skeleton className="h-4 w-20 sm:w-24 bg-zinc-700" />
        </div>
      </div>
      <div className="flex gap-2 mb-4 sm:mb-6">
        <Skeleton className="h-11 min-h-[44px] w-24 rounded-lg bg-zinc-700" />
        <Skeleton className="h-11 min-h-[44px] w-20 rounded-lg bg-zinc-700" />
      </div>
      <div className="flex-1 space-y-4 min-h-0">
        <Skeleton className="h-4 w-full bg-zinc-700" />
        <Skeleton className="h-4 w-4/5 bg-zinc-700" />
        <Skeleton className="h-4 w-3/5 bg-zinc-700" />
      </div>
      <div className="flex flex-col-reverse sm:flex-row gap-3 mt-6 pt-4 border-t border-white/10">
        <Skeleton className="h-12 sm:h-10 w-full sm:w-36 rounded-full bg-zinc-700" />
        <Skeleton className="h-12 sm:h-10 w-full sm:w-20 rounded-full bg-zinc-700" />
      </div>
    </div>
  );
}
