"use client";

import React, { useEffect, useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "next-auth/react";
import { Clock, Calendar, Users, ArrowRight, CheckCircle2, AlertCircle, Folder } from "lucide-react";
import { useRouter } from "next/navigation";
import { getPusherClient } from "@/lib/pusher-client";

interface Timesheet {
  id: string;
  providerId: string;
  clientId: string;
  projectId?: string;
  blocks: any[];
  status: string;
  createdAt: string;
  updatedAt: string;
  client?: { id: string; name: string; email?: string };
  project?: { id: string; title: string };
}

type ActiveProject = {
  id: string;
  clientId: string;
  clientName: string;
  projectTitle: string;
  status: string;
};

type ClientListItem = {
  clientId: string;
  name: string;
  email?: string;
  image?: string | null;
  projectsCount: number;
  lastSubmission?: string | null;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  totalCount: number;
};

export default function TimesheetPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeProjects, setActiveProjects] = useState<ActiveProject[]>([]);

  // Real-time Pusher listener for project updates
  useEffect(() => {
    if (!session?.user?.id) return;

    const pusher = getPusherClient();
    if (!pusher) return;

    const channelName = `private-user-${session.user.id}`;
    const channel = pusher.subscribe(channelName);

    const handleProjectCreated = (data: any) => {
      if (data.project && data.providerId === session.user.id) {
        // Refresh active projects list
        fetch('/api/provider/projects')
          .then(res => res.json())
          .then(pj => {
            const list = Array.isArray(pj?.projects) ? pj.projects : [];
            const active = list.filter((p: any) => p.status === 'IN_PROGRESS' || p.status === 'COMPLETED');
            setActiveProjects(active.map((p: any) => ({ 
              id: p.id, 
              clientId: p.clientId, 
              clientName: p.clientName, 
              projectTitle: p.projectTitle, 
              status: p.status 
            })));
          })
          .catch(err => console.error('Error refreshing projects:', err));
      }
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
  }, [session?.user?.id]);

  useEffect(() => {
    if (!session?.user?.id) return;
    
    const fetchTimesheets = async (isInitial = false) => {
      if (isInitial) {
        setLoading(true);
      }
      try {
        const res = await fetch(`/api/timesheet`);
        if (res.ok) {
          let data = await res.json();
          // Filter to only provider's timesheets
          data = data.filter((ts: Timesheet) => ts.providerId === session.user.id);
          // Client info is already included in the timesheet response from the API
          // Map the client data from the included relation
          data = data.map((ts: any) => ({
            ...ts,
            client: ts.client ? {
              id: ts.client.id || ts.clientId,
              name: ts.client.name || 'Unknown Client',
              email: ts.client.email
            } : { id: ts.clientId, name: 'Unknown Client' }
          }));
          setTimesheets(data);
        }
        // Load active projects for this provider
        const pres = await fetch('/api/provider/projects');
        if (pres.ok) {
          const pj = await pres.json();
          const list = Array.isArray(pj?.projects) ? pj.projects : [];
          const active = list.filter((p: any) => p.status === 'IN_PROGRESS' || p.status === 'COMPLETED');
          setActiveProjects(active.map((p: any) => ({ 
            id: p.id, 
            clientId: p.clientId, 
            clientName: p.clientName, 
            projectTitle: p.projectTitle, 
            status: p.status 
          })));
        }
      } catch (error) {
        console.error('Error fetching timesheets:', error);
      } finally {
        if (isInitial) {
          setLoading(false);
        }
      }
    };
    
    fetchTimesheets(true);
    
    const interval = setInterval(() => fetchTimesheets(false), 60000);
    
    let focusTimeout: NodeJS.Timeout;
    const onFocus = () => {
      clearTimeout(focusTimeout);
      focusTimeout = setTimeout(() => fetchTimesheets(false), 500);
    };
    
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', onFocus);
    }
    
    return () => {
      clearInterval(interval);
      clearTimeout(focusTimeout);
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', onFocus);
      }
    };
  }, [session?.user?.id]);

  // Group timesheets by client
  const clients: ClientListItem[] = useMemo(() => {
    const byClient: Record<string, ClientListItem> = {};

    // Seed from active projects so clients show even without timesheets
    for (const p of activeProjects) {
      byClient[p.clientId] = byClient[p.clientId] || {
        clientId: p.clientId,
        name: p.clientName,
        image: null,
        projectsCount: 0,
        lastSubmission: null,
        pendingCount: 0,
        approvedCount: 0,
        rejectedCount: 0,
        totalCount: 0,
      };
      byClient[p.clientId].projectsCount += 1;
    }

    for (const ts of timesheets) {
      const clientId = ts.clientId || 'no-client';
      byClient[clientId] = byClient[clientId] || {
        clientId: clientId,
        name: ts.client?.name || 'Unknown Client',
        email: ts.client?.email,
        image: null,
        projectsCount: 0,
        lastSubmission: null,
        pendingCount: 0,
        approvedCount: 0,
        rejectedCount: 0,
        totalCount: 0,
      };
      const agg = byClient[clientId];
      agg.totalCount += 1;
      if (ts.status === 'pending') agg.pendingCount += 1;
      if (ts.status === 'approved') agg.approvedCount += 1;
      if (ts.status === 'rejected') agg.rejectedCount += 1;
      if (!agg.lastSubmission || new Date(ts.createdAt) > new Date(agg.lastSubmission)) {
        agg.lastSubmission = ts.createdAt;
      }
    }

    return Object.values(byClient).sort((a, b) => {
      const ad = a.lastSubmission ? new Date(a.lastSubmission).getTime() : 0;
      const bd = b.lastSubmission ? new Date(b.lastSubmission).getTime() : 0;
      return bd - ad;
    });
  }, [activeProjects, timesheets]);

  if (loading) {
    return (
      <div className="bg-black min-h-screen">
        <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 2xl:px-16 py-8">
          <div className="space-y-4">
            {/* Header Skeleton */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3">
                <Skeleton className="h-9 w-9 rounded-lg bg-zinc-800" />
                <div className="space-y-2">
                  <Skeleton className="h-7 w-48 bg-zinc-800" />
                  <Skeleton className="h-4 w-80 bg-zinc-800" />
                </div>
              </div>
            </div>

            {/* Client Cards Skeleton */}
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="p-4 bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-xl"
                >
                  <div className="flex items-center gap-4">
                    {/* Avatar Skeleton */}
                    <div className="relative flex-shrink-0">
                      <Skeleton className="h-14 w-14 rounded-full bg-zinc-800" />
                    </div>

                    {/* Content Skeleton */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <Skeleton className="h-5 w-32 bg-zinc-800" />
                        <Skeleton className="h-8 w-8 rounded-lg bg-zinc-800" />
                      </div>
                      <div className="flex items-center gap-2 mb-2">
                        <Skeleton className="h-3.5 w-3.5 bg-zinc-800" />
                        <Skeleton className="h-3.5 w-40 bg-zinc-800" />
                      </div>

                      {/* Badges Skeleton */}
                      <div className="flex flex-wrap items-center gap-2">
                        <Skeleton className="h-6 w-20 rounded-full bg-zinc-800" />
                        <Skeleton className="h-6 w-16 rounded-full bg-zinc-800" />
                        <Skeleton className="h-6 w-18 rounded-full bg-zinc-800" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-black min-h-screen">
      <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 2xl:px-16 py-8">
        <div className="space-y-4">
          {/* Header Section */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-white/10 border border-white/10">
                <Folder className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-semibold text-white font-[var(--font-space-grotesk)]">
                  Project Management
                </h1>
                <p className="text-zinc-400 mt-1 text-sm">
                  Review and manage your projects and deliverables across all clients.
                </p>
              </div>
            </div>
          </div>

          {/* Client Cards - One per line */}
          {clients.length === 0 ? (
            <Card className="border-2 border-dashed border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-xl">
              <CardContent className="flex flex-col items-center justify-center py-16 px-6">
                <div className="w-16 h-16 rounded-full bg-white/10 border border-white/10 flex items-center justify-center mb-4">
                  <Users className="h-8 w-8 text-white" />
                </div>
                <h3 className="text-lg font-semibold mb-2 text-white">No clients yet</h3>
                <p className="text-sm text-zinc-400 text-center max-w-md">
                  Once you have active projects, your clients will appear here with their project details and deliverables.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {clients.map((client, index) => (
                <div
                  key={client.clientId || `client-${index}`}
                  onClick={() => router.push(`/provider-dashboard/timesheet/${client.clientId}`)}
                  className="p-4 bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-xl cursor-pointer transition-all duration-200 hover:border-white/20 hover:bg-zinc-800/50 active:scale-95"
                >
                  <div className="flex items-center gap-4">
                    {/* Avatar Section */}
                    <div className="relative flex-shrink-0">
                      <Avatar className="h-14 w-14 border-2 border-white/20">
                        <AvatarImage src={client.image || undefined} />
                        <AvatarFallback className="bg-white/10 text-white font-semibold text-lg border border-white/10">
                          {client.name?.[0]?.toUpperCase() || "C"}
                        </AvatarFallback>
                      </Avatar>
                      {client.pendingCount > 0 && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-500 rounded-full border-2 border-black flex items-center justify-center">
                          <AlertCircle className="h-3 w-3 text-white" />
                        </div>
                      )}
                    </div>

                    {/* Content Section */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-semibold text-white text-lg truncate">
                          {client.name}
                        </h3>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="flex-shrink-0 text-white hover:bg-white/10 h-8 px-2"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/provider-dashboard/timesheet/${client.clientId}`);
                          }}
                        >
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-zinc-400 mb-2">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>
                          {client.lastSubmission 
                            ? `Last submission: ${new Date(client.lastSubmission).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
                            : "No submissions yet"}
                        </span>
                      </div>

                      {/* Stats Badges */}
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge 
                          variant="secondary" 
                          className="px-2 py-1 text-xs font-medium bg-white/10 text-white border-white/10"
                        >
                          <Users className="h-3 w-3 mr-1" />
                          {client.projectsCount} {client.projectsCount === 1 ? "Project" : "Projects"}
                        </Badge>
                        <Badge 
                          variant="outline" 
                          className="px-2 py-1 text-xs font-medium bg-white/10 text-white border-white/10"
                        >
                          <Clock className="h-3 w-3 mr-1" />
                          {client.totalCount} {client.totalCount === 1 ? "Entry" : "Entries"}
                        </Badge>
                        {client.pendingCount > 0 && (
                          <Badge className="px-2 py-1 text-xs font-medium bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            {client.pendingCount} Pending
                          </Badge>
                        )}
                        {client.approvedCount > 0 && (
                          <Badge className="px-2 py-1 text-xs font-medium bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            {client.approvedCount} Approved
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 
