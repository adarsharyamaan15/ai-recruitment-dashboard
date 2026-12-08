"use client";

import { BRAND } from "@/lib/brand";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, ArrowLeft, Folder, FileText, CheckCircle, XCircle, Clock, DollarSign, AlertCircle, CheckCircle2, ChevronDown, CalendarDays, TrendingUp, Target } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import ProjectContractDisplay from "@/components/ProjectContractDisplay";

type TimesheetEntry = {
  id: string;
  expertId: string;
  expertName: string;
  expertImage?: string | null;
  projectId?: string | null;
  projectName: string;
  date: string;
  hours: number;
  description: string;
  status: "pending" | "approved" | "rejected";
  rate: number;
  totalAmount: number;
  submittedAt: string;
};

type ActiveProject = {
  id: string;
  providerId: string;
  providerName: string;
  providerEmail?: string;
  providerImage?: string | null;
  title: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  budget?: number;
  progress?: number;
};

type ProjectDeliverable = {
  id: string;
  title: string;
  description?: string;
  status?: string;
  order: number;
  amount?: number;
  dueDate?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export default function ExpertTimesheetDetailPage() {
  const params = useParams<{ expertId: string }>();
  const expertId = params?.expertId as string | undefined;
  const { status } = useSession();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [timesheets, setTimesheets] = useState<TimesheetEntry[]>([]);
  const [activeProjects, setActiveProjects] = useState<ActiveProject[]>([]);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [projectDeliverables, setProjectDeliverables] = useState<Record<string, ProjectDeliverable[]>>({});

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [tsRes, projRes] = await Promise.all([
          fetch("/api/consumer/timesheets"),
          fetch("/api/consumer/active-projects"),
        ]);
        if (tsRes.ok) {
          const tsJson = await tsRes.json();
          const allTs: TimesheetEntry[] = Array.isArray(tsJson?.timesheets) ? tsJson.timesheets : [];
          setTimesheets(allTs.filter((t) => t.expertId === expertId));
        }
        if (projRes.ok) {
          const pj = await projRes.json();
          const projects: ActiveProject[] = Array.isArray(pj?.projects) ? pj.projects : [];
          const filteredProjects = projects.filter((p) => p.providerId === expertId);
          setActiveProjects(filteredProjects);

          // Fetch deliverables for each project
          const deliverablesMap: Record<string, ProjectDeliverable[]> = {};
          await Promise.all(
            filteredProjects.map(async (project) => {
              try {
                const delRes = await fetch(`/api/projects/${project.id}/deliverables`);
                if (delRes.ok) {
                  const delData = await delRes.json();
                  const deliverables = Array.isArray(delData?.deliverables) ? delData.deliverables : [];
                  // Sort by order
                  deliverables.sort((a: ProjectDeliverable, b: ProjectDeliverable) => (a.order || 0) - (b.order || 0));
                  deliverablesMap[project.id] = deliverables;
                }
              } catch (e) {
                deliverablesMap[project.id] = [];
              }
            })
          );
          setProjectDeliverables(deliverablesMap);
        }
      } finally {
        setLoading(false);
      }
    };
    if (expertId) load();
    
    // Set up polling to refresh data silently every 2 minutes (without showing loading state)
    const interval = setInterval(() => {
      if (expertId) {
        // Silent refresh - don't show loading state
        const silentLoad = async () => {
          try {
            const [tsRes, projRes] = await Promise.all([
              fetch("/api/consumer/timesheets"),
              fetch("/api/consumer/active-projects"),
            ]);
            if (tsRes.ok) {
              const tsJson = await tsRes.json();
              const allTs: TimesheetEntry[] = Array.isArray(tsJson?.timesheets) ? tsJson.timesheets : [];
              setTimesheets(allTs.filter((t) => t.expertId === expertId));
            }
            if (projRes.ok) {
              const pj = await projRes.json();
              const projects: ActiveProject[] = Array.isArray(pj?.projects) ? pj.projects : [];
              const filteredProjects = projects.filter((p) => p.providerId === expertId);
              setActiveProjects(filteredProjects);

              // Refresh deliverables silently
              const deliverablesMap: Record<string, ProjectDeliverable[]> = {};
              await Promise.all(
                filteredProjects.map(async (project) => {
                  try {
                    const delRes = await fetch(`/api/projects/${project.id}/deliverables`);
                    if (delRes.ok) {
                      const delData = await delRes.json();
                      const deliverables = Array.isArray(delData?.deliverables) ? delData.deliverables : [];
                      deliverables.sort((a: ProjectDeliverable, b: ProjectDeliverable) => (a.order || 0) - (b.order || 0));
                      deliverablesMap[project.id] = deliverables;
                    }
                  } catch (e) {
                    deliverablesMap[project.id] = [];
                  }
                })
              );
              setProjectDeliverables(deliverablesMap);
            }
          } catch (error) {
            console.error('Error silently refreshing data:', error);
          }
        };
        silentLoad();
      }
    }, 120000); // 2 minutes instead of 30 seconds
    
    return () => clearInterval(interval);
  }, [expertId]);

  const expertName = useMemo(() => {
    return (
      activeProjects[0]?.providerName ||
      timesheets[0]?.expertName ||
      "Expert"
    );
  }, [activeProjects, timesheets]);

  const expertImage = useMemo(() => {
    return (
      activeProjects[0]?.providerImage ||
      timesheets.find((t) => t.expertImage)?.expertImage ||
      null
    );
  }, [activeProjects, timesheets]);

  const stats = useMemo(() => {
    const total = timesheets.length;
    const pending = timesheets.filter((t) => t.status === "pending").length;
    const approved = timesheets.filter((t) => t.status === "approved").length;
    const last = timesheets.reduce<string | null>((acc, t) => {
      if (!acc) return t.submittedAt;
      return new Date(t.submittedAt) > new Date(acc) ? t.submittedAt : acc;
    }, null);
    return { total, pending, approved, last };
  }, [timesheets]);

  const aggregates = useMemo(() => ({
    totalEntries: timesheets.length,
    totalHours: timesheets.reduce((s, t) => s + (t.hours || 0), 0),
    pending: timesheets.filter((t) => t.status === "pending").length,
    approved: timesheets.filter((t) => t.status === "approved").length,
  }), [timesheets]);

  const byProject = useMemo(() => {
    const map: Record<string, { project: ActiveProject; entries: TimesheetEntry[] }> = {};
    for (const p of activeProjects) {
      map[p.id] = { project: p, entries: [] };
    }
    for (const t of timesheets) {
      if (!t.projectId || !map[t.projectId]) continue;
      map[t.projectId].entries.push(t);
    }
    
    // Calculate dynamic progress for each project based on approved deliverables
    return Object.values(map).map(({ project, entries }) => {
      // Calculate progress based on approved deliverables count
      let calculatedProgress = project.progress || 0;
      const deliverables = projectDeliverables[project.id] || [];
      
      if (deliverables.length > 0) {
        // Count approved deliverables (APPROVED or PAID status)
        const approvedCount = deliverables.filter(d => {
          const status = (d.status || "").toUpperCase();
          return status === "APPROVED" || status === "PAID";
        }).length;
        
        // Calculate percentage: approved deliverables / total deliverables
        calculatedProgress = Math.min(100, Math.round((approvedCount / deliverables.length) * 100));
      } else {
        // Fallback: calculate based on approved timesheets if no deliverables exist
        const approvedAmount = entries
          .filter(e => e.status === "approved")
          .reduce((sum, e) => sum + (e.totalAmount || 0), 0);
        
        if (typeof project.budget === "number" && project.budget > 0) {
          calculatedProgress = Math.min(100, Math.round((approvedAmount / project.budget) * 100));
        } else {
          // Fallback: calculate based on hours if no budget
          const approvedHours = entries
            .filter(e => e.status === "approved")
            .reduce((sum, e) => sum + (e.hours || 0), 0);
          // Estimate: assume 40 hours per week, calculate weeks from start to end date
          if (project.startDate && project.endDate) {
            const start = new Date(project.startDate);
            const end = new Date(project.endDate);
            const weeks = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 7)));
            const estimatedHours = weeks * 40;
            if (estimatedHours > 0) {
              calculatedProgress = Math.min(100, Math.round((approvedHours / estimatedHours) * 100));
            }
          }
        }
      }
      
      return {
        project: { ...project, progress: calculatedProgress },
        entries
      };
    });
  }, [activeProjects, timesheets, projectDeliverables]);

  const handleApprove = async (id: string) => {
    try {
      setActionLoadingId(id);
      // Step 1: create approval intent → order
      const intentRes = await fetch(`/api/timesheets/${id}/approve-intent`, { method: 'POST' });
      if (!intentRes.ok) return;
      const intent = await intentRes.json();

      // Step 2: load Razorpay checkout script lazily
      await loadRazorpayScript('https://checkout.razorpay.com/v1/checkout.js');
      const Razorpay = (window as any).Razorpay;
      if (!Razorpay) return;

      const options = {
        key: intent.keyId,
        amount: Math.round(intent.amount * 100),
        currency: intent.currency || 'INR',
        name: BRAND.name,
        description: 'Timesheet Payment',
        order_id: intent.orderId,
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch('/api/payments/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            if (verifyRes.ok) {
              // Refetch timesheets, projects, and deliverables from server to get updated status and progress
              const [refreshRes, projRes] = await Promise.all([
                fetch("/api/consumer/timesheets"),
                fetch("/api/consumer/active-projects")
              ]);
              if (refreshRes.ok) {
                const tsJson = await refreshRes.json();
                const allTs: TimesheetEntry[] = Array.isArray(tsJson?.timesheets) ? tsJson.timesheets : [];
                setTimesheets(allTs.filter((t) => t.expertId === expertId));
              } else {
                // Fallback: update local state if refetch fails
                setTimesheets((prev) => prev.map((t) => (t.id === id ? { ...t, status: 'approved' } : t)));
              }
              if (projRes.ok) {
                const pj = await projRes.json();
                const projects: ActiveProject[] = Array.isArray(pj?.projects) ? pj.projects : [];
                const filteredProjects = projects.filter((p) => p.providerId === expertId);
                setActiveProjects(filteredProjects);

                // Refresh deliverables for each project to get updated statuses
                const deliverablesMap: Record<string, ProjectDeliverable[]> = {};
                await Promise.all(
                  filteredProjects.map(async (project) => {
                    try {
                      const delRes = await fetch(`/api/projects/${project.id}/deliverables`);
                      if (delRes.ok) {
                        const delData = await delRes.json();
                        const deliverables = Array.isArray(delData?.deliverables) ? delData.deliverables : [];
                        deliverables.sort((a: ProjectDeliverable, b: ProjectDeliverable) => (a.order || 0) - (b.order || 0));
                        deliverablesMap[project.id] = deliverables;
                      }
                    } catch (e) {
                      deliverablesMap[project.id] = [];
                    }
                  })
                );
                setProjectDeliverables(deliverablesMap);
              }
            }
          } catch {}
        },
        theme: { color: '#2563eb' },
        notes: { timesheetId: id },
      };
      const rzp = new Razorpay(options);
      rzp.open();
    } finally {
      setActionLoadingId(null);
    }
  };

  async function loadRazorpayScript(src: string) {
    if (document.querySelector(`script[src="${src}"]`)) return;
    await new Promise<void>((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve();
      s.onerror = () => reject();
      document.body.appendChild(s);
    });
  }

  const handleReject = async (id: string) => {
    try {
      setActionLoadingId(id);
      const res = await fetch(`/api/timesheets/${id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Rejected by client" }),
      });
      if (res.ok) {
        setTimesheets((prev) => prev.map((t) => (t.id === id ? { ...t, status: "rejected" } : t)));
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          size="sm"
          onClick={() => router.push("/consumer-dashboard/timesheet")}
          className="hover:bg-pink-100"
        > 
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-600 to-rose-600 bg-clip-text text-transparent">
            Expert Scope of Work Details
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review and manage scope of work entries for this expert
          </p>
        </div>
      </div>

      {/* Expert Info Card */}
      <Card className="border-2 bg-gradient-to-br from-white to-pink-50/30">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="relative">
              <Avatar className="h-20 w-20 border-4 border-white shadow-lg ring-2 ring-pink-100">
                <AvatarImage src={expertImage || undefined} />
                <AvatarFallback className="bg-gradient-to-br from-pink-500 to-rose-500 text-white text-2xl font-bold">
                  {expertName?.[0]?.toUpperCase() || "E"}
                </AvatarFallback>
              </Avatar>
              {stats.pending > 0 && (
                <div className="absolute -top-1 -right-1 w-6 h-6 bg-yellow-500 rounded-full border-2 border-white flex items-center justify-center">
                  <AlertCircle className="h-3.5 w-3.5 text-white" />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">{expertName}</h2>
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <Badge variant="secondary" className="px-3 py-1 bg-blue-50 text-blue-700 border-blue-200">
                  <Folder className="h-3.5 w-3.5 mr-1.5" />
                  {activeProjects.length} {activeProjects.length === 1 ? "Project" : "Projects"}
                </Badge>
                <Badge className="px-3 py-1 bg-yellow-50 text-yellow-700 border-yellow-200">
                  <AlertCircle className="h-3.5 w-3.5 mr-1.5" />
                  {stats.pending} Pending
                </Badge>
                <Badge className="px-3 py-1 bg-green-50 text-green-700 border-green-200">
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                  {stats.approved} Approved
                </Badge>
                <Badge variant="outline" className="px-3 py-1">
                  <FileText className="h-3.5 w-3.5 mr-1.5" />
                  {stats.total} Total Entries
                </Badge>
              </div>
              {stats.last && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>Last submission: {new Date(stats.last).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Projects with Scope of Work Entries */}
      {byProject.length === 0 ? (
        <Card className="border-2 border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-20 px-6">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-pink-100 to-rose-100 flex items-center justify-center mb-6 shadow-lg">
              <Folder className="h-10 w-10 text-pink-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No timesheet entries</h3>
            <p className="text-sm text-muted-foreground text-center max-w-md">
              This expert hasn't submitted any timesheet entries yet.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Accordion type="multiple" className="space-y-4">
          {byProject.map(({ project, entries }) => {
            const projectHours = entries.reduce((sum, e) => sum + (e.hours || 0), 0);
            const projectTotal = entries.reduce((sum, e) => sum + (e.totalAmount || 0), 0);
            const pendingEntries = entries.filter(e => e.status === "pending").length;
            const approvedEntries = entries.filter(e => e.status === "approved").length;
            const deliverables = projectDeliverables[project.id] || [];

            return (
              <AccordionItem 
                key={project.id} 
                value={project.id}
                className="border-2 rounded-lg bg-gradient-to-br from-white to-purple-50/20 hover:border-pink-200 transition-all duration-300 px-4"
              >
                <AccordionTrigger className="hover:no-underline py-6 [&>svg]:hidden">
                  <div className="flex items-center justify-between gap-4 w-full">
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 shadow-lg shadow-purple-500/20 flex-shrink-0">
                        <Folder className="h-6 w-6 text-white" />
                      </div>
                      <CardTitle className="text-lg font-medium text-gray-900 flex-1 min-w-0 text-left">{project.title}</CardTitle>
                    </div>
                    <ChevronDown className="h-5 w-5 text-muted-foreground transition-transform duration-200 flex-shrink-0" />
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pt-0 pb-6">
                  <div className="space-y-6">
                    {/* Project Details Section */}
                    <Card className="border bg-gradient-to-br from-gray-50 to-purple-50/30">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg font-semibold flex items-center gap-2">
                          <Folder className="h-5 w-5 text-purple-600" />
                          Project Details
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-6">
                          {project.description && (
                            <div className="space-y-1.5">
                              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                                <FileText className="h-3.5 w-3.5" />
                                Description
                              </div>
                              <div className="text-sm text-gray-700 leading-relaxed space-y-2">
                                {project.description
                                  .split(/\n+/)
                                  .filter(line => {
                                    const trimmed = line.trim();
                                    if (trimmed.length === 0) return false;
                                    // Filter out Start Date and End Date (already shown separately)
                                    if (trimmed.match(/^(Start Date|End Date):/i)) return false;
                                    // Filter out lines containing null, undefined, or empty values after colon
                                    const colonIndex = trimmed.indexOf(':');
                                    if (colonIndex !== -1) {
                                      const value = trimmed.substring(colonIndex + 1).trim().toLowerCase();
                                      if (value === 'null' || value === 'undefined' || value === '' || value === '•') {
                                        return false;
                                      }
                                    }
                                    return true;
                                  })
                                  .map((line, index) => {
                                    const trimmed = line.trim().replace(/^[•\-\*]\s*/, '');
                                    return (
                                      <div key={index} className="flex items-start gap-2">
                                        <span className="text-purple-500 mt-1.5">•</span>
                                        <span className="flex-1">{trimmed}</span>
                                      </div>
                                    );
                                  })}
                              </div>
                            </div>
                          )}
                          {project.startDate && (
                            <div className="space-y-1.5">
                              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                                <CalendarDays className="h-3.5 w-3.5" />
                                Start Date
                              </div>
                              <div className="text-sm font-medium text-gray-900">
                                {new Date(project.startDate).toLocaleDateString('en-US', { 
                                  weekday: 'long',
                                  month: 'long', 
                                  day: 'numeric', 
                                  year: 'numeric' 
                                })}
                              </div>
                            </div>
                          )}
                          {project.endDate && (
                            <div className="space-y-1.5">
                              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                                <CalendarDays className="h-3.5 w-3.5" />
                                End Date
                              </div>
                              <div className="text-sm font-medium text-gray-900">
                                {new Date(project.endDate).toLocaleDateString('en-US', { 
                                  weekday: 'long',
                                  month: 'long', 
                                  day: 'numeric', 
                                  year: 'numeric' 
                                })}
                              </div>
                            </div>
                          )}
                          {typeof project.budget === "number" && (
                            <div className="space-y-1.5">
                              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                                <DollarSign className="h-3.5 w-3.5" />
                                Budget
                              </div>
                              <div className="text-lg font-bold text-gray-900">
                                ₹{project.budget.toLocaleString('en-IN')}
                              </div>
                            </div>
                          )}
                          {/* Progress Bar */}
                          <div className="space-y-1.5">
                            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                              <TrendingUp className="h-3.5 w-3.5" />
                              Progress
                            </div>
                            <div className="space-y-2">
                              <div className="flex items-center justify-between text-sm">
                                <span className="font-medium text-gray-700">Completion</span>
                                <span className="font-bold text-gray-900">{project.progress || 0}%</span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-2.5">
                                <div 
                                  className="bg-gradient-to-r from-pink-500 to-rose-600 h-2.5 rounded-full transition-all duration-300"
                                  style={{ width: `${Math.min(100, Math.max(0, project.progress || 0))}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Signed E-Contract Section */}
                    <ProjectContractDisplay projectId={project.id} isClient={true} />

                    {/* Deliverables Section */}
                    {deliverables.length > 0 && (
                      <Card className="border bg-gradient-to-br from-indigo-50/50 to-purple-50/30">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg font-semibold flex items-center gap-2">
                            <Target className="h-5 w-5 text-indigo-600" />
                            Deliverables
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {deliverables.map((deliverable, index) => {
                              // Determine deliverable status based on business logic
                              // First deliverable starts as active
                              // After first is approved and expert starts second, second becomes active and first shows as "due payment" (yellow)
                              // After payment is completed (PAID), show as "approved" (green)
                              
                              // Make status check case-insensitive to handle any case variations
                              const status = (deliverable.status || "").toUpperCase();
                              const isPaid = status === "PAID";
                              const isApproved = status === "APPROVED";
                              const isInProgress = status === "IN_PROGRESS";
                              
                              // Find the first deliverable that can be started (all previous ones are approved/paid)
                              // A deliverable can be active only if all previous deliverables are APPROVED or PAID
                              const firstActiveIndex = deliverables.findIndex((d, idx) => {
                                const dStatus = (d.status || "").toUpperCase();
                                if (idx === 0) {
                                  return dStatus !== "APPROVED" && dStatus !== "PAID" && dStatus !== "IN_PROGRESS";
                                }
                                // For subsequent deliverables, check if all previous ones are approved/paid
                                for (let i = 0; i < idx; i++) {
                                  const prevStatus = (deliverables[i].status || "").toUpperCase();
                                  if (prevStatus !== "APPROVED" && prevStatus !== "PAID") {
                                    return false;
                                  }
                                }
                                return dStatus !== "APPROVED" && dStatus !== "PAID" && dStatus !== "IN_PROGRESS";
                              });
                              
                              // A deliverable is active only if it's the first one that can be started AND it's not in progress, approved, or paid
                              // If it's in progress, it shows as "In Progress" (yellow), not "Active" (blue)
                              const isActive = !isInProgress && !isApproved && !isPaid && index === firstActiveIndex;
                              
                              // If this deliverable is approved but not paid, and there's a next deliverable being worked on (active or in progress), show as "due payment"
                              const isDuePayment = isApproved && !isPaid && (
                                firstActiveIndex > index || 
                                deliverables.some((d, idx) => {
                                  const dStatus = (d.status || "").toUpperCase();
                                  return idx > index && (dStatus === "IN_PROGRESS" || idx === firstActiveIndex);
                                })
                              );
                              
                              // Calculate due date:
                              // 1) Prefer explicit deliverable.dueDate from backend (includes extensions)
                              // 2) Fallback to estimate based on project timeline and deliverable order
                              const calculateDueDate = () => {
                                if (deliverable.dueDate) {
                                  const parsed = new Date(deliverable.dueDate);
                                  if (!Number.isNaN(parsed.getTime())) {
                                    return parsed;
                                  }
                                }
                                if (!project.startDate || !project.endDate) return null;
                                const start = new Date(project.startDate);
                                const end = new Date(project.endDate);
                                const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
                                const daysPerDeliverable = totalDays / deliverables.length;
                                const dueDate = new Date(start);
                                dueDate.setDate(dueDate.getDate() + (daysPerDeliverable * (index + 1)));
                                return dueDate;
                              };
                              
                              const dueDate = calculateDueDate();
                              const daysUntilDue = dueDate ? Math.ceil((dueDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : null;
                              const isDueSoon = daysUntilDue !== null && daysUntilDue <= 7 && daysUntilDue >= 0;
                              const isOverdue = daysUntilDue !== null && daysUntilDue < 0;

                              return (
                                <div 
                                  key={deliverable.id} 
                                  className={`p-5 rounded-xl border-2 transition-all duration-200 ${
                                    isPaid
                                      ? "bg-green-50 border-green-300 shadow-md"
                                      : isDuePayment
                                      ? "bg-yellow-50 border-yellow-300 shadow-md"
                                      : isInProgress
                                      ? "bg-blue-50 border-blue-400 shadow-lg ring-2 ring-blue-200"
                                      : isActive
                                      ? "bg-blue-50 border-blue-400 shadow-lg ring-2 ring-blue-200"
                                      : "bg-white/80 border-gray-200 hover:border-gray-300"
                                  }`}
                                >
                                  <div className="flex items-start justify-between mb-3">
                                    <div className="flex items-center gap-3">
                                      <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                                        isPaid
                                          ? "bg-green-200 text-green-800"
                                          : isDuePayment
                                          ? "bg-yellow-200 text-yellow-800"
                                          : isInProgress
                                          ? "bg-blue-200 text-blue-800"
                                          : isActive
                                          ? "bg-blue-200 text-blue-800"
                                          : "bg-gray-200 text-gray-700"
                                      }`}>
                                        {index + 1}
                                      </div>
                                      <div className="flex-1">
                                        <h4 className="font-bold text-gray-900 mb-1">{deliverable.title}</h4>
                                        {deliverable.description && (
                                          <p className="text-sm text-muted-foreground line-clamp-2">{deliverable.description}</p>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  
                                  <div className="space-y-2">
                                    {/* Status Badge */}
                                    <div className="flex items-center gap-2">
                                      {isPaid ? (
                                        <Badge className="bg-green-100 text-green-800 border-green-300">
                                          <CheckCircle className="h-3 w-3 mr-1" />
                                          Approved & Paid
                                        </Badge>
                                      ) : isApproved ? (
                                        <Badge className="bg-green-100 text-green-800 border-green-300">
                                          <CheckCircle className="h-3 w-3 mr-1" />
                                          Approved
                                        </Badge>
                                      ) : isDuePayment ? (
                                        <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300">
                                          <DollarSign className="h-3 w-3 mr-1" />
                                          Due Payment
                                        </Badge>
                                      ) : isInProgress ? (
                                        <Badge className="bg-blue-100 text-blue-800 border-blue-300">
                                          <Clock className="h-3 w-3 mr-1" />
                                          In Progress
                                        </Badge>
                                      ) : isActive ? (
                                        <Badge className="bg-blue-100 text-blue-800 border-blue-300">
                                          <Clock className="h-3 w-3 mr-1" />
                                          Active
                                        </Badge>
                                      ) : (
                                        <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-300">
                                          Pending
                                        </Badge>
                                      )}
                                    </div>

                                    {/* Due Date Reminder */}
                                    {dueDate && !isPaid && (
                                      <div className={`flex items-center gap-2 text-xs font-medium ${
                                        isOverdue
                                          ? "text-red-600"
                                          : isDueSoon
                                          ? "text-orange-600"
                                          : "text-muted-foreground"
                                      }`}>
                                        <CalendarDays className="h-3.5 w-3.5" />
                                        <span>
                                          {isOverdue
                                            ? `Overdue by ${Math.abs(daysUntilDue!)} ${Math.abs(daysUntilDue!) === 1 ? 'day' : 'days'}`
                                            : isDueSoon
                                            ? `Due in ${daysUntilDue} ${daysUntilDue === 1 ? 'day' : 'days'}`
                                            : `Due: ${dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
                                          }
                                        </span>
                                      </div>
                                    )}

                                    {/* Amount */}
                                    {deliverable.amount && (
                                      <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                                        <DollarSign className="h-4 w-4" />
                                        <span>₹{deliverable.amount.toLocaleString('en-IN')}</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Project Summary Stats */}
                    {entries.length > 0 && (
                      <Card className="border bg-gradient-to-br from-purple-50/50 to-indigo-50/30">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg font-semibold flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-purple-600" />
                            Project Summary
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            <div className="p-4 rounded-lg bg-white/60 border border-purple-100">
                              <div className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5" />
                                Total Hours
                              </div>
                              <div className="text-2xl font-bold text-gray-900">
                                {projectHours.toFixed(1)}h
                              </div>
                            </div>
                            <div className="p-4 rounded-lg bg-white/60 border border-purple-100">
                              <div className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
                                <DollarSign className="h-3.5 w-3.5" />
                                Total Amount
                              </div>
                              <div className="text-2xl font-bold text-gray-900">
                                ₹{projectTotal.toLocaleString('en-IN')}
                              </div>
                            </div>
                            <div className="p-4 rounded-lg bg-white/60 border border-yellow-100">
                              <div className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
                                <AlertCircle className="h-3.5 w-3.5" />
                                Pending
                              </div>
                              <div className="text-2xl font-bold text-yellow-700">
                                {pendingEntries}
                              </div>
                            </div>
                            <div className="p-4 rounded-lg bg-white/60 border border-green-100">
                              <div className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Approved
                              </div>
                              <div className="text-2xl font-bold text-green-700">
                                {approvedEntries}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Scope of Work Entries */}
                    {entries.length === 0 ? (
                      <Card className="border-2 border-dashed">
                        <CardContent className="py-12 text-center">
                          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                          <p className="text-sm text-muted-foreground">
                            No timesheet entries for this project yet.
                          </p>
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 mb-4">
                          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-purple-200 to-transparent" />
                          <div className="text-sm font-semibold text-gray-700 flex items-center gap-2 px-4">
                            <FileText className="h-4 w-4" />
                            Timesheet Entries
                          </div>
                          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-purple-200 to-transparent" />
                        </div>
                        {entries.map((ts) => (
                          <Card 
                            key={ts.id} 
                            className="border hover:shadow-md transition-all duration-200 bg-white"
                          >
                            <CardContent className="p-5">
                              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                <div className="flex-1 space-y-2">
                                  <div className="flex items-center gap-3 flex-wrap">
                                    <div className="flex items-center gap-2">
                                      <Calendar className="h-4 w-4 text-muted-foreground" />
                                      <span className="font-semibold text-gray-900">
                                        {new Date(ts.date).toLocaleDateString('en-US', { 
                                          weekday: 'short', 
                                          month: 'short', 
                                          day: 'numeric', 
                                          year: 'numeric' 
                                        })}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <Clock className="h-4 w-4 text-muted-foreground" />
                                      <span className="font-medium text-gray-700">{ts.hours} {ts.hours === 1 ? 'hour' : 'hours'}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                                      <span className="font-medium text-gray-700">₹{ts.totalAmount.toLocaleString('en-IN')}</span>
                                    </div>
                                    <Badge 
                                      variant={ts.status === "approved" ? "default" : ts.status === "pending" ? "secondary" : "destructive"}
                                      className={
                                        ts.status === "approved" 
                                          ? "bg-green-50 text-green-700 border-green-200" 
                                          : ts.status === "pending"
                                          ? "bg-yellow-50 text-yellow-700 border-yellow-200"
                                          : "bg-red-50 text-red-700 border-red-200"
                                      }
                                    >
                                      {ts.status === "approved" && <CheckCircle2 className="h-3 w-3 mr-1" />}
                                      {ts.status === "pending" && <AlertCircle className="h-3 w-3 mr-1" />}
                                      {ts.status === "rejected" && <XCircle className="h-3 w-3 mr-1" />}
                                      {ts.status.charAt(0).toUpperCase() + ts.status.slice(1)}
                                    </Badge>
                                  </div>
                                  {ts.description && (
                                    <p className="text-sm text-muted-foreground line-clamp-2">{ts.description}</p>
                                  )}
                                  <div className="text-xs text-muted-foreground">
                                    Rate: ₹{ts.rate}/hour • Submitted: {new Date(ts.submittedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                  </div>
                                </div>
                                <div className="flex gap-2 sm:flex-col">
                                  {ts.status === "pending" && (
                                    <>
                                      <Button
                                        size="sm"
                                        onClick={() => handleApprove(ts.id)}
                                        disabled={actionLoadingId === ts.id}
                                        className="bg-green-600 hover:bg-green-700 text-white"
                                      >
                                        {actionLoadingId === ts.id ? (
                                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                        ) : (
                                          <>
                                            <CheckCircle className="h-4 w-4 mr-1.5" />
                                            Approve
                                          </>
                                        )}
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="destructive"
                                        onClick={() => handleReject(ts.id)}
                                        disabled={actionLoadingId === ts.id}
                                      >
                                        <XCircle className="h-4 w-4 mr-1.5" />
                                        Reject
                                      </Button>
                                    </>
                                  )}
                                  {ts.status === "approved" && (
                                    <Badge className="bg-green-50 text-green-700 border-green-200">
                                      <CheckCircle2 className="h-3 w-3 mr-1" />
                                      Approved
                                    </Badge>
                                  )}
                                  {ts.status === "rejected" && (
                                    <Badge variant="destructive" className="bg-red-50 text-red-700 border-red-200">
                                      <XCircle className="h-3 w-3 mr-1" />
                                      Rejected
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      )}
    </div>
  );
}


