"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  TrendingUp, 
  TrendingDown,
  Users, 
  Calendar, 
  FileText, 
  Download, 
  FileDown,
  BarChart3,
  PieChart,
  Activity,
  Target,
  Clock,
  Star,
  CheckCircle,
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  MoreHorizontal
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { getPusherClient } from "@/lib/pusher-client";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart
} from "recharts";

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
  paidDate?: string;
  description: string;
  isPaid: boolean;
  isOverdue: boolean;
  paymentMethod?: string;
}

interface Booking {
  id: string;
  status: string;
  createdAt: string;
  completedAt?: string;
  client: {
    name: string | null;
    email: string;
  };
  amount: number;
  projectType: string;
  duration: string;
  rating?: number;
  progress?: number;
}

interface MonthlyEarning {
  month: string;
  total: number;
  date: string;
}

interface EarningsData {
  totalEarnings: number;
  currentMonthEarnings: number;
  lastMonthEarnings: number;
  growthPercentage: number;
  monthlyEarnings: MonthlyEarning[];
  recentBookings: Booking[];
  recentInvoices: Invoice[];
  performanceMetrics: {
    totalBookings: number;
    completedBookings: number;
    inProgressBookings: number;
    pendingBookings: number;
    totalInvoices: number;
    paidInvoices: number;
    overdueInvoices: number;
    pendingInvoices: number;
    outstandingAmount: number;
  };
  performanceInsights: {
    topPerformingMonth: MonthlyEarning;
    averageProjectValue: number;
    completionRate: number;
    averageRating: number;
    clientRetentionRate: number;
    averageResponseTime: string;
    projectSuccessRate: number;
  };
  earningsByProjectType: Record<string, number>;
}

const COLORS = {
  primary: "#3b82f6",
  secondary: "#10b981",
  accent: "#f59e0b",
  danger: "#ef4444",
  success: "#22c55e",
  purple: "#8b5cf6",
  orange: "#f97316",
  pink: "#ec4899",
  indigo: "#6366f1",
  teal: "#14b8a6"
};

const CHART_COLORS = [
  COLORS.primary,
  COLORS.secondary,
  COLORS.accent,
  COLORS.purple,
  COLORS.orange,
  COLORS.pink,
  COLORS.indigo,
  COLORS.teal
];

export default function EarningsPage() {
  const { data: session } = useSession();
  const [data, setData] = useState<EarningsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState("12M");

  const fetchEarnings = useCallback(async () => {
      try {
        const response = await fetch("/api/provider/earnings");
        if (!response.ok) {
          throw new Error("Failed to fetch earnings data");
        }
        const earningsData = await response.json();
        setData(earningsData);
        setError(null);
      } catch (error) {
        console.error("Error fetching earnings data:", error);
        setError(error instanceof Error ? error.message : "Failed to load earnings data");
      } finally {
        setIsLoading(false);
      }
  }, []);

  useEffect(() => {
    fetchEarnings();

    // Set up periodic refresh every 30 seconds as fallback
    const interval = setInterval(fetchEarnings, 30000);
    return () => clearInterval(interval);
  }, [fetchEarnings]);

  // Real-time updates via Pusher
  useEffect(() => {
    if (!session?.user?.id) return;

    // Check if Pusher is available
    const hasPusherConfig = process.env.NEXT_PUBLIC_PUSHER_KEY && process.env.NEXT_PUBLIC_PUSHER_CLUSTER;
    if (!hasPusherConfig) {
      return;
    }

    const pusher = getPusherClient();
    if (!pusher) {
      return;
    }

    const channelName = `private-user-${session.user.id}`;
    const channel = pusher.subscribe(channelName);
    
    // Listen for payment release events
    const handlePaymentReleased = (data: any) => {
      console.log('Payment released event received:', data);
      toast.success(`Payment of ₹${data.amount?.toLocaleString() || 'N/A'} released!`);
      fetchEarnings();
    };

    // Listen for payment held events
    const handlePaymentHeld = (data: any) => {
      console.log('Payment held event received:', data);
      toast.info(`Payment of ₹${data.amount?.toLocaleString() || 'N/A'} captured and held in escrow`);
    fetchEarnings();
    };

    // Listen for earnings update events
    const handleEarningsUpdated = (data: any) => {
      console.log('Earnings updated event received:', data);
      fetchEarnings();
    };

    const handleSubscriptionError = (error: any) => {
      console.error('Pusher subscription error:', error);
    };

    channel.bind('payment-released', handlePaymentReleased);
    channel.bind('payment-held', handlePaymentHeld);
    channel.bind('earnings-updated', handleEarningsUpdated);
    channel.bind('pusher:subscription_error', handleSubscriptionError);

    return () => {
      try {
        channel.unbind('payment-released', handlePaymentReleased);
        channel.unbind('payment-held', handlePaymentHeld);
        channel.unbind('earnings-updated', handleEarningsUpdated);
        channel.unbind('pusher:subscription_error', handleSubscriptionError);
        pusher.unsubscribe(channelName);
      } catch (error) {
        console.error('Error unsubscribing from Pusher:', error);
      }
    };
  }, [session?.user?.id, fetchEarnings]);

  if (isLoading) {
    return (
      <div className="bg-black min-h-screen">
        <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 2xl:px-16 py-8 space-y-6">
          {/* Header Skeleton */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-2">
              <Skeleton className="h-8 w-64 bg-zinc-800" />
              <Skeleton className="h-4 w-96 bg-zinc-800" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-9 w-24 bg-zinc-800 rounded-lg" />
              <Skeleton className="h-9 w-28 bg-zinc-800 rounded-lg" />
            </div>
          </div>

          {/* Key Metrics Cards Skeleton */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
                <CardContent className="p-6">
                  <div className="space-y-3">
                    <Skeleton className="h-4 w-24 bg-zinc-800" />
                    <Skeleton className="h-8 w-32 bg-zinc-800" />
                    <Skeleton className="h-3 w-16 bg-zinc-800" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Charts Section Skeleton */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
              <CardHeader>
                <Skeleton className="h-6 w-40 bg-zinc-800" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-64 w-full bg-zinc-800 rounded-lg" />
              </CardContent>
            </Card>
            <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
              <CardHeader>
                <Skeleton className="h-6 w-40 bg-zinc-800" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-64 w-full bg-zinc-800 rounded-lg" />
              </CardContent>
            </Card>
          </div>

          {/* Lists Skeleton */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
              <CardHeader>
                <Skeleton className="h-6 w-32 bg-zinc-800" />
              </CardHeader>
              <CardContent className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="p-4 bg-white/5 border border-white/10 rounded-lg">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-full bg-zinc-800" />
                      <Skeleton className="h-4 w-3/4 bg-zinc-800" />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
              <CardHeader>
                <Skeleton className="h-6 w-32 bg-zinc-800" />
              </CardHeader>
              <CardContent className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="p-4 bg-white/5 border border-white/10 rounded-lg">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-full bg-zinc-800" />
                      <Skeleton className="h-4 w-3/4 bg-zinc-800" />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-black min-h-screen flex h-full items-center justify-center text-red-400">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-black min-h-screen flex h-full items-center justify-center text-zinc-400">
        No earnings data available
      </div>
    );
  }

  // Download functions for invoices
  const downloadInvoicesAsCSV = () => {
    if (!data.recentInvoices || data.recentInvoices.length === 0) {
      toast.error("No invoices to download");
      return;
    }

    const csvContent = [
      ['Invoice Number', 'Client Name', 'Client Email', 'Amount', 'Status', 'Created Date', 'Due Date', 'Description', 'Payment Method'],
      ...data.recentInvoices.map(invoice => [
        invoice.invoiceNumber,
        invoice.client?.name || 'N/A',
        invoice.client?.email || 'N/A',
        `₹${invoice.amount.toFixed(2)}`,
        invoice.isPaid ? 'Paid' : invoice.isOverdue ? 'Overdue' : 'Pending',
        new Date(invoice.createdAt).toLocaleDateString(),
        new Date(invoice.dueDate).toLocaleDateString(),
        invoice.description,
        invoice.paymentMethod || 'N/A'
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
    toast.success("Invoices downloaded as CSV");
  };

  const downloadInvoicesAsPDF = () => {
    if (!data.recentInvoices || data.recentInvoices.length === 0) {
      toast.error("No invoices to download");
      return;
    }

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
              ${data.recentInvoices.map(invoice => `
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
    toast.success("Invoices report downloaded");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return "bg-emerald-500/20 text-emerald-300 border-emerald-500/30";
      case "IN_PROGRESS":
        return "bg-blue-500/20 text-blue-300 border-blue-500/30";
      case "PENDING":
        return "bg-yellow-500/20 text-yellow-300 border-yellow-500/30";
      default:
        return "bg-white/10 text-white border-white/10";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return <CheckCircle className="h-4 w-4" />;
      case "IN_PROGRESS":
        return <Activity className="h-4 w-4" />;
      case "PENDING":
        return <Clock className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  // Prepare chart data
  const getFilteredMonthlyData = () => {
    const months = parseInt(selectedPeriod.replace('M', ''));
    return data.monthlyEarnings.slice(-months);
  };

  const getProjectTypeData = () => {
    return Object.entries(data.earningsByProjectType).map(([type, amount], index) => ({
      name: type,
      value: amount,
      color: CHART_COLORS[index % CHART_COLORS.length]
    }));
  };

  const getInvoiceStatusData = () => {
    return [
      { name: 'Paid', value: data.performanceMetrics.paidInvoices, color: COLORS.success },
      { name: 'Pending', value: data.performanceMetrics.pendingInvoices, color: COLORS.accent },
      { name: 'Overdue', value: data.performanceMetrics.overdueInvoices, color: COLORS.danger }
    ];
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-zinc-900/95 backdrop-blur-md border border-white/10 p-3 rounded-lg shadow-lg text-white">
          <p className="font-medium text-white">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }} className="text-white">
              {entry.name}: ₹{entry.value?.toLocaleString()}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-black min-h-screen">
      <div className="space-y-6 pt-16 md:pt-0">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white font-[var(--font-space-grotesk)]">Earnings & Analytics</h1>
            <p className="text-zinc-400 mt-2">
              Track your earnings, performance metrics, and business insights
            </p>
          </div>
          <div className="flex gap-2 mt-4 sm:mt-0">
            <Button variant="outline" size="sm" onClick={downloadInvoicesAsCSV} className="bg-white/10 border-white/10 text-white hover:bg-white/20">
              <FileDown className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
            <Button variant="outline" size="sm" onClick={downloadInvoicesAsPDF} className="bg-white/10 border-white/10 text-white hover:bg-white/20">
              <FileText className="mr-2 h-4 w-4" />
              Export Report
            </Button>
          </div>
        </div>

        {/* Key Metrics Cards */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-white">Total Earnings</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">
                  ₹{data.totalEarnings.toLocaleString()}
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  Lifetime earnings to date
                </p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
          >
            <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-white">This Month</CardTitle>
                <div className="flex items-center gap-1">
                  {data.growthPercentage >= 0 ? (
                    <TrendingUp className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-red-400" />
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">
                  ₹{data.currentMonthEarnings.toLocaleString()}
                </div>
                <div className="flex items-center gap-1 mt-1">
                  {data.growthPercentage >= 0 ? (
                    <ArrowUpRight className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3 text-red-400" />
                  )}
                  <p className={`text-xs ${data.growthPercentage >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {Math.abs(data.growthPercentage)}% from last month
                  </p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.2 }}
          >
            <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-white">Outstanding</CardTitle>
                <FileText className="h-4 w-4 text-white" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">
                  ₹{data.performanceMetrics.outstandingAmount.toFixed(2)}
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  {data.performanceMetrics.pendingInvoices} pending invoices
                </p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.3 }}
          >
            <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-white">Avg Project Value</CardTitle>
                <Target className="h-4 w-4 text-white" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">
                  ₹{Math.round(data.performanceInsights.averageProjectValue).toLocaleString()}
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  Per completed project
                </p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Performance Insights */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-500/20 rounded-lg border border-emerald-500/30">
                  <CheckCircle className="h-5 w-5 text-emerald-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">Completion Rate</p>
                  <p className="text-2xl font-bold text-white">
                    {Math.round(data.performanceInsights.completionRate)}%
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-500/20 rounded-lg border border-yellow-500/30">
                  <Star className="h-5 w-5 text-yellow-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">Average Rating</p>
                  <p className="text-2xl font-bold text-white">
                    {data.performanceInsights.averageRating.toFixed(1)}/5
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500/20 rounded-lg border border-blue-500/30">
                  <Users className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">Client Retention</p>
                  <p className="text-2xl font-bold text-white">
                    {data.performanceInsights.clientRetentionRate}%
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-rose-500/20 rounded-lg border border-rose-500/30">
                  <Clock className="h-5 w-5 text-rose-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">Response Time</p>
                  <p className="text-2xl font-bold text-white">
                    {data.performanceInsights.averageResponseTime}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts and Analytics */}
        <Tabs defaultValue="earnings" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 bg-white/10 p-1 rounded-lg border border-white/10">
            <TabsTrigger 
              value="earnings" 
              className="data-[state=active]:bg-white data-[state=active]:text-black data-[state=active]:shadow-md transition-all duration-200 text-white"
            >
              Earnings Trend
            </TabsTrigger>
            <TabsTrigger 
              value="bookings"
              className="data-[state=active]:bg-white data-[state=active]:text-black data-[state=active]:shadow-md transition-all duration-200 text-white"
            >
              Recent Bookings
            </TabsTrigger>
            <TabsTrigger 
              value="invoices"
              className="data-[state=active]:bg-white data-[state=active]:text-black data-[state=active]:shadow-md transition-all duration-200 text-white"
            >
              Invoices
            </TabsTrigger>
          </TabsList>

          <TabsContent value="earnings" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              {/* Earnings Trend Chart */}
              <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-white">Monthly Earnings Trend</CardTitle>
                    <div className="flex gap-2">
                      {["6M", "12M", "24M"].map((period) => (
                        <Button
                          key={period}
                          variant={selectedPeriod === period ? "default" : "outline"}
                          size="sm"
                          onClick={() => setSelectedPeriod(period)}
                          className={selectedPeriod === period ? "bg-white text-black hover:bg-zinc-200" : "bg-white/10 border-white/10 text-white hover:bg-white/20"}
                        >
                          {period}
                        </Button>
                      ))}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={getFilteredMonthlyData()}>
                        <defs>
                          <linearGradient id="colorEarnings" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.3}/>
                            <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
                        <XAxis 
                          dataKey="month" 
                          tick={{ fontSize: 12, fill: '#ffffff' }}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis 
                          tick={{ fontSize: 12, fill: '#ffffff' }}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Area
                          type="monotone"
                          dataKey="total"
                          stroke={COLORS.primary}
                          strokeWidth={3}
                          fill="url(#colorEarnings)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Project Type Breakdown */}
              <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
                <CardHeader>
                  <CardTitle className="text-white">Earnings by Project Type</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPieChart>
                        <Pie
                          data={getProjectTypeData()}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {getProjectTypeData().map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          content={<CustomTooltip />}
                          formatter={(value: any) => [`₹${value.toLocaleString()}`, 'Amount']}
                        />
                        <Legend wrapperStyle={{ color: '#ffffff' }} />
                      </RechartsPieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Bar Chart for Monthly Comparison */}
            <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
              <CardHeader>
                <CardTitle className="text-white">Monthly Earnings Comparison</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={getFilteredMonthlyData()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
                      <XAxis 
                        dataKey="month" 
                        tick={{ fontSize: 12, fill: '#ffffff' }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis 
                        tick={{ fontSize: 12, fill: '#ffffff' }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar 
                        dataKey="total" 
                        fill={COLORS.secondary}
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="bookings" className="space-y-6">
            <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
              <CardHeader>
                <CardTitle className="text-white">Recent Bookings</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {data.recentBookings.map((booking) => (
                    <motion.div
                      key={booking.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center justify-between p-4 border border-white/10 rounded-lg hover:bg-white/5 transition-colors bg-white/5"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <Badge className={getStatusColor(booking.status)}>
                            {getStatusIcon(booking.status)}
                            <span className="ml-1">{booking.status.replace('_', ' ')}</span>
                          </Badge>
                          {booking.rating && (
                            <div className="flex items-center gap-1">
                              <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                              <span className="text-sm text-white">{booking.rating}</span>
                            </div>
                          )}
                        </div>
                        <p className="font-medium text-white">{booking.client?.name || "Client"}</p>
                        <p className="text-sm text-zinc-400">{booking.projectType}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-zinc-500">
                          <span>Duration: {booking.duration}</span>
                          <span>Created: {new Date(booking.createdAt).toLocaleDateString()}</span>
                        </div>
                        {booking.progress && (
                          <div className="mt-2">
                            <div className="flex justify-between text-xs mb-1 text-white">
                              <span>Progress</span>
                              <span>{booking.progress}%</span>
                            </div>
                            <Progress value={booking.progress} className="h-2 bg-white/10" />
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-lg text-white">₹{booking.amount.toFixed(2)}</div>
                        <Button variant="ghost" size="sm" className="text-white hover:bg-white/10">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="invoices" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              {/* Invoice Status Chart */}
              <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
                <CardHeader>
                  <CardTitle className="text-white">Invoice Status Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPieChart>
                        <Pie
                          data={getInvoiceStatusData()}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {getInvoiceStatusData().map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          content={<CustomTooltip />}
                          formatter={(value: any) => [value, 'Invoices']}
                        />
                        <Legend wrapperStyle={{ color: '#ffffff' }} />
                      </RechartsPieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Recent Invoices List */}
              <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-white">Recent Invoices</CardTitle>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={downloadInvoicesAsCSV} className="bg-white/10 border-white/10 text-white hover:bg-white/20">
                      <FileDown className="mr-2 h-3 w-3" />
                      CSV
                    </Button>
                    <Button variant="outline" size="sm" onClick={downloadInvoicesAsPDF} className="bg-white/10 border-white/10 text-white hover:bg-white/20">
                      <FileText className="mr-2 h-3 w-3" />
                      PDF
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4 max-h-[300px] overflow-y-auto">
                    {data.recentInvoices.map((invoice) => (
                      <motion.div
                        key={invoice.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center justify-between p-4 border border-white/10 rounded-lg hover:bg-white/5 transition-colors bg-white/5"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-white">{invoice.invoiceNumber}</span>
                            <Badge
                              className={
                                invoice.isPaid
                                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                                  : invoice.isOverdue
                                  ? "bg-red-500/20 text-red-300 border-red-500/30"
                                  : "bg-yellow-500/20 text-yellow-300 border-yellow-500/30"
                              }
                            >
                              {invoice.isPaid ? "Paid" : invoice.isOverdue ? "Overdue" : "Pending"}
                            </Badge>
                          </div>
                          <p className="text-sm font-medium text-white">{invoice.client?.name || "Client"}</p>
                          <p className="text-sm text-zinc-400">{invoice.description}</p>
                          <div className="flex items-center gap-4 mt-2 text-xs text-zinc-500">
                            <span>Due: {new Date(invoice.dueDate).toLocaleDateString()}</span>
                            {invoice.paymentMethod && (
                              <span>Method: {invoice.paymentMethod}</span>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-lg text-white">₹{invoice.amount.toFixed(2)}</div>
                          <div className="text-xs text-zinc-500">
                            {new Date(invoice.createdAt).toLocaleDateString()}
                          </div>
                          <Button variant="ghost" size="sm" className="mt-2 text-white hover:bg-white/10">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
} 