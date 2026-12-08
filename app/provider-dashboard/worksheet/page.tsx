"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useSession } from "next-auth/react";
import { Calendar, Clock, User, CheckCircle, Clock as ClockIcon, AlertCircle } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

interface Worksheet {
  id: string;
  timesheetId: string;
  providerId: string;
  clientId: string;
  logs: any[];
  status: string;
  createdAt: string;
  updatedAt: string;
  timesheet: {
    provider: {
      name: string;
      email: string;
    };
    client: {
      name: string;
      email: string;
    };
    projectId?: string;
  };
}

interface ProjectGroup {
  projectId: string;
  projectTitle: string;
  worksheets: Worksheet[];
  totalLogs: number;
  approvedLogs: number;
  pendingLogs: number;
}

export default function WorksheetPage() {
  const { data: session } = useSession();
  const [projectGroups, setProjectGroups] = useState<ProjectGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!session?.user?.id) return;
    const fetchWorksheets = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/worksheet?grouped=true`);
        if (res.ok) {
          const data = await res.json();
          setProjectGroups(data);
          // Expand the first project by default
          if (data.length > 0) {
            setExpandedProjects(new Set([data[0].projectId]));
          }
        }
      } catch (error) {
        console.error('Error fetching worksheets:', error);
      }
      setLoading(false);
    };
    fetchWorksheets();
  }, [session]);

  const toggleProject = (projectId: string) => {
    const newExpanded = new Set(expandedProjects);
    if (newExpanded.has(projectId)) {
      newExpanded.delete(projectId);
    } else {
      newExpanded.add(projectId);
    }
    setExpandedProjects(newExpanded);
  };

  const handleAccordionChange = (value: string) => {
    if (value) {
      setExpandedProjects(new Set([value]));
    } else {
      setExpandedProjects(new Set());
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'pending':
        return <ClockIcon className="h-4 w-4 text-yellow-600" />;
      case 'rejected':
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      default:
        return <ClockIcon className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'rejected':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="p-8 pt-16 md:pt-0">
        <div className="flex items-center justify-center h-64">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6 pt-16 md:pt-0">
      <div>
        <h1 className="text-3xl font-bold mb-2">Work Logs (Worksheets)</h1>
        <p className="text-gray-600">
          View and manage your work logs organized by projects. Track approved and pending work activities.
        </p>
      </div>

      {projectGroups.length === 0 ? (
        <Card className="bg-white border border-gray-200">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="text-center">
              <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Work Logs Yet</h3>
              <p className="text-gray-600 mb-4">
                Work logs will appear here once you submit worksheets through chat or dashboard.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {projectGroups.map((projectGroup) => (
            <Card key={projectGroup.projectId} className="bg-white border border-gray-200 shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div>
                      <CardTitle className="text-xl font-semibold text-gray-900">
                        {projectGroup.projectTitle}
                      </CardTitle>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                        <div className="flex items-center gap-1">
                          <User className="h-4 w-4" />
                          <span>{projectGroup.worksheets[0]?.timesheet.client.name || 'Unknown Client'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          <span>{projectGroup.totalLogs} total logs</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-sm text-gray-600">Approval Rate</div>
                      <div className="text-lg font-semibold text-gray-900">
                        {projectGroup.totalLogs > 0 
                          ? Math.round((projectGroup.approvedLogs / projectGroup.totalLogs) * 100)
                          : 0}%
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleProject(projectGroup.projectId)}
                      className="border-gray-300 text-gray-700 hover:bg-gray-50"
                    >
                      {expandedProjects.has(projectGroup.projectId) ? 'Hide Details' : 'Show Details'}
                    </Button>
                  </div>
                </div>

                {/* Progress bar for approval status */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                    <span>Work Log Status</span>
                    <span>{projectGroup.approvedLogs} approved / {projectGroup.pendingLogs} pending</span>
                  </div>
                  <div className="flex gap-1 h-2">
                    <div 
                      className="bg-green-500 rounded-l-full" 
                      style={{ width: `${projectGroup.totalLogs > 0 ? (projectGroup.approvedLogs / projectGroup.totalLogs) * 100 : 0}%` }}
                    />
                    <div 
                      className="bg-yellow-500" 
                      style={{ width: `${projectGroup.totalLogs > 0 ? (projectGroup.pendingLogs / projectGroup.totalLogs) * 100 : 0}%` }}
                    />
                    <div 
                      className="bg-gray-200 rounded-r-full flex-1" 
                      style={{ width: `${projectGroup.totalLogs > 0 ? ((projectGroup.totalLogs - projectGroup.approvedLogs - projectGroup.pendingLogs) / projectGroup.totalLogs) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              </CardHeader>

              <Accordion type="single" collapsible value={expandedProjects.has(projectGroup.projectId) ? projectGroup.projectId : undefined} onValueChange={handleAccordionChange}>
                <AccordionItem value={projectGroup.projectId} className="border-none">
                  <AccordionContent>
                    <CardContent className="pt-0">
                      <div className="space-y-4">
                        {projectGroup.worksheets.map((worksheet) => (
                          <div key={worksheet.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                {getStatusIcon(worksheet.status)}
                                <span className="text-sm font-medium text-gray-900">
                                  Worksheet {worksheet.id.slice(-8)}
                                </span>
                              </div>
                              <Badge className={getStatusColor(worksheet.status)}>
                                {worksheet.status.charAt(0).toUpperCase() + worksheet.status.slice(1)}
                              </Badge>
                            </div>

                            <div className="overflow-x-auto">
                              <table className="min-w-full text-sm">
                                <thead>
                                  <tr className="border-b border-gray-200">
                                    <th className="text-left py-2 px-2 font-medium text-gray-900">Date</th>
                                    <th className="text-left py-2 px-2 font-medium text-gray-900">Start</th>
                                    <th className="text-left py-2 px-2 font-medium text-gray-900">End</th>
                                    <th className="text-left py-2 px-2 font-medium text-gray-900">Description</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {worksheet.logs.map((log: any, idx: number) => (
                                    <tr key={idx} className="border-b border-gray-100 last:border-b-0">
                                      <td className="py-2 px-2 text-gray-700">{log.date}</td>
                                      <td className="py-2 px-2 text-gray-700">{log.startTime}</td>
                                      <td className="py-2 px-2 text-gray-700">{log.endTime}</td>
                                      <td className="py-2 px-2 text-gray-700 max-w-xs truncate" title={log.description}>
                                        {log.description}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>

                            <div className="mt-3 text-xs text-gray-500">
                              Created: {new Date(worksheet.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
} 