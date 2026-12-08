"use client";
import BrandMark from "@/components/BrandMark";

import { BRAND } from "@/lib/brand";
import { useState, useEffect, useCallback, useMemo, Suspense } from "react";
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
import NotificationCenter from "@/components/notifications/NotificationCenter";
import MobileNotificationModal from "@/components/notifications/MobileNotificationModal";
import ContractAcceptanceModal from "@/components/ContractAcceptanceModal";
import { useDashboardPreloader, initializeDashboardOptimizations } from "@/lib/dashboard-preloader";
import { getPusherClient } from "@/lib/pusher-client";
import { toast } from "sonner";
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
  Brain,
  TrendingUp,
  Lightbulb,
  ArrowRight,
  Gift,
  Users2,
  Loader2,
  Search,
  MapPin,
  Globe,
  Youtube,
  Home,
  Building2,
  Rocket,
  Heart,
  MessageCircle,
  FileSpreadsheet,
} from "lucide-react";
import Link from "next/link";

const navigation = [
  {
    name: "Home",
    href: "/consumer-dashboard",
    icon: LayoutDashboard,
    description: "Dashboard overview & analytics",
  },
  {
    name: "My Chats",
    href: "/consumer-dashboard/chats",
    icon: MessageCircle,
    description: "Communicate with experts",
  },
];

// Items to be combined in dropdown for PC screens up to 2560x1600
const dropdownItems = [
  {
    name: "My Matches",
    href: "/consumer-dashboard/match-details",
    icon: Heart,
    description: "View your matched experts",
  },
  {
    name: "Projects",
    href: "/consumer-dashboard/projects",
    icon: Briefcase,
    description: "Manage your projects",
  },
  {
    name: "Jobs",
    href: "/consumer-dashboard/jobs",
    icon: ClipboardList,
    description: "Post and manage jobs",
  },
  {
    name: "Scope of work",
    href: "/consumer-dashboard/timesheet",
    icon: FileSpreadsheet,
    description: "Track project time",
  },
];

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

export default function ConsumerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [notificationCount, setNotificationCount] = useState(0);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMobileNotifications, setShowMobileNotifications] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const [showContractModal, setShowContractModal] = useState(false);
  const [contractData, setContractData] = useState<any>(null);

  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();
  const { preloadAllRoutes } = useDashboardPreloader();
  const [userUniqueId, setUserUniqueId] = useState<string | null>(null);

  // Fetch user unique ID if not in session (only once when authenticated)
  useEffect(() => {
    if (sessionStatus === "authenticated" && session?.user?.id && !userUniqueId) {
      const sessionUniqueId = (session.user as any)?.uniqueId;
      if (sessionUniqueId) {
        setUserUniqueId(sessionUniqueId);
      } else {
        // Fetch unique ID from API if not in session
        fetch(`/api/user/${session.user.id}/unique-id`)
          .then(res => res.json())
          .then(data => {
            if (data.uniqueId) {
              setUserUniqueId(data.uniqueId);
            }
          })
          .catch(err => console.error('Failed to fetch unique ID:', err));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionStatus, session?.user?.id]);

  // Optimized profile fetching - non-blocking
  const fetchProfile = useCallback(async () => {
    if (sessionStatus !== "authenticated" || !session?.user?.id) return;

    try {
      const response = await fetch("/api/consumer/profile");
      if (response.ok) {
        const data = await response.json();
        setProfile(data);
      }
    } catch (error) {
      console.error("Consumer Layout - Profile fetch error:", error);
    }
  }, [sessionStatus, session?.user?.id]);

  // Optimized notification fetching - non-blocking
  const fetchNotifications = useCallback(async () => {
    console.log('Layout: fetchNotifications called, sessionStatus:', sessionStatus);
    if (sessionStatus !== "authenticated") {
      console.log('Layout: Session not authenticated, skipping fetch');
      return;
    }

    try {
      console.log('Layout: Fetching client notifications...');
      const response = await fetch('/api/client-notifications');
      if (response.ok) {
        const data = await response.json();
        console.log('Layout: Client notifications fetched:', data.notifications?.length || 0, 'notifications');
        console.log('Layout: Unread count:', data.unreadCount || 0);
        setNotificationCount(data.unreadCount || 0);
        setNotifications(data.notifications || []);
      } else {
        console.error('Layout: Failed to fetch client notifications:', response.status);
      }
    } catch (error) {
      console.error('Layout: Error fetching client notifications:', error);
    }
  }, [sessionStatus]);

  // Fetch unread messages count
  const fetchUnreadMessagesCount = useCallback(async () => {
    if (sessionStatus !== "authenticated") {
      return;
    }

    try {
      const response = await fetch('/api/consumer/unread-messages-count');
      if (response.ok) {
        const data = await response.json();
        setUnreadMessagesCount(data.unreadCount || 0);
      }
    } catch (error) {
      console.error('Layout: Error fetching unread messages count:', error);
    }
  }, [sessionStatus]);

  // Set mounted flag to prevent hydration issues
  useEffect(() => {
    setMounted(true);
  }, []);

  // Ensure a fresh load when coming back via the browser back/forward cache.
  // This prevents stale "Loading your dashboard..." states when navigating back.
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePageShow = (event: any) => {
      // When a page is restored from the back/forward cache, event.persisted is true.
      if (event?.persisted) {
        window.location.reload();
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  // Initial notification fetch
  useEffect(() => {
    if (sessionStatus === "authenticated") {
      console.log('Layout: Initial notification fetch');
      fetchNotifications();
      fetchUnreadMessagesCount();
    }
  }, [sessionStatus, fetchNotifications, fetchUnreadMessagesCount]);

  // Initialize dashboard - non-blocking
  useEffect(() => {
    if (sessionStatus === "authenticated" && !isInitialized) {
      setIsInitialized(true);
      
      // Start background loading immediately
      fetchProfile();
      fetchNotifications();
      fetchUnreadMessagesCount();
      
      // Preload all routes for instant navigation
      preloadAllRoutes();
      
      // Initialize performance optimizations
      initializeDashboardOptimizations();
    }
  }, [sessionStatus, isInitialized, fetchProfile, fetchNotifications, fetchUnreadMessagesCount, preloadAllRoutes]);

  // Background notification polling
  useEffect(() => {
    if (sessionStatus === "authenticated") {
      const interval = setInterval(() => {
        fetchNotifications();
        fetchUnreadMessagesCount();
      }, 30000);
      return () => clearInterval(interval);
    }
  }, [sessionStatus, fetchNotifications, fetchUnreadMessagesCount]);

  // Real-time notifications via Pusher
  useEffect(() => {
    if (sessionStatus !== "authenticated" || !session?.user?.id) return;

    const pusher = getPusherClient();
    if (!pusher) return;

    const channelName = `private-user-${session.user.id}`;
    const channel = pusher.subscribe(channelName);

    const handleNewNotification = (notification: any) => {
      setNotifications(prev => [notification, ...prev]);
      setNotificationCount(prev => (Number.isFinite(prev) ? prev + 1 : 1));
    };

    const handleNewClientNotification = (notification: any) => {
      setNotifications(prev => [notification, ...prev]);
      setNotificationCount(prev => (Number.isFinite(prev) ? prev + 1 : 1));
    };

    const handleContractAcceptanceRequired = async (data: { projectId: string; proposalId: string }) => {
      // This is now handled by the payment modal, so we don't need a separate contract modal
      // The payment modal will show when the user tries to access the chat
      // We can trigger a check for lock status here if needed
    };

    const handleNotificationUpdated = (data: { id: string; isRead: boolean }) => {
      setNotifications(prev => prev.map(n => n.id === data.id ? { ...n, isRead: data.isRead } : n));
      if (data.isRead) {
        setNotificationCount(prev => Math.max(0, (Number.isFinite(prev) ? prev : 0) - 1));
      }
    };

    const handleProjectCompleted = (data: { projectId: string; projectTitle?: string; clientId: string; providerId: string }) => {
      if (data.clientId === session.user.id) {
        toast.success('🎉 Congratulations! Your project has been completed. Please share your feedback in the chat.', {
          duration: 6000,
        });
      }
    };

    channel.bind('new-notification', handleNewNotification);
    channel.bind('new-client-notification', handleNewClientNotification);
    channel.bind('notification-updated', handleNotificationUpdated);
    channel.bind('contract-acceptance-required', handleContractAcceptanceRequired);
    channel.bind('project-completed', handleProjectCompleted);
    channel.bind('pusher:subscription_succeeded', () => {
      console.log('Pusher subscription succeeded:', channelName);
    });
    channel.bind('pusher:subscription_error', (status: any) => {
      console.error('Pusher subscription error:', status);
      // Fallback to immediate fetch to keep UX functional
      fetchNotifications();
    });

    return () => {
      try {
        channel.unbind('new-notification', handleNewNotification);
        channel.unbind('new-client-notification', handleNewClientNotification);
        channel.unbind('notification-updated', handleNotificationUpdated);
        channel.unbind('contract-acceptance-required', handleContractAcceptanceRequired);
        channel.unbind('project-completed', handleProjectCompleted);
        channel.unbind('pusher:subscription_succeeded');
        channel.unbind('pusher:subscription_error');
        pusher.unsubscribe(channelName);
      } catch {}
    };
  }, [sessionStatus, session?.user?.id, fetchNotifications]);

  // Real-time chat messages via Pusher - listen for message notifications
  useEffect(() => {
    if (sessionStatus !== "authenticated" || !session?.user?.id) return;

    const pusher = getPusherClient();
    if (!pusher) return;

    // Subscribe to user's private channel for notifications
    const channelName = `private-user-${session.user.id}`;
    const channel = pusher.subscribe(channelName);

    // Listen for new notifications that are message-related
    const handleNewNotification = (notification: any) => {
      // If it's a message notification, increment unread count
      if (notification.type === 'MESSAGE' || notification.type === 'PROPOSAL') {
        setUnreadMessagesCount(prev => (Number.isFinite(prev) ? prev + 1 : 1));
      }
    };

    // Listen for message read events to refresh count
    const handleMessageRead = () => {
      // Fetch updated count when a message is marked as read
      fetchUnreadMessagesCount();
    };

    // Listen for when messages are marked as read (bulk operation)
    const handleMessagesMarkedRead = () => {
      // Refresh unread count when messages are marked as read
      fetchUnreadMessagesCount();
    };

    channel.bind('new-notification', handleNewNotification);
    channel.bind('new-client-notification', handleNewNotification);
    channel.bind('message-read', handleMessageRead);
    channel.bind('messages-marked-read', handleMessagesMarkedRead);

    return () => {
      try {
        channel.unbind('new-notification', handleNewNotification);
        channel.unbind('new-client-notification', handleNewNotification);
        channel.unbind('message-read', handleMessageRead);
        channel.unbind('messages-marked-read', handleMessagesMarkedRead);
      } catch {}
    };
  }, [sessionStatus, session?.user?.id, fetchUnreadMessagesCount]);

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

  // Refresh notifications when dropdown is opened
  useEffect(() => {
    if (showNotifications) {
      console.log('Layout: Dropdown opened, fetching notifications...');
      fetchNotifications();
    }
  }, [showNotifications, fetchNotifications]);

  // Refresh unread messages count when navigating to chats page
  useEffect(() => {
    if (pathname === "/consumer-dashboard/chats") {
      fetchUnreadMessagesCount();
    }
  }, [pathname, fetchUnreadMessagesCount]);

  // Notification handlers for mobile modal
  const handleMarkAsRead = async (notificationId: string) => {
    try {
      // Try client-notifications endpoint first (for ClientNotification model)
      let response = await fetch(`/api/client-notifications/${notificationId}/read`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      // If that fails, try the regular notifications endpoint (for Notification model)
      if (!response.ok) {
        response = await fetch(`/api/notifications/${notificationId}/read`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        });
      }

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
      const response = await fetch('/api/client-notifications/mark-all-read', {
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
      } else {
        console.error('Failed to mark all client notifications as read:', response.status);
        toast.error('Failed to mark all notifications as read');
      }
    } catch (error) {
      console.error('Error marking all client notifications as read:', error);
      toast.error('Failed to mark all notifications as read');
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

  const handleLogout = async () => {
    setIsLoggingOut(true);
    // Set a flag in sessionStorage to indicate logout is in progress
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('isLoggingOut', 'true');
    }
    await signOut({ callbackUrl: "/login" });
  };

  // Quick navigation handlers - instant
  const handleQuickNav = useCallback((href: string) => {
    // Use setTimeout to ensure this doesn't happen during render
    setTimeout(() => {
      router.push(href);
    }, 0);
  }, [router]);

  // Handle authentication redirects in useEffect to avoid render-time navigation.
  // If the user is not authenticated or not a consumer, send them to the public landing page.
  useEffect(() => {
    if (sessionStatus === "unauthenticated") {
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("isLoggingOut");
      }
      router.push("/");
    } else if (
      sessionStatus === "authenticated" &&
      (!session?.user || (session.user as any).role !== "CONSUMER")
    ) {
      router.push("/");
    }
  }, [sessionStatus, session?.user, router]);

  // Don't render anything until mounted to prevent hydration issues.
  // Returning null here keeps the server-rendered markup in place and
  // avoids a separate loading branch that can cause hydration mismatches.
  if (!mounted) {
    return null;
  }

  // Show a clear loading state only while logging out, so regular
  // session "loading" transitions don't replace the entire layout.
  if (isLoggingOut) {
    const loadingMessage = "Logging out";
    const subMessage = "Please wait";
    
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-white" />
          </div>
          <p className="text-lg font-semibold text-gray-700">{loadingMessage}</p>
          <p className="text-sm text-gray-500 mt-2">{subMessage}</p>
        </div>
      </div>
    );
  }

  // Don't render if not authenticated or not a consumer
  if (sessionStatus === "unauthenticated" || !session?.user || (session.user as any).role !== "CONSUMER") {
    return null;
  }

  return (
    <div className="min-h-screen bg-black">
      <Suspense fallback={null}>
        <NewUserDetector setIsNewUser={setIsNewUser} />
      </Suspense>
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-black/60 backdrop-blur-xl">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8 max-w-7xl 2xl:max-w-[1600px] mx-auto">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <BrandMark className="h-6 w-6 shrink-0" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_12px_rgba(16,185,129,0.8)]"></div>
            </div>
            <div className="hidden sm:block">
              <span className="text-xl font-bold text-white font-[var(--font-space-grotesk)] tracking-tight">
                {BRAND.name}
              </span>
              <p className="text-xs text-zinc-400 -mt-1">Client Portal</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="hidden lg:flex items-center gap-4">
            {navigation.map((item, index) => (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "group flex items-center gap-2 px-4 py-2 rounded-full text-sm font-normal transition-all duration-200 relative overflow-hidden",
                  pathname === item.href
                    ? "text-black"
                    : "text-zinc-400 hover:text-white"
                )}
              >
                {pathname === item.href && (
                  <motion.div
                    layoutId="consumerActiveNav"
                    className="absolute inset-0 bg-white rounded-full"
                    transition={{
                      type: "spring",
                      stiffness: 120,
                      damping: 18,
                    }}
                  />
                )}
                <div className="relative flex items-center gap-2 z-10">
                  <div className="relative">
                    <item.icon className={cn(
                      "h-4 w-4 transition-transform duration-200",
                      pathname === item.href ? "text-black" : "group-hover:scale-110 text-zinc-300"
                    )} />
                    {/* Red dot indicator for unread messages on chat icon */}
                    {item.href === "/consumer-dashboard/chats" && unreadMessagesCount > 0 && (
                      <div className="absolute -top-1 -right-1 h-2.5 w-2.5 bg-red-500 rounded-full border-2 border-black shadow-sm animate-pulse"></div>
                    )}
                  </div>
                  <span className={cn("transition-colors", pathname === item.href ? "text-black font-medium" : "text-zinc-300")}>
                    {item.name}
                  </span>
                </div>
              </Link>
            ))}

            {/* Combined Dropdown for PC screens up to 2560x1600 */}
            <div className="relative">
              <DropdownMenu open={showDropdown} onOpenChange={setShowDropdown}>
                <DropdownMenuTrigger asChild>
                  <Button
                    id="consumer-nav-my-work-trigger"
                    variant="ghost"
                    className={cn(
                      "group flex items-center gap-2 px-4 py-2 rounded-full text-sm font-normal transition-all duration-200 relative overflow-hidden",
                      (pathname === "/consumer-dashboard/matched" || 
                       pathname === "/consumer-dashboard/projects" || 
                       pathname === "/consumer-dashboard/jobs" ||
                       pathname === "/consumer-dashboard/timesheet")
                        ? "text-black"
                        : "text-zinc-400 hover:text-white"
                    )}
                  >
                    {(pathname === "/consumer-dashboard/matched" || 
                      pathname === "/consumer-dashboard/projects" || 
                      pathname === "/consumer-dashboard/jobs" ||
                      pathname === "/consumer-dashboard/timesheet") && (
                      <motion.div
                        layoutId="consumerActiveNav"
                        className="absolute inset-0 bg-white rounded-full"
                        transition={{
                          type: "spring",
                          stiffness: 120,
                          damping: 18,
                        }}
                      />
                    )}
                    <div className="relative flex items-center gap-2 z-10">
                      <Briefcase className={cn(
                        "h-4 w-4 transition-transform duration-200",
                        (pathname === "/consumer-dashboard/matched" || 
                         pathname === "/consumer-dashboard/projects" || 
                         pathname === "/consumer-dashboard/jobs" ||
                         pathname === "/consumer-dashboard/timesheet") 
                          ? "text-black" 
                          : "group-hover:scale-110 text-zinc-300"
                      )} />
                      <span className={cn(
                        "transition-colors",
                        (pathname === "/consumer-dashboard/matched" || 
                         pathname === "/consumer-dashboard/projects" || 
                         pathname === "/consumer-dashboard/jobs" ||
                         pathname === "/consumer-dashboard/timesheet") 
                          ? "text-black font-medium" 
                          : "text-zinc-300"
                      )}>
                        My Work
                      </span>
                      <ChevronDown className={cn(
                        "h-4 w-4 transition-transform duration-200",
                        (pathname === "/consumer-dashboard/matched" || 
                         pathname === "/consumer-dashboard/projects" || 
                         pathname === "/consumer-dashboard/jobs" ||
                         pathname === "/consumer-dashboard/timesheet") 
                          ? "text-black" 
                          : "text-zinc-500"
                      )} />
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent 
                  className="w-64 p-2 bg-zinc-900/95 border border-white/10 shadow-[0_0_40px_-12px_rgba(0,0,0,0.9)] rounded-2xl backdrop-blur-xl"
                  align="start"
                  sideOffset={8}
                >
                  {dropdownItems.map((item) => (
                    <DropdownMenuItem
                      key={item.name}
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all duration-200",
                        pathname === item.href
                          ? "bg-white text-black shadow-md"
                          : "hover:bg-white/10 text-zinc-100 hover:text-white"
                      )}
                      onClick={() => handleQuickNav(item.href)}
                    >
                      <div className={cn(
                        "p-2 rounded-lg",
                        pathname === item.href
                          ? "bg-black/10"
                          : item.name === "My Matches"
                            ? "bg-pink-500/15 border border-pink-400/30"
                            : item.name === "Projects"
                              ? "bg-sky-500/15 border border-sky-400/30"
                              : item.name === "Jobs"
                                ? "bg-emerald-500/15 border border-emerald-400/30"
                                : item.name === "Scope of work"
                                  ? "bg-violet-500/15 border border-violet-400/30"
                                  : "bg-white/5 border border-white/5"
                      )}>
                        <item.icon className={cn(
                          "h-4 w-4",
                          pathname === item.href
                            ? "text-black"
                            : item.name === "My Matches"
                              ? "text-pink-300"
                              : item.name === "Projects"
                                ? "text-sky-300"
                                : item.name === "Jobs"
                                  ? "text-emerald-300"
                                  : item.name === "Scope of work"
                                    ? "text-violet-300"
                                    : "text-white"
                        )} />
                      </div>
                      <div className="flex-1">
                        <p className={cn(
                          "font-medium",
                          pathname === item.href ? "text-black" : "text-white"
                        )}>
                          {item.name}
                        </p>
                        <p className={cn(
                          "text-xs",
                          pathname === item.href ? "text-black/80" : "text-zinc-400"
                        )}>
                          {item.description}
                        </p>
                      </div>
                      {pathname === item.href && (
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </nav>

          {/* Right Side Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Notifications */}
            <div className="relative notification-dropdown">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-10 w-10 rounded-xl hover:bg-white/10 transition-all duration-200 relative group"
                      onClick={() => {
                        // Use mobile modal on mobile devices, dropdown on desktop
                        if (window.innerWidth < 768) {
                          setShowMobileNotifications(true);
                        } else {
                          setShowNotifications(!showNotifications);
                        }
                      }}
                    >
                      <Bell className="h-5 w-5 text-zinc-300 group-hover:text-white transition-colors" />
                      {notificationCount > 0 && (
                        <div className="absolute -top-1 -right-1 h-5 w-5 bg-gradient-to-r from-red-500 to-pink-600 text-white text-xs font-bold rounded-full flex items-center justify-center shadow-lg">
                          {notificationCount > 9 ? '9+' : notificationCount}
                        </div>
                      )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="bg-zinc-900 text-white border-0">
                    <p className="font-medium">Notifications</p>
                    <p className="text-xs opacity-90">{notificationCount} new notifications</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              {/* Desktop Notification Dropdown */}
              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute top-full -right-2 sm:right-0 mt-2 z-50 hidden md:block"
                  >
                    <NotificationCenter 
                      isOpen={showNotifications}
                      onClose={() => setShowNotifications(false)}
                      notifications={notifications}
                      unreadCount={notificationCount}
                      onMarkAllAsRead={handleMarkAllAsRead}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-10 rounded-full px-2 pr-3 hover:bg-white/10 transition-all duration-200 focus:ring-2 focus:ring-white/20"
                >
                <div className="flex items-center gap-2">
                  <Avatar className="h-9 w-9 rounded-full border border-white/10 shadow-lg">
                    <AvatarImage src={session?.user?.image || ""} />
                    <AvatarFallback className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold text-sm">
                      {session?.user?.name?.charAt(0) || "C"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden sm:flex flex-col items-start text-left max-w-[140px]">
                    <span className="text-xs font-medium text-white truncate leading-tight">
                      {session?.user?.name || "Client"}
                    </span>
                    <span className="text-[10px] text-zinc-400 leading-tight">
                      Client
                    </span>
                  </div>
                </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent 
                className="w-80 p-0 bg-zinc-900/95 border border-white/10 shadow-[0_0_40px_-12px_rgba(0,0,0,0.9)] rounded-2xl backdrop-blur-xl"
                align="end" 
                forceMount
              >
                <div className="p-4 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12 ring-2 ring-white/15">
                      <AvatarImage src={session?.user?.image || ""} />
                      <AvatarFallback className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold text-lg">
                        {session?.user?.name?.charAt(0) || "C"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-white truncate font-[var(--font-space-grotesk)]">{session?.user?.name || 'Client'}</p>
                      <p className="text-sm text-zinc-400 truncate">{session?.user?.email}</p>
                      {(userUniqueId || (session?.user as any)?.uniqueId) && (
                        <p className="text-xs text-zinc-500 font-mono mt-0.5">ID: {userUniqueId || (session.user as any).uniqueId}</p>
                      )}
                      <Badge className="mt-1 bg-white text-black border-0 text-xs">
                        Verified Client
                      </Badge>
                    </div>
                  </div>
                </div>
                
                <div className="p-2">
                  <DropdownMenuItem 
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 cursor-pointer text-white"
                    onClick={() => handleQuickNav('/consumer-dashboard/browse')}
                  >
                    <div className="p-2 rounded-lg bg-emerald-500/20 border border-emerald-400/40">
                      <Search className="h-4 w-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-white">Browse Experts</p>
                      <p className="text-xs text-zinc-400">Find and connect with experts</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-zinc-500" />
                  </DropdownMenuItem>
                  
                  <DropdownMenuItem 
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 cursor-pointer text-white"
                    onClick={() => handleQuickNav('/consumer-dashboard/ai-match')}
                  >
                    <div className="p-2 rounded-lg bg-purple-500/20 border border-purple-400/40">
                      <Sparkles className="h-4 w-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-white">AI Matchmaking</p>
                      <p className="text-xs text-zinc-400">Get AI-powered expert recommendations</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-zinc-500" />
                  </DropdownMenuItem>
                  
                  <DropdownMenuItem 
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 cursor-pointer text-white"
                    onClick={() => handleQuickNav('/consumer-dashboard/support')}
                  >
                    <div className="p-2 rounded-lg bg-sky-500/20 border border-sky-400/40">
                      <HelpCircle className="h-4 w-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-white">Support & Help</p>
                      <p className="text-xs text-zinc-400">Get help and support</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-zinc-500" />
                  </DropdownMenuItem>
                  
                  <DropdownMenuItem 
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 cursor-pointer text-white"
                    onClick={() => handleQuickNav('/consumer-dashboard/settings')}
                  >
                    <div className="p-2 rounded-lg bg-amber-500/20 border border-amber-400/40">
                      <Settings className="h-4 w-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-white">Account Settings</p>
                      <p className="text-xs text-zinc-400">Manage your profile and preferences</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-zinc-500" />
                  </DropdownMenuItem>
                  
                  <DropdownMenuSeparator className="my-2 bg-white/10" />
                  
                  <DropdownMenuItem 
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 cursor-pointer text-red-400 hover:text-red-300"
                    onClick={handleLogout}
                  >
                    <div className="p-2 rounded-lg bg-red-500/20 border border-red-400/40">
                      <LogOut className="h-4 w-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">Sign Out</p>
                      <p className="text-xs text-zinc-500">Log out of your account</p>
                    </div>
                  </DropdownMenuItem>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden h-10 w-10 rounded-xl hover:bg-white/10 transition-all duration-200"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <Menu className="h-5 w-5 text-white" />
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
              className="lg:hidden border-t border-white/5 bg-black/95 backdrop-blur-xl"
            >
              <div className="px-4 py-4 space-y-2">
                {navigation.map((item, index) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={cn(
                      "group flex items-center gap-3 px-4 py-3 rounded-full text-sm font-medium transition-all duration-200 min-h-[44px]",
                      pathname === item.href
                        ? "bg-white text-black shadow-lg"
                        : "text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800"
                    )}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <div className="relative">
                      <item.icon className={cn(
                        "h-4 w-4 transition-transform duration-200",
                        pathname === item.href ? "text-black" : "group-hover:scale-110 text-zinc-300"
                      )} />
                      {/* Red dot indicator for unread messages on chat icon */}
                      {item.href === "/consumer-dashboard/chats" && unreadMessagesCount > 0 && (
                        <div className="absolute -top-1 -right-1 h-2.5 w-2.5 bg-red-500 rounded-full border-2 border-white shadow-sm animate-pulse"></div>
                      )}
                    </div>
                    <span>{item.name}</span>
                  </Link>
                ))}
                
                {/* Dropdown items in mobile navigation */}
                {dropdownItems.map((item, index) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={cn(
                      "group flex items-center gap-3 px-4 py-3 rounded-full text-sm font-medium transition-all duration-200 min-h-[44px]",
                      pathname === item.href
                        ? "bg-white text-black shadow-lg"
                        : "text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800"
                    )}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <item.icon className={cn(
                      "h-4 w-4 transition-transform duration-200",
                      pathname === item.href ? "text-black" : "group-hover:scale-110 text-zinc-300"
                    )} />
                    <span>{item.name}</span>
                  </Link>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 bg-black">
        <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto">
          {children}
        </div>
      </main>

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

      {/* Contract Acceptance Modal */}
      <ContractAcceptanceModal
        isOpen={showContractModal}
        onClose={() => {
          setShowContractModal(false);
          setContractData(null);
        }}
        contractData={contractData}
        onAccept={async (projectId: string) => {
          const response = await fetch(`/api/projects/${projectId}/contract`, {
            method: 'POST',
          });
          if (!response.ok) {
            throw new Error('Failed to sign contract');
          }
        }}
      />
    </div>
  );
} 