"use client";
import { AUTHOR, BRAND } from "@/lib/brand";

import { useEffect, useState } from "react";
import { usePresenceHeartbeat } from "@/hooks/usePresenceHeartbeat";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import {
  DollarSign,
  IndianRupee,
  TrendingUp,
  Users,
  UserCheck,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  MessageSquare,
  Star,
  Target,
  Zap,
  Lightbulb,
  ArrowRight,
  Play,
  Video,
  FileText,
  MapPin,
  Globe,
  Award,
  BarChart3,
  Settings,
  Bell,
  ChevronRight,
  Info,
  X,
  Briefcase,
  Plus,
  Eye,
  Sparkles,
  TrendingDown,
  Activity,
  Flame,
  ChevronLeft,
  HelpCircle,
  User,
  CreditCard,
  Wallet,
  Download,
  FileDown,
  Loader2,
  Bot,
  Camera,
  Github,
  Mail,
} from "lucide-react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import ProjectCommencementModal from "@/components/ProjectCommencementModal";
import TimesheetApprovalModal from "@/components/TimesheetApprovalModal";
import { getPusherClient } from "@/lib/pusher-client";

interface Booking {
  id: string;
  amount: number;
  status: string;
  createdAt: string;
  client: {
    name: string | null;
    email: string;
  };
}

interface MonthlyEarning {
  month: string;
  total: number;
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  client: {
    name: string | null;
    email: string;
  };
  amount: number;
  status: string;
  createdAt: string;
  dueDate: string;
  description: string;
  isPaid: boolean;
  isOverdue: boolean;
}

interface DashboardData {
  totalEarnings: number;
  monthlyEarnings: MonthlyEarning[];
  recentBookings: Booking[];
  recentInvoices: Invoice[];
}

interface ClientMatch {
  id: string;
  clientId: string;
  clientName: string;
  clientEmail: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt: string;
  updatedAt: string;
}

interface ProviderProfile {
  id: string;
  userId: string;
  bio: string;
  experience: string;
  expertise: string;
  location: string;
  socials: string;
  videoUrl: string | null;
  isApproved: boolean;
  createdAt: string;
  updatedAt: string;
  industry: string[];
  yearsOfExperience?: number;
  rateRange?: any;
  projectDetails?: any;
  coreCapability?: string;
  positioningStatement?: string;
  mainDomain?: string;
  subSpecialities?: string[];
  industryExpertise?: string[];
  // Enhanced vetting fields
  generalAvailability?: string;
  timeCommitment?: string;
  engagementType?: string;
  careerHighlights?: any[];
  languages?: string[];
  advisoryTypes?: string[];
  engagementModels?: string[];
  travelWillingness?: string;
  mobileNumber?: string;
  tonePreference?: string;
  ndaAccepted?: boolean;
  infoAccuracyAccepted?: boolean;
}

interface ProfileResponse {
  providerProfile: ProviderProfile | null;
  user: {
    id: string;
    name: string | null;
    email: string;
    role: string;
  };
}

interface Notification {
  id: string;
  type: 'NEW_MATCH' | 'NEW_MESSAGE' | 'NEW_BOOKING';
  title: string;
  message: string;
  status?: string;
  createdAt: string;
  isNew: boolean;
  data: any;
}

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1
    }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.3
    }
  },
  hover: {
    y: -2,
    scale: 1.01,
    transition: {
      duration: 0.2
    }
  }
};

const statCardVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.4
    }
  },
  hover: {
    scale: 1.02,
    transition: {
      duration: 0.2
    }
  }
};

