"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, ArrowLeft, Folder, FileText, Clock, DollarSign, AlertCircle, CheckCircle2, ChevronDown, CalendarDays, XCircle, Target, CheckCircle, TrendingUp, Play } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { toast } from "sonner";
import ProjectContractDisplay from "@/components/ProjectContractDisplay";

interface Timesheet {
  id: string;
  providerId: string;
  clientId: string;
  projectId?: string;
  blocks: any[];
  status: string;
  createdAt: string;
  updatedAt: string;
  billableAmount?: number | null;
  metadata?: any;
}

type ActiveProject = {
  id: string;
  clientId: string;
  clientName: string;
  projectTitle: string;
  status: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  budget?: number;
  progress?: number;
  createdAt?: string;
  updatedAt?: string;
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

export default function ClientTimesheetDetailPage() {
  const params = useParams<{ clientId: string }>();
  const clientId = params?.clientId as string | undefined;
  const { status } = useSession();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [activeProjects, setActiveProjects] = useState<ActiveProject[]>([]);
  const [clientInfo, setClientInfo] = useState<{ id: string; name: string; email?: string } | null>(null);
  const [projectDeliverables, setProjectDeliverables] = useState<Record<string, ProjectDeliverable[]>>({});
  
  // Debug: Log when deliverables state changes
  useEffect(() => {
    console.log('Project deliverables state updated:', projectDeliverables);
  }, [projectDeliverables]);
  const [startingDeliverableId, setStartingDeliverableId] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        // Fetch timesheets for this provider
        const tsRes = await fetch("/api/timesheet");
        if (tsRes.ok) {
          const allTs: any[] = await tsRes.json();
          // Filter to current provider and client
          const filtered = allTs.filter((t) => t.clientId === clientId);
          setTimesheets(filtered);
          
          // Get client info from first timesheet (client data is already included in the API response)
          if (filtered.length > 0 && filtered[0].clientId) {
            const firstTs = filtered[0];
            if (firstTs.client) {
              setClientInfo({
                id: firstTs.client.id || firstTs.clientId,
                name: firstTs.client.name || 'Unknown Client',
                email: firstTs.client.email
              });
            } else {
              setClientInfo({
                id: firstTs.clientId,
                name: 'Unknown Client',
              });
            }
          }
        }

        // Fetch active projects
        const projRes = await fetch("/api/provider/projects");
        if (projRes.ok) {
          const pj = await projRes.json();
          const projects: ActiveProject[] = Array.isArray(pj?.projects) ? pj.projects : [];
          const filteredProjects = projects.filter((p) => p.clientId === clientId);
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
    if (clientId) load();
    
    // Set up polling to refresh data silently every 2 minutes (without showing loading state)
    const interval = setInterval(() => {
      if (clientId) {
        // Silent refresh - don't show loading state
        const silentLoad = async () => {
          try {
            // Fetch timesheets for this provider
            const tsRes = await fetch("/api/timesheet");
            if (tsRes.ok) {
              const allTs: any[] = await tsRes.json();
              // Filter to current provider and client
              const filtered = allTs.filter((t) => t.clientId === clientId);
              setTimesheets(filtered);
              
              // Get client info from first timesheet (client data is already included in the API response)
              if (filtered.length > 0 && filtered[0].clientId) {
                const firstTs = filtered[0];
                if (firstTs.client) {
                  setClientInfo({
                    id: firstTs.client.id || firstTs.clientId,
                    name: firstTs.client.name || 'Unknown Client',
                    email: firstTs.client.email
                  });
                } else {
                  setClientInfo({
                    id: firstTs.clientId,
                    name: 'Unknown Client',
                  });
                }
              }
            }

            // Fetch active projects
            const projRes = await fetch("/api/provider/projects");
            if (projRes.ok) {
              const pj = await projRes.json();
              const projects: ActiveProject[] = Array.isArray(pj?.projects) ? pj.projects : [];
              const filteredProjects = projects.filter((p) => p.clientId === clientId);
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
          } catch (error) {
            console.error('Error silently refreshing data:', error);
          }
        };
        silentLoad();
      }
    }, 120000); // 2 minutes instead of 30 seconds
    
    return () => clearInterval(interval);
  }, [clientId]);

  const clientName = useMemo(() => {
    return (
      clientInfo?.name ||
      activeProjects[0]?.clientName ||
      "Client"
    );
  }, [clientInfo, activeProjects]);

  const stats = useMemo(() => {
    const total = timesheets.length;
    const pending = timesheets.filter((t) => t.status === "pending").length;
    const approved = timesheets.filter((t) => t.status === "approved").length;
    const last = timesheets.reduce<string | null>((acc, t) => {
      if (!acc) return t.createdAt;
      return new Date(t.createdAt) > new Date(acc) ? t.createdAt : acc;
    }, null);
    return { total, pending, approved, last };
  }, [timesheets]);

  const aggregates = useMemo(() => ({
    totalEntries: timesheets.length,
    totalHours: timesheets.reduce((s, t) => {
      const blocks = t.blocks as any[];
      return s + blocks.reduce((blockSum: number, block: any) => blockSum + (block.hours || 0), 0);
    }, 0),
    pending: timesheets.filter((t) => t.status === "pending").length,
    approved: timesheets.filter((t) => t.status === "approved").length,
  }), [timesheets]);

  const byProject = useMemo(() => {
    const map: Record<string, { project: ActiveProject; entries: Timesheet[] }> = {};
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
          .reduce((sum, e) => {
            // Use billableAmount if available (most accurate)
            if (e.billableAmount && typeof e.billableAmount === 'number') {
              return sum + e.billableAmount;
            }
            // Fallback: calculate from metadata
            if (e.metadata && typeof e.metadata === 'object') {
              const metadata = e.metadata as any;
              if (metadata.totalAmount && typeof metadata.totalAmount === 'number') {
                return sum + metadata.totalAmount;
              }
              // Calculate from hourly rate and hours
              if (metadata.hourlyRate && metadata.totalHours) {
                return sum + (metadata.hourlyRate * metadata.totalHours);
              }
            }
            // Last resort: calculate from blocks
            const blocks = e.blocks as any[];
            const totalHours = blocks.reduce((blockSum: number, block: any) => blockSum + (block.hours || 0), 0);
            // Try to get rate from metadata or use a default
            const rate = e.metadata?.hourlyRate || 0;
            return sum + (totalHours * rate);
          }, 0);
        
        if (typeof project.budget === "number" && project.budget > 0) {
          calculatedProgress = Math.min(100, Math.round((approvedAmount / project.budget) * 100));
        } else {
          // Fallback: calculate based on hours if no budget
          const approvedHours = entries
            .filter(e => e.status === "approved")
            .reduce((sum, e) => {
              const blocks = e.blocks as any[];
              return sum + blocks.reduce((blockSum: number, block: any) => blockSum + (block.hours || 0), 0);
            }, 0);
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

  const handleStartWork = async (deliverableId: string, projectId: string) => {
    try {
      setStartingDeliverableId(deliverableId);
      const res = await fetch(`/api/deliverables/${deliverableId}/start-work`, {
        method: 'POST',
      });
      
      if (res.ok) {
        const responseData = await res.json();
        console.log('Start work response:', responseData);
        
        // Immediately update the state with the response
        if (responseData.deliverable) {
          const updatedStatus = responseData.deliverable.status;
          console.log('Updating deliverable status to:', updatedStatus);
          
          setProjectDeliverables(prev => {
            const currentDeliverables = prev[projectId] || [];
            const updatedDeliverables = currentDeliverables.map((d: ProjectDeliverable) => {
              if (d.id === deliverableId) {
                const updated = { ...d, status: updatedStatus };
                console.log('Updated deliverable:', updated);
                return updated;
              }
              return d;
            });
            
            // Sort to maintain order
            updatedDeliverables.sort((a: ProjectDeliverable, b: ProjectDeliverable) => (a.order || 0) - (b.order || 0));
            
            const newState = {
              ...prev,
              [projectId]: [...updatedDeliverables], // New array reference
            };
            
            console.log('New state for project:', projectId, newState[projectId]);
            return newState;
          });
        }
        
        // Wait a bit for database to update, then refresh to ensure consistency
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Refresh deliverables for this project to ensure we have the latest data
        const delRes = await fetch(`/api/projects/${projectId}/deliverables`);
        if (delRes.ok) {
          const delData = await delRes.json();
          const deliverables = Array.isArray(delData?.deliverables) ? delData.deliverables : [];
          deliverables.sort((a: ProjectDeliverable, b: ProjectDeliverable) => (a.order || 0) - (b.order || 0));
          
          console.log('Refreshed deliverables:', deliverables);
          console.log('Deliverable statuses:', deliverables.map((d: any) => ({ id: d.id, status: d.status })));
          
          // Update state with refreshed data
          setProjectDeliverables(prev => ({
            ...prev,
            [projectId]: [...deliverables], // Create new array reference
          }));
          
          // Show success message
          toast.success('Work started on deliverable!');
        } else {
          console.error('Failed to refresh deliverables');
          toast.success('Work started on deliverable!');
        }
      } else {
        const error = await res.json();
        console.error('Start work error:', error);
        toast.error(error.error || 'Failed to start work on deliverable');
      }
    } catch (error) {
      console.error('Error starting work on deliverable:', error);
      toast.error('Failed to start work on deliverable');
    } finally {
      setStartingDeliverableId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-black">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-white border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="bg-black min-h-screen">
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          size="sm"
          onClick={() => router.push("/provider-dashboard/timesheet")}
            className="hover:bg-white/10 text-white"
        > 
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>
        <div className="flex-1">
            <h1 className="text-3xl font-bold text-white font-[var(--font-space-grotesk)]">
            Client Project Details
          </h1>
            <p className="text-sm text-zinc-400 mt-1">
            Review and manage projects, deliverables, and timesheet entries for this client
          </p>
        </div>
      </div>

      {/* Client Info Card */}
        <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="relative">
                <Avatar className="h-20 w-20 border-4 border-white/10 shadow-lg ring-2 ring-white/10">
                <AvatarImage src={undefined} />
                  <AvatarFallback className="bg-white/10 text-white text-2xl font-bold border border-white/10">
                  {clientName?.[0]?.toUpperCase() || "C"}
                </AvatarFallback>
              </Avatar>
              {stats.pending > 0 && (
                  <div className="absolute -top-1 -right-1 w-6 h-6 bg-yellow-500 rounded-full border-2 border-black flex items-center justify-center">
                  <AlertCircle className="h-3.5 w-3.5 text-white" />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
                <h2 className="text-2xl font-bold text-white mb-2">{clientName}</h2>
              {clientInfo?.email && (
                  <p className="text-sm text-zinc-400 mb-4">{clientInfo.email}</p>
              )}
              <div className="flex flex-wrap items-center gap-3 mb-4">
                  <Badge variant="secondary" className="px-3 py-1 bg-white/10 text-white border-white/10">
                  <Folder className="h-3.5 w-3.5 mr-1.5" />
                  {activeProjects.length} {activeProjects.length === 1 ? "Project" : "Projects"}
                </Badge>
                  <Badge className="px-3 py-1 bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                  <AlertCircle className="h-3.5 w-3.5 mr-1.5" />
                  {stats.pending} Pending
                </Badge>
                  <Badge className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                  {stats.approved} Approved
                </Badge>
                  <Badge variant="outline" className="px-3 py-1 bg-white/10 text-white border-white/10">
                  <FileText className="h-3.5 w-3.5 mr-1.5" />
                  {stats.total} Total Entries
                </Badge>
              </div>
              {stats.last && (
                  <div className="flex items-center gap-2 text-sm text-zinc-400">
                  <Calendar className="h-4 w-4" />
                  <span>Last submission: {new Date(stats.last).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Projects with Timesheet Entries */}
      {byProject.length === 0 ? (
          <Card className="border-2 border-dashed border-white/10 bg-zinc-900/50 backdrop-blur-md">
          <CardContent className="flex flex-col items-center justify-center py-20 px-6">
              <div className="w-20 h-20 rounded-full bg-white/10 border border-white/10 flex items-center justify-center mb-6 shadow-lg">
                <Folder className="h-10 w-10 text-white" />
            </div>
              <h3 className="text-xl font-semibold mb-2 text-white">No projects found</h3>
              <p className="text-sm text-zinc-400 text-center max-w-md">
              This client doesn't have any active projects yet.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Accordion type="multiple" className="space-y-4">
          {byProject.map(({ project, entries }) => {
            const projectHours = entries.reduce((sum, e) => {
              const blocks = e.blocks as any[];
              return sum + blocks.reduce((blockSum: number, block: any) => blockSum + (block.hours || 0), 0);
            }, 0);
            const pendingEntries = entries.filter(e => e.status === "pending").length;
            const approvedEntries = entries.filter(e => e.status === "approved").length;
            const deliverables = projectDeliverables[project.id] || [];

            return (
              <AccordionItem 
                key={project.id} 
                value={project.id}
                className="border border-white/10 rounded-3xl bg-zinc-900/50 backdrop-blur-md hover:border-white/20 transition-all duration-300 px-4"
              >
                <AccordionTrigger className="hover:no-underline py-6 [&>svg]:hidden">
                  <div className="flex items-center justify-between gap-4 w-full">
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className="p-3 rounded-xl bg-white/10 border border-white/10 backdrop-blur-sm flex-shrink-0">
                        <Folder className="h-6 w-6 text-white" />
                      </div>
                      <CardTitle className="text-lg font-medium text-white flex-1 min-w-0 text-left">{project.projectTitle}</CardTitle>
                    </div>
                    <ChevronDown className="h-5 w-5 text-zinc-400 transition-transform duration-200 flex-shrink-0" />
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pt-0 pb-6">
                  <div className="space-y-6">
                    {/* Project Details Section */}
                    <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg font-semibold flex items-center gap-2 text-white">
                          <Folder className="h-5 w-5 text-white" />
                          Project Details
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-6">
                          {/* Project Title */}
                          <div className="space-y-1.5">
                            <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wide flex items-center gap-1.5">
                              <FileText className="h-3.5 w-3.5" />
                              Project Title
                            </div>
                            <div className="text-lg font-bold text-white">
                              {project.projectTitle}
                            </div>
                          </div>

                          {/* Project Description */}
                          {project.description && (
                            <div className="space-y-1.5">
                              <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wide flex items-center gap-1.5">
                                <FileText className="h-3.5 w-3.5" />
                                Project Description
                              </div>
                              <div className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap bg-white/5 p-4 rounded-lg border border-white/10">
                                {project.description}
                              </div>
                            </div>
                          )}

                          {/* Dates Grid */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            {project.startDate && (
                              <div className="space-y-1.5">
                                <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wide flex items-center gap-1.5">
                                  <CalendarDays className="h-3.5 w-3.5" />
                                  Start Date
                                </div>
                                <div className="text-sm font-medium text-white">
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
                                <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wide flex items-center gap-1.5">
                                  <CalendarDays className="h-3.5 w-3.5" />
                                  End Date
                                </div>
                                <div className="text-sm font-medium text-white">
                                  {new Date(project.endDate).toLocaleDateString('en-US', { 
                                    weekday: 'long',
                                    month: 'long', 
                                    day: 'numeric', 
                                    year: 'numeric' 
                                  })}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Budget and Status Grid */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            {typeof project.budget === "number" && (
                              <div className="space-y-1.5">
                                <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wide flex items-center gap-1.5">
                                  <DollarSign className="h-3.5 w-3.5" />
                                  Budget
                                </div>
                                <div className="text-2xl font-bold text-white">
                                  ₹{project.budget.toLocaleString('en-IN')}
                                </div>
                              </div>
                            )}
                            <div className="space-y-1.5">
                              <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wide flex items-center gap-1.5">
                                <Target className="h-3.5 w-3.5" />
                                Project Status
                              </div>
                              <Badge 
                                className={
                                  project.status === "IN_PROGRESS"
                                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                                    : project.status === "COMPLETED"
                                    ? "bg-white/10 text-white border-white/10"
                                    : "bg-yellow-500/20 text-yellow-300 border-yellow-500/30"
                                }
                              >
                                {project.status === "IN_PROGRESS" && "In Progress"}
                                {project.status === "COMPLETED" && "Completed"}
                                {project.status === "ON_HOLD" && "On Hold"}
                              </Badge>
                            </div>
                          </div>

                          {/* Progress */}
                          <div className="space-y-1.5">
                            <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wide flex items-center gap-1.5">
                              <TrendingUp className="h-3.5 w-3.5" />
                              Progress
                            </div>
                            <div className="space-y-2">
                              <div className="flex items-center justify-between text-sm">
                                <span className="font-medium text-zinc-300">Completion</span>
                                <span className="font-bold text-white">{project.progress || 0}%</span>
                              </div>
                              <div className="w-full bg-white/10 rounded-full h-2.5">
                                <div 
                                  className="bg-white h-2.5 rounded-full transition-all duration-300"
                                  style={{ width: `${Math.min(100, Math.max(0, project.progress || 0))}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          {/* Created and Updated Dates */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-white/10">
                            {project.createdAt && (
                              <div className="space-y-1.5">
                                <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wide flex items-center gap-1.5">
                                  <Calendar className="h-3.5 w-3.5" />
                                  Created Date
                                </div>
                                <div className="text-sm text-zinc-300">
                                  {new Date(project.createdAt).toLocaleDateString('en-US', { 
                                    month: 'short', 
                                    day: 'numeric', 
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </div>
                              </div>
                            )}
                            {project.updatedAt && (
                              <div className="space-y-1.5">
                                <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wide flex items-center gap-1.5">
                                  <Calendar className="h-3.5 w-3.5" />
                                  Last Updated
                                </div>
                                <div className="text-sm text-zinc-300">
                                  {new Date(project.updatedAt).toLocaleDateString('en-US', { 
                                    month: 'short', 
                                    day: 'numeric', 
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Signed E-Contract Section */}
                    <ProjectContractDisplay projectId={project.id} isClient={false} />

                    {/* Deliverables Section */}
                    {deliverables.length > 0 && (
                      <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg font-semibold flex items-center gap-2 text-white">
                            <Target className="h-5 w-5 text-white" />
                            Deliverables
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {deliverables.map((deliverable, index) => {
                              // Determine deliverable status (case-insensitive check)
                              const status = (deliverable.status || "").toUpperCase();
                              const isPaid = status === "PAID";
                              const isApproved = status === "APPROVED" || isPaid;
                              const isInProgress = status === "IN_PROGRESS";
                              
                              // Find the first deliverable that can be started (all previous ones are approved/paid)
                              // A deliverable can be started only if all previous deliverables are APPROVED or PAID
                              const canStartWork = (() => {
                                if (isApproved || isPaid || isInProgress) return false;
                                if (index === 0) return true; // First deliverable can always be started
                                // Check if all previous deliverables are approved or paid
                                for (let i = 0; i < index; i++) {
                                  const prevStatus = (deliverables[i].status || "").toUpperCase();
                                  if (prevStatus !== "APPROVED" && prevStatus !== "PAID") {
                                    return false; // Previous deliverable is not approved/paid
                                  }
                                }
                                return true; // All previous deliverables are approved/paid
                              })();
                              
                              // Find the first deliverable that can be started (this will be the active one)
                              const firstActiveIndex = deliverables.findIndex((d, idx) => {
                                if (idx === 0) {
                                  const dStatus = (d.status || "").toUpperCase();
                                  return dStatus !== "APPROVED" && dStatus !== "PAID" && dStatus !== "IN_PROGRESS";
                                }
                                // For subsequent deliverables, check if all previous ones are approved/paid
                                for (let i = 0; i < idx; i++) {
                                  const prevStatus = (deliverables[i].status || "").toUpperCase();
                                  if (prevStatus !== "APPROVED" && prevStatus !== "PAID") {
                                    return false;
                                  }
                                }
                                const dStatus = (d.status || "").toUpperCase();
                                return dStatus !== "APPROVED" && dStatus !== "PAID" && dStatus !== "IN_PROGRESS";
                              });
                              
                              // A deliverable is active only if it's the first one that can be started AND it's not in progress
                              // If it's in progress, it shows as "In Progress" (yellow), not "Active" (blue)
                              const isActive = !isInProgress && index === firstActiveIndex && !isApproved && !isPaid;
                              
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
                                  key={`${deliverable.id}-${status}`} 
                                  className={`p-5 rounded-xl border-2 transition-all duration-200 ${
                                    isPaid
                                      ? "bg-emerald-500/20 border-emerald-500/30 shadow-md"
                                      : isApproved
                                      ? "bg-emerald-500/20 border-emerald-500/30 shadow-md"
                                      : isInProgress
                                      ? "bg-yellow-500/20 border-yellow-500/30 shadow-lg ring-2 ring-yellow-500/20"
                                      : isActive
                                      ? "bg-blue-500/20 border-blue-500/30 shadow-lg ring-2 ring-blue-500/20"
                                      : "bg-white/5 border-white/10 hover:border-white/20"
                                  }`}
                                >
                                  <div className="flex items-start justify-between mb-3">
                                    <div className="flex items-center gap-3">
                                      <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                                        isPaid
                                          ? "bg-emerald-500/30 text-emerald-200"
                                          : isApproved
                                          ? "bg-emerald-500/30 text-emerald-200"
                                          : isInProgress
                                          ? "bg-yellow-500/30 text-yellow-200"
                                          : isActive
                                          ? "bg-blue-500/30 text-blue-200"
                                          : "bg-white/10 text-white"
                                      }`}>
                                        {index + 1}
                                      </div>
                                      <div className="flex-1">
                                        <h4 className="font-bold text-white mb-1">{deliverable.title}</h4>
                                        {deliverable.description && (
                                          <p className="text-sm text-zinc-400 line-clamp-2">{deliverable.description}</p>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  
                                  <div className="space-y-2">
                                    {/* Status Badge */}
                                    <div className="flex items-center gap-2">
                                      {isPaid ? (
                                        <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
                                          <CheckCircle className="h-3 w-3 mr-1" />
                                          Paid
                                        </Badge>
                                      ) : isApproved ? (
                                        <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
                                          <CheckCircle className="h-3 w-3 mr-1" />
                                          Approved
                                        </Badge>
                                      ) : isInProgress ? (
                                        <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                                          <Clock className="h-3 w-3 mr-1" />
                                          In Progress
                                        </Badge>
                                      ) : isActive ? (
                                        <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                                          <Clock className="h-3 w-3 mr-1" />
                                          Active
                                        </Badge>
                                      ) : (
                                        <Badge variant="outline" className="bg-white/10 text-white border-white/10">
                                          Pending
                                        </Badge>
                                      )}
                                    </div>
                                    
                                    {/* Start Work Button */}
                                    {canStartWork && (
                                      <Button
                                        size="sm"
                                        onClick={() => handleStartWork(deliverable.id, project.id)}
                                        disabled={startingDeliverableId === deliverable.id}
                                        className="w-full bg-white text-black hover:bg-zinc-200"
                                      >
                                        {startingDeliverableId === deliverable.id ? (
                                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                        ) : (
                                          <>
                                            <Play className="h-4 w-4 mr-1.5" />
                                            Start Work
                                          </>
                                        )}
                                      </Button>
                                    )}

                                    {/* Due Date Reminder */}
                                    {dueDate && !isPaid && !isApproved && (
                                      <div className={`flex items-center gap-2 text-xs font-medium ${
                                        isOverdue
                                          ? "text-red-400"
                                          : isDueSoon
                                          ? "text-orange-400"
                                          : "text-zinc-400"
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
                                      <div className="flex items-center gap-2 text-sm font-semibold text-white">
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

                    {/* Timesheet Entries */}
                    {entries.length === 0 ? (
                      <Card className="border-2 border-dashed border-white/10 bg-zinc-900/50 backdrop-blur-md">
                        <CardContent className="py-12 text-center">
                          <FileText className="h-12 w-12 text-zinc-400 mx-auto mb-3 opacity-50" />
                          <p className="text-sm text-zinc-400">
                            No timesheet entries for this project yet.
                          </p>
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 mb-4">
                          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                          <div className="text-sm font-semibold text-white flex items-center gap-2 px-4">
                            <FileText className="h-4 w-4" />
                            Timesheet Entries
                          </div>
                          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                        </div>
                        {entries.map((ts) => {
                          const blocks = ts.blocks as any[];
                          const totalHours = blocks.reduce((sum: number, block: any) => sum + (block.hours || 0), 0);
                          const firstBlock = blocks[0];
                          const date = firstBlock?.date || ts.createdAt;

                          return (
                            <Card 
                              key={ts.id} 
                              className="border border-white/10 hover:shadow-md transition-all duration-200 bg-zinc-900/50 backdrop-blur-md rounded-3xl"
                            >
                              <CardContent className="p-5">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                  <div className="flex-1 space-y-2">
                                    <div className="flex items-center gap-3 flex-wrap">
                                      <div className="flex items-center gap-2">
                                        <Calendar className="h-4 w-4 text-zinc-400" />
                                        <span className="font-semibold text-white">
                                          {new Date(date).toLocaleDateString('en-US', { 
                                            weekday: 'short', 
                                            month: 'short', 
                                            day: 'numeric', 
                                            year: 'numeric' 
                                          })}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <Clock className="h-4 w-4 text-zinc-400" />
                                        <span className="font-medium text-zinc-300">{totalHours.toFixed(1)} {totalHours === 1 ? 'hour' : 'hours'}</span>
                                      </div>
                                      <Badge 
                                        variant={ts.status === "approved" ? "default" : ts.status === "pending" ? "secondary" : "destructive"}
                                        className={
                                          ts.status === "approved" 
                                            ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" 
                                            : ts.status === "pending"
                                            ? "bg-yellow-500/20 text-yellow-300 border-yellow-500/30"
                                            : "bg-red-500/20 text-red-300 border-red-500/30"
                                        }
                                      >
                                        {ts.status === "approved" && <CheckCircle2 className="h-3 w-3 mr-1" />}
                                        {ts.status === "pending" && <AlertCircle className="h-3 w-3 mr-1" />}
                                        {ts.status === "rejected" && <XCircle className="h-3 w-3 mr-1" />}
                                        {ts.status.charAt(0).toUpperCase() + ts.status.slice(1)}
                                      </Badge>
                                    </div>
                                    {blocks.length > 0 && (
                                      <div className="text-sm text-zinc-400">
                                        {blocks.length} {blocks.length === 1 ? 'time block' : 'time blocks'}
                                      </div>
                                    )}
                                    <div className="text-xs text-zinc-500">
                                      Submitted: {new Date(ts.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                    </div>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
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
    </div>
  );
}

