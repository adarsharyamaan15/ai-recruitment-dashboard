"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback, useMemo } from "react";
import { usePresenceHeartbeat } from "@/hooks/usePresenceHeartbeat";
import { getPusherClient } from "@/lib/pusher-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Users, 
  MessageSquare, 
  Briefcase, 
  TrendingUp, 
  Calendar,
  Star,
  MapPin,
  Clock,
  ArrowRight,
  Loader2,
  Sparkles,
  Search,
  MessageCircle,
  ClipboardList,
  RefreshCw
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import Footer from "@/components/Footer";
import dynamic from "next/dynamic";
const SecurityPaymentModal = dynamic(() => import('@/components/ProjectSecurityPaymentModal'), { ssr: false });

interface DashboardStats {
  totalMatches: number;
  activeProjects: number;
  totalSpent: number;
  averageRating: number;
  activeChats: number;
  completedProjects: number;
}

interface RecentActivity {
  id: string;
  type: string;
  title: string;
  description: string;
  timestamp: string;
  icon?: string;
  color?: string;
  expertName?: string;
  expertImage?: string;
  metadata?: any;
}

interface TopExpert {
  id: string;
  name: string;
  expertise: string;
  yearsOfExperience: number;
  // Backward-compatible single rate field (may be derived from rate range)
  hourlyRate?: number;
  rating: number;
  location: string;
  // Prefer uploaded providerProfile image, but keep legacy field for safety
  profileImage?: string | null;
  profileImageUrl?: string | null;
  experience: string;
  completedProjects: number;
  // Detailed pricing info from provider profile
  engagementType?: "hourly" | "weekly" | "monthly" | "project-based";
  rateMin?: number | null;
  rateMax?: number | null;
  rateCurrency?: string;
}

const USD_TO_INR = 83; // Static conversion for displaying expert rates in INR

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function formatExpertRate(expert: TopExpert): string {
  const currency = expert.rateCurrency || "INR";
  const engagementType = expert.engagementType || "hourly";

  const baseMin =
    typeof expert.rateMin === "number"
      ? expert.rateMin
      : typeof expert.hourlyRate === "number"
      ? expert.hourlyRate
      : null;
  const baseMax =
    typeof expert.rateMax === "number"
      ? expert.rateMax
      : typeof expert.hourlyRate === "number"
      ? expert.hourlyRate
      : null;

  if (baseMin === null && baseMax === null) {
    return "Rate not specified";
  }

  const convertToInr = (amount: number): number => {
    if (!Number.isFinite(amount)) return amount;
    return currency === "USD" ? Math.round(amount * USD_TO_INR) : amount;
  };

  const minInr = baseMin !== null ? convertToInr(baseMin) : null;
  const maxInr = baseMax !== null ? convertToInr(baseMax) : null;

  const unitSuffix =
    engagementType === "hourly"
      ? "/hour"
      : engagementType === "weekly"
      ? "/week"
      : engagementType === "monthly"
      ? "/month"
      : " per project";

  if (minInr !== null && maxInr !== null && minInr !== maxInr) {
    return `${inrFormatter.format(minInr)}–${inrFormatter.format(
      maxInr
    )} ${unitSuffix}`;
  }

  const single = minInr !== null ? minInr : maxInr!;
  return `${inrFormatter.format(single)} ${unitSuffix}`;
}