export default function ProviderDashboard() {
  usePresenceHeartbeat(60_000);
  const { data: session, status } = useSession();
  const router = useRouter();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clientMatches, setClientMatches] = useState<ClientMatch[]>([]);
  const [matchesLoading, setMatchesLoading] = useState(true);
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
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
  const [showAISuggestions, setShowAISuggestions] = useState(false);
  const [dismissedTips, setDismissedTips] = useState<string[]>([]);
  const [aiSuggestions, setAiSuggestions] = useState<any[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [timelineBookings, setTimelineBookings] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [clientActivity, setClientActivity] = useState<any[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [matchQuality, setMatchQuality] = useState<any>(null);
  const [qualityLoading, setQualityLoading] = useState(false);
  const [inboxMessages, setInboxMessages] = useState<any[]>([]);
  const [inboxLoading, setInboxLoading] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<any>(null);
  const [replyText, setReplyText] = useState('');
  const [showQuickActions, setShowQuickActions] = useState(false);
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

  // Dashboard metrics state
  const [dashboardMetrics, setDashboardMetrics] = useState<any>(null);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [activeClientsCount, setActiveClientsCount] = useState(0);
  const [pendingMatchesCount, setPendingMatchesCount] = useState(0);
  const [monthlyEarnings, setMonthlyEarnings] = useState(0);
  const [hasBankingDetails, setHasBankingDetails] = useState(false);

  // Fetch comprehensive dashboard metrics
  const fetchDashboardMetrics = async () => {
    if (!session?.user?.id) return;
    
    setMetricsLoading(true);
    try {
      const response = await fetch('/api/provider/dashboard/metrics');
      if (response.ok) {
        const data = await response.json();
        setDashboardMetrics(data);
      }
    } catch (error) {
      console.error('Error fetching dashboard metrics:', error);
    } finally {
      setMetricsLoading(false);
    }
  };

  // Fetch stats for the three boxes
  const fetchStats = async () => {
    if (!session?.user?.id) return;
    
    try {
      // Fetch monthly earnings
      const earningsResponse = await fetch('/api/provider/earnings');
      if (earningsResponse.ok) {
        const earningsData = await earningsResponse.json();
        setMonthlyEarnings(earningsData.currentMonthEarnings || 0);
      }

      // Fetch active clients (count unique clients from active projects)
      const projectsResponse = await fetch('/api/provider/projects');
      if (projectsResponse.ok) {
        const projectsData = await projectsResponse.json();
        const projects = Array.isArray(projectsData) ? projectsData : (projectsData?.projects || []);
        const activeProjects = projects.filter((p: any) => p.status === 'IN_PROGRESS');
        const uniqueClientIds = new Set(activeProjects.map((p: any) => p.clientId).filter(Boolean));
        setActiveClientsCount(uniqueClientIds.size);
      }

      // Fetch pending matches
      const matchesResponse = await fetch('/api/provider/matches');
      if (matchesResponse.ok) {
        const matchesData = await matchesResponse.json();
        const matches = Array.isArray(matchesData) ? matchesData : [];
        const pending = matches.filter((m: any) => m.status === 'PENDING').length;
        setPendingMatchesCount(pending);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  // Legacy functions for backward compatibility
  const calculateProfileCompletion = (profile: ProviderProfile | null) => {
    return dashboardMetrics?.profileCompletion?.percentage || 0;
  };

  const calculateVetScore = (profile: ProviderProfile | null, matches: ClientMatch[]) => {
    return {
      overall: dashboardMetrics?.vetScore?.overall || 0,
      profile: dashboardMetrics?.vetScore?.breakdown?.profileCompleteness || 0,
      responsiveness: dashboardMetrics?.vetScore?.breakdown?.responsiveness || 0,
      reviews: dashboardMetrics?.vetScore?.breakdown?.clientFeedback || 0
    };
  };

  // Onboarding tasks with real-time data from vetting form and signup
  // Fetch banking details status
  useEffect(() => {
    const checkBankingDetails = async () => {
      if (!session?.user?.id) return;
      try {
        const response = await fetch('/api/provider/settings');
        if (response.ok) {
          const data = await response.json();
          const bankInfo = data.billing?.bankInfo;
          const hasBanking = !!(bankInfo?.accountNumber && bankInfo.accountNumber.length > 4) || 
                             !!(bankInfo?.ifscCode && bankInfo.ifscCode.length > 4) ||
                             !!(bankInfo?.routingNumber && bankInfo.routingNumber.length > 4) ||
                             !!(bankInfo?.accountHolder && bankInfo.accountHolder.trim() !== '');
          setHasBankingDetails(hasBanking);
        }
      } catch (error) {
        console.error('Error checking banking details:', error);
      }
    };
    checkBankingDetails();
  }, [session?.user?.id, profile]);

  const getOnboardingTasks = () => {
    return [
      { 
        id: 'profile-details', 
        label: 'Complete Your Profile', 
        completed: !!(
          profile?.providerProfile?.bio && 
          profile.providerProfile.bio.trim() !== '' &&
          profile?.providerProfile?.positioningStatement &&
          profile.providerProfile.positioningStatement.trim() !== '' &&
          profile?.providerProfile?.coreCapability
        ), 
        icon: User, 
        color: 'bg-blue-500',
        description: 'Add your professional bio, positioning statement, and core capabilities to help clients understand your expertise',
        route: '/provider-dashboard/settings'
      },
      { 
        id: 'profile-image', 
        label: 'Upload Profile Image', 
        completed: !!(
          profile?.providerProfile && 
          (profile.providerProfile as { profileImageUrl?: string }).profileImageUrl && 
          (profile.providerProfile as { profileImageUrl?: string }).profileImageUrl!.trim() !== ''
        ), 
        icon: Camera, 
        color: 'bg-purple-500',
        description: 'Add a professional profile photo to build trust and make your profile more personal and engaging',
        route: '/provider-dashboard/settings'
      },
      { 
        id: 'work-experience', 
        label: 'Add Work Experience', 
        completed: (() => {
          const providerProfile = profile?.providerProfile as {
            experience?: unknown[];
            careerHighlights?: unknown[];
          } | null;

          const hasExperience =
            Array.isArray(providerProfile?.experience) &&
            providerProfile.experience.length > 0;

          const hasCareerHighlights =
            Array.isArray(providerProfile?.careerHighlights) &&
            providerProfile.careerHighlights.length > 0;

          return hasExperience || hasCareerHighlights;
        })(), 
        icon: Briefcase, 
        color: 'bg-green-500',
        description: 'Showcase your career highlights and professional achievements to demonstrate your expertise and credibility',
        route: '/provider-dashboard/settings'
      },
      { 
        id: 'banking-details', 
        label: 'Set Up Banking Details', 
        completed: hasBankingDetails,
        icon: CreditCard, 
        color: 'bg-orange-500',
        description: 'Add your bank account information to receive payments securely and get paid for your work',
        route: '/provider-dashboard/settings'
      },
      { 
        id: 'calendar-availability', 
        label: 'Set Your Availability', 
        completed: !!(
          profile?.providerProfile?.generalAvailability || 
          profile?.providerProfile?.timeCommitment || 
          profile?.providerProfile?.engagementType
        ), 
        icon: Calendar, 
        color: 'bg-pink-500',
        description: 'Define your working hours and availability so clients know when they can book sessions with you',
        route: '/provider-dashboard/calendar'
      },
    ];
  };

  const [onboardingTasks, setOnboardingTasks] = useState<ReturnType<typeof getOnboardingTasks>>(
    [] as ReturnType<typeof getOnboardingTasks>
  );

  useEffect(() => {
    // Recompute onboarding tasks whenever profile or banking details change
    setOnboardingTasks(getOnboardingTasks());
  }, [profile, hasBankingDetails]);

  const completedTasks = onboardingTasks.filter(task => task.completed).length;
  const onboardingProgress = onboardingTasks.length > 0
    ? Math.round((completedTasks / onboardingTasks.length) * 100)
    : 0;

  useEffect(() => {
    if (status === "loading") return;
    if (status === "unauthenticated" || (session?.user as any)?.role !== "PROVIDER") {
      router.push("/login/provider");
      return;
    }
    
    // Fetch primary dashboard data (earnings)
    const fetchPrimary = async () => {
      setIsLoading(true);
      try {
        const response = await fetch("/api/provider/earnings");
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to fetch dashboard data");
        }
        const data = await response.json();
        setDashboardData(data);
      } catch (error) {
        setError(error instanceof Error ? error.message : "Failed to load dashboard data");
      } finally {
        setIsLoading(false);
      }
    };

    // Fetch profile data
    const fetchProfile = async () => {
      try {
        const response = await fetch("/api/provider/profile");
        if (response.ok) {
          const data = await response.json();
          setProfile(data);
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
      }
    };

    fetchPrimary();
    fetchProfile();
    fetchDashboardMetrics();
    fetchStats();
  }, [status, session, router]);

  // Refresh stats periodically
  useEffect(() => {
    if (status !== "authenticated") return;
    fetchStats();
    const interval = setInterval(fetchStats, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, [status, session?.user?.id]);

  // Fetch secondary data (matches) in the background
  useEffect(() => {
    if (status !== "authenticated") return;
    setMatchesLoading(true);
    const fetchMatches = async () => {
      try {
        const matchesResponse = await fetch('/api/provider/matches');
        if (!matchesResponse.ok) return;
        const matchesData = await matchesResponse.json();
        setClientMatches(matchesData);
      } finally {
        setMatchesLoading(false);
      }
    };
    fetchMatches();
    const interval = setInterval(fetchMatches, 30000);
    return () => clearInterval(interval);
  }, [status, session]);

  // Fetch notification count
  useEffect(() => {
    const fetchNotificationCount = async () => {
      try {
        const response = await fetch('/api/provider/notifications');
        if (response.ok) {
          const data = await response.json();
          setNotificationCount(data.counts?.total || 0);
        }
      } catch (error) {
        console.error('Error fetching notification count:', error);
      }
    };

    fetchNotificationCount();
    const interval = setInterval(fetchNotificationCount, 30000);
    return () => clearInterval(interval);
  }, []);

  // Fetch AI suggestions
  useEffect(() => {
    const fetchAISuggestions = async () => {
      if (!session?.user?.id) return;
      
      setAiLoading(true);
      try {
        const response = await fetch('/api/ai/suggestions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: session.user.id,
            context: 'dashboard',
            profile: profile?.providerProfile,
            earnings: dashboardData,
            matches: clientMatches
          })
        });
        
        if (response.ok) {
          const data = await response.json();
          setAiSuggestions(data.suggestions || []);
        }
      } catch (error) {
        console.error('Error fetching AI suggestions:', error);
      } finally {
        setAiLoading(false);
      }
    };

    if (session?.user?.id && profile && dashboardData) {
      fetchAISuggestions();
    }
  }, [session?.user?.id, profile, dashboardData, clientMatches]);

  // Fetch timeline bookings
  useEffect(() => {
    const fetchTimelineBookings = async () => {
      if (!session?.user?.id) return;
      
      try {
        const response = await fetch('/api/provider/bookings/timeline', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: session.user.id,
            month: selectedDate.getMonth() + 1,
            year: selectedDate.getFullYear()
          })
        });
        
        if (response.ok) {
          const data = await response.json();
          setTimelineBookings(data.bookings || []);
        }
      } catch (error) {
        console.error('Error fetching timeline bookings:', error);
        // Fallback to recent bookings for demo
        if (dashboardData?.recentBookings) {
          setTimelineBookings(dashboardData.recentBookings.map((booking, index) => ({
            ...booking,
            date: new Date(Date.now() + index * 24 * 60 * 60 * 1000).toISOString(),
            time: '10:00 AM',
            duration: 60
          })));
        }
      }
    };

    if (session?.user?.id) {
      fetchTimelineBookings();
    }
  }, [session?.user?.id, selectedDate, dashboardData]);

  // Fetch client activity data
  useEffect(() => {
    const fetchClientActivity = async () => {
      if (!session?.user?.id) return;
      
      setActivityLoading(true);
      try {
        const response = await fetch('/api/provider/clients/activity', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: session.user.id,
            days: 30
          })
        });
        
        if (response.ok) {
          const data = await response.json();
          setClientActivity(data.activity || []);
        }
      } catch (error) {
        console.error('Error fetching client activity:', error);
        // Fallback demo data
        setClientActivity([
          { date: '2024-01-01', interactions: 12, region: 'North America' },
          { date: '2024-01-02', interactions: 8, region: 'Europe' },
          { date: '2024-01-03', interactions: 15, region: 'Asia' },
          { date: '2024-01-04', interactions: 6, region: 'North America' },
          { date: '2024-01-05', interactions: 11, region: 'Europe' },
          { date: '2024-01-06', interactions: 9, region: 'Asia' },
          { date: '2024-01-07', interactions: 14, region: 'North America' },
        ]);
      } finally {
        setActivityLoading(false);
      }
    };

    if (session?.user?.id) {
      fetchClientActivity();
    }
  }, [session?.user?.id]);

  // Fetch match quality score
  useEffect(() => {
    const fetchMatchQuality = async () => {
      if (!session?.user?.id) return;
      
      setQualityLoading(true);
      try {
        const response = await fetch('/api/provider/matches/quality', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: session.user.id,
            profile: profile?.providerProfile,
            matches: clientMatches
          })
        });
        
        if (response.ok) {
          const data = await response.json();
          setMatchQuality(data.quality || {});
        }
      } catch (error) {
        console.error('Error fetching match quality:', error);
        // Fallback demo data
        setMatchQuality({
          score: 0,
          factors: {
            profileCompleteness: 0,
            responseTime: 0,
            clientSatisfaction: 0,
            skillAlignment: 0,
            availability: 0
          },
          recommendations: [
            "Complete your profile to get started",
            "Set your availability",
            "Add your skills and expertise"
          ]
        });
      } finally {
        setQualityLoading(false);
      }
    };

    if (session?.user?.id && profile && clientMatches.length > 0) {
      fetchMatchQuality();
    }
  }, [session?.user?.id, profile, clientMatches]);

  // Fetch inbox messages
  useEffect(() => {
    const fetchInboxMessages = async () => {
      if (!session?.user?.id) return;
      
      setInboxLoading(true);
      try {
        const response = await fetch('/api/provider/messages/inbox', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: session.user.id,
            limit: 5
          })
        });
        
        if (response.ok) {
          const data = await response.json();
          setInboxMessages(data.messages || []);
        }
      } catch (error) {
        console.error('Error fetching inbox messages:', error);
        // No messages available
        setInboxMessages([]);
      } finally {
        setInboxLoading(false);
      }
    };

    if (session?.user?.id) {
      fetchInboxMessages();
    }
  }, [session?.user?.id]);

  const handleReply = async (messageId: string) => {
    if (!replyText.trim()) return;
    
    try {
      const response = await fetch('/api/provider/messages/reply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messageId,
          reply: replyText,
          userId: session?.user?.id
        })
      });
      
      if (response.ok) {
        setReplyText('');
        setSelectedMessage(null);
        toast.success('Reply sent successfully!');
        // Refresh messages
        const refreshResponse = await fetch('/api/provider/messages/inbox', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: session?.user?.id, limit: 5 })
        });
        if (refreshResponse.ok) {
          const data = await refreshResponse.json();
          setInboxMessages(data.messages || []);
        }
      }
    } catch (error) {
      console.error('Error sending reply:', error);
      toast.error('Failed to send reply');
    }
  };

  // Download functions for invoices
  const downloadInvoicesAsCSV = () => {
    if (!dashboardData?.recentInvoices || dashboardData.recentInvoices.length === 0) {
      toast.error('No invoices to download');
      return;
    }

    const csvContent = [
      ['Invoice Number', 'Client Name', 'Client Email', 'Amount', 'Status', 'Created Date', 'Due Date', 'Description'],
      ...dashboardData.recentInvoices.map(invoice => [
        invoice.invoiceNumber,
        invoice.client?.name || 'N/A',
        invoice.client?.email || 'N/A',
        `₹${invoice.amount.toFixed(2)}`,
        invoice.isPaid ? 'Paid' : invoice.isOverdue ? 'Overdue' : 'Pending',
        new Date(invoice.createdAt).toLocaleDateString(),
        new Date(invoice.dueDate).toLocaleDateString(),
        invoice.description
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoices-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    toast.success('Invoices downloaded as CSV');
  };

  const downloadInvoicesAsPDF = () => {
    if (!dashboardData?.recentInvoices || dashboardData.recentInvoices.length === 0) {
      toast.error('No invoices to download');
      return;
    }

    // Create a simple HTML table for PDF generation
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoices Report</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; font-weight: bold; }
            .header { text-align: center; margin-bottom: 20px; }
            .status-paid { color: green; }
            .status-pending { color: orange; }
            .status-overdue { color: red; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Invoices Report</h1>
            <p>Generated on ${new Date().toLocaleDateString()}</p>
          </div>
          <table>
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Client</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Created</th>
                <th>Due Date</th>
              </tr>
            </thead>
            <tbody>
              ${dashboardData.recentInvoices.map(invoice => `
                <tr>
                  <td>${invoice.invoiceNumber}</td>
                  <td>${invoice.client?.name || 'N/A'}</td>
                  <td>₹${invoice.amount.toFixed(2)}</td>
                  <td class="status-${invoice.isPaid ? 'paid' : invoice.isOverdue ? 'overdue' : 'pending'}">
                    ${invoice.isPaid ? 'Paid' : invoice.isOverdue ? 'Overdue' : 'Pending'}
                  </td>
                  <td>${new Date(invoice.createdAt).toLocaleDateString()}</td>
                  <td>${new Date(invoice.dueDate).toLocaleDateString()}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoices-report-${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    toast.success('Invoices report downloaded as HTML (can be printed as PDF)');
  };

  const downloadAllInvoices = () => {
    if (!dashboardData?.recentInvoices || dashboardData.recentInvoices.length === 0) {
      toast.error('No invoices to download');
      return;
    }

    // Download each invoice individually
    dashboardData.recentInvoices.forEach((invoice, index) => {
      setTimeout(() => {
        const invoiceContent = `
          INVOICE
          
          Invoice Number: ${invoice.invoiceNumber}
          Date: ${new Date(invoice.createdAt).toLocaleDateString()}
          Due Date: ${new Date(invoice.dueDate).toLocaleDateString()}
          
          BILL TO:
          ${invoice.client?.name || 'Client'}
          ${invoice.client?.email || 'N/A'}
          
          DESCRIPTION:
          ${invoice.description}
          
          AMOUNT: ₹${invoice.amount.toFixed(2)}
          
          STATUS: ${invoice.isPaid ? 'PAID' : invoice.isOverdue ? 'OVERDUE' : 'PENDING'}
          
          ---
          Generated on ${new Date().toLocaleDateString()}
        `;

        const blob = new Blob([invoiceContent], { type: 'text/plain' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${invoice.invoiceNumber}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }, index * 100); // Stagger downloads
    });
    
    toast.success(`Downloading ${dashboardData.recentInvoices.length} individual invoices`);
  };

  if (status === "loading" || isLoading) {
    return (
      <div className="space-y-8 bg-black">
        {/* Header Skeleton */}
        <div className="space-y-4">
          <Skeleton className="h-8 w-64 bg-zinc-800" />
          <Skeleton className="h-6 w-96 bg-zinc-800" />
        </div>
        
        {/* Stats Cards Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24 bg-zinc-800" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-2 bg-zinc-800" />
                <Skeleton className="h-3 w-20 bg-zinc-800" />
              </CardContent>
            </Card>
          ))}
        </div>
        
        {/* Content Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
                <CardHeader>
                  <Skeleton className="h-6 w-32 bg-zinc-800" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-32 w-full bg-zinc-800" />
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="space-y-6">
            {[...Array(2)].map((_, i) => (
              <Card key={i} className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
                <CardHeader>
                  <Skeleton className="h-6 w-24 bg-zinc-800" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-24 w-full bg-zinc-800" />
                </CardContent>
              </Card>
            ))}
        </div>
      </div>

    </div>
  );
}

  if (status === "unauthenticated") {
    router.push("/login");
    return null;
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl max-w-md">
          <CardContent className="p-6 text-center">
            <AlertCircle className="h-12 w-12 text-white mx-auto mb-4" />
            <h2 className="text-xl font-medium text-white font-[var(--font-space-grotesk)] mb-2">Error Loading Dashboard</h2>
            <p className="text-zinc-400 font-light mb-4">{error}</p>
            <Button 
              onClick={() => window.location.reload()}
              className="bg-white text-black hover:bg-zinc-200 rounded-full"
            >
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const vetScore = calculateVetScore(profile?.providerProfile || null, clientMatches);
  const profileCompletion = calculateProfileCompletion(profile?.providerProfile || null);

  // Generate dynamic insights based on profile data
  const getProfileBoostInsight = (): string => {
    const providerProfile = profile?.providerProfile;
    if (!providerProfile) {
      return "Complete your profile setup to unlock your full potential and increase visibility.";
    }

    // Check for missing elements that boost visibility
    if (!providerProfile.videoUrl) {
      return "Adding a <span class=\"text-white font-semibold\">video introduction</span> can increase your profile views by up to 40%.";
    }
    
    if (!providerProfile.bio || providerProfile.bio.trim().length < 100) {
      return "Enhance your <span class=\"text-white font-semibold\">bio</span> with more details about your expertise to attract better matches.";
    }

    if (!providerProfile.positioningStatement) {
      return "Add a <span class=\"text-white font-semibold\">positioning statement</span> to clearly communicate your unique value proposition.";
    }

    if (!providerProfile.careerHighlights || (Array.isArray(providerProfile.careerHighlights) && providerProfile.careerHighlights.length === 0)) {
      return "Showcase your <span class=\"text-white font-semibold\">career highlights</span> to demonstrate your expertise and build trust.";
    }

    if (!providerProfile.rateRange) {
      return "Setting your <span class=\"text-white font-semibold\">rate range</span> helps clients understand your pricing and improves match quality.";
    }

    // Positive message if profile is well-completed
    const completionScore = dashboardMetrics?.profileBoost?.score || 0;
    if (completionScore >= 80) {
      return "Your profile is well-optimized! Consider adding <span class=\"text-white font-semibold\">case studies</span> to showcase your impact.";
    }

    return "Your profile is performing well. Keep updating it regularly to maintain high visibility.";
  };

  const getProfileHealthInsight = (): string => {
    const providerProfile = profile?.providerProfile;
    const healthScore = dashboardMetrics?.profileHealth?.score || 0;
    
    if (!providerProfile) {
      return "Complete your profile to improve your health score and attract more clients.";
    }

    // Check response time (if we have match data)
    if (clientMatches.length > 0) {
      const pendingMatches = clientMatches.filter(m => m.status === 'PENDING');
      if (pendingMatches.length > 2) {
        return "You have <span class=\"text-white font-semibold\">" + pendingMatches.length + " pending matches</span>. Responding quickly improves your health score.";
      }
    }

    // Check availability
    if (!providerProfile.generalAvailability && !providerProfile.timeCommitment) {
      return "Set your <span class=\"text-white font-semibold\">availability</span> to show clients when you're ready to work.";
    }

    // Check languages
    if (!providerProfile.languages || (Array.isArray(providerProfile.languages) && providerProfile.languages.length === 0)) {
      return "Add your <span class=\"text-white font-semibold\">languages</span> to expand your client base globally.";
    }

    // Check engagement models
    if (!providerProfile.engagementModels || (Array.isArray(providerProfile.engagementModels) && providerProfile.engagementModels.length === 0)) {
      return "Specify your preferred <span class=\"text-white font-semibold\">engagement models</span> to attract the right clients.";
    }

    // Positive message for good health
    if (healthScore >= 75) {
      return "Your profile health is excellent! Maintain regular updates and quick responses to keep it strong.";
    }

    if (healthScore >= 50) {
      return "Your profile health is good. Focus on <span class=\"text-white font-semibold\">client communication</span> to improve further.";
    }

    return "Focus on completing your profile and responding to client inquiries promptly to boost your health score.";
  };

  // Don't render welcome message if session is not available or logout is in progress
  // Check sessionStorage for logout flag as fallback
  const logoutFlag = typeof window !== 'undefined' ? sessionStorage.getItem('isLoggingOut') === 'true' : false;
  const isLoggingOutState = isLoggingOut || logoutFlag;
  
  if (!session || isLoggingOutState) {
    // Only show "Logging out..." if we're actually logging out, otherwise show loading message
    const message = isLoggingOutState ? "Logging out..." : "Loading...";
    const subMessage = isLoggingOutState ? "Please wait" : "Preparing content";
    
    return (
      <div className="flex items-center justify-center min-h-[60vh] bg-black">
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
          <p className="text-lg font-semibold text-white font-[var(--font-space-grotesk)]">{message}</p>
          <p className="mt-2 text-sm text-zinc-400 font-normal">{subMessage}</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-black">
      <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 2xl:px-16 py-8">
      {/* Header Section */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="space-y-3 mb-8"
      >
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-5xl font-semibold tracking-tight text-white font-[var(--font-space-grotesk)]">
              Dashboard Overview
            </h1>
            <p className="text-zinc-400 font-normal mt-2 text-base">
              Welcome, {session?.user?.name || 'Expert'}. Your performance metrics are updated in real-time.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div 
        className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Monthly Earnings Card */}
        <motion.div 
          variants={statCardVariants} 
          whileHover={{ y: -5, scale: 1.02 }}
          className="group cursor-pointer"
            onClick={() => router.push('/provider-dashboard/earnings')}
          >
          <Card className="relative overflow-hidden bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl transition-all duration-300 group-hover:border-white/20 min-h-[240px]">
            {/* Hover glow effect - Golden/Amber */}
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-3xl"></div>
            
            {/* 3D Glass Cube Image */}
            <div className="absolute top-4 right-0 w-40 h-40 -mr-10 opacity-20 grayscale group-hover:opacity-40 group-hover:grayscale-0 transition-all duration-300">
              <Image
                src="/images/abstract_3d_glass_cube_with_subtle_golden_glow.png"
                alt="Glass Cube"
                width={160}
                height={160}
                className="object-contain"
              />
              </div>

            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 pt-8 relative z-10">
              <CardTitle className="text-xs font-mono uppercase tracking-wider text-zinc-500">MONTHLY EARNINGS</CardTitle>
              <Badge className="bg-white/10 text-white border-white/10 text-xs font-mono">LIVE</Badge>
            </CardHeader>
            <CardContent className="relative z-10 pb-8 pt-2">
              <div className="text-4xl font-semibold text-white font-[var(--font-space-grotesk)] tracking-tight mb-4">
                ₹{monthlyEarnings.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="border-t border-white/10 mb-3"></div>
              <p className="text-sm text-zinc-400 font-normal flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>
                This month
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Active Clients Card */}
        <motion.div 
          variants={statCardVariants} 
          whileHover={{ y: -5, scale: 1.02 }}
          className="group cursor-pointer"
            onClick={() => router.push('/provider-dashboard/timesheet')}
          >
          <Card className="relative overflow-hidden bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl transition-all duration-300 group-hover:border-white/20 min-h-[240px]">
            {/* Hover glow effect - Blue */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-3xl"></div>
            
            {/* 3D Network Nodes Image */}
            <div className="absolute top-4 right-0 w-40 h-40 -mr-10 opacity-20 grayscale group-hover:opacity-40 group-hover:grayscale-0 transition-all duration-300">
              <Image
                src="/images/abstract_3d_network_nodes_silver_and_blue_glass.png"
                alt="Network Nodes"
                width={160}
                height={160}
                className="object-contain"
              />
              </div>

            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 pt-8 relative z-10">
              <CardTitle className="text-xs font-mono uppercase tracking-wider text-zinc-500">ACTIVE CLIENTS</CardTitle>
              <Badge className="bg-white/10 text-white border-white/10 text-xs font-mono">LIVE</Badge>
            </CardHeader>
            <CardContent className="relative z-10 pb-8 pt-2">
              <div className="text-4xl font-semibold text-white font-[var(--font-space-grotesk)] tracking-tight mb-4">
                {activeClientsCount}
              </div>
              <div className="border-t border-white/10 mb-3"></div>
              <p className="text-sm text-zinc-400 font-normal flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>
                Current engagements
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Pending Matches Card */}
        <motion.div 
          variants={statCardVariants} 
          whileHover={{ y: -5, scale: 1.02 }}
          className="group cursor-pointer"
            onClick={() => router.push('/provider-dashboard/clients')}
          >
          <Card className="relative overflow-hidden bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl transition-all duration-300 group-hover:border-white/20 min-h-[240px]">
            {/* Hover glow effect - Purple */}
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-3xl"></div>
            
            {/* 3D Liquid Flow Image */}
            <div className="absolute top-4 right-0 w-40 h-40 -mr-10 opacity-20 grayscale group-hover:opacity-40 group-hover:grayscale-0 transition-all duration-300">
              <Image
                src="/images/abstract_3d_flowing_liquid_glass_shape_purple_tint.png"
                alt="Liquid Flow"
                width={160}
                height={160}
                className="object-contain"
              />
              </div>

            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 pt-8 relative z-10">
              <CardTitle className="text-xs font-mono uppercase tracking-wider text-zinc-500">PENDING MATCHES</CardTitle>
              <Badge className="bg-white/10 text-white border-white/10 text-xs font-mono">LIVE</Badge>
            </CardHeader>
            <CardContent className="relative z-10 pb-8 pt-2">
              <div className="text-4xl font-semibold text-white font-[var(--font-space-grotesk)] tracking-tight mb-4">
                {pendingMatchesCount}
              </div>
              <div className="border-t border-white/10 mb-3"></div>
              <p className="text-sm text-zinc-400 font-normal flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>
                Awaiting response
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* AI Work Advisor Card */}
      <motion.div 
        variants={cardVariants}
        initial="hidden"
        animate="visible"
        whileHover={{ scale: 1.02, transition: { type: "spring", stiffness: 100, damping: 15 } }}
        className="mb-8 mt-12"
      >
        <Card className="relative overflow-hidden rounded-3xl border border-white/10">
          {/* Background Layers */}
          <div className="absolute inset-0 bg-gradient-to-r from-zinc-800 to-zinc-900"></div>
          <div className="absolute inset-0 bg-gradient-radial from-white/10 via-transparent to-transparent opacity-50" style={{ background: 'radial-gradient(circle at top right, rgba(255,255,255,0.1) 0%, transparent 70%)' }}></div>
          
          <CardHeader className="relative z-10 pb-6 pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                {/* Bot Icon */}
                <div className="p-3 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 w-fit">
                  <Bot className="h-6 w-6 text-white" />
                </div>
                <div>
                  <CardTitle className="text-xl sm:text-2xl font-semibold text-white font-[var(--font-space-grotesk)] tracking-tight mb-1">
                    AI Work Advisor
                  </CardTitle>
                  <p className="text-sm text-zinc-400 font-normal">
                    Personalized insights based on your recent activity.
                  </p>
                </div>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="relative z-10 pb-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12">
              {/* Profile Boost Metric */}
              <div className="space-y-4">
                {/* Top Row: Label, Score, Trend */}
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-zinc-400" />
                    <span className="text-xs uppercase tracking-wider text-zinc-400 font-mono">PROFILE BOOST</span>
                  </div>
                </div>
                
                {metricsLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-8 w-24 bg-zinc-800" />
                    <Skeleton className="h-1.5 w-full bg-zinc-800" />
                    <Skeleton className="h-16 w-full bg-zinc-800 rounded-xl" />
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-3">
                      <span className="text-2xl sm:text-3xl font-semibold text-white font-[var(--font-space-grotesk)]">
                        {dashboardMetrics?.profileBoost?.score || 0}/100
                      </span>
                      <span className="text-sm text-emerald-400 font-medium">
                        +5% this week
                      </span>
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="relative h-1.5 bg-white/5 rounded-full overflow-hidden mb-4">
                      <div 
                        className="absolute inset-y-0 left-0 bg-white rounded-full transition-all duration-500" 
                        style={{ width: `${dashboardMetrics?.profileBoost?.score || 0}%` }} 
                      />
                    </div>
                    
                    {/* Insight Box */}
                    <div className="bg-zinc-950/50 rounded-xl border border-white/5 p-4">
                      <div className="flex items-start gap-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-zinc-500 mt-1.5 flex-shrink-0"></div>
                        <p 
                          className="text-sm text-zinc-300 leading-relaxed"
                          dangerouslySetInnerHTML={{ __html: getProfileBoostInsight() }}
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Profile Health Metric */}
              <div className="space-y-4">
                {/* Top Row: Label, Score, Trend */}
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-zinc-400" />
                    <span className="text-xs uppercase tracking-wider text-zinc-400 font-mono">PROFILE HEALTH</span>
                  </div>
                </div>
                
                {metricsLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-8 w-24 bg-zinc-800" />
                    <Skeleton className="h-1.5 w-full bg-zinc-800" />
                    <Skeleton className="h-16 w-full bg-zinc-800 rounded-xl" />
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-3">
                      <span className="text-2xl sm:text-3xl font-semibold text-white font-[var(--font-space-grotesk)]">
                        {dashboardMetrics?.profileHealth?.score || 0}/100
                      </span>
                      <span className="text-sm text-zinc-400 font-medium">
                        Stable
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="relative h-1.5 bg-white/5 rounded-full overflow-hidden mb-4">
                      <div 
                        className="absolute inset-y-0 left-0 bg-white rounded-full transition-all duration-500" 
                        style={{ width: `${dashboardMetrics?.profileHealth?.score || 0}%` }} 
                      />
                    </div>
                    
                    {/* Insight Box */}
                    <div className="bg-zinc-950/50 rounded-xl border border-white/5 p-4">
                      <div className="flex items-start gap-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-zinc-500 mt-1.5 flex-shrink-0"></div>
                        <p 
                          className="text-sm text-zinc-300 leading-relaxed"
                          dangerouslySetInnerHTML={{ __html: getProfileHealthInsight() }}
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Main Content Grid - Full Width */}
      <div className="w-full flex-1 min-h-0 space-y-8">
          {/* Profile Completion & Vet Score Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Profile Completion */}
            <motion.div variants={cardVariants} initial="hidden" animate="visible" whileHover={{ scale: 1.02, transition: { type: "spring", stiffness: 100, damping: 15 } }}>
              <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl hover:border-white/20 transition-all duration-300 h-full">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-medium text-white font-[var(--font-space-grotesk)] tracking-tight flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-white/10 border border-white/10">
                      <Target className="h-5 w-5 text-white" />
                    </div>
                    Profile Completion
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400 font-light">Progress</span>
                      <span className="font-medium text-white">{dashboardMetrics?.profileCompletion?.percentage || 0}%</span>
                    </div>
                    <div className="relative h-2 bg-zinc-800 rounded-full overflow-hidden">
                      <div className="absolute inset-0 bg-white rounded-full transition-all duration-500" style={{ width: `${dashboardMetrics?.profileCompletion?.percentage || 0}%` }} />
                    </div>
                  </div>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full border-white/10 text-white hover:bg-white/10">
                        View Details
                        <ChevronRight className="ml-2 h-4 w-4" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80 bg-zinc-900/95 backdrop-blur-xl border-white/10">
                      <div className="space-y-2">
                        <h4 className="font-medium text-white">Profile Requirements</h4>
                        <div className="space-y-1 text-sm">
                          <div className="flex items-center gap-2">
                            <CheckCircle className={cn("h-4 w-4", profile?.providerProfile?.bio ? "text-white" : "text-zinc-500")} />
                            <span className={cn(profile?.providerProfile?.bio ? "text-white" : "text-zinc-400")}>Bio</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle className={cn("h-4 w-4", profile?.providerProfile?.expertise ? "text-white" : "text-zinc-500")} />
                            <span className={cn(profile?.providerProfile?.expertise ? "text-white" : "text-zinc-400")}>Expertise</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle className={cn("h-4 w-4", profile?.providerProfile?.videoUrl ? "text-white" : "text-zinc-500")} />
                            <span className={cn(profile?.providerProfile?.videoUrl ? "text-white" : "text-zinc-400")}>Video Intro</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle className={cn("h-4 w-4", profile?.providerProfile?.location ? "text-white" : "text-zinc-500")} />
                            <span className={cn(profile?.providerProfile?.location ? "text-white" : "text-zinc-400")}>Location</span>
                          </div>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                  <Button 
                    className="w-full bg-white text-black hover:bg-zinc-200 rounded-full"
                    onClick={() => router.push('/provider-dashboard/settings')}
                  >
                    Complete Profile
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            </motion.div>

            {/* Vet Score Card */}
            <motion.div variants={cardVariants} initial="hidden" animate="visible" whileHover={{ scale: 1.02, transition: { type: "spring", stiffness: 100, damping: 15 } }}>
              <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl hover:border-white/20 transition-all duration-300 h-full">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-medium text-white font-[var(--font-space-grotesk)] tracking-tight flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-white/10 border border-white/10">
                      <Award className="h-5 w-5 text-white" />
                    </div>
                    Vet Score
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="h-4 w-4 text-zinc-400" />
                        </TooltipTrigger>
                        <TooltipContent className="bg-zinc-900/95 backdrop-blur-xl border-white/10 text-white">
                          <p>Your overall score based on profile completeness, responsiveness, and reviews</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center">
                    <div className="relative inline-flex items-center justify-center">
                      <svg className="w-24 h-24 transform -rotate-90">
                        <circle
                          cx="48"
                          cy="48"
                          r="40"
                          stroke="currentColor"
                          strokeWidth="8"
                          fill="transparent"
                          className="text-zinc-800"
                        />
                        <circle
                          cx="48"
                          cy="48"
                          r="40"
                          stroke="white"
                          strokeWidth="8"
                          fill="transparent"
                          strokeDasharray={`${2 * Math.PI * 40}`}
                          strokeDashoffset={`${2 * Math.PI * 40 * (1 - (dashboardMetrics?.vetScore?.overall || 0) / 100)}`}
                          className="transition-all duration-1000"
                        />
                      </svg>
                      <div className="absolute text-2xl font-medium text-white font-[var(--font-space-grotesk)]">
                        {dashboardMetrics?.vetScore?.overall || 0}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-zinc-400 font-light">Profile</span>
                      <span className="font-medium text-white">{dashboardMetrics?.vetScore?.breakdown?.profileCompleteness || 0}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400 font-light">Experience</span>
                      <span className="font-medium text-white">{dashboardMetrics?.vetScore?.breakdown?.experience || 0}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400 font-light">Responsiveness</span>
                      <span className="font-medium text-white">{dashboardMetrics?.vetScore?.breakdown?.responsiveness || 0}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400 font-light">Client Feedback</span>
                      <span className="font-medium text-white">{dashboardMetrics?.vetScore?.breakdown?.clientFeedback || 0}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400 font-light">Project Success</span>
                      <span className="font-medium text-white">{dashboardMetrics?.vetScore?.breakdown?.projectSuccess || 0}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400 font-light">Verification</span>
                      <span className="font-medium text-white">{dashboardMetrics?.vetScore?.breakdown?.verification || 0}%</span>
                    </div>
                  </div>
                  
                  <Button 
                    className="w-full bg-white text-black hover:bg-zinc-200 rounded-full"
                    onClick={() => router.push('/provider-dashboard/settings')}
                  >
                    Improve Score
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </div>



          {/* Onboarding Progress Tracker - hidden when all tasks are complete */}
          {onboardingProgress < 100 && (
            <motion.div
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              whileHover={{ scale: 1.02, transition: { type: "spring", stiffness: 100, damping: 15 } }}
            >
              <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl hover:border-white/20 transition-all duration-300">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-medium text-white font-[var(--font-space-grotesk)] tracking-tight flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-white/10 border border-white/10">
                      <CheckCircle className="h-5 w-5 text-white" />
                    </div>
                    Onboarding Progress
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <div>
                        <span className="text-zinc-400 font-light text-sm">Tasks Completed</span>
                        <div className="text-2xl font-medium text-white font-[var(--font-space-grotesk)]">
                          {completedTasks}/{onboardingTasks.length}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-medium text-white font-[var(--font-space-grotesk)]">
                          {onboardingProgress}%
                        </div>
                        <div className="text-xs text-zinc-400 font-light">Complete</div>
                      </div>
                    </div>
                    <div className="relative h-2 bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="absolute inset-0 bg-white rounded-full transition-all duration-500"
                        style={{ width: `${onboardingProgress}%` }}
                      />
                    </div>
                    <div className="p-3 rounded-lg bg-zinc-800/50 border border-white/10">
                      <div className="flex items-center gap-2">
                        <Target className="h-5 w-5 text-white" />
                        <span className="text-sm font-medium text-white">
                          Complete {onboardingTasks.length - completedTasks} more tasks
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 font-light mt-1">
                        Finish your profile setup to increase your visibility.
                      </p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    {onboardingTasks.map((task, index) => {
                      const Icon = task.icon;
                      return (
                        <motion.div
                          key={task.id}
                          className="flex items-start gap-4 p-5 rounded-2xl bg-zinc-800/30 border border-white/5 hover:border-white/20 hover:bg-zinc-800/50 transition-all duration-300 group cursor-pointer"
                          initial={{ opacity: 0, y: 20, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{
                            type: "spring",
                            stiffness: 100,
                            damping: 15,
                            delay: index * 0.15,
                          }}
                          whileHover={{
                            scale: 1.02,
                            transition: { type: "spring", stiffness: 300, damping: 20 },
                          }}
                          onClick={() => router.push(task.route)}
                        >
                          <motion.div
                            className={cn(
                              "p-3 rounded-xl transition-all duration-300 flex-shrink-0",
                              task.completed
                                ? "bg-emerald-500/20 border border-emerald-500/30"
                                : "bg-white/10 border border-white/10 group-hover:bg-white/15 group-hover:border-white/20"
                            )}
                            whileHover={{ scale: 1.1, rotate: 5 }}
                            transition={{ type: "spring", stiffness: 400, damping: 15 }}
                          >
                            <Icon
                              className={cn(
                                "h-5 w-5",
                                task.completed ? "text-emerald-400" : "text-white"
                              )}
                            />
                          </motion.div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-3 mb-2">
                              <p
                                className={cn(
                                  "text-base font-semibold leading-tight",
                                  task.completed ? "text-white" : "text-white"
                                )}
                              >
                                {task.label}
                              </p>
                              {task.completed ? (
                                <motion.div
                                  className="flex items-center gap-2 flex-shrink-0"
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  transition={{
                                    type: "spring",
                                    delay: index * 0.15 + 0.2,
                                  }}
                                >
                                  <CheckCircle className="h-5 w-5 text-emerald-400" />
                                  <span className="text-xs text-emerald-400 font-medium">
                                    Done
                                  </span>
                                </motion.div>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-white hover:text-black hover:bg-white rounded-lg border border-white/10 px-4 py-1.5 flex-shrink-0"
                                  onClick={e => {
                                    e.stopPropagation();
                                    router.push(task.route);
                                  }}
                                >
                                  Start
                                </Button>
                              )}
                            </div>
                            <p
                              className={cn(
                                "text-sm leading-relaxed",
                                task.completed ? "text-zinc-400" : "text-zinc-400"
                              )}
                            >
                              {task.description}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Financial Overview - Full Width */}
          <motion.div variants={cardVariants} initial="hidden" animate="visible" whileHover={{ scale: 1.01, transition: { type: "spring", stiffness: 100, damping: 15 } }}>
            <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl hover:border-white/20 transition-all duration-300 relative overflow-hidden">
              {/* Decorative elements */}
              <div className="absolute top-4 right-4 w-16 h-16 bg-white/5 rounded-full blur-xl opacity-50"></div>
              <div className="absolute bottom-4 left-4 w-12 h-12 bg-white/5 rounded-full blur-xl opacity-50"></div>
              
              <CardHeader className="pb-4 relative z-10">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-medium text-white font-[var(--font-space-grotesk)] tracking-tight flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-white/10 border border-white/10">
                      <IndianRupee className="h-5 w-5 text-white" />
                    </div>
                    Financial Overview
                  </CardTitle>
                  <div className="text-sm font-light text-zinc-400">
                    {new Date().toLocaleDateString('en-US', { 
                      weekday: 'long', 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-5 relative z-10">
                {/* Financial Stats Grid - 2 Columns */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Total Income */}
                  <motion.div 
                    className="p-5 rounded-2xl bg-zinc-800/30 border border-white/5 hover:border-white/10 hover:bg-zinc-800/40 transition-all duration-300"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1 min-w-0">
                        <div className="p-3 rounded-xl bg-white/10 border border-white/10 flex-shrink-0">
                          <Wallet className="h-5 w-5 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-base font-semibold text-white mb-1">Total Income</p>
                          <p className="text-sm text-zinc-400 font-normal leading-relaxed">Lifetime earnings</p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xl font-semibold text-white font-[var(--font-space-grotesk)] mb-1">
                          ₹{dashboardData?.totalEarnings.toFixed(2) || "0.00"}
                        </p>
                        <p className="text-xs text-zinc-400 font-normal flex items-center justify-end gap-1.5">
                          <TrendingUp className="h-3.5 w-3.5" />
                          +0%
                        </p>
                      </div>
                    </div>
                  </motion.div>

                  {/* Earnings This Month */}
                  <motion.div 
                    className="p-5 rounded-2xl bg-zinc-800/30 border border-white/5 hover:border-white/10 hover:bg-zinc-800/40 transition-all duration-300"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1 min-w-0">
                        <div className="p-3 rounded-xl bg-white/10 border border-white/10 flex-shrink-0">
                          <BarChart3 className="h-5 w-5 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-base font-semibold text-white mb-1">Earnings This Month</p>
                          <p className="text-sm text-zinc-400 font-normal leading-relaxed">Current month</p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xl font-semibold text-white font-[var(--font-space-grotesk)] mb-1">
                          ₹{dashboardData?.monthlyEarnings[0]?.total.toFixed(2) || "0.00"}
                        </p>
                        <p className="text-xs text-zinc-400 font-normal flex items-center justify-end gap-1.5">
                          <Activity className="h-3.5 w-3.5" />
                          +0%
                        </p>
                      </div>
                    </div>
                  </motion.div>

                  {/* Outstanding Invoices */}
                  <motion.div 
                    className="p-5 rounded-2xl bg-zinc-800/30 border border-white/5 hover:border-white/10 hover:bg-zinc-800/40 transition-all duration-300"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1 min-w-0">
                        <div className="p-3 rounded-xl bg-white/10 border border-white/10 flex-shrink-0">
                          <FileText className="h-5 w-5 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-base font-semibold text-white mb-1">Outstanding Invoices</p>
                          <p className="text-sm text-zinc-400 font-normal leading-relaxed">Pending payments</p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xl font-semibold text-white font-[var(--font-space-grotesk)] mb-1">
                          ₹{dashboardData?.recentInvoices
                            ?.filter(invoice => !invoice.isPaid)
                            ?.reduce((sum, invoice) => sum + invoice.amount, 0)
                            ?.toFixed(2) || "0.00"}
                        </p>
                        <p className="text-xs text-zinc-400 font-normal flex items-center justify-end gap-1.5">
                          <Clock className="h-3.5 w-3.5" />
                          {dashboardData?.recentInvoices?.filter(invoice => !invoice.isPaid).length || 0} pending
                        </p>
                      </div>
                    </div>
                  </motion.div>

                  {/* Upcoming Payouts */}
                  <motion.div 
                    className="p-5 rounded-2xl bg-zinc-800/30 border border-white/5 hover:border-white/10 hover:bg-zinc-800/40 transition-all duration-300"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1 min-w-0">
                        <div className="p-3 rounded-xl bg-white/10 border border-white/10 flex-shrink-0">
                          <CreditCard className="h-5 w-5 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-base font-semibold text-white mb-1">Upcoming Payouts</p>
                          <p className="text-sm text-zinc-400 font-normal leading-relaxed">Next 30 days</p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xl font-semibold text-white font-[var(--font-space-grotesk)] mb-1">
                          ₹{((dashboardData?.monthlyEarnings?.[0]?.total || 0) * 0.8).toFixed(2)}
                        </p>
                        <p className="text-xs text-zinc-400 font-normal flex items-center justify-end gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          No upcoming payouts
                        </p>
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Earnings Chart */}
                <div className="space-y-3">
                  <h4 className="font-medium text-white text-sm flex items-center gap-2 font-[var(--font-space-grotesk)]">
                    <TrendingUp className="h-4 w-4" />
                    Earnings Trend (Last 6 Months)
                  </h4>
                  
                  <div className="h-32 bg-zinc-800/30 border border-white/5 rounded-xl p-4">
                                                              <div className="flex items-end justify-between h-full gap-2">
                       {dashboardData?.monthlyEarnings?.slice(0, 6).reverse().map((earning, index) => {
                         const maxEarning = Math.max(...(dashboardData.monthlyEarnings || []).map(e => e.total));
                         const height = maxEarning > 0 ? (earning.total / maxEarning) * 100 : 0;
                         return (
                           <div key={index} className="flex flex-col items-center gap-1 flex-1">
                             <div 
                               className="w-full bg-white rounded-t-sm transition-all duration-300 hover:bg-zinc-200"
                               style={{ height: `${Math.max(height, 10)}%` }}
                             />
                             <span className="text-xs text-white font-medium">
                               ₹{earning.total.toFixed(0)}
                             </span>
                             <span className="text-xs text-zinc-400 font-light">
                               {earning.month?.slice(0, 3) || 'N/A'}
                             </span>
                           </div>
                         );
                       })}
                    </div>
                  </div>
                </div>

                {/* Recent Invoices */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-white text-sm flex items-center gap-2 font-[var(--font-space-grotesk)]">
                      <FileText className="h-4 w-4" />
                      Recent Invoices
                    </h4>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-white/10 text-white border-white/10 text-xs font-mono">
                        {dashboardData?.recentInvoices?.length || 0} invoices
                      </Badge>
                      
                      {dashboardData?.recentInvoices && dashboardData.recentInvoices.length > 0 && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-white hover:text-white hover:bg-white/10 border border-white/10"
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48 bg-zinc-900/95 backdrop-blur-xl border-white/10">
                            <DropdownMenuItem onClick={downloadInvoicesAsCSV} className="text-white hover:bg-white/10">
                              <FileDown className="mr-2 h-4 w-4" />
                              Download as CSV
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={downloadInvoicesAsPDF} className="text-white hover:bg-white/10">
                              <FileText className="mr-2 h-4 w-4" />
                              Download as PDF Report
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={downloadAllInvoices} className="text-white hover:bg-white/10">
                              <Download className="mr-2 h-4 w-4" />
                              Download All Individual
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                  
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {dashboardData?.recentInvoices?.slice(0, 5).map((invoice, index) => (
                      <motion.div
                        key={invoice.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="p-3 rounded-lg bg-zinc-800/30 border border-white/5 hover:border-white/10 transition-all duration-200"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium text-white truncate">
                                {invoice.invoiceNumber}
                              </p>
                              <Badge 
                                className={`text-xs border-white/10 ${
                                  invoice.isPaid 
                                    ? 'bg-white/10 text-white' 
                                    : invoice.isOverdue 
                                    ? 'bg-white/10 text-white'
                                    : 'bg-white/10 text-white'
                                }`}
                              >
                                {invoice.isPaid ? 'Paid' : invoice.isOverdue ? 'Overdue' : 'Pending'}
                              </Badge>
                            </div>
                            <p className="text-xs text-zinc-400 font-light truncate">
                              {invoice.client?.name || 'Client'}
                            </p>
                            <p className="text-xs text-zinc-500 font-light">
                              Due: {new Date(invoice.dueDate).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="text-right ml-3">
                            <p className="text-sm font-medium text-white">
                              ₹{invoice.amount.toFixed(2)}
                            </p>
                            <p className="text-xs text-zinc-400 font-light">
                              {new Date(invoice.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                    
                    {(!dashboardData?.recentInvoices || dashboardData.recentInvoices.length === 0) && (
                      <div className="p-4 text-center">
                        <FileText className="h-8 w-8 text-zinc-400 mx-auto mb-2" />
                        <p className="text-sm text-white font-medium">No invoices yet</p>
                        <p className="text-xs text-zinc-400 font-light">Invoices will appear here when you complete bookings</p>
                      </div>
                    )}
                  </div>
                </div>

                <Button 
                  className="w-full bg-white text-black hover:bg-zinc-200 rounded-full transition-all duration-200"
                  onClick={() => router.push('/provider-dashboard/earnings')}
                >
                  <BarChart3 className="mr-2 h-4 w-4" />
                  View Detailed Reports
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Footer */}
          <motion.footer 
            className="mt-16 pt-8 pb-6 border-t border-white/10"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-3">
                <div className="text-2xl font-bold text-white font-[var(--font-space-grotesk)] tracking-tight">
                  {BRAND.name}
                </div>
                <div className="h-6 w-px bg-white/20"></div>
                <p className="text-sm text-zinc-400 font-normal">Connecting experts with opportunities</p>
              </div>

              <div className="flex items-center gap-6">
                <a
                  href={BRAND.repositoryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors duration-200 group"
                >
                  <Github className="h-5 w-5 group-hover:scale-110 transition-transform duration-200" />
                  <span className="text-sm font-normal hidden sm:inline">Source</span>
                </a>
                <a
                  href={BRAND.issuesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors duration-200 group"
                >
                  <Mail className="h-5 w-5 group-hover:scale-110 transition-transform duration-200" />
                  <span className="text-sm font-normal hidden sm:inline">Get help</span>
                </a>
              </div>
            </div>
            <div className="mt-6 pt-6 border-t border-white/5">
              <p className="text-center text-xs text-zinc-500 font-normal">
                © {new Date().getFullYear()} {BRAND.name} · Built by {AUTHOR.name}
              </p>
            </div>
          </motion.footer>
        </div>
      </div>

      {/* Floating Action Button */}
      <motion.div
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.5, type: "spring", stiffness: 100, damping: 15 }}
        className="fixed bottom-8 right-8 z-50"
      >
        <DropdownMenu open={showQuickActions} onOpenChange={setShowQuickActions}>
          <DropdownMenuTrigger asChild>
            <Button
              size="lg"
              className="h-14 w-14 rounded-full bg-white text-black hover:bg-zinc-200 shadow-[0_0_30px_-10px_rgba(255,255,255,0.3)] border border-white/20 transition-all duration-200 group"
            >
              <motion.div
                animate={{ rotate: showQuickActions ? 45 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <Plus className="h-6 w-6" />
              </motion.div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent 
            className="w-64 p-2 bg-zinc-900/95 backdrop-blur-xl border border-white/10 shadow-[0_0_30px_-10px_rgba(255,255,255,0.3)] rounded-2xl mb-2"
            align="end"
            side="top"
          >
            <div className="space-y-1">
              <DropdownMenuItem 
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 cursor-pointer text-white"
                onClick={() => router.push('/provider-dashboard/settings')}
              >
                <div className="p-2 rounded-lg bg-white/10 border border-white/10">
                  <User className="h-4 w-4 text-white" />
                </div>
                <div>
                  <p className="font-medium text-white">Update Profile</p>
                  <p className="text-xs text-zinc-400 font-light">Enhance your profile</p>
                </div>
              </DropdownMenuItem>
              
              <DropdownMenuItem 
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 cursor-pointer text-white"
                onClick={() => router.push('/provider-dashboard/calendar')}
              >
                <div className="p-2 rounded-lg bg-white/10 border border-white/10">
                  <Calendar className="h-4 w-4 text-white" />
                </div>
                <div>
                  <p className="font-medium text-white">Set Availability</p>
                  <p className="text-xs text-zinc-400 font-light">Manage your schedule</p>
                </div>
              </DropdownMenuItem>
              
              <DropdownMenuItem 
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 cursor-pointer text-white"
                onClick={() => router.push('/provider-dashboard/projects')}
              >
                <div className="p-2 rounded-lg bg-white/10 border border-white/10">
                  <Briefcase className="h-4 w-4 text-white" />
                </div>
                <div>
                  <p className="font-medium text-white">View Projects</p>
                  <p className="text-xs text-zinc-400 font-light">Check active projects</p>
                </div>
              </DropdownMenuItem>
              
              <DropdownMenuItem 
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 cursor-pointer text-white"
                onClick={() => router.push('/provider-dashboard/support')}
              >
                <div className="p-2 rounded-lg bg-white/10 border border-white/10">
                  <HelpCircle className="h-4 w-4 text-white" />
                </div>
                <div>
                  <p className="font-medium text-white">Get Support</p>
                  <p className="text-xs text-zinc-400 font-light">Contact our team</p>
                </div>
              </DropdownMenuItem>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </motion.div>

      {/* AI Suggestions Sheet */}
      <Sheet open={showAISuggestions} onOpenChange={setShowAISuggestions}>
        <SheetContent side="right" className="w-96 p-0 bg-gradient-to-br from-violet-50 to-purple-50 border-violet-200">
          <div className="flex h-full flex-col">
            <SheetHeader className="flex h-16 items-center justify-between px-6 border-b border-violet-200 bg-white/50">
              <SheetTitle className="text-lg font-semibold text-violet-800">AI Suggestions</SheetTitle>
            </SheetHeader>
            <ScrollArea className="flex-1 px-6 py-4">
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-200">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 rounded-lg bg-blue-500">
                      <FileText className="h-4 w-4 text-white" />
                    </div>
                    <h3 className="font-semibold text-blue-800">Profile Enhancement</h3>
                  </div>
                  <p className="text-sm text-blue-700 mb-3">
                    Add more specific keywords to your bio to improve search visibility
                  </p>
                  <Button 
                    size="sm" 
                    className="bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700 text-white"
                    onClick={() => {
                      setShowAISuggestions(false);
                      router.push('/provider-dashboard/settings');
                    }}
                  >
                    Update Bio
                  </Button>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 rounded-lg bg-green-500">
                      <DollarSign className="h-4 w-4 text-white" />
                    </div>
                    <h3 className="font-semibold text-green-800">Pricing Strategy</h3>
                  </div>
                  <p className="text-sm text-green-700 mb-3">
                    Consider offering a discounted first session to attract new clients
                  </p>
                  <Button 
                    size="sm" 
                    className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white"
                    onClick={() => {
                      setShowAISuggestions(false);
                      router.push('/provider-dashboard/settings');
                    }}
                  >
                    Set Pricing
                  </Button>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-purple-50 to-violet-50 border border-purple-200">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 rounded-lg bg-purple-500">
                      <Calendar className="h-4 w-4 text-white" />
                    </div>
                    <h3 className="font-semibold text-purple-800">Availability</h3>
                  </div>
                  <p className="text-sm text-purple-700 mb-3">
                    Update your availability to show more time slots
                  </p>
                  <Button 
                    size="sm" 
                    className="bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-600 hover:to-violet-700 text-white"
                    onClick={() => {
                      setShowAISuggestions(false);
                      router.push('/provider-dashboard/calendar');
                    }}
                  >
                    Set Schedule
                  </Button>
                </div>
              </div>
            </ScrollArea>
          </div>
        </SheetContent>
      </Sheet>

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