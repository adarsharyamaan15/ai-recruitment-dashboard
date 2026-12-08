"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import ProjectProposalModalNew from "@/components/ProjectProposalModalNew";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

// Category options
const CATEGORY_OPTIONS = [
  { id: "technology", label: "Technology", color: "from-sky-400 to-blue-600" },
  { id: "strategy", label: "Strategy", color: "from-violet-400 to-purple-600" },
  { id: "finances", label: "Finances", color: "from-emerald-400 to-teal-600" },
  { id: "marketing", label: "Marketing", color: "from-rose-400 to-pink-600" },
  { id: "entrepreneurship", label: "Entrepreneurship", color: "from-amber-400 to-orange-600" },
  { id: "creative", label: "Creative", color: "from-fuchsia-400 to-pink-600" },
];

// Industry options
const INDUSTRY_OPTIONS = [
  "AI & Machine Learning",
  "Fintech",
  "HealthTech & Pharma",
  "E-Commerce & D2C",
  "Manufacturing & MSME Automation",
  "Logistics & Supply Chain",
  "Green Energy / EV / Solar",
  "Cybersecurity & Infra Risk",
  "EdTech & Skilling",
  "Gaming / Web3 / AR-VR",
  "AgriTech",
  "Real Estate & ConstructionTech",
  "Enterprise SaaS",
  "Insurance Tech",
  "B2B Marketplaces",
  "Content & Creator Economy",
  "Fashion & Beauty D2C",
  "Hospitality & Luxury",
  "LegalTech & Compliance",
  "Sustainability & ESG",
  "Technology",
  "Healthcare",
  "Finance",
  "Manufacturing",
  "Retail",
  "Energy",
  "Telecommunications",
  "Media & Entertainment",
];

// Experience sort options
const EXPERIENCE_SORT_OPTIONS = [
  { id: "none", label: "No Sorting" },
  { id: "asc", label: "Experience: Low to High" },
  { id: "desc", label: "Experience: High to Low" },
];

interface ProviderProfile {
  id: string;
  userId: string;
  name: string;
  email: string;
  profileImageUrl: string | null;
  image: string | null;
  bio: string;
  experience: unknown;
  expertise: string;
  location: string;
  socials: unknown[];
  videoUrl: string | null;
  isApproved: boolean;
  createdAt: string;
  updatedAt: string;
  industry?: string[];
  yearsOfExperience?: number;
  mainDomain?: string;
  coreCapability?: string;
  rating?: number;
  reviewCount?: number;
  positioningStatement?: string;
  subSpecialities?: string[];
  rateRange?: { min?: number; max?: number; currency?: string } | null;
}

function extractBadges(provider: ProviderProfile): string[] {
	const badges: string[] = [];
  if (Array.isArray((provider as unknown as { industry: string[] }).industry)) {
    badges.push(...((provider as unknown as { industry: string[] }).industry));
  }
	if (Array.isArray(provider.subSpecialities)) badges.push(...provider.subSpecialities);
  if (typeof provider.expertise === "string" && provider.expertise.trim().length > 0) {
		const parts = provider.expertise.split(/[|,]/).map((s) => s.trim()).filter(Boolean);
		badges.push(...parts);
	}
  return Array.from(new Set(badges)).slice(0, 6);
}

function dedupeById<T extends { id: string }>(arr: T[]): T[] {
	const seen = new Set<string>();
	const out: T[] = [];
	for (const item of arr) {
		if (!item?.id) continue;
		if (seen.has(item.id)) continue;
		seen.add(item.id);
		out.push(item);
	}
	return out;
}

const CORE_CAPABILITY_LABELS: Record<string, string> = {
  tech: "TECHNOLOGY",
  technology: "TECHNOLOGY",
  strategy: "STRATEGY",
  finances: "FINANCES",
  marketing: "MARKETING",
  entrepreneurship: "ENTREPRENEURSHIP",
  creative: "CREATIVE",
};

function renderCoreDomain(provider: ProviderProfile): string {
  const cap = provider.coreCapability?.toLowerCase?.();
  if (cap && CORE_CAPABILITY_LABELS[cap]) return CORE_CAPABILITY_LABELS[cap];
  if (provider.mainDomain) return String(provider.mainDomain).toUpperCase();
  return "EXPERT";
}

function renderSafeString(val: unknown): string {
  if (typeof val === "string") return val;
  if (typeof val === "object") return JSON.stringify(val);
  return "";
}

// Compute years of experience from experience field
function computeYearsOfExperience(experience: unknown, fallback?: number): number {
  if (typeof fallback === "number" && !Number.isNaN(fallback)) return fallback;
  if (Array.isArray(experience)) {
    const years = experience
      .map((e: unknown) => {
        if (typeof e === "object" && e !== null && "years" in e) {
          const y = (e as { years: unknown }).years;
          return typeof y === "number" ? y : parseFloat(String(y));
        }
        return null;
      })
      .filter((n): n is number => typeof n === "number" && !Number.isNaN(n));
    if (years.length > 0) {
      const total = years.reduce((a, b) => a + b, 0);
      return Math.max(0, Math.round(total));
    }
  }
  return 0;
}

// Sparkle SVG Icon
const SparkleIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M12 2L13.09 8.26L18 6L14.74 10.91L21 12L14.74 13.09L18 18L13.09 15.74L12 22L10.91 15.74L6 18L9.26 13.09L3 12L9.26 10.91L6 6L10.91 8.26L12 2Z"
      fill="currentColor"
    />
  </svg>
);

// Star Rating Component - Only shows when rating exists
const StarRating = ({ rating }: { rating: number | null | undefined }) => {
  if (!rating || rating === 0) return null;
  
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;
  
  return (
    <div className="flex items-center gap-0.5">
      {[...Array(5)].map((_, i) => (
        <svg
          key={i}
          className={`w-3.5 h-3.5 ${
            i < fullStars
              ? "text-amber-400"
              : i === fullStars && hasHalfStar
              ? "text-amber-400"
              : "text-zinc-600"
          }`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
};

export default function BrowseTalentsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [experienceSort, setExperienceSort] = useState<"none" | "asc" | "desc">("none");
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>([]);
  const [randomExperts, setRandomExperts] = useState<ProviderProfile[]>([]);
  const [searchResults, setSearchResults] = useState<ProviderProfile[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [savedExperts, setSavedExperts] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState<string | null>(null);
  const [isProposalModalOpen, setIsProposalModalOpen] = useState(false);
  const [selectedExpert, setSelectedExpert] = useState<{ id: string; name: string } | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [activeProvider, setActiveProvider] = useState<ProviderProfile | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  // Fetch 3 random experts (no filters applied)
  const fetchRandomExperts = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`/api/providers/random?limit=3&_=${Date.now()}`, { 
        cache: "no-store",
        headers: { 'Cache-Control': 'no-cache' }
      });
      if (!res.ok) throw new Error("Failed to fetch");
      const data: ProviderProfile[] = await res.json();
      
      // No filters applied to featured experts - show random selection
      const filtered = dedupeById(data);
      setRandomExperts(filtered.slice(0, 3));
    } catch {
      toast.error("Failed to load experts");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch saved experts
  const fetchSavedExperts = async () => {
    try {
      const response = await fetch("/api/saved-experts");
      if (response.ok) {
        const data = await response.json();
        setSavedExperts(data.map((saved: { expertId: string }) => saved.expertId));
      }
    } catch {
      // Silent fail
    }
  };

  // Fetch providers using advanced search
  const fetchProviders = useCallback(async (query: string) => {
    try {
      setIsLoading(true);
      const q = query.trim();
      
      if (!q) {
        setSearchResults([]);
        setHasSearched(false);
        setIsLoading(false);
        return;
      }

      // Try AI search first
      try {
        const aiRes = await fetch(`/api/ai/db-search?query=${encodeURIComponent(q)}`, {
          method: "GET",
          headers: { Accept: "application/json" },
          cache: "no-store",
        });

        if (aiRes.ok) {
          const aiData: {
            ids?: string[];
            meta?: {
              mode?: "ai" | "keyword";
              hadHighConfidenceMatches?: boolean;
            };
          } = await aiRes.json();

          const expertIds = (aiData.ids || []) as string[];
          if (expertIds.length > 0) {
            // Fetch full provider data
            const hydrated = await Promise.all(
              expertIds.slice(0, 20).map(async (id: string) => {
                const r = await fetch(`/api/providers/${id}`);
                if (r.ok) return r.json();
                return null;
              })
            );

            const cleaned = dedupeById(
              hydrated.filter(Boolean) as ProviderProfile[]
            );

            if (cleaned.length > 0) {
              setSearchResults(cleaned);
              setHasSearched(true);
              setIsLoading(false);
              return;
            }
          }
        }
      } catch (e) {
        // Fall through to keyword search
      }

      // Fallback to keyword search
      const params = new URLSearchParams();
      params.append("search", q);

      const response = await fetch(`/api/providers/browse?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch providers");
      
      const data: ProviderProfile[] = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        setSearchResults(dedupeById(data).slice(0, 20));
        setHasSearched(true);
      } else {
        setSearchResults([]);
        setHasSearched(true);
      }
    } catch (error) {
      console.error("Error fetching providers:", error);
      toast.error("Failed to load search results");
      setSearchResults([]);
      setHasSearched(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Apply filters to providers
  const applyFilters = useCallback((providers: ProviderProfile[]): ProviderProfile[] => {
    let filtered = [...providers];

    // Filter by categories (core capability)
    if (selectedCategories.length > 0) {
      filtered = filtered.filter((provider) => {
        const core = (provider.coreCapability || provider.mainDomain || "").toLowerCase();
        return selectedCategories.some((cat) => {
          const catLower = cat.toLowerCase();
          // Map category IDs to possible core capability values
          if (catLower === "technology" || catLower === "tech") {
            return core.includes("tech") || core.includes("technology");
          }
          return core.includes(catLower);
        });
      });
    }

    // Filter by industries
    if (selectedIndustries.length > 0) {
      filtered = filtered.filter((provider) => {
        const industries = provider.industry || [];
        if (Array.isArray(industries)) {
          return selectedIndustries.some((selectedIndustry) =>
            industries.some((industry) =>
              industry.toLowerCase().includes(selectedIndustry.toLowerCase()) ||
              selectedIndustry.toLowerCase().includes(industry.toLowerCase())
            )
          );
        }
        return false;
      });
    }

    // Sort by experience
    if (experienceSort !== "none") {
      filtered.sort((a, b) => {
        const aYears = computeYearsOfExperience(a.experience, a.yearsOfExperience);
        const bYears = computeYearsOfExperience(b.experience, b.yearsOfExperience);
        return experienceSort === "asc" ? aYears - bYears : bYears - aYears;
      });
    }

    return filtered;
  }, [selectedCategories, selectedIndustries, experienceSort]);

  const handleCategoryToggle = (categoryId: string) => {
    setSelectedCategories((prev) =>
      prev.includes(categoryId)
        ? prev.filter((c) => c !== categoryId)
        : [...prev, categoryId]
    );
  };

  const handleIndustryToggle = (industry: string) => {
    setSelectedIndustries((prev) =>
      prev.includes(industry)
        ? prev.filter((i) => i !== industry)
        : [...prev, industry]
    );
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (query) {
      setHasSearched(true);
      await fetchProviders(query);
      // Update URL without navigation
      router.replace(`/consumer-dashboard/browse?search=${encodeURIComponent(query)}`, { scroll: false });
    } else {
      // Clear search
      setSearchQuery("");
      setSearchResults([]);
      setHasSearched(false);
      router.replace("/consumer-dashboard/browse", { scroll: false });
      fetchRandomExperts();
    }
  };

  // Initial load and refresh
  useEffect(() => {
    if (status === "authenticated") {
      const role = (session?.user as { role?: string })?.role;
      if (role !== "CONSUMER") {
        router.replace("/login");
      } else {
        fetchRandomExperts();
        fetchSavedExperts();
      }
    }
  }, [status, session, router, refreshKey, fetchRandomExperts]);

  // Handle URL search params and trigger search
  useEffect(() => {
    if (searchParams) {
      const searchParam = searchParams.get("search");
      if (searchParam && searchParam.trim()) {
        setSearchQuery(searchParam);
        fetchProviders(searchParam);
      } else {
        setSearchQuery("");
        setSearchResults([]);
        setHasSearched(false);
      }
    }
  }, [searchParams, fetchProviders]);

  const handleViewProfile = (providerId: string) => {
    router.push(`/consumer-dashboard/browse/${providerId}`);
  };

  const handleSaveExpert = async (expertId: string) => {
    try {
      setIsSaving(expertId);
      const response = await fetch("/api/saved-experts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expertId }),
      });

      if (response.ok) {
        toast.success("Expert saved");
        setSavedExperts((prev) => [...prev, expertId]);
      } else if (response.status === 409) {
        toast.error("Already saved");
      }
    } catch {
      toast.error("Failed to save");
    } finally {
      setIsSaving(null);
    }
  };

  const handleRemoveSavedExpert = async (expertId: string) => {
    try {
      setIsSaving(expertId);
      const response = await fetch(`/api/saved-experts/${expertId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        toast.success("Removed from saved");
        setSavedExperts((prev) => prev.filter((id) => id !== expertId));
      }
    } catch {
      toast.error("Failed to remove");
    } finally {
      setIsSaving(null);
    }
  };

  const openProposalModal = async (provider: ProviderProfile) => {
    try {
      const [activeProjectsRes, proposalsRes] = await Promise.all([
        fetch(`/api/consumer/active-projects`),
        fetch(`/api/project-proposals?role=client`),
      ]);
      
      if (activeProjectsRes.ok) {
        const data = await activeProjectsRes.json();
        const activeProject = data.projects?.find(
          (p: { providerId: string; title: string }) => p.providerId === provider.userId
        );
        if (activeProject) {
          toast.error(
            `You already have an ongoing project "${activeProject.title}" with this expert.`,
            { duration: 6000 }
          );
          return;
        }
      }
      
      if (proposalsRes.ok) {
        const proposalsData = await proposalsRes.json();
        const pendingProposal = proposalsData.proposals?.find(
          (p: { providerId: string; status: string; title: string }) =>
            p.providerId === provider.userId && p.status === "PENDING"
        );
        if (pendingProposal) {
          toast.error(
            `You already have a pending proposal "${pendingProposal.title}" with this expert.`,
            { duration: 5000 }
          );
          return;
        }
      }
      
      setSelectedExpert({ id: provider.userId, name: provider.name || "Expert" });
      setIsProposalModalOpen(true);
    } catch {
      setSelectedExpert({ id: provider.userId, name: provider.name || "Expert" });
      setIsProposalModalOpen(true);
    }
  };

  const handleProposalSubmit = async (proposalData: Record<string, unknown>) => {
    if (!selectedExpert) {
      toast.error("Expert not found");
      return;
    }
    
    try {
      const { providerId: _, providerName: __, ...cleanProposalData } = proposalData as {
        providerId?: string;
        providerName?: string;
      };
      const requestBody = {
        providerId: selectedExpert.id,
        ...cleanProposalData,
      };
      
      const response = await fetch("/api/project-proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });
      
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        if (response.status === 409) {
          toast.error(
            err.message || "You already have an ongoing project with this expert.",
            { duration: 6000 }
          );
          setIsProposalModalOpen(false);
          return;
        }
        throw new Error(err.error || "Failed to send proposal");
      }

      toast.success("Project proposal sent");
      setIsProposalModalOpen(false);

      const convoRes = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expertId: selectedExpert.id }),
      });
      if (convoRes.ok) {
        const convo = await convoRes.json();
        router.push(`/consumer-dashboard/chats?conversation=${encodeURIComponent(convo.id)}`);
      }
    } catch {
      toast.error("Failed to send proposal");
    }
  };

  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  // Compute filtered results - only apply filters to search results, not featured experts
  const filteredResults = useMemo(() => {
    if (hasSearched) {
      // Apply filters to search results
      return applyFilters(searchResults);
    } else {
      // Featured experts - no filters applied
      return randomExperts;
    }
  }, [hasSearched, searchResults, randomExperts, applyFilters]);

  if (status === "loading" || (isLoading && !hasSearched && randomExperts.length === 0)) {
    return (
      <div className="flex h-full min-h-screen bg-[#0a0a0f]">
        {/* Sidebar Skeleton */}
        <div className="hidden lg:block w-72 border-r border-white/5 p-6">
          <Skeleton className="h-6 w-32 bg-zinc-800/50 mb-8" />
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-8 w-full bg-zinc-800/50 mb-3" />
          ))}
        </div>
        {/* Main Content Skeleton */}
        <div className="flex-1 p-8">
          <Skeleton className="h-14 w-full bg-zinc-800/50 mb-8 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[340px] bg-zinc-900/50 rounded-2xl p-6 border border-white/5 flex flex-col">
                <div className="flex items-center gap-4 mb-4">
                  <Skeleton className="h-14 w-14 rounded-full bg-zinc-800/50 flex-shrink-0" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-28 bg-zinc-800/50 mb-2" />
                    <Skeleton className="h-3 w-20 bg-zinc-800/50" />
                  </div>
                </div>
                <Skeleton className="h-[60px] w-full bg-zinc-800/50 mb-4" />
                <div className="flex-1">
                  <Skeleton className="h-3 w-16 bg-zinc-800/50 mb-2" />
                  <div className="flex gap-2">
                    <Skeleton className="h-6 w-16 bg-zinc-800/50 rounded-lg" />
                    <Skeleton className="h-6 w-20 bg-zinc-800/50 rounded-lg" />
                    <Skeleton className="h-6 w-14 bg-zinc-800/50 rounded-lg" />
                  </div>
                </div>
                <Skeleton className="h-12 w-full bg-zinc-800/50 rounded-xl mt-auto" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-screen bg-[#0a0a0f] text-white">
      {/* Left Sidebar - Filter Panel */}
      <aside className="hidden lg:flex flex-col w-72 border-r border-white/[0.06] bg-gradient-to-b from-zinc-900/40 to-transparent">
        <div className="p-6 space-y-8">
          {/* Categories Section */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-4">
              Categories
            </h3>
            <div className="space-y-1">
              {CATEGORY_OPTIONS.map((category) => (
                <button
                  key={category.id}
                  onClick={() => handleCategoryToggle(category.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    selectedCategories.includes(category.id)
                      ? "bg-white/10 text-white"
                      : "text-zinc-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full bg-gradient-to-r ${category.color} ${
                      selectedCategories.includes(category.id) ? "opacity-100" : "opacity-50"
                    }`}
                  />
                  {category.label}
                  {selectedCategories.includes(category.id) && (
                    <span className="ml-auto text-xs text-zinc-500">✓</span>
                  )}
                </button>
              ))}
          </div>
          </div>

          {/* Advanced Filters */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-4">
              Advanced Filters
            </h3>
            
            {/* Experience Sort */}
            <div className="mb-6">
              <Label className="text-xs font-medium text-zinc-400 mb-2 block">
                Sort by Experience
              </Label>
              <div className="space-y-2">
                {EXPERIENCE_SORT_OPTIONS.map((option) => (
                  <label
                    key={option.id}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-white/5 transition-colors"
                  >
                    <Checkbox
                      id={`exp-${option.id}`}
                      checked={experienceSort === option.id}
                      onCheckedChange={() => setExperienceSort(option.id as "none" | "asc" | "desc")}
                      className="border-zinc-600 data-[state=checked]:bg-white data-[state=checked]:border-white"
                    />
                    <Label
                      htmlFor={`exp-${option.id}`}
                      className="text-sm text-zinc-400 cursor-pointer"
                    >
                      {option.label}
                    </Label>
                  </label>
                ))}
              </div>
            </div>

            {/* Industries */}
            <div>
              <Label className="text-xs font-medium text-zinc-400 mb-2 block">
                Industries
              </Label>
              <div className="space-y-1 max-h-[300px] overflow-y-auto">
                {INDUSTRY_OPTIONS.map((industry) => (
                  <label
                    key={industry}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-white/5 transition-colors"
                  >
                    <Checkbox
                      id={`industry-${industry}`}
                      checked={selectedIndustries.includes(industry)}
                      onCheckedChange={() => handleIndustryToggle(industry)}
                      className="border-zinc-600 data-[state=checked]:bg-white data-[state=checked]:border-white"
                    />
                    <Label
                      htmlFor={`industry-${industry}`}
                      className="text-sm text-zinc-400 cursor-pointer"
                    >
                      {industry}
                    </Label>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="pt-4 border-t border-white/5">
            <button
              onClick={handleRefresh}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-violet-500/20 to-fuchsia-500/20 border border-violet-500/30 text-sm font-medium text-violet-300 hover:from-violet-500/30 hover:to-fuchsia-500/30 transition-all duration-300"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
              </svg>
              Shuffle Experts
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
        {/* Top Search Bar - Mobile Optimized */}
        <div className="sticky top-0 z-20 bg-[#0a0a0f]/80 backdrop-blur-xl border-b border-white/[0.06]">
          <div className="p-4 sm:p-6">
            {/* Search Bar - Responsive layout */}
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
                <div className="absolute left-4 top-1/2 -translate-y-1/2">
                  <SparkleIcon className="w-5 h-5 text-violet-400" />
                </div>
            <Input
              type="text"
                  placeholder="Search experts by name, expertise, or skills..."
              value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 sm:py-4 h-12 sm:h-14 bg-zinc-900/50 border-white/10 rounded-xl sm:rounded-2xl text-white placeholder:text-zinc-500 focus:border-violet-500/50 focus:ring-violet-500/20 transition-all duration-300 text-sm sm:text-base"
            />
          </div>
              
              {/* Search Button - Next to search bar on larger screens, below on mobile */}
          <Button
            type="submit"
                className="w-full sm:w-auto h-11 sm:h-14 px-6 sm:px-8 bg-white text-black font-semibold rounded-xl sm:rounded-2xl hover:bg-zinc-100 transition-all duration-300 text-sm sm:text-base"
          >
            Search
          </Button>
              
              {/* Filters Button - Only on mobile */}
            <Button
              type="button"
                onClick={() => setIsMobileFiltersOpen(true)}
                className="lg:hidden w-full sm:w-auto h-11 sm:h-14 px-4 sm:px-6 bg-white/5 border border-white/10 text-white font-medium rounded-xl sm:rounded-2xl hover:bg-white/10 transition-all duration-300 text-sm sm:text-base flex items-center justify-center gap-2"
            >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 6h18M7 12h10M11 18h2" />
                </svg>
                Filters
            </Button>
        </form>

            {/* Selected Category Pills */}
            {selectedCategories.length > 0 && (
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-wrap gap-2 mt-3 sm:mt-4"
              >
                {selectedCategories.map((catId) => {
                  const category = CATEGORY_OPTIONS.find((c) => c.id === catId);
                  return (
                    <Badge
                      key={catId}
                      className={`px-2.5 sm:px-3 py-1 sm:py-1.5 bg-gradient-to-r ${category?.color} text-white border-0 cursor-pointer hover:opacity-80 transition-opacity text-xs sm:text-sm`}
                      onClick={() => handleCategoryToggle(catId)}
                    >
                      {category?.label}
                      <span className="ml-1.5 sm:ml-2 opacity-70">×</span>
                    </Badge>
                  );
                })}
                <button
                  onClick={() => setSelectedCategories([])}
                  className="text-xs text-zinc-500 hover:text-white transition-colors px-2"
                >
                  Clear all
                </button>
            </motion.div>
          )}
            </div>
            </div>

        {/* Expert Cards Grid */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            {/* Section Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0 mb-4 sm:mb-6">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-white">
                  {hasSearched ? "Search Results" : "Featured Experts"}
                </h2>
                <p className="text-xs sm:text-sm text-zinc-500">
                  {hasSearched
                    ? isLoading
                      ? "Searching experts for you..."
                      : filteredResults.length > 0
                      ? `Found ${filteredResults.length} expert${filteredResults.length !== 1 ? "s" : ""} matching your search`
                      : "We couldn't find an exact match. Try broadening or tweaking your search."
                    : filteredResults.length > 0
                    ? `${filteredResults.length} expert${filteredResults.length !== 1 ? "s" : ""} available`
                    : "Handpicked professionals matching your criteria"}
                </p>
              </div>
              {!hasSearched && (
                <button
                  onClick={handleRefresh}
                  className="lg:hidden flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/5 text-xs sm:text-sm text-zinc-400 hover:bg-white/10 hover:text-white transition-all"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
                  </svg>
                  Shuffle
                </button>
              )}
            </div>

            {/* Loading State */}
            {isLoading && hasSearched && (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-[200px] bg-gradient-to-b from-zinc-900/80 to-zinc-900/40 rounded-2xl border border-white/[0.08] p-6 flex items-center gap-6"
                  >
                    <Skeleton className="h-16 w-16 rounded-full bg-zinc-800/50 flex-shrink-0" />
                    <div className="flex-1 space-y-3">
                      <div className="space-y-2">
                        <Skeleton className="h-5 w-48 bg-zinc-800/50" />
                        <Skeleton className="h-4 w-32 bg-zinc-800/50" />
                      </div>
                      <Skeleton className="h-16 w-full bg-zinc-800/50" />
                      <div className="flex gap-2">
                        <Skeleton className="h-6 w-20 bg-zinc-800/50 rounded-lg" />
                        <Skeleton className="h-6 w-24 bg-zinc-800/50 rounded-lg" />
                        <Skeleton className="h-6 w-16 bg-zinc-800/50 rounded-lg" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Cards Grid - Different layout for search vs random */}
            {!isLoading && (
              <div className={hasSearched ? "space-y-4" : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6"}>
                <AnimatePresence mode="popLayout">
                  {filteredResults.map((expert, index) => (
                    <motion.div
                      key={`${expert.id}-${refreshKey}`}
                      initial={{ opacity: 0, y: 20, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -20, scale: 0.95 }}
                      transition={{
                        duration: 0.4,
                        delay: index * 0.1,
                        ease: [0.25, 0.46, 0.45, 0.94],
                      }}
                      className="group"
                    >
                      {hasSearched ? (
                        /* Long Card Layout for Search Results */
                        <div
                          className="relative bg-gradient-to-b from-zinc-900/80 to-zinc-900/40 rounded-2xl border border-white/[0.08] overflow-hidden hover:border-white/20 transition-all duration-500 cursor-pointer"
                          onClick={() => {
                            setActiveProvider(expert);
                            setIsProfileOpen(true);
                          }}
                        >
                          <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-fuchsia-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                          
                          <div className="relative p-6 flex items-start gap-6">
                            {/* Avatar */}
                            <div className="relative flex-shrink-0">
                              <Avatar className="h-20 w-20 border-2 border-white/10">
                                <AvatarImage src={expert.profileImageUrl || undefined} />
                                <AvatarFallback className="bg-gradient-to-br from-zinc-700 to-zinc-800 text-white font-semibold text-2xl">
                                  {expert.name?.charAt(0) || "E"}
                                </AvatarFallback>
                              </Avatar>
                              <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-emerald-500 border-2 border-zinc-900 rounded-full" />
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between mb-3">
                                <div className="min-w-0 flex-1">
                                  <h3 className="text-xl font-semibold text-white group-hover:text-white/90 transition-colors mb-1">
                                    {expert.name || "Expert"}
                                  </h3>
                                  <p className="text-sm font-medium text-zinc-500 uppercase tracking-wide mb-2">
                                    {renderCoreDomain(expert)}
                                  </p>
                                  {expert.rating && expert.rating > 0 && (
                                    <div className="flex items-center gap-2">
                                      <StarRating rating={expert.rating} />
                                      {expert.reviewCount && (
                                        <span className="text-xs text-zinc-500">
                                          ({expert.reviewCount} reviews)
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Description */}
                              <p className="text-sm text-zinc-400 leading-relaxed mb-4 line-clamp-2">
                                {expert.positioningStatement ||
                                  expert.bio ||
                                  "Experienced professional ready to help with your project needs."}
                              </p>

                              {/* Skills */}
                              <div className="mb-4">
                                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
                                  Top Skills
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {extractBadges(expert)
                                    .slice(0, 8)
                                    .map((skill, i) => (
                                      <span
                                        key={i}
                                        className="px-3 py-1.5 text-xs bg-white/5 text-zinc-300 rounded-lg border border-white/5"
                                      >
                                        {renderSafeString(skill)}
                                      </span>
                                    ))}
                                </div>
                              </div>

                              {/* Action Buttons */}
                              <div className="flex gap-3">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleViewProfile(expert.id);
                                  }}
                                  className="px-6 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl text-sm font-medium text-white transition-all duration-300 flex items-center gap-2"
                                >
                                  View Profile
                                  <svg className="w-4 h-4 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M5 12h14M12 5l7 7-7 7" />
                                  </svg>
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openProposalModal(expert);
                                  }}
                                  className="px-6 py-2.5 bg-white text-black font-semibold rounded-xl hover:bg-zinc-100 transition-all duration-300"
                                >
                                  Contact
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* Compact Card Layout for Random Experts */
                        <div
                          className="relative h-[340px] bg-gradient-to-b from-zinc-900/80 to-zinc-900/40 rounded-2xl border border-white/[0.08] overflow-hidden hover:border-white/20 transition-all duration-500 cursor-pointer"
                          onClick={() => {
                            setActiveProvider(expert);
                            setIsProfileOpen(true);
                          }}
                        >
                          <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-fuchsia-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                          
                          <div className="relative h-full p-4 sm:p-6 flex flex-col">
                            <div className="flex items-start justify-between mb-3 sm:mb-4">
                              <div className="flex items-center gap-3 sm:gap-4">
                                <div className="relative flex-shrink-0">
                                  <Avatar className="h-12 w-12 sm:h-14 sm:w-14 border-2 border-white/10">
                                    <AvatarImage src={expert.profileImageUrl || undefined} />
                                    <AvatarFallback className="bg-gradient-to-br from-zinc-700 to-zinc-800 text-white font-semibold text-lg">
                                      {expert.name?.charAt(0) || "E"}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-emerald-500 border-2 border-zinc-900 rounded-full" />
                                </div>
                                <div className="min-w-0">
                                  <h3 className="font-semibold text-white group-hover:text-white/90 transition-colors truncate">
                                    {expert.name || "Expert"}
                                  </h3>
                                  <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide">
                                    {renderCoreDomain(expert)}
                                  </p>
                                </div>
                              </div>
                              {expert.rating && expert.rating > 0 && (
                                <div className="flex-shrink-0">
                                  <StarRating rating={expert.rating} />
                                </div>
                              )}
                            </div>

                            <div className="h-[60px] mb-3 sm:mb-4 overflow-hidden">
                              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed line-clamp-3">
                                {expert.positioningStatement ||
                                  expert.bio ||
                                  "Experienced professional ready to help with your project needs."}
                              </p>
                            </div>

                            <div className="flex-1 min-h-0">
                              <p className="text-[10px] sm:text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1.5 sm:mb-2">
                                Top Skills
                              </p>
                              <div className="flex flex-wrap gap-1 sm:gap-1.5 overflow-hidden max-h-[52px]">
                                {extractBadges(expert)
                                  .slice(0, 4)
                                  .map((skill, i) => (
                                    <span
                                      key={i}
                                      className="px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs bg-white/5 text-zinc-300 rounded-md sm:rounded-lg border border-white/5 truncate max-w-[100px] sm:max-w-[120px]"
                                    >
                                      {renderSafeString(skill)}
                                    </span>
                                  ))}
                              </div>
                            </div>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewProfile(expert.id);
                              }}
                              className="w-full mt-auto py-2.5 sm:py-3 px-3 sm:px-4 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-lg sm:rounded-xl text-xs sm:text-sm font-medium text-white transition-all duration-300 flex items-center justify-center gap-2"
                            >
                              View Profile
                              <svg className="w-4 h-4 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M5 12h14M12 5l7 7-7 7" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}

            {/* Empty State */}
            {filteredResults.length === 0 && !isLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center py-20"
              >
                <div className="w-20 h-20 rounded-full bg-zinc-900 flex items-center justify-center mb-6">
                  <SparkleIcon className="w-10 h-10 text-zinc-600 animate-pulse" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">
                  {hasSearched ? "Let's refine your search" : "No experts available"}
                </h3>
                <p className="text-sm text-zinc-500 text-center max-w-md">
                  {hasSearched
                    ? "We couldn't find an exact match. Try adjusting your search terms or filters to discover more experts."
                    : "Try adjusting your filters to discover more experts."}
                </p>
                {hasSearched ? (
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setSearchResults([]);
                      setHasSearched(false);
                      router.replace("/consumer-dashboard/browse", { scroll: false });
                      fetchRandomExperts();
                    }}
                    className="mt-6 px-6 py-3 bg-white text-black font-medium rounded-xl hover:bg-zinc-100 transition-colors"
                  >
                    Clear Search
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setSelectedCategories([]);
                      handleRefresh();
                    }}
                    className="mt-6 px-6 py-3 bg-white text-black font-medium rounded-xl hover:bg-zinc-100 transition-colors"
                  >
                    Reset Filters
                  </button>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </main>

      {/* Profile Sheet */}
      <Sheet
        open={isProfileOpen}
        onOpenChange={(o) => {
          setIsProfileOpen(o);
          if (!o) setActiveProvider(null);
        }}
      >
        <SheetContent
          side="right"
          className="w-full sm:max-w-xl md:max-w-2xl border-l border-white/10 bg-[#0a0a0f] overflow-y-auto"
        >
          <SheetHeader>
            <SheetTitle className="sr-only">Expert Profile</SheetTitle>
          </SheetHeader>
          <AnimatePresence mode="wait">
          {isProfileOpen && activeProvider && (
            <motion.div
              key={activeProvider.id}
                initial={{ x: 40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
                exit={{ x: 40, opacity: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="p-6 space-y-8"
              >
                {/* Profile Header */}
                <div className="flex items-start gap-5">
                  <Avatar className="h-20 w-20 border-2 border-white/10">
                  <AvatarImage src={activeProvider.profileImageUrl || undefined} />
                    <AvatarFallback className="bg-gradient-to-br from-zinc-700 to-zinc-800 text-white font-bold text-2xl">
                    {activeProvider.name?.charAt(0) || "E"}
                  </AvatarFallback>
                </Avatar>
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold text-white">
                    {activeProvider.name || "Expert"}
                    </h2>
                    <p className="text-sm font-medium text-zinc-500 uppercase tracking-wide mt-1">
                    {renderCoreDomain(activeProvider)}
                    </p>
                    {(activeProvider.rating || activeProvider.reviewCount) && (
                      <div className="flex items-center gap-4 mt-3">
                        {activeProvider.rating && activeProvider.rating > 0 && (
                          <StarRating rating={activeProvider.rating} />
                        )}
                        {activeProvider.reviewCount && activeProvider.reviewCount > 0 && (
                          <span className="text-sm text-zinc-500">
                            {activeProvider.reviewCount} reviews
                          </span>
                        )}
                    </div>
                  )}
                </div>
                </div>

                {/* About Section */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-3">
                    About
                  </h3>
                  {activeProvider.positioningStatement && (
                    <p className="text-base text-zinc-300 italic mb-3">
                      &ldquo;{activeProvider.positioningStatement}&rdquo;
                    </p>
                  )}
                  {activeProvider.bio && (
                    <p className="text-sm text-zinc-400 leading-relaxed">
                      {renderSafeString(activeProvider.bio)}
                    </p>
                  )}
                    </div>

                {/* Skills Section */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-3">
                    Skills & Expertise
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {extractBadges(activeProvider).map((skill, i) => (
                      <span
                        key={i}
                        className="px-3 py-1.5 text-sm bg-white/5 text-zinc-300 rounded-lg border border-white/5"
                      >
                        {renderSafeString(skill)}
                      </span>
                    ))}
                </div>
              </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                <Button
                  onClick={() => handleViewProfile(activeProvider.id)}
                  variant="outline"
                    className="flex-1 h-12 border-white/10 text-white hover:bg-white hover:text-black rounded-xl"
                >
                    View Full Profile
                </Button>
                <Button
                  onClick={() => openProposalModal(activeProvider)}
                    className="flex-1 h-12 bg-white text-black font-semibold hover:bg-zinc-100 rounded-xl"
                >
                    Start Conversation
                </Button>
              </div>

                {/* Save/Unsave */}
                <button
                  onClick={() =>
                    savedExperts.includes(activeProvider.userId)
                      ? handleRemoveSavedExpert(activeProvider.userId)
                      : handleSaveExpert(activeProvider.userId)
                  }
                  disabled={isSaving === activeProvider.userId}
                  className={`w-full py-3 rounded-xl border text-sm font-medium transition-all duration-300 ${
                    savedExperts.includes(activeProvider.userId)
                      ? "bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-rose-500/20"
                      : "bg-white/5 border-white/10 text-zinc-400 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {isSaving === activeProvider.userId ? (
                    <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : savedExperts.includes(activeProvider.userId) ? (
                    "Remove from Saved"
                  ) : (
                    "Save for Later"
                  )}
                </button>
            </motion.div>
          )}
          </AnimatePresence>
        </SheetContent>
      </Sheet>

      {/* Mobile Filter Sheet */}
      <Sheet open={isMobileFiltersOpen} onOpenChange={setIsMobileFiltersOpen}>
        <SheetContent
          side="left"
          className="w-full sm:max-w-sm border-r border-white/10 bg-[#0a0a0f] overflow-y-auto"
        >
          <SheetHeader>
            <SheetTitle className="text-white text-xl font-semibold">Filters</SheetTitle>
          </SheetHeader>
          
          <div className="mt-8 space-y-8">
            {/* Categories Section */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-4">
                Categories
              </h3>
              <div className="space-y-1">
                {CATEGORY_OPTIONS.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => handleCategoryToggle(category.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                      selectedCategories.includes(category.id)
                        ? "bg-white/10 text-white"
                        : "text-zinc-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full bg-gradient-to-r ${category.color} ${
                        selectedCategories.includes(category.id) ? "opacity-100" : "opacity-50"
                      }`}
                    />
                    {category.label}
                    {selectedCategories.includes(category.id) && (
                      <span className="ml-auto text-xs text-zinc-500">✓</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Advanced Filters */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-4">
                Advanced Filters
              </h3>
              
              {/* Experience Sort */}
              <div className="mb-6">
                <Label className="text-xs font-medium text-zinc-400 mb-2 block">
                  Sort by Experience
                </Label>
                <div className="space-y-2">
                  {EXPERIENCE_SORT_OPTIONS.map((option) => (
                    <label
                      key={option.id}
                      className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-white/5 transition-colors"
                    >
                      <Checkbox
                        id={`mobile-exp-${option.id}`}
                        checked={experienceSort === option.id}
                        onCheckedChange={() => setExperienceSort(option.id as "none" | "asc" | "desc")}
                        className="border-zinc-600 data-[state=checked]:bg-white data-[state=checked]:border-white"
                      />
                      <Label
                        htmlFor={`mobile-exp-${option.id}`}
                        className="text-sm text-zinc-400 cursor-pointer"
                      >
                        {option.label}
                      </Label>
                    </label>
                  ))}
                </div>
              </div>

              {/* Industries */}
              <div>
                <Label className="text-xs font-medium text-zinc-400 mb-2 block">
                  Industries
                </Label>
                <div className="space-y-1 max-h-[300px] overflow-y-auto">
                  {INDUSTRY_OPTIONS.map((industry) => (
                    <label
                      key={industry}
                      className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-white/5 transition-colors"
                    >
                      <Checkbox
                        id={`mobile-industry-${industry}`}
                        checked={selectedIndustries.includes(industry)}
                        onCheckedChange={() => handleIndustryToggle(industry)}
                        className="border-zinc-600 data-[state=checked]:bg-white data-[state=checked]:border-white"
                      />
                      <Label
                        htmlFor={`mobile-industry-${industry}`}
                        className="text-sm text-zinc-400 cursor-pointer"
                      >
                        {industry}
                      </Label>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="pt-4 border-t border-white/5 space-y-3">
              <button
                onClick={handleRefresh}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-violet-500/20 to-fuchsia-500/20 border border-violet-500/30 text-sm font-medium text-violet-300 hover:from-violet-500/30 hover:to-fuchsia-500/30 transition-all duration-300"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
                </svg>
                Shuffle Experts
              </button>
              <button
                onClick={() => {
                  setSelectedCategories([]);
                  setExperienceSort("none");
                  setSelectedIndustries([]);
                }}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm font-medium text-zinc-400 hover:bg-white/10 hover:text-white transition-all duration-300"
              >
                Clear All Filters
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Proposal Modal */}
      <ProjectProposalModalNew
        isOpen={isProposalModalOpen}
        onClose={() => setIsProposalModalOpen(false)}
        providerId={selectedExpert?.id || ""}
        providerName={selectedExpert?.name || "Expert"}
        onSubmit={handleProposalSubmit}
      />
    </div>
  );
} 