export default function ConsumerDashboard() {
  usePresenceHeartbeat(60_000);
  const { data: session, status } = useSession();
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [topExperts, setTopExperts] = useState<TopExpert[]>([]);
  const [activeJobs, setActiveJobs] = useState<any[]>([]);
  const [activeProjects, setActiveProjects] = useState<any[]>([]);
  const [pendingSecurity, setPendingSecurity] = useState<{
    projectId: string;
    projectTitle: string;
    providerId: string | null;
    providerName: string;
    budgetNum: number | null;
  } | null>(null);
  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  // undefined = no contract required / not loaded, null = explicitly cleared, object = loaded
  const [contractData, setContractData] = useState<any | undefined>(undefined);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Check if logout is in progress
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const logoutFlag = sessionStorage.getItem('isLoggingOut');
      if (logoutFlag === 'true') {
        setIsLoggingOut(true);
      }
      // Clear the flag when session becomes authenticated (user successfully logged in)
      if (status === "authenticated") {
        sessionStorage.removeItem('isLoggingOut');
        setIsLoggingOut(false);
      }
      // Also clear the flag when session becomes unauthenticated
      if (status === "unauthenticated") {
        sessionStorage.removeItem('isLoggingOut');
        setIsLoggingOut(false);
      }
    }
  }, [status]);

  // Clean up cookies and localStorage data when dashboard loads
  useEffect(() => {
    if (status === "authenticated") {
      // Clear all signup-related cookies and localStorage
      try {
        // Clear cookies
        document.cookie = 'pending_browse_search=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax';
        document.cookie = 'client_intake_form=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax';
        
        // Clear localStorage items that are no longer needed after signup
        localStorage.removeItem('client-intake-form');
        localStorage.removeItem('pending-project-creation');
        localStorage.removeItem('signup-journey');
        localStorage.removeItem('selected-expert-id');
        localStorage.removeItem('pending-search-query');
        localStorage.removeItem('intake-form-data');
        localStorage.removeItem('created-project-id');
      } catch (error) {
        console.error('Error clearing cookies/localStorage:', error);
      }
    }
  }, [status]);

  // Function to refresh just the activity data
  const refreshActivityData = useCallback(async () => {
    if (status !== "authenticated") return;
    
    try {
      const activityResponse = await fetch('/api/consumer/recent-activity');
      if (activityResponse.ok) {
        const activityData = await activityResponse.json();
        setRecentActivity(activityData.activities || []);
      }
    } catch (error) {
      console.error("Error refreshing activity data:", error);
    }
  }, [status]);

  // Optimized data loading - non-blocking
  const loadDashboardData = useCallback(async () => {
    if (status !== "authenticated") return;

    try {
      // Load all data in parallel for better performance
      // Add timestamp to top-experts fetch to prevent caching
      const timestamp = Date.now();
      const [statsResponse, activityResponse, expertsResponse, jobsResponse, projectsResponse] = await Promise.allSettled([
        fetch('/api/consumer/dashboard-stats'),
        fetch('/api/consumer/recent-activity'),
        fetch(`/api/consumer/top-experts?t=${timestamp}`, {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache',
          },
        }),
        fetch('/api/jobs?mine=true&status=ACTIVE'),
        fetch('/api/projects?mine=true&status=ACTIVE')
      ]);

      // Handle stats
      if (statsResponse.status === 'fulfilled' && statsResponse.value.ok) {
        const statsData = await statsResponse.value.json();
        setStats(statsData);
      }

      // Handle activity
      if (activityResponse.status === 'fulfilled' && activityResponse.value.ok) {
        const activityData = await activityResponse.value.json();
        setRecentActivity(activityData.activities || []);
      }

		// Handle experts (get top-rated experts from database)
		if (expertsResponse.status === 'fulfilled' && expertsResponse.value.ok) {
			const expertsData = await expertsResponse.value.json();
			const expertsArray: TopExpert[] = Array.isArray(expertsData?.experts)
				? expertsData.experts
				: Array.isArray(expertsData)
					? expertsData
					: [];
			console.log('Top experts data:', expertsArray);
			setTopExperts(expertsArray);
		} else {
			console.log('Experts API failed:', expertsResponse);
			// Set empty array to ensure no dummy data
			setTopExperts([]);
		}

      // Handle active jobs
      if (jobsResponse.status === 'fulfilled' && jobsResponse.value.ok) {
        const jobsData = await jobsResponse.value.json();
        setActiveJobs(Array.isArray(jobsData) ? jobsData : []);
      } else {
        setActiveJobs([]);
      }

      // Handle active projects
      if (projectsResponse.status === 'fulfilled' && projectsResponse.value.ok) {
        const projectsData = await projectsResponse.value.json();
        const prs = Array.isArray(projectsData) ? projectsData : [];
        setActiveProjects(prs);
        // Find any project requiring security deposit or contract signing
        const unpaid = prs.find((p: any) => p.securityDepositRequired && !p.isSecurityDepositPaid);
        if (unpaid) {
          // resolve provider name if available
          let providerName = "Expert";
          if (unpaid.providerId) {
            try {
              const r = await fetch(`/api/providers/public/${unpaid.providerId}`);
              if (r.ok) {
                const j = await r.json();
                providerName = j?.name || providerName;
              }
            } catch {
              // Non-fatal – fall back to generic expert label
            }
          }
          setPendingSecurity({
            projectId: unpaid.id,
            projectTitle: unpaid.title,
            providerId: unpaid.providerId || null,
            providerName,
            budgetNum: unpaid.budgetNum || null,
          });
          
          // Fetch contract data (if any). If this fails or no contract exists,
          // keep contractData as undefined so the payment flow can still continue.
          try {
            const contractRes = await fetch(`/api/projects/${unpaid.id}/contract`);
            if (contractRes.ok) {
              const contractResult = await contractRes.json();
              if (contractResult?.contractData) {
              setContractData(contractResult.contractData);
              } else {
                setContractData(undefined);
              }
            } else {
              setContractData(undefined);
            }
          } catch (error) {
            console.error("Error fetching contract data:", error);
            setContractData(undefined);
          }
          
          setSecurityModalOpen(true);
        } else {
          setPendingSecurity(null);
          setContractData(undefined);
          setSecurityModalOpen(false);
        }
      } else {
        setActiveProjects([]);
        setPendingSecurity(null);
        setContractData(undefined);
      }

      setIsDataLoaded(true);
    } catch (error) {
      console.error("Error loading dashboard data:", error);
      // Don't show error toast for background loading
    }
  }, [status]);

  // Set client flag to prevent hydration issues
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Set up Pusher listener for real-time project updates
  useEffect(() => {
    if (status !== "authenticated" || !session?.user?.id) return;

    try {
      const pusher = getPusherClient();
      if (!pusher) return;

      const channelName = `private-user-${session.user.id}`;
      const channel = pusher.subscribe(channelName);

      const handleProjectCreated = (data: { project: any; timestamp: string }) => {
        setActiveProjects(prev => {
          // Check if project already exists
          if (prev.some(p => p.id === data.project.id)) {
            return prev;
          }
          // Add new project to the beginning of the list
          return [data.project, ...prev];
        });
        // Refresh dashboard data to ensure consistency
        loadDashboardData();
      };

      channel.bind('project-created', handleProjectCreated);

      return () => {
        try {
          channel.unbind('project-created', handleProjectCreated);
          pusher.unsubscribe(channelName);
        } catch (error) {
          console.error('Error cleaning up Pusher subscription:', error);
        }
      };
    } catch (error) {
      console.error('Error setting up Pusher listener:', error);
    }
  }, [status, session?.user?.id, loadDashboardData]);

  // Check for and save signup matches (legacy flow - only if not already handled by signup flow)
  const checkAndSaveSignupMatches = useCallback(async () => {
    try {
      console.log('🔍 Checking for signup matches in localStorage...');
      const storedMatches = localStorage.getItem("ard_signup_matches");
      
      if (storedMatches && storedMatches !== 'null' && storedMatches !== '[]' && session?.user?.id) {
        console.log('📦 Found stored matches, saving to database...');
        const matches = JSON.parse(storedMatches);
        
        if (Array.isArray(matches) && matches.length > 0) {
          // Check if we're coming from the new intake-quick flow (which handles this itself)
          const signupJourney = localStorage.getItem('signup-journey');
          if (signupJourney === 'intake') {
            console.log('ℹ️ Skipping match saving - handled by intake-quick signup flow');
            return;
          }
          
          const response = await fetch('/api/consumer/save-signup-matches', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              matches: matches,
              projectData: JSON.parse(localStorage.getItem("ard_project_data") || '{}')
            }),
          });
          
          if (response.ok) {
            const result = await response.json();
            console.log('✅ Signup matches saved successfully:', result.savedCount, 'matches');
            // Clear the stored matches after successful save
            localStorage.removeItem("ard_signup_matches");
            console.log('🗑️ Cleared stored matches from localStorage');
          } else {
            console.error('❌ Failed to save signup matches:', response.status);
          }
        } else {
          console.log('⚠️ No valid matches found in localStorage');
          localStorage.removeItem("ard_signup_matches");
        }
      } else {
        console.log('ℹ️ No stored matches found in localStorage');
      }
    } catch (error) {
      console.error('❌ Error checking/saving signup matches:', error);
    }
  }, [session]);

  // Start loading data immediately when authenticated
  useEffect(() => {
    if (status === "authenticated") {
      loadDashboardData();
      checkAndSaveSignupMatches();
    }
  }, [status, loadDashboardData, checkAndSaveSignupMatches]);

  // Set up periodic refresh of activity data
  useEffect(() => {
    if (status === "authenticated") {
      const interval = setInterval(() => {
        refreshActivityData();
      }, 30000); // Refresh every 30 seconds

      return () => clearInterval(interval);
    }
  }, [status, refreshActivityData]);

  // Expose refresh function globally for other components
  useEffect(() => {
    (window as any).refreshDashboardActivity = refreshActivityData;
    return () => {
      delete (window as any).refreshDashboardActivity;
    };
  }, [refreshActivityData]);

  // Listen for real-time activity updates
  useEffect(() => {
    if (status === "authenticated" && session?.user?.id) {
      let pusher: any = null;
      let channel: any = null;
      
      try {
        const { getPusherClient } = require('@/lib/pusher-client');
        pusher = getPusherClient();
        
        if (pusher) {
          channel = pusher.subscribe(`private-user-${session.user.id}`);
          
          channel.bind('activity-updated', (data: any) => {
            if (data.userId === session.user.id) {
              refreshActivityData();
            }
          });

          // Add error handling for subscription
          channel.bind('pusher:subscription_error', (error: any) => {
            console.error('Pusher subscription error:', error);
            console.warn('Falling back to periodic refresh due to subscription error');
          });
        } else {
          console.warn('Pusher client not available, falling back to periodic refresh');
        }
      } catch (error) {
        console.error('Error setting up Pusher listener:', error);
        console.warn('Falling back to periodic refresh due to setup error');
      }

      return () => {
        try {
          if (channel && pusher) {
            pusher.unsubscribe(`private-user-${session.user.id}`);
          }
        } catch (error) {
          console.error('Error unsubscribing from Pusher channel:', error);
        }
      };
    }
  }, [status, session?.user?.id, refreshActivityData]);

  // Quick navigation handlers - instant
  const handleQuickNav = useCallback((href: string) => {
    router.push(href);
  }, [router]);

  // Memoized stats for better performance
  const memoizedStats = useMemo(() => ({
    totalMatches: stats?.totalMatches || 0,
    activeProjects: stats?.activeProjects || 0,
    totalSpent: stats?.totalSpent || 0,
    activeChats: stats?.activeChats || 0,
  }), [stats]);

  // Avoid showing a full-screen loader that can linger over other pages.
  // We just wait for the first client render, then let normal content render.
  if (!isClient) {
    return null;
  }

  // When unauthenticated, the layout's auth guard will redirect to /login.
  // The page itself should not show a "Loading your dashboard" screen.
  if (status === "unauthenticated") {
    return null;
  }

  // Check sessionStorage for logout flag as fallback
  const logoutFlag = typeof window !== 'undefined' ? sessionStorage.getItem('isLoggingOut') === 'true' : false;
  const isLoggingOutState = isLoggingOut || logoutFlag;
  
  if (isLoggingOutState) {
    const message = "Logging out...";
    const subMessage = "Please wait";

    return (
      <div className="flex items-center justify-center min-h-[60vh] bg-black">
        <div className="text-center">
          <div className="relative w-16 h-16 mx-auto mb-4">
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-white/30 border-r-white/30 animate-spin" />
            <div className="absolute inset-2 rounded-full border-4 border-transparent border-b-white/40 border-l-white/40 animate-[spin_1.2s_linear_infinite_reverse]" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-2 h-2 bg-white rounded-full shadow-[0_0_12px_rgba(255,255,255,0.6)]" />
            </div>
          </div>
          <p className="text-lg font-semibold text-white">{message}</p>
          <p className="text-sm text-zinc-400 mt-2">{subMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 text-white">
      {/* Security Payment Modal */}
      {pendingSecurity && (
        <SecurityPaymentModal
          isOpen={securityModalOpen}
          onClose={() => {
            setSecurityModalOpen(false);
            setContractData(undefined);
          }}
          projectId={pendingSecurity.projectId}
          projectTitle={pendingSecurity.projectTitle}
          expertName={pendingSecurity.providerName}
          budget={pendingSecurity.budgetNum}
          // From the dashboard, we only fetch contractData when a contract is actually required.
          // So if contractData is defined, we can confidently say a contract is required.
          requiresContractFlag={typeof contractData !== "undefined"}
          contractData={contractData}
          onPaid={() => {
            // refresh projects to reflect paid status
            setContractData(null);
            loadDashboardData();
          }}
        />
      )}
      {/* Welcome Header */}
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-white via-sky-300 to-emerald-300 bg-clip-text text-transparent font-[var(--font-space-grotesk)]">
            Welcome, {session?.user?.name}!
          </h1>
          <p className="text-lg text-zinc-400 mt-1">
            Here's an overview of your projects and expert matches
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-zinc-900/70 rounded-2xl shadow-[0_0_40px_-18px_rgba(0,0,0,0.9)] border border-white/10 p-4 sm:p-6">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-lg sm:text-xl font-semibold text-white mb-4 text-center">
            Find Your Perfect Expert
          </h2>
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-zinc-500" />
              <input
                type="text"
                placeholder="Search for experts by name, expertise, or skills..."
                className="w-full pl-12 pr-4 py-3 sm:py-4 border border-white/10 rounded-xl bg-black/60 text-sm sm:text-base text-white placeholder:text-zinc-500 focus:ring-2 focus:ring-sky-500 focus:border-transparent outline-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const query = (e.target as HTMLInputElement).value.trim();
                    if (query) {
                      router.push(`/consumer-dashboard/browse?search=${encodeURIComponent(query)}`);
                    }
                  }
                }}
              />
              <Button
                className="hidden sm:block absolute right-2 top-1/2 transform -translate-y-1/2 bg-white text-black hover:bg-zinc-100 px-6 py-2 rounded-lg font-medium shadow-sm"
                onClick={(e) => {
                  const input = (e.target as HTMLElement).parentElement?.querySelector('input') as HTMLInputElement;
                  const query = input?.value.trim();
                  if (query) {
                    router.push(`/consumer-dashboard/browse?search=${encodeURIComponent(query)}`);
                  }
                }}
              >
                Search
              </Button>
            </div>
            <Button
              className="sm:hidden w-full bg-white text-black hover:bg-zinc-100 py-3 rounded-lg font-medium shadow-sm"
              onClick={(e) => {
                const input = (e.target as HTMLElement).closest('.space-y-3')?.querySelector('input') as HTMLInputElement;
                const query = input?.value.trim();
                if (query) {
                  router.push(`/consumer-dashboard/browse?search=${encodeURIComponent(query)}`);
                }
              }}
            >
              Search
            </Button>
          </div>
          <p className="text-xs sm:text-sm text-zinc-500 mt-3 text-center">
            Press Enter or click Search to find experts matching your criteria
          </p>
        </div>
      </div>

      {/* Action Buttons - match expert dashboard stat card aesthetic */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 w-full py-2">
        {/* Browse Experts */}
        <motion.button
          type="button"
          onClick={() => router.push('/consumer-dashboard/browse')}
          className="group relative overflow-hidden rounded-3xl bg-zinc-900/70 border border-white/10 hover:border-white/30 hover:bg-zinc-900/90 transition-all duration-300 text-left flex flex-col justify-between min-h-40 px-5 py-5"
          whileHover={{ y: -2, scale: 1.01 }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-sky-500/10 via-transparent to-transparent opacity-80 pointer-events-none" />
          <div className="absolute -right-6 -bottom-10 w-32 h-32 bg-sky-500/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-start justify-between gap-3 relative z-10">
            <div className="flex flex-col gap-1">
              <p className="text-[11px] tracking-[0.16em] text-zinc-400 uppercase font-mono">
                Browse Experts
              </p>
              <p className="text-xl sm:text-2xl font-semibold text-white font-[var(--font-space-grotesk)]">
                Explore
              </p>
              <p className="text-xs text-zinc-400 mt-1">
                Explore our expert network
              </p>
            </div>
            <div className="shrink-0">
              <div className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 border border-white/20 text-[10px] font-medium text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE
              </div>
            </div>
          </div>
        </motion.button>

        {/* Post a Job */}
        <motion.button
          type="button"
          onClick={() => router.push('/consumer-dashboard/jobs')}
          className="group relative overflow-hidden rounded-3xl bg-zinc-900/70 border border-white/10 hover:border-white/30 hover:bg-zinc-900/90 transition-all duration-300 text-left flex flex-col justify-between min-h-40 px-5 py-5"
          whileHover={{ y: -2, scale: 1.01 }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 via-transparent to-transparent opacity-80 pointer-events-none" />
          <div className="absolute -right-6 -bottom-10 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-start justify-between gap-3 relative z-10">
            <div className="flex flex-col gap-1">
              <p className="text-[11px] tracking-[0.16em] text-zinc-400 uppercase font-mono">
                Post a Job
              </p>
              <p className="text-xl sm:text-2xl font-semibold text-white font-[var(--font-space-grotesk)]">
                Hire
              </p>
              <p className="text-xs text-zinc-400 mt-1">
                Describe your requirements
              </p>
            </div>
            <div className="shrink-0">
              <div className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 border border-white/20 text-[10px] font-medium text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE
              </div>
            </div>
          </div>
        </motion.button>

        {/* AI Matchmaking */}
        <motion.button
          type="button"
          onClick={() => router.push('/consumer-dashboard/ai-match')}
          className="group relative overflow-hidden rounded-3xl bg-zinc-900/70 border border-white/10 hover:border-white/30 hover:bg-zinc-900/90 transition-all duration-300 text-left flex flex-col justify-between min-h-40 px-5 py-5"
          whileHover={{ y: -2, scale: 1.01 }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/15 via-transparent to-transparent opacity-90 pointer-events-none" />
          <div className="absolute -right-6 -bottom-10 w-32 h-32 bg-purple-500/15 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-start justify-between gap-3 relative z-10">
            <div className="flex flex-col gap-1">
              <p className="text-[11px] tracking-[0.16em] text-zinc-400 uppercase font-mono">
                AI Matchmaking
              </p>
              <p className="text-xl sm:text-2xl font-semibold text-white font-[var(--font-space-grotesk)]">
                Match
              </p>
              <p className="text-xs text-zinc-400 mt-1">
                Get personalized matches
              </p>
            </div>
            <div className="shrink-0">
              <div className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 border border-white/20 text-[10px] font-medium text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE
              </div>
            </div>
          </div>
        </motion.button>

        {/* Create Project */}
        <motion.button
          type="button"
          onClick={() => router.push('/consumer-dashboard/projects')}
          className="group relative overflow-hidden rounded-3xl bg-zinc-900/70 border border-white/10 hover:border-white/30 hover:bg-zinc-900/90 transition-all duration-300 text-left flex flex-col justify-between min-h-40 px-5 py-5"
          whileHover={{ y: -2, scale: 1.01 }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/12 via-transparent to-transparent opacity-90 pointer-events-none" />
          <div className="absolute -right-6 -bottom-10 w-32 h-32 bg-emerald-500/12 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-start justify-between gap-3 relative z-10">
            <div className="flex flex-col gap-1">
              <p className="text-[11px] tracking-[0.16em] text-zinc-400 uppercase font-mono">
                Create Project
              </p>
              <p className="text-xl sm:text-2xl font-semibold text-white font-[var(--font-space-grotesk)]">
                Launch
              </p>
              <p className="text-xs text-zinc-400 mt-1">
                Start a new project
              </p>
            </div>
            <div className="shrink-0">
              <div className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 border border-white/20 text-[10px] font-medium text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE
              </div>
            </div>
          </div>
        </motion.button>
      </div>


      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:items-stretch">
        {/* Top Rated Experts */}
        <div className="lg:col-span-2 h-full">
          <Card className="border border-white/10 bg-zinc-950/70 shadow-[0_0_40px_-18px_rgba(0,0,0,1)] h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5 text-yellow-400" />
                <span className="text-white">Top Rated Experts</span>
              </CardTitle>
              <CardDescription>
                <span className="text-zinc-400">
                  Our highest-rated experts based on client feedback
                </span>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {isDataLoaded && topExperts.length > 0 ? (
                  topExperts.map((expert, index) => (
                    <div
                      key={expert.id}
                      className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-4 rounded-xl border border-white/10 bg-zinc-900/60 hover:border-white/30 hover:shadow-lg transition-all cursor-pointer relative overflow-hidden"
                      onClick={() => handleQuickNav(`/consumer-dashboard/browse/${expert.id}`)}
                    >
                      <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                        <Avatar className="h-12 w-12 shrink-0">
                          <AvatarImage src={expert.profileImageUrl || expert.profileImage || ""} />
                          <AvatarFallback className="bg-sky-500/20 text-sky-300 font-bold">
                            {expert.name[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <h3 className="font-semibold text-white truncate">{expert.name}</h3>
                          </div>
                          <p className="text-sm text-zinc-400 mb-1 truncate">{expert.expertise}</p>
                          <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs text-zinc-500">
                            <span className="flex items-center gap-1 shrink-0">
                              <MapPin className="h-3 w-3" />
                              <span className="truncate">{expert.location}</span>
                            </span>
                            <span className="flex items-center gap-1 shrink-0">
                              <Clock className="h-3 w-3" />
                              {expert.experience}
                            </span>
                            <span className="flex items-center gap-1 shrink-0">
                              <Briefcase className="h-3 w-3" />
                              {expert.completedProjects} projects
                            </span>
                          </div>
                        </div>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="shrink-0 w-full sm:w-auto self-start sm:self-center border-white/20 text-white hover:bg-white hover:text-black"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickNav(`/consumer-dashboard/browse/${expert.id}`);
                        }}
                      >
                        View Profile
                      </Button>
                    </div>
                  ))
                ) : isDataLoaded ? (
                  <div className="text-center py-8">
                    <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-zinc-900 flex items-center justify-center border border-white/10">
                      <Users className="h-6 w-6 text-zinc-500" />
                    </div>
                    <p className="text-zinc-400">No experts available</p>
                    <p className="text-sm text-zinc-500">Check back later for updates</p>
                  </div>
                ) : (
                  // Loading skeleton
                  Array.from({ length: 3 }).map((_, index) => (
                    <div key={index} className="flex items-center gap-4 p-4 rounded-xl border border-white/10 bg-zinc-900/60">
                      <div className="h-12 w-12 bg-zinc-800 rounded-full animate-pulse" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-zinc-800 rounded w-1/3 animate-pulse" />
                        <div className="h-3 bg-zinc-800 rounded w-1/2 animate-pulse" />
                        <div className="h-3 bg-zinc-800 rounded w-2/3 animate-pulse" />
                      </div>
                      <div className="h-8 w-20 bg-zinc-800 rounded animate-pulse" />
                    </div>
                  ))
                )}
              </div>
              <div className="mt-6">
                <Button 
                  variant="outline" 
                  className="w-full border-white/20 text-white hover:bg-white hover:text-black" 
                  onClick={() => handleQuickNav('/consumer-dashboard/browse')}
                >
                  Browse All Experts
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Active Jobs */}
        <div className="h-full">
          <Card className="border border-white/10 bg-zinc-950/70 shadow-[0_0_40px_-18px_rgba(0,0,0,1)] h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-emerald-400" />
                <span className="text-white">Active Jobs</span>
              </CardTitle>
              <CardDescription>
                <span className="text-zinc-400">
                  Your posted jobs that are currently active
                </span>
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <div className="space-y-3 h-full">
                {isDataLoaded && activeJobs.length > 0 ? (
                  <div className="space-y-3 max-h-[400px] overflow-y-auto">
                    {activeJobs.slice(0, 3).map((job) => (
                      <div
                        key={job.id}
                        className="flex items-center justify-between p-3 rounded-xl border border-white/10 bg-zinc-900/60 hover:border-white/30 hover:shadow-lg transition-all cursor-pointer"
                        onClick={() => handleQuickNav(`/consumer-dashboard/jobs/${job.id}`)}
                      >
                        <div className="flex-1">
                          <h4 className="font-medium text-white truncate">{job.title}</h4>
                          <p className="text-sm text-zinc-400">{job.category}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-1 rounded-full">
                              {job.status}
                            </span>
                            <span className="text-xs text-zinc-400">
                              {job.compensationMin && job.compensationMax
                                ? `₹${job.compensationMin.toLocaleString()}-₹${job.compensationMax.toLocaleString()}/year`
                                : job.compensationMin
                                ? `₹${job.compensationMin.toLocaleString()}+/year`
                                : '—'}
                            </span>
                          </div>
                        </div>
                          <ArrowRight className="h-4 w-4 text-zinc-500" />
                      </div>
                    ))}
                  </div>
                ) : isDataLoaded ? (
                  <div className="text-center py-8 h-full flex flex-col justify-center">
                    <ClipboardList className="h-8 w-8 text-zinc-500 mx-auto mb-2" />
                    <p className="text-zinc-400 text-sm">No active jobs</p>
                    <p className="text-xs text-zinc-500">Post a job to get started</p>
                  </div>
                ) : (
                  // Loading skeleton
                  <div className="space-y-3">
                    {Array.from({ length: 2 }).map((_, index) => (
                      <div key={index} className="flex items-center gap-3 p-3 rounded-xl border border-white/10">
                        <div className="h-4 w-4 bg-zinc-800 rounded animate-pulse" />
                        <div className="flex-1 space-y-1">
                          <div className="h-3 bg-zinc-800 rounded w-3/4 animate-pulse" />
                          <div className="h-2 bg-zinc-800 rounded w-1/2 animate-pulse" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {activeJobs.length > 3 && (
                <div className="mt-4">
                  <Button 
                    variant="outline" 
                    className="w-full border-white/20 text-white hover:bg-white hover:text-black" 
                    onClick={() => handleQuickNav('/consumer-dashboard/jobs')}
                  >
                    View All Jobs ({activeJobs.length})
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Activity and Active Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <Card className="border border-white/10 shadow-[0_0_40px_-18px_rgba(0,0,0,1)] bg-zinc-950/70">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-sky-400" />
                  <span className="text-white">Recent Activity</span>
                </CardTitle>
                <CardDescription>
                  <span className="text-zinc-400">
                    Your latest interactions and updates
                  </span>
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={refreshActivityData}
                className="text-zinc-400 hover:text-white hover:bg-white/5"
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {isDataLoaded && recentActivity.length > 0 ? (
                <div className="space-y-4 max-h-[400px] overflow-y-auto">
                  {recentActivity.slice(0, 5).map((activity, index) => (
                    <div
                      key={activity.id}
                      className="flex items-start gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors"
                    >
                      <div className="text-lg mt-1 flex-shrink-0">{activity.icon}</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{activity.title}</p>
                        <p className="text-xs text-zinc-400 mt-1">{activity.description}</p>
                        <p className="text-xs text-zinc-500 mt-1">
                          {new Date(activity.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : isDataLoaded ? (
                <div className="text-center py-8">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-zinc-900 flex items-center justify-center border border-white/10">
                    <Calendar className="h-6 w-6 text-zinc-500" />
                  </div>
                  <p className="text-zinc-400">No recent activity</p>
                  <p className="text-sm text-zinc-500">Start a project to see updates</p>
                </div>
              ) : (
                // Loading skeleton
                Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="flex items-start gap-3 p-3">
                    <div className="w-2 h-2 rounded-full bg-zinc-800 mt-2 flex-shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-zinc-800 rounded w-3/4 animate-pulse" />
                      <div className="h-2 bg-zinc-800 rounded w-1/2 animate-pulse" />
                      <div className="h-2 bg-zinc-800 rounded w-1/3 animate-pulse" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Active Projects */}
        <Card className="border border-white/10 shadow-[0_0_40px_-18px_rgba(0,0,0,1)] bg-zinc-950/70">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-sky-400" />
              <span className="text-white">Active Projects</span>
            </CardTitle>
            <CardDescription>
              <span className="text-zinc-400">
                Projects with approved experts
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {isDataLoaded && activeProjects.length > 0 ? (
                activeProjects.slice(0, 3).map((project) => (
                  <div
                    key={project.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-white/10 bg-zinc-900/60 hover:border-white/30 hover:shadow-lg transition-all cursor-pointer"
                    onClick={() => handleQuickNav('/consumer-dashboard/projects')}
                  >
                    <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-white truncate">{project.title || project.name}</h4>
                        <p className="text-sm text-zinc-400 truncate">{project.description}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                        <span className="text-xs bg-sky-500/20 text-sky-300 px-2 py-1 rounded-full">
                          {project.status}
                        </span>
                        {project.budget && (
                          <span className="text-xs text-zinc-300 font-medium">
                            Budget: {project.budget}
                          </span>
                        )}
                        <span className="text-xs text-zinc-500 truncate">
                          {project.expertName || project.providerName ? `Expert: ${project.expertName || project.providerName}` : 'Pending Expert'}
                        </span>
                        {project.deliverables && (
                          <span className="text-xs text-zinc-400 truncate">
                            Deliverables: {Array.isArray(project.deliverables) ? project.deliverables.join(', ') : project.deliverables}
                          </span>
                        )}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-zinc-500" />
                  </div>
                ))
              ) : isDataLoaded ? (
                <div className="text-center py-6">
                  <Briefcase className="h-8 w-8 text-zinc-500 mx-auto mb-2" />
                  <p className="text-zinc-400 text-sm">No active projects</p>
                  <p className="text-xs text-zinc-500">Create a project to get started</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {Array.from({ length: 2 }).map((_, index) => (
                    <div key={index} className="flex items-center gap-3 p-3 rounded-xl border border-white/10">
                      <div className="h-4 w-4 bg-zinc-800 rounded animate-pulse" />
                      <div className="flex-1 space-y-1">
                        <div className="h-3 bg-zinc-800 rounded w-3/4 animate-pulse" />
                        <div className="h-2 bg-zinc-800 rounded w-1/2 animate-pulse" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {activeProjects.length > 3 && (
              <div className="mt-4">
                <Button 
                  variant="outline" 
                  className="w-full border-white/20 text-white hover:bg-white hover:text-black" 
                  onClick={() => handleQuickNav('/consumer-dashboard/projects')}
                >
                  View All Projects ({activeProjects.length})
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
} 