"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Users, ArrowRight, Clock, CheckCircle2, AlertCircle, Folder, Briefcase } from "lucide-react";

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
};

type ExpertListItem = {
  expertId: string;
  name: string;
  image?: string | null;
  lastSubmission?: string | null;
  pendingCount: number;
  approvedCount: number;
  totalCount: number;
};

type ProjectListItem = {
  projectId: string;
  projectName: string;
  projectDescription?: string;
  experts: ExpertListItem[];
  totalPendingCount: number;
  totalApprovedCount: number;
  totalEntriesCount: number;
  lastSubmission?: string | null;
};

export default function ConsumerTimesheetExpertsPage() {
  const { status } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [timesheets, setTimesheets] = useState<TimesheetEntry[]>([]);
  const [activeProjects, setActiveProjects] = useState<ActiveProject[]>([]);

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
          setTimesheets(Array.isArray(tsJson?.timesheets) ? tsJson.timesheets : []);
        }
        if (projRes.ok) {
          const pj = await projRes.json();
          setActiveProjects(Array.isArray(pj?.projects) ? pj.projects : []);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const projects: ProjectListItem[] = useMemo(() => {
    const byProject: Record<string, ProjectListItem> = {};

    // Seed from active projects so projects show even without timesheets
    for (const p of activeProjects) {
      if (!p.id) continue;
      byProject[p.id] = byProject[p.id] || {
        projectId: p.id,
        projectName: p.title,
        projectDescription: p.description,
        experts: [],
        totalPendingCount: 0,
        totalApprovedCount: 0,
        totalEntriesCount: 0,
        lastSubmission: null,
      };
      
      // Add expert to project if not already present
      const project = byProject[p.id];
      const expertExists = project.experts.some(e => e.expertId === p.providerId);
      if (!expertExists) {
        project.experts.push({
          expertId: p.providerId,
          name: p.providerName,
          image: p.providerImage || null,
          lastSubmission: null,
          pendingCount: 0,
          approvedCount: 0,
          totalCount: 0,
        });
      }
    }

    // Group timesheets by project, then by expert
    for (const ts of timesheets) {
      const projectId = ts.projectId || 'unknown';
      
      byProject[projectId] = byProject[projectId] || {
        projectId: projectId,
        projectName: ts.projectName || 'Unknown Project',
        projectDescription: undefined,
        experts: [],
        totalPendingCount: 0,
        totalApprovedCount: 0,
        totalEntriesCount: 0,
        lastSubmission: null,
      };

      const project = byProject[projectId];
      
      // Find or create expert in this project
      let expert = project.experts.find(e => e.expertId === ts.expertId);
      if (!expert) {
        expert = {
          expertId: ts.expertId,
          name: ts.expertName,
          image: ts.expertImage || null,
          lastSubmission: null,
          pendingCount: 0,
          approvedCount: 0,
          totalCount: 0,
        };
        project.experts.push(expert);
      }

      // Update expert stats
      expert.totalCount += 1;
      if (ts.status === "pending") expert.pendingCount += 1;
      if (ts.status === "approved") expert.approvedCount += 1;
      if (!expert.lastSubmission || new Date(ts.submittedAt) > new Date(expert.lastSubmission)) {
        expert.lastSubmission = ts.submittedAt;
      }
      if (!expert.image && ts.expertImage) expert.image = ts.expertImage;

      // Update project stats
      project.totalEntriesCount += 1;
      if (ts.status === "pending") project.totalPendingCount += 1;
      if (ts.status === "approved") project.totalApprovedCount += 1;
      if (!project.lastSubmission || new Date(ts.submittedAt) > new Date(project.lastSubmission)) {
        project.lastSubmission = ts.submittedAt;
      }
    }

    // Sort experts within each project by last submission
    Object.values(byProject).forEach(project => {
      project.experts.sort((a, b) => {
        const ad = a.lastSubmission ? new Date(a.lastSubmission).getTime() : 0;
        const bd = b.lastSubmission ? new Date(b.lastSubmission).getTime() : 0;
        return bd - ad;
      });
    });

    // Sort projects by last submission
    return Object.values(byProject).sort((a, b) => {
      const ad = a.lastSubmission ? new Date(a.lastSubmission).getTime() : 0;
      const bd = b.lastSubmission ? new Date(b.lastSubmission).getTime() : 0;
      return bd - ad;
    });
  }, [activeProjects, timesheets]);


  if (loading) {
    return (
      <div className="min-h-[60vh] bg-black flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-white/40 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 text-white">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-gradient-to-br from-pink-500 via-rose-500 to-pink-600 shadow-lg shadow-pink-500/40">
            <Briefcase className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-400 to-rose-300 bg-clip-text text-transparent">
              Scope of work management
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Review and manage time entries organized by project.
            </p>
          </div>
        </div>
      </div>

      {/* Project Cards - One per line with experts nested */}
      {projects.length === 0 ? (
        <Card className="border-2 border-dashed border-zinc-700 bg-zinc-900/60">
          <CardContent className="flex flex-col items-center justify-center py-20 px-6">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-pink-500/30 to-rose-500/30 flex items-center justify-center mb-6 shadow-lg">
              <Briefcase className="h-10 w-10 text-pink-300" />
            </div>
            <h3 className="text-xl font-semibold mb-2 text-white">No projects yet</h3>
            <p className="text-sm text-zinc-400 text-center max-w-md">
              Once you have active projects, timesheet entries will appear here organized by project.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {projects.map((project) => (
            <Card
              key={project.projectId}
              className="group hover:shadow-xl transition-all duration-300 border border-pink-500/40 hover:border-pink-400 bg-zinc-900/70"
            >
              <CardContent className="p-6">
                {/* Project Header */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6 pb-4 border-b border-white/10">
                  <div className="flex items-start gap-4 flex-1">
                    <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/40">
                      <Folder className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-2xl font-bold text-white mb-1 group-hover:text-pink-300 transition-colors">
                        {project.projectName}
                      </h3>
                      {project.projectDescription && (
                        <p className="text-sm text-zinc-400 line-clamp-2">
                          {project.projectDescription}
                        </p>
                      )}
                      <div className="flex items-center gap-2 text-sm text-zinc-400 mt-2">
                        <Calendar className="h-4 w-4 text-zinc-300" />
                        <span>
                          {project.lastSubmission 
                            ? `Last submission: ${new Date(project.lastSubmission).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
                            : "No submissions yet"}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Project Stats */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge 
                      variant="secondary" 
                      className="px-3 py-1.5 text-sm font-medium bg-blue-500/20 text-blue-200 border-blue-400/40"
                    >
                      <Users className="h-3.5 w-3.5 mr-1.5" />
                      {project.experts.length} {project.experts.length === 1 ? "Expert" : "Experts"}
                    </Badge>
                    <Badge 
                      variant="outline" 
                      className="px-3 py-1.5 text-sm font-medium bg-zinc-800 text-zinc-200 border-zinc-600"
                    >
                      <Clock className="h-3.5 w-3.5 mr-1.5" />
                      {project.totalEntriesCount} {project.totalEntriesCount === 1 ? "Entry" : "Entries"}
                    </Badge>
                    {project.totalPendingCount > 0 && (
                      <Badge className="px-3 py-1.5 text-sm font-medium bg-yellow-500/20 text-yellow-200 border-yellow-400/40">
                        <AlertCircle className="h-3.5 w-3.5 mr-1.5" />
                        {project.totalPendingCount} Pending
                      </Badge>
                    )}
                    {project.totalApprovedCount > 0 && (
                      <Badge className="px-3 py-1.5 text-sm font-medium bg-emerald-500/20 text-emerald-200 border-emerald-400/40">
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                        {project.totalApprovedCount} Approved
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Experts List */}
                {project.experts.length === 0 ? (
                  <div className="text-center py-8 text-zinc-500">
                    <Users className="h-8 w-8 mx-auto mb-2 opacity-50 text-zinc-500" />
                    <p className="text-sm">No experts assigned to this project yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {project.experts.map((expert) => (
                      <Card
                        key={expert.expertId}
                        className="group/expert hover:shadow-md transition-all duration-200 cursor-pointer border border-white/10 hover:border-pink-400/60 bg-zinc-900"
                        onClick={() => router.push(`/consumer-dashboard/timesheet/${expert.expertId}`)}
                      >
                        <CardContent className="p-4">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                            {/* Expert Avatar */}
                            <div className="flex-shrink-0">
                              <div className="relative">
                                <Avatar className="h-16 w-16 border-2 border-white/20 shadow-md ring-1 ring-pink-400/40">
                                  <AvatarImage src={expert.image || undefined} />
                                  <AvatarFallback className="bg-gradient-to-br from-pink-500 to-rose-500 text-white text-lg font-bold">
                                    {expert.name?.[0]?.toUpperCase() || "E"}
                                  </AvatarFallback>
                                </Avatar>
                                {expert.pendingCount > 0 && (
                                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-500 rounded-full border-2 border-black flex items-center justify-center">
                                    <AlertCircle className="h-2.5 w-2.5 text-white" />
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Expert Content */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-4 mb-2">
                                <div className="min-w-0 flex-1">
                                  <h4 className="text-lg font-semibold text-white mb-1 truncate group-hover/expert:text-pink-300 transition-colors">
                                    {expert.name}
                                  </h4>
                                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    <Calendar className="h-3 w-3 text-zinc-300" />
                                    <span>
                                      {expert.lastSubmission 
                                        ? `Last: ${new Date(expert.lastSubmission).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                                        : "No submissions"}
                                    </span>
                                  </div>
                                </div>
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  className="flex-shrink-0 text-zinc-200 hover:bg-pink-500/10 hover:text-pink-200"
                                >
                                  View
                                  <ArrowRight className="ml-1 h-3 w-3 group-hover/expert:translate-x-1 transition-transform" />
                                </Button>
                              </div>

                              {/* Expert Stats */}
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge 
                                  variant="outline" 
                                  className="px-2 py-0.5 text-xs font-medium bg-zinc-800 text-zinc-200 border-zinc-600"
                                >
                                  <Clock className="h-3 w-3 mr-1" />
                                  {expert.totalCount} {expert.totalCount === 1 ? "Entry" : "Entries"}
                                </Badge>
                                {expert.pendingCount > 0 && (
                                  <Badge className="px-2 py-0.5 text-xs font-medium bg-yellow-500/20 text-yellow-200 border-yellow-400/40">
                                    <AlertCircle className="h-3 w-3 mr-1" />
                                    {expert.pendingCount} Pending
                                  </Badge>
                                )}
                                {expert.approvedCount > 0 && (
                                  <Badge className="px-2 py-0.5 text-xs font-medium bg-emerald-500/20 text-emerald-200 border-emerald-400/40">
                                    <CheckCircle2 className="h-3 w-3 mr-1" />
                                    {expert.approvedCount} Approved
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}