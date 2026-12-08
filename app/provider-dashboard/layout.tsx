"use client";
import BrandMark from "@/components/BrandMark";

import { BRAND } from "@/lib/brand";
import { useState, useEffect, Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { signOut } from "next-auth/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import NotificationDropdown from "@/components/notifications/NotificationDropdown";
import MobileNotificationModal from "@/components/notifications/MobileNotificationModal";
import AIWorkAdvisor from "@/components/AIWorkAdvisor";
import ProjectCommencementModal from "@/components/ProjectCommencementModal";
import TimesheetApprovalModal from "@/components/TimesheetApprovalModal";
import { getPusherClient } from "@/lib/pusher-client";
import {
  LayoutDashboard,
  MessageSquare,
  User,
  BarChart3,
  LogOut,
  Menu,
  X,
  AlertCircle,
  CheckCircle,
  Clock,
  Briefcase,
  FileText,
  HelpCircle,
  Calendar,
  CalendarCheck,
  ClipboardList,
  Settings,
  Bell,
  ChevronDown,
  BookOpen,
  DollarSign,
  Users,
  Target,
  Award,
  Zap,
  UserCheck,
  ChevronRight,
  Shield,
  Sparkles,
  Star,
  Send,
  Copy,
  ThumbsUp,
  ThumbsDown,
  Bot,
  Brain,
  TrendingUp,
  Lightbulb,
  ArrowRight,
  Gift,
  Users2,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

// Remove all AI Work Advisor (AI Assistant) code, including state, handlers, and UI

// Component to handle searchParams with Suspense
function NewUserDetector({ setIsNewUser }: { setIsNewUser: (value: boolean) => void }) {
  const searchParams = useSearchParams();
  
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Check URL params first
      const newUserParam = searchParams?.get('newUser');
      if (newUserParam === 'true') {
        setIsNewUser(true);
        // Clear the param from sessionStorage after using it
        sessionStorage.removeItem('isNewUser');
      } else {
        // Check sessionStorage as fallback
        const storedNewUser = sessionStorage.getItem('isNewUser');
        if (storedNewUser === 'true') {
          setIsNewUser(true);
          sessionStorage.removeItem('isNewUser');
        }
      }
    }
  }, [searchParams, setIsNewUser]);
  
  return null;
}

const navigation = [
  {
    name: "Overview",
    href: "/provider-dashboard",
    icon: LayoutDashboard,
    description: "Overview & analytics",
  },
  {
    name: "Chats",
    href: "/provider-dashboard/clients",
    icon: MessageSquare,
    description: "Client conversations & messages",
  },
  {
    name: "Jobs",
    href: "/provider-dashboard/jobs",
    icon: Briefcase,
    description: "Browse and apply to client-posted jobs",
  },
  {
    name: "Projects",
    href: "/provider-dashboard/timesheet",
    icon: Calendar,
    description: "Manage your projects",
  },
  {
    name: "Earnings",
    href: "/provider-dashboard/earnings",
    icon: BarChart3,
    description: "View earnings & stats",
  },
  {
    name: "Calendar",
    href: "/provider-dashboard/calendar",
    icon: CalendarCheck,
    description: "Manage schedule & bookings",
  },
];

export default function ProviderDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileStatus, setProfileStatus] = useState<'loading' | 'incomplete' | 'pending' | 'approved'>('loading');
  const [notificationCount, setNotificationCount] = useState(0);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMobileNotifications, setShowMobileNotifications] = useState(false);
  const [showAIWorkAdvisor, setShowAIWorkAdvisor] = useState(false);
  const [showCommencementModal, setShowCommencementModal] = useState(false);
  const [showTimesheetApprovalModal, setShowTimesheetApprovalModal] = useState(false);
  const [commencementProject, setCommencementProject] = useState<{
    id: string;
    title: string;
    description?: string;
    clientName: string;
    budget?: number;
    startDate?: Date;
    endDate?: Date;
  } | null>(null);
  const [timesheetApprovalData, setTimesheetApprovalData] = useState<{
    projectId: string;
    projectTitle: string;
    deliverableTitle: string;
    deliverableId: string;
    clientName: string;
  } | null>(null);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();

  // Add session status logging
  useEffect(() => {
    console.log("Layout - Session Status:", sessionStatus);
    console.log("Layout - Session Data:", session);
  }, [sessionStatus, session]);

  // Handle session check in useEffect
  useEffect(() => {
    if (sessionStatus === "authenticated") {
      if (!session?.user || (session.user as any).role !== "PROVIDER") {
        router.replace("/login/provider");
      }
    }
  }, [sessionStatus, session, router]);


  // Handle redirects based on profile status
  useEffect(() => {
    if (profileStatus === 'incomplete') {
      router.replace("/expert-vetting");
    } else if (profileStatus === 'pending' && pathname !== "/provider-dashboard/settings") {
      router.replace("/provider-dashboard/settings");
    }
  }, [profileStatus, pathname, router]);

  // Profile fetching effect
  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      if (sessionStatus !== "authenticated") {
        return;
      }

      try {
        const response = await fetch("/api/provider/profile", { headers: { accept: "application/json" } });
        if (!isMounted) return;

        // Handle redirects or non-JSON responses gracefully
        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          console.error("Layout - Non-JSON response", { status: response.status });
          if (isMounted) setIsLoading(false);
          return;
        }

        const data = await response.json();
        if (!response.ok) {
          console.error("Layout - API error:", {
            status: response.status,
            statusText: response.statusText,
            data
          });
          if (isMounted) setIsLoading(false);
          return;
        }

        if (isMounted) {
          setProfile(data);
          
          // Determine profile status
          if (!data.providerProfile) {
            setProfileStatus('incomplete');
          } else {
            // Check if profile is approved by admin (this should be the primary check)
            const isProfileApproved = data.providerProfile.isApproved === true || 
              data.providerProfile.status === "APPROVED" ||
              data.providerProfile.status === "ACTIVE";
            
            // If profile is approved, set status to approved regardless of other checks
            if (isProfileApproved) {
              setProfileStatus('approved');
            } else {
              // Check if this is a newly created profile (just signed up) - only if not approved
              const isNewProfile = !data.providerProfile.coreCapability || 
                !data.providerProfile.positioningStatement ||
                !data.providerProfile.mainDomain ||
                data.providerProfile.vettingStep < 4;
              
              // Check if profile is complete using the new vetting form criteria
              const isProfileComplete = data.providerProfile.coreCapability &&
                data.providerProfile.positioningStatement &&
                data.providerProfile.tonePreference &&
                data.providerProfile.mainDomain &&
                data.providerProfile.subSpecialities &&
                data.providerProfile.subSpecialities.length > 0 &&
                data.providerProfile.topExperiences &&
                data.providerProfile.topExperiences.length > 0 &&
                data.providerProfile.industryExpertise &&
                data.providerProfile.industryExpertise.length > 0 &&
                data.providerProfile.advisoryTypes &&
                data.providerProfile.engagementModels &&
                data.providerProfile.engagementModels.length > 0 &&
                data.providerProfile.timeCommitment &&
                data.providerProfile.rateRange &&
                data.providerProfile.languages &&
                data.providerProfile.languages.length > 0 &&
                data.providerProfile.travelWillingness &&
                data.providerProfile.mobileNumber &&
                data.providerProfile.ndaAccepted;

              if (isNewProfile || !isProfileComplete) {
                setProfileStatus('incomplete');
              } else {
                setProfileStatus('pending');
              }
            }
          }
        }
      } catch (error) {
        console.error("Layout - Fetch error:", error);
        if (isMounted) {
          setIsLoading(false);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, [sessionStatus, session?.user?.id]);

  // Fetch notification count and notifications
  useEffect(() => {
    // Only fetch if session is authenticated
    if (sessionStatus !== "authenticated" || !session?.user?.id) {
      return;
    }

    const fetchNotifications = async () => {
      try {
        // Fetch provider notifications which includes unread messages count
        const response = await fetch('/api/provider/notifications', {
          credentials: 'include',
        });
        if (response.ok) {
          const data = await response.json();
          // Use unreadMessagesCount from counts for the red dot
          setNotificationCount(data.counts?.unreadMessages || 0);
          setNotifications(data.notifications || []);
        } else {
          // Silently handle errors - don't spam console
          if (response.status !== 401) {
            console.error('Error fetching notifications:', response.status);
          }
        }
      } catch (error) {
        // Only log if it's not a network error (which can happen during page load)
        if (error instanceof Error && error.name !== 'TypeError') {
          console.error('Error fetching notifications:', error);
        }
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [sessionStatus, session?.user?.id]);

  // Check for pending modals on mount/login
  useEffect(() => {
    if (sessionStatus !== "authenticated" || !session?.user?.id) return;

    const checkPendingModals = async () => {
      try {
        const response = await fetch('/api/provider/pending-modals');
        if (response.ok) {
          const data = await response.json();
          
          // Check for project commencement modal
          if (data.projectCommencement) {
            const shownKey = `project-commencement-${data.projectCommencement.projectId}`;
            const hasShown = typeof window !== 'undefined' ? localStorage.getItem(shownKey) : null;
            
            if (!hasShown) {
              setCommencementProject({
                id: data.projectCommencement.projectId,
                title: data.projectCommencement.projectTitle,
                description: data.projectCommencement.projectDescription,
                clientName: data.projectCommencement.clientName,
                budget: data.projectCommencement.budget,
                startDate: data.projectCommencement.startDate ? new Date(data.projectCommencement.startDate) : new Date(),
                endDate: data.projectCommencement.endDate ? new Date(data.projectCommencement.endDate) : undefined,
              });
              setShowCommencementModal(true);
              if (typeof window !== 'undefined') {
                localStorage.setItem(shownKey, 'true');
              }
            }
          }
          
          // Check for timesheet approval modal
          if (data.timesheetApproval) {
            const shownKey = `timesheet-approval-${data.timesheetApproval.deliverableId}`;
            const hasShown = typeof window !== 'undefined' ? localStorage.getItem(shownKey) : null;
            
            if (!hasShown) {
              setTimesheetApprovalData({
                projectId: data.timesheetApproval.projectId,
                projectTitle: data.timesheetApproval.projectTitle,
                deliverableTitle: data.timesheetApproval.deliverableTitle,
                deliverableId: data.timesheetApproval.deliverableId,
                clientName: data.timesheetApproval.clientName,
              });
              setShowTimesheetApprovalModal(true);
              if (typeof window !== 'undefined') {
                localStorage.setItem(shownKey, 'true');
              }
            }
          }
        }
      } catch (error) {
        console.error('Error checking pending modals:', error);
      }
    };

    checkPendingModals();
  }, [sessionStatus, session?.user?.id]);

  // Real-time Pusher listeners for modals and unread messages
  useEffect(() => {
    if (sessionStatus !== "authenticated" || !session?.user?.id) return;

    const pusher = getPusherClient();
    if (!pusher) return;

    const channelName = `private-user-${session.user.id}`;
    const channel = pusher.subscribe(channelName);
    
    // Listen for new messages to update unread count in real-time
    const handleNewMessage = () => {
      // Refresh notification count when new message arrives
      fetch('/api/provider/notifications')
        .then(res => res.json())
        .then(data => {
          setNotificationCount(data.counts?.unreadMessages || 0);
        })
        .catch(err => console.error('Error refreshing notification count:', err));
    };
    
    channel.bind('new-message', handleNewMessage);

    // Listen for project created event (project commencement modal)
    const handleProjectCreated = (data: any) => {
      if (data.project && data.providerId === session.user.id) {
        // Check if we've already shown this modal
        const shownKey = `project-commencement-${data.project.id}`;
        const hasShown = typeof window !== 'undefined' ? localStorage.getItem(shownKey) : null;
        
        // Also check if modal is already open to prevent double pop-up
        // Use a ref or state check to ensure we don't open multiple modals
        if (!hasShown && !showCommencementModal && !commencementProject) {
          // Mark as shown immediately to prevent race conditions
          if (typeof window !== 'undefined') {
            localStorage.setItem(shownKey, 'true');
          }
          
          setCommencementProject({
            id: data.project.id,
            title: data.project.title || data.projectTitle || 'Project',
            description: data.project.description,
            clientName: data.clientName || 'Client',
            budget: data.project.budget,
            startDate: data.project.startDate ? new Date(data.project.startDate) : new Date(),
            endDate: data.project.endDate ? new Date(data.project.endDate) : undefined,
          });
          setShowCommencementModal(true);
        }
      }
    };

    // Listen for timesheet approved with next deliverable
    const handleTimesheetApproved = (data: any) => {
      if (data.deliverableId && data.projectId) {
        // Check if we've already shown this modal
        const shownKey = `timesheet-approval-${data.deliverableId}`;
        const hasShown = typeof window !== 'undefined' ? localStorage.getItem(shownKey) : null;
        
        if (!hasShown) {
          setTimesheetApprovalData({
            projectId: data.projectId,
            projectTitle: data.projectTitle || 'Project',
            deliverableTitle: data.deliverableTitle || 'Next Deliverable',
            deliverableId: data.deliverableId,
            clientName: data.clientName || 'Client',
          });
          setShowTimesheetApprovalModal(true);
          if (typeof window !== 'undefined') {
            localStorage.setItem(shownKey, 'true');
          }
        }
      }
    };

    const handleProjectCompleted = (data: { projectId: string; projectTitle?: string; clientId: string; providerId: string }) => {
      if (data.providerId === session.user.id) {
        toast.success('🎉 Congratulations! Your project has been completed successfully.', {
          duration: 6000,
        });
      }
    };

    channel.bind('project-created', handleProjectCreated);
    channel.bind('timesheet-approved-next-deliverable', handleTimesheetApproved);
    channel.bind('project-completed', handleProjectCompleted);
    channel.bind('pusher:subscription_succeeded', () => {
      console.log('Pusher subscription succeeded for provider modals:', channelName);
    });
    channel.bind('pusher:subscription_error', (error: any) => {
      console.error('Pusher subscription error:', error);
    });

    return () => {
      try {
        channel.unbind('project-created', handleProjectCreated);
        channel.unbind('timesheet-approved-next-deliverable', handleTimesheetApproved);
        channel.unbind('project-completed', handleProjectCompleted);
        channel.unbind('new-message', handleNewMessage);
        pusher.unsubscribe(channelName);
      } catch (error) {
        console.error('Error cleaning up Pusher subscription:', error);
      }
    };
  }, [sessionStatus, session?.user?.id]);

  // Click outside handler for notification dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (showNotifications && !target.closest('.notification-dropdown')) {
        setShowNotifications(false);
      }
    };

    if (showNotifications) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showNotifications]);

  // Notification handlers for mobile modal
  const handleMarkAsRead = async (notificationId: string) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}/read`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        setNotifications(prev => 
          prev.map(notification => 
            notification.id === notificationId 
              ? { ...notification, isRead: true }
              : notification
          )
        );
        setNotificationCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const response = await fetch('/api/notifications/mark-all-read', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        setNotifications(prev => 
          prev.map(notification => ({ ...notification, isRead: true }))
        );
        setNotificationCount(0);
        toast.success('All notifications marked as read');
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  const handleClearAll = async () => {
    try {
      // Clear all notifications from state
      setNotifications([]);
      setNotificationCount(0);
      setShowMobileNotifications(false);
      toast.success('All notifications cleared');
    } catch (error) {
      console.error('Error clearing notifications:', error);
    }
  };

  // Aggressively prefetch all dashboard routes immediately
  useEffect(() => {
    if (sessionStatus === "authenticated") {
      // Prefetch all navigation routes immediately and aggressively
      navigation.forEach((item) => {
        // Prefetch multiple times to ensure it's cached
        router.prefetch(item.href);
        // Use setTimeout to prefetch again after a short delay for better caching
        setTimeout(() => router.prefetch(item.href), 100);
      });
      // Also prefetch other common routes
      [
        '/provider-dashboard/legal',
        '/provider-dashboard/support',
        '/provider-dashboard/worksheet',
        '/provider-dashboard/complete-profile',
        '/provider-dashboard/settings',
        '/provider-dashboard/jobs',
        '/provider-dashboard/calendar'
      ].forEach((route) => {
        router.prefetch(route);
        setTimeout(() => router.prefetch(route), 100);
      });
    }
  }, [sessionStatus, router]);





  const handleLogout = async () => {
    setIsLoggingOut(true);
    // Set a flag in sessionStorage to indicate logout is in progress
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('isLoggingOut', 'true');
    }
    await signOut({ callbackUrl: "/login" });
  };

  // Handle authentication after all hooks are called
  if (sessionStatus === "loading" || isLoggingOut) {
    const loadingMessage = isLoggingOut 
      ? "Logging out" 
      : "Loading...";
    const subMessage = isLoggingOut 
      ? "Please wait" 
      : "Preparing content";
    
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <motion.div 
          className="text-center"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          {/* Modern Loading Animation */}
          <div className="relative w-20 h-20 mx-auto mb-6">
            {/* Outer rotating ring */}
            <motion.div
              className="absolute inset-0 rounded-full border-4 border-transparent border-t-white/30 border-r-white/30"
              animate={{ rotate: 360 }}
              transition={{
                duration: 1,
                repeat: Infinity,
                ease: "linear"
              }}
            />
            {/* Middle ring */}
            <motion.div
              className="absolute inset-2 rounded-full border-4 border-transparent border-b-white/40 border-l-white/40"
              animate={{ rotate: -360 }}
              transition={{
                duration: 1.2,
                repeat: Infinity,
                ease: "linear"
              }}
            />
            {/* Inner pulsing dot */}
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              <div className="w-2 h-2 bg-white rounded-full shadow-[0_0_12px_rgba(255,255,255,0.6)]"></div>
            </motion.div>
          </div>
          <p className="text-lg font-semibold text-white font-[var(--font-space-grotesk)]">{loadingMessage}</p>
          <p className="mt-2 text-sm text-zinc-400 font-normal">{subMessage}</p>
        </motion.div>
      </div>
    );
  }

  if (sessionStatus === "unauthenticated") {
    // Clear logout flag when redirecting to login
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('isLoggingOut');
    }
    router.push("/login");
    return null;
  }

  if (!session?.user || (session.user as any).role !== "PROVIDER") {
    router.push("/login");
    return null;
  }

  if (isLoading) {
    const loadingMessage = isLoggingOut 
      ? "Logging out" 
      : "Loading...";
    const subMessage = isLoggingOut 
      ? "Please wait" 
      : "Preparing content";
    
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <motion.div 
          className="text-center"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          {/* Modern Loading Animation */}
          <div className="relative w-20 h-20 mx-auto mb-6">
            {/* Outer rotating ring */}
            <motion.div
              className="absolute inset-0 rounded-full border-4 border-transparent border-t-white/30 border-r-white/30"
              animate={{ rotate: 360 }}
              transition={{
                duration: 1,
                repeat: Infinity,
                ease: "linear"
              }}
            />
            {/* Middle ring */}
            <motion.div
              className="absolute inset-2 rounded-full border-4 border-transparent border-b-white/40 border-l-white/40"
              animate={{ rotate: -360 }}
              transition={{
                duration: 1.2,
                repeat: Infinity,
                ease: "linear"
              }}
            />
            {/* Inner pulsing dot */}
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              <div className="w-2 h-2 bg-white rounded-full shadow-[0_0_12px_rgba(255,255,255,0.6)]"></div>
            </motion.div>
          </div>
          <p className="text-lg font-semibold text-white font-[var(--font-space-grotesk)]">{loadingMessage}</p>
          <p className="mt-2 text-sm text-zinc-400 font-normal">{subMessage}</p>
        </motion.div>
      </div>
    );
  }

  const isLocked = profileStatus === 'pending';
  
  // Show approval pending message if profile is complete but not approved
  if (profileStatus === 'pending') {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center relative">
        {/* Greyed out dashboard preview */}
        <div className="w-full max-w-6xl mx-auto space-y-8 p-8 select-none opacity-60 pointer-events-none">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-4xl font-bold text-white mb-2 font-[var(--font-space-grotesk)]">
              Expert Dashboard
            </h1>
            <p className="text-lg text-zinc-400 font-light">Welcome to your dashboard</p>
          </motion.div>
          {/* Key Metrics */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-zinc-400">Total Earnings</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-white font-[var(--font-space-grotesk)]">$0</div>
              </CardContent>
            </Card>
            <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-zinc-400">Active Clients</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-white font-[var(--font-space-grotesk)]">0</div>
              </CardContent>
            </Card>
            <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-zinc-400">Completed Projects</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-white font-[var(--font-space-grotesk)]">0</div>
              </CardContent>
            </Card>
            <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-zinc-400">Client Matches</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-white font-[var(--font-space-grotesk)]">0</div>
              </CardContent>
            </Card>
          </div>
          {/* Client Matches Section */}
          <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-white font-[var(--font-space-grotesk)]">Client Matches</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center text-zinc-400 py-8">
                No client matches yet
              </div>
            </CardContent>
          </Card>
        </div>
        {/* Overlay message */}
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-50 pointer-events-auto backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl shadow-2xl p-8 max-w-md text-center"
          >
            <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center">
              <AlertCircle className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-3 font-[var(--font-space-grotesk)]">Profile Under Review</h2>
            <p className="text-zinc-400 mb-6 leading-relaxed font-light">
              Your profile is currently being reviewed by our admin team. This process typically takes 1-2 business days.
            </p>
            <Button 
              onClick={handleLogout}
              className="bg-white text-black hover:bg-zinc-200 font-semibold px-8 py-3 rounded-2xl transition-all duration-200"
            >
              Log Out
            </Button>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      <Suspense fallback={null}>
        <NewUserDetector setIsNewUser={setIsNewUser} />
      </Suspense>
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-black/50 backdrop-blur-xl">
        <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 2xl:px-16">
          <div className="flex h-16 sm:h-[5rem] items-center justify-between gap-2 sm:gap-3">
          {/* Logo and Navigation */}
          <div className="flex items-center gap-4 sm:gap-6 flex-shrink-0">
            <div className="flex items-center gap-2 sm:gap-3">
            <BrandMark className="h-6 w-6 shrink-0" />
              <span className="text-lg sm:text-xl font-medium text-white hidden sm:inline font-[var(--font-space-grotesk)] tracking-tight">{BRAND.name}</span>
          </div>

          {/* Navigation */}
            <nav className="hidden lg:flex items-center gap-0.75 provider-dashboard-nav relative">
            {navigation.map((item, index) => {
                const isActive = pathname === item.href;
              
              return (
                  <button
                    key={item.name}
                    type="button"
                    onMouseEnter={() => {
                      // Aggressive prefetching on hover for instant navigation
                      router.prefetch(item.href);
                    }}
                    onPointerEnter={() => {
                      // Prefetch on pointer enter (works for both mouse and touch)
                      router.prefetch(item.href);
                    }}
                    onTouchStart={() => {
                      // Prefetch on touch for mobile devices
                      router.prefetch(item.href);
                    }}
                    onClick={(e) => {
                      // Direct navigation for instant response - no delays
                      if (!isActive) {
                        e.preventDefault();
                        e.stopPropagation();
                        // Use router.push directly for instant navigation
                        router.push(item.href);
                      }
                    }}
                    className={cn(
                      "relative flex items-center px-2 lg:px-4 py-2 rounded-full text-xs lg:text-sm font-normal transition-all duration-200 whitespace-nowrap z-10 cursor-pointer",
                      isActive
                        ? "text-black"
                        : "text-zinc-400 hover:text-white"
                    )}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeNavPill"
                        className="absolute inset-0 bg-white rounded-full"
                        transition={{
                          type: "spring",
                          stiffness: 100,
                          damping: 15,
                        }}
                      />
                    )}
                      {/* Red dot indicator for unread messages on Client Engagements */}
                      {item.href === "/provider-dashboard/clients" && notificationCount > 0 && (
                      <div className="absolute -top-1 -right-1 h-2 w-2 lg:h-2.5 lg:w-2.5 bg-red-500 rounded-full border-2 border-black shadow-sm animate-pulse z-20"></div>
                      )}
                    <span className="relative z-10">{item.name}</span>
                  </button>
              );
            })}
          </nav>
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3 flex-shrink-0">
            {/* Notifications */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="relative notification-dropdown"
            >
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl hover:bg-muted/50 transition-all duration-200 relative"
                onClick={() => {
                  // Use mobile modal on mobile devices, dropdown on desktop
                  if (window.innerWidth < 768) {
                    setShowMobileNotifications(true);
                  } else {
                    setShowNotifications(!showNotifications);
                  }
                }}
              >
                <Bell className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                {notificationCount > 0 && (
                  <Badge className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 h-5 w-5 sm:h-6 sm:w-6 bg-gradient-to-r from-red-500 to-pink-600 text-white text-[10px] sm:text-xs font-bold rounded-full flex items-center justify-center shadow-lg p-0"
                  >
                    {notificationCount > 9 ? '9+' : notificationCount}
                  </Badge>
                )}
              </Button>
              
              {/* Desktop Notification Dropdown */}
              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="absolute top-full -right-2 sm:right-0 mt-2 z-50 hidden md:block"
                  >
                    <NotificationDropdown
                      onClose={() => setShowNotifications(false)}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Vertical Separator */}
            <div className="h-8 w-px bg-white/20 mx-2"></div>

            {/* User Info */}
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-start hidden sm:flex">
                <p className="text-sm font-semibold text-white font-[var(--font-space-grotesk)] leading-tight">
                  {session?.user?.name || 'Provider'}
                </p>
                <p className="text-xs text-zinc-400 font-normal leading-tight">
                  Expert
                </p>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="relative h-10 w-10 sm:h-11 sm:w-11 md:h-12 md:w-12 rounded-full p-0 hover:bg-white/10 transition-all duration-200 border border-white/20 focus:ring-2 focus:ring-white/20"
                  >
                    <Avatar className="h-full w-full rounded-full overflow-hidden">
                      <AvatarImage 
                        src={profile?.providerProfile?.profileImageUrl || session?.user?.image || ""} 
                        alt={session?.user?.name || "User"}
                        className="object-cover"
                      />
                      <AvatarFallback className="bg-white text-black font-semibold text-sm sm:text-base md:text-lg">
                        {session?.user?.name?.charAt(0) || "P"}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
              <DropdownMenuContent 
                className="w-72 p-0 bg-zinc-900/95 backdrop-blur-xl border border-white/10 shadow-[0_0_30px_-10px_rgba(255,255,255,0.3)] rounded-2xl"
                align="end" 
                forceMount
              >
                <div className="p-4 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12 ring-2 ring-white/10 overflow-hidden">
                      <AvatarImage 
                        src={profile?.providerProfile?.profileImageUrl || session?.user?.image || ""} 
                        alt={session?.user?.name || "User"}
                        className="object-cover"
                      />
                      <AvatarFallback className="bg-white text-black font-semibold text-lg">
                        {session?.user?.name?.charAt(0) || "P"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-white truncate font-[var(--font-space-grotesk)]">{session?.user?.name || 'Provider'}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge className="bg-white text-black border-0 text-xs font-mono">
                          PRO MEMBER
                        </Badge>
                        {profile?.user?.uniqueId && (
                          <Badge className="bg-zinc-700 text-white border-0 text-xs font-mono">
                            {profile.user.uniqueId}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="p-2">
                  <DropdownMenuItem 
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 cursor-pointer text-white"
                    onMouseEnter={() => router.prefetch('/provider-dashboard/reviews')}
                    onClick={() => {
                      router.push('/provider-dashboard/reviews');
                    }}
                  >
                    <div className="p-2 rounded-lg bg-white/10 border border-white/10">
                      <Star className="h-4 w-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-white">Your Reviews</p>
                      <p className="text-xs text-zinc-400">See client feedback and ratings</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-zinc-400" />
                  </DropdownMenuItem>
                  
                  <DropdownMenuItem 
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 cursor-pointer text-white"
                    onMouseEnter={() => router.prefetch('/provider-dashboard/vetting')}
                    onClick={() => {
                      router.push('/provider-dashboard/vetting');
                    }}
                  >
                    <div className="p-2 rounded-lg bg-white/10 border border-white/10">
                      <Award className="h-4 w-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-white">Vetting Score</p>
                      <p className="text-xs text-zinc-400">View your verification status</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-zinc-400" />
                  </DropdownMenuItem>
                  
                  <DropdownMenuItem 
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 cursor-pointer text-white"
                    onMouseEnter={() => router.prefetch('/provider-dashboard/support')}
                    onClick={() => {
                      router.push('/provider-dashboard/support');
                    }}
                  >
                    <div className="p-2 rounded-lg bg-white/10 border border-white/10">
                      <HelpCircle className="h-4 w-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-white">Support & Community</p>
                      <p className="text-xs text-zinc-400">Get help and connect with others</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-zinc-400" />
                  </DropdownMenuItem>
                  
                  <DropdownMenuItem 
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 cursor-pointer text-white"
                    onMouseEnter={() => router.prefetch('/provider-dashboard/settings')}
                    onClick={() => {
                      router.push('/provider-dashboard/settings');
                    }}
                  >
                    <div className="p-2 rounded-lg bg-white/10 border border-white/10">
                      <Settings className="h-4 w-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-white">Account Settings</p>
                      <p className="text-xs text-zinc-400">Manage your profile, security & billing</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-zinc-400" />
                  </DropdownMenuItem>
                  
                  <DropdownMenuSeparator className="my-2 bg-white/10" />
                  
                  <DropdownMenuItem 
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 cursor-pointer text-white"
                    onClick={handleLogout}
                  >
                    <div className="p-2 rounded-lg bg-white/10 border border-white/10">
                      <LogOut className="h-4 w-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-white">Sign Out</p>
                      <p className="text-xs text-zinc-400">Log out of your account</p>
                    </div>
                  </DropdownMenuItem>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
            </div>

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden h-9 w-9 sm:h-10 sm:w-10 rounded-xl hover:bg-muted/50 transition-all duration-200"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
              ) : (
                <Menu className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden border-t border-white/5 bg-black/95 backdrop-blur-xl overflow-hidden"
            >
              <ScrollArea className="max-h-[calc(100vh-4rem)]">
                <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 space-y-1.5 sm:space-y-2 provider-dashboard-nav">
                  {navigation.map((item, index) => {
                    const isActive = pathname === item.href;
                    
                    return (
                      <button
                        key={item.name}
                        type="button"
                        onMouseEnter={() => {
                          router.prefetch(item.href);
                        }}
                        onPointerEnter={() => {
                          // Prefetch on pointer enter (works for both mouse and touch)
                          router.prefetch(item.href);
                        }}
                        onTouchStart={() => {
                          // Prefetch on touch for mobile devices
                          router.prefetch(item.href);
                        }}
                        onClick={(e) => {
                          if (!isActive) {
                            e.preventDefault();
                            e.stopPropagation();
                            // Direct navigation for instant response
                            router.push(item.href);
                            setMobileMenuOpen(false);
                          } else {
                            setMobileMenuOpen(false);
                          }
                        }}
                        className={cn(
                          "relative flex items-center px-3 sm:px-4 py-2.5 sm:py-3 rounded-full text-sm sm:text-base font-normal transition-all duration-200 min-h-[44px] active:scale-[0.98] cursor-pointer w-full text-left",
                          isActive
                            ? "text-black"
                            : "text-zinc-400 hover:text-white"
                        )}
                      >
                        {isActive && (
                          <motion.div
                            layoutId="activeNavPillMobile"
                            className="absolute inset-0 bg-white rounded-full"
                            transition={{
                              type: "spring",
                              stiffness: 100,
                              damping: 15,
                            }}
                          />
                        )}
                          {/* Red dot indicator for unread messages on Client Engagements */}
                          {item.href === "/provider-dashboard/clients" && notificationCount > 0 && (
                          <div className="absolute -top-1 -right-1 h-2 w-2 sm:h-2.5 sm:w-2.5 bg-red-500 rounded-full border-2 border-black shadow-sm animate-pulse z-20"></div>
                          )}
                        <span className="truncate relative z-10">{item.name}</span>
                      </button>
                    );
                  })}
                </div>
              </ScrollArea>
            </motion.div>
          )}
        </AnimatePresence>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 py-4 sm:py-8 bg-black">
        <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 2xl:px-16">
        {children}
        </div>
      </main>

      {/* AI Work Advisor */}
      <AIWorkAdvisor 
        open={showAIWorkAdvisor} 
        onOpenChange={setShowAIWorkAdvisor} 
      />

      {/* Mobile Notification Modal */}
      <MobileNotificationModal
        isOpen={showMobileNotifications}
        onClose={() => setShowMobileNotifications(false)}
        notifications={notifications}
        unreadCount={notificationCount}
        onMarkAsRead={handleMarkAsRead}
        onMarkAllAsRead={handleMarkAllAsRead}
        onClearAll={handleClearAll}
      />

      {/* Removed AI Assistant Sheet */}

      {/* Project Commencement Modal */}
      {commencementProject && (
        <ProjectCommencementModal
          isOpen={showCommencementModal}
          onClose={() => {
            setShowCommencementModal(false);
            setCommencementProject(null);
          }}
          projectId={commencementProject.id}
          projectTitle={commencementProject.title}
          projectDescription={commencementProject.description}
          clientName={commencementProject.clientName}
          budget={commencementProject.budget}
          startDate={commencementProject.startDate}
          endDate={commencementProject.endDate}
        />
      )}

      {/* Timesheet Approval Modal */}
      {timesheetApprovalData && (
        <TimesheetApprovalModal
          isOpen={showTimesheetApprovalModal}
          onClose={() => {
            setShowTimesheetApprovalModal(false);
            setTimesheetApprovalData(null);
          }}
          projectId={timesheetApprovalData.projectId}
          projectTitle={timesheetApprovalData.projectTitle}
          deliverableTitle={timesheetApprovalData.deliverableTitle}
          deliverableId={timesheetApprovalData.deliverableId}
          clientName={timesheetApprovalData.clientName}
        />
      )}
    </div>
  );
} 