"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Calendar, Clock, DollarSign, User, Edit, Eye, List, ChevronDown, ChevronUp } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface Project {
  id: string;
  title: string;
  client: {
    name: string;
    email: string;
  };
  status: "IN_PROGRESS" | "COMPLETED" | "ON_HOLD";
  startDate: string;
  endDate: string;
  budget: number;
  progress: number;
  description: string;
  requirements?: string[];
  deliverables?: string[];
  progressUpdates?: Array<{
    id: string;
    date: string;
    progress: number;
    notes: string;
  }>;
}

export default function ProjectsPage() {
  const { data: session } = useSession();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());
  
  // Modal states
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  
  // Progress update form state
  const [progressForm, setProgressForm] = useState({
    progress: 0,
    status: "IN_PROGRESS" as "IN_PROGRESS" | "COMPLETED" | "ON_HOLD",
    notes: "",
  });

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await fetch("/api/provider/projects");
        if (!response.ok) {
          throw new Error("Failed to fetch projects");
        }
        const data = await response.json();
        const raw: Project[] = Array.isArray(data) ? data : (Array.isArray(data?.projects) ? data.projects : []);
        // Deduplicate by id to avoid duplicate keys in UI
        const dedup = Array.from(new Map(raw.map((p: Project) => [p.id, p])).values());
        setProjects(dedup);
      } catch (error) {
        setError(error instanceof Error ? error.message : "Failed to load projects");
      } finally {
        setIsLoading(false);
      }
    };

    fetchProjects();
  }, []);

  // Handle View Details
  const handleViewDetails = (project: Project) => {
    setSelectedProject(project);
    setDetailsModalOpen(true);
  };

  // Handle Update Progress
  const handleUpdateProgress = (project: Project) => {
    setSelectedProject(project);
    setProgressForm({
      progress: project.progress,
      status: project.status,
      notes: "",
    });
    setProgressModalOpen(true);
  };

  // Toggle card expansion
  const toggleCardExpansion = (projectId: string) => {
    const newExpanded = new Set(expandedCards);
    if (newExpanded.has(projectId)) {
      newExpanded.delete(projectId);
    } else {
      newExpanded.add(projectId);
    }
    setExpandedCards(newExpanded);
  };

  // Submit progress update
  const handleProgressSubmit = async () => {
    if (!selectedProject) return;

    try {
      const response = await fetch(`/api/provider/projects/${selectedProject.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          progress: progressForm.progress,
          status: progressForm.status,
          notes: progressForm.notes,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update project');
      }

      const updatedProject = await response.json();
      
      // Create new progress update
      const newProgressUpdate = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        progress: progressForm.progress,
        notes: progressForm.notes || "Progress updated"
      };
      
      // Update the project in the local state with new progress update
      setProjects(prev => prev.map(p => 
        p.id === selectedProject.id 
          ? { 
              ...p, 
              progress: updatedProject.progress, 
              status: updatedProject.status,
              progressUpdates: [
                ...(p.progressUpdates || []),
                newProgressUpdate
              ]
            }
          : p
      ));

      toast.success('Project updated successfully');
      setProgressModalOpen(false);
      setSelectedProject(null);
    } catch (error) {
      console.error('Error updating project:', error);
      toast.error('Failed to update project');
    }
  };

  // Get progress bar color based on percentage
  const getProgressColor = (progress: number) => {
    if (progress >= 80) return "bg-green-500";
    if (progress >= 40) return "bg-orange-500";
    return "bg-red-500";
  };

  // Format relative time
  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) return "1 day ago";
    return `${diffInDays} days ago`;
  };

  // Parse markdown-like formatting
  const parseMarkdown = (text: string) => {
    return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  };

  if (isLoading) {
    return (
      <div className="bg-black min-h-screen">
        <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 2xl:px-16 py-8 space-y-6">
          {/* Header Skeleton */}
          <div className="space-y-2">
            <Skeleton className="h-8 w-48 bg-zinc-800" />
            <Skeleton className="h-4 w-64 bg-zinc-800" />
          </div>

          {/* Project Cards Skeleton */}
          <div className="grid gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
                <CardHeader>
                  <div className="flex items-start gap-4">
                    <Skeleton className="h-12 w-12 rounded-full bg-zinc-800" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-6 w-48 bg-zinc-800" />
                      <Skeleton className="h-4 w-32 bg-zinc-800" />
                    </div>
                    <Skeleton className="h-6 w-20 bg-zinc-800 rounded-full" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Skeleton className="h-4 w-full bg-zinc-800" />
                  <Skeleton className="h-4 w-3/4 bg-zinc-800" />
                  <div className="flex items-center gap-4">
                    <Skeleton className="h-2 w-32 bg-zinc-800 rounded-full" />
                    <Skeleton className="h-4 w-16 bg-zinc-800" />
                  </div>
                  <div className="flex gap-2">
                    <Skeleton className="h-8 w-24 bg-zinc-800 rounded-lg" />
                    <Skeleton className="h-8 w-28 bg-zinc-800 rounded-lg" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center text-red-500">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6 pt-16 md:pt-0">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Ongoing Projects</h1>
        <p className="text-muted-foreground">
          Manage and track your current projects
        </p>
      </div>

      <div className="grid gap-6">
        {projects.length > 0 ? (
          projects.map((project) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Card className={cn(
                "shadow-md rounded-2xl border-border/50 hover:shadow-lg transition-shadow",
                project.status === "COMPLETED" && "bg-gradient-to-br from-green-50 to-emerald-50 border-green-200/50",
                project.status === "IN_PROGRESS" && "bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200/50",
                project.status === "ON_HOLD" && "bg-gradient-to-br from-yellow-50 to-amber-50 border-yellow-200/50"
              )}>
                <CardHeader className="pb-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-start gap-4 min-w-0 flex-1">
                      <Avatar className="h-12 w-12 ring-2 ring-primary/10 shadow-sm">
                        <AvatarImage src="" />
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white font-semibold">
                          {project.client.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <CardTitle className="text-lg sm:text-xl font-bold text-gray-900 truncate">
                          {project.title || "Untitled Project"}
                        </CardTitle>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="secondary" className="text-xs bg-primary/5 text-primary border-primary/20">
                            {project.client.name}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          project.status === "COMPLETED"
                            ? "default"
                            : project.status === "ON_HOLD"
                            ? "secondary"
                            : "outline"
                        }
                        className={cn(
                          "text-xs font-medium",
                          project.status === "COMPLETED" && "bg-green-100 text-green-800 border-green-200",
                          project.status === "IN_PROGRESS" && "bg-blue-100 text-blue-800 border-blue-200",
                          project.status === "ON_HOLD" && "bg-yellow-100 text-yellow-800 border-yellow-200"
                        )}
                      >
                        {project.status === "COMPLETED" ? "Completed" : 
                         project.status === "IN_PROGRESS" ? "In Progress" : 
                         "On Hold"}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-6">
                  {/* Project Info Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4 text-primary" />
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900">Date Range</p>
                        <p className="text-xs">
                          {new Date(project.startDate).toLocaleDateString()} - {new Date(project.endDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <DollarSign className="h-4 w-4 text-primary" />
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900">Total Value</p>
                        <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                          ${project.budget.toLocaleString()}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-4 w-4 text-primary" />
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900">Progress</p>
                        <p className="text-xs font-semibold text-gray-900">{project.progress}%</p>
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-gray-900">Project Progress</span>
                      <span className="text-xs text-muted-foreground">{project.progress}% Complete</span>
                    </div>
                    <div className="relative">
                      <Progress 
                        value={project.progress} 
                        className="h-3 bg-gray-100"
                      />
                      <div 
                        className={cn(
                          "absolute top-0 left-0 h-3 rounded-full transition-all duration-300",
                          getProgressColor(project.progress)
                        )}
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Description */}
                  {project.description && (
                    <div className="bg-muted/10 rounded-lg p-4">
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {project.description}
                      </p>
                    </div>
                  )}

                  {/* Expandable Sections */}
                  <div className="space-y-4">
                    {/* Requirements */}
                    {project.requirements && project.requirements.length > 0 && (
                      <div className="border border-border/50 rounded-lg overflow-hidden">
                        <button
                          onClick={() => toggleCardExpansion(`${project.id}-requirements`)}
                          className="w-full flex items-center justify-between p-4 bg-muted/5 hover:bg-muted/10 transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <List className="h-4 w-4 text-primary" />
                            <span className="font-medium text-sm text-gray-900">
                              {project.requirements.length} Requirements
                            </span>
                          </div>
                          {expandedCards.has(`${project.id}-requirements`) ? (
                            <ChevronUp className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          )}
                        </button>
                        <AnimatePresence>
                          {expandedCards.has(`${project.id}-requirements`) && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                            >
                              <ScrollArea className="max-h-32">
                                <div className="p-4 space-y-2">
                                  {project.requirements.map((req, index) => (
                                    <div key={index} className="flex items-start gap-2 text-sm">
                                      <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
                                      <span className="text-muted-foreground">{req}</span>
                                    </div>
                                  ))}
                                </div>
                              </ScrollArea>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}

                    {/* Deliverables */}
                    {project.deliverables && project.deliverables.length > 0 && (
                      <div className="border border-border/50 rounded-lg overflow-hidden">
                        <button
                          onClick={() => toggleCardExpansion(`${project.id}-deliverables`)}
                          className="w-full flex items-center justify-between p-4 bg-muted/5 hover:bg-muted/10 transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <List className="h-4 w-4 text-primary" />
                            <span className="font-medium text-sm text-gray-900">
                              {project.deliverables.length} Deliverables
                            </span>
                          </div>
                          {expandedCards.has(`${project.id}-deliverables`) ? (
                            <ChevronUp className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          )}
                        </button>
                        <AnimatePresence>
                          {expandedCards.has(`${project.id}-deliverables`) && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                            >
                              <ScrollArea className="max-h-32">
                                <div className="p-4 space-y-2">
                                  {project.deliverables.map((del, index) => (
                                    <div key={index} className="flex items-start gap-2 text-sm">
                                      <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
                                      <span className="text-muted-foreground">{del}</span>
                                    </div>
                                  ))}
                                </div>
                              </ScrollArea>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}

                    {/* Progress Updates */}
                    {project.progressUpdates && project.progressUpdates.length > 0 && (
                      <div className="border border-border/50 rounded-lg overflow-hidden">
                        <button
                          onClick={() => toggleCardExpansion(`${project.id}-updates`)}
                          className="w-full flex items-center justify-between p-4 bg-muted/5 hover:bg-muted/10 transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-primary" />
                            <span className="font-medium text-sm text-gray-900">
                              {project.progressUpdates.length} Progress Updates
                            </span>
                          </div>
                          {expandedCards.has(`${project.id}-updates`) ? (
                            <ChevronUp className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          )}
                        </button>
                        <AnimatePresence>
                          {expandedCards.has(`${project.id}-updates`) && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="max-h-96 overflow-hidden"
                            >
                              <ScrollArea className="h-full max-h-96">
                                <div className="p-4 space-y-3">
                                  {project.progressUpdates.map((update) => (
                                    <div key={update.id} className="flex gap-3 pb-3 border-b border-gray-100 last:border-b-0">
                                      <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                          <span className="text-xs font-medium text-gray-900">
                                            {update.progress}% Complete
                                          </span>
                                          <span className="text-xs text-muted-foreground">
                                            {formatRelativeTime(update.date)}
                                          </span>
                                        </div>
                                        <p 
                                          className="text-xs text-muted-foreground leading-relaxed"
                                          dangerouslySetInnerHTML={{ 
                                            __html: parseMarkdown(update.notes) 
                                          }}
                                        />
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </ScrollArea>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row gap-2 pt-4 border-t border-border/50">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleViewDetails(project)}
                      className="flex items-center gap-2 text-xs sm:text-sm"
                    >
                      <Eye className="h-3 w-3 sm:h-4 sm:w-4" />
                      View Details
                    </Button>
                    <Button 
                      size="sm"
                      onClick={() => handleUpdateProgress(project)}
                      className="flex items-center gap-2 text-xs sm:text-sm"
                    >
                      <Edit className="h-3 w-3 sm:h-4 sm:w-4" />
                      Update Progress
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))
        ) : (
          <Card className="shadow-md rounded-2xl">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <div className="w-16 h-16 bg-muted/20 rounded-full flex items-center justify-center mb-4">
                <List className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-lg font-medium text-gray-900 mb-2">No ongoing projects</p>
              <p className="text-sm text-muted-foreground text-center max-w-md">
                New projects will appear here when clients initiate them. You'll be able to track progress, manage deliverables, and update status from this dashboard.
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Project Details Modal */}
      <Dialog open={detailsModalOpen} onOpenChange={setDetailsModalOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-gray-200 shadow-xl">
          <DialogHeader className="bg-white">
            <DialogTitle className="text-lg sm:text-xl text-gray-900">Project Details</DialogTitle>
            <DialogDescription className="text-sm text-gray-600">
              Detailed information about the project
            </DialogDescription>
          </DialogHeader>
          {selectedProject && (
            <div className="space-y-6 bg-white">
              <div className="flex items-start gap-4">
                <Avatar className="h-12 w-12 ring-2 ring-primary/10 shadow-sm">
                  <AvatarImage src="" />
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white font-semibold">
                    {selectedProject.client.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-bold text-gray-900">{selectedProject.title}</h3>
                  <p className="text-sm text-gray-600">{selectedProject.client.name}</p>
                </div>
                <Badge
                  variant={
                    selectedProject.status === "COMPLETED"
                      ? "default"
                      : selectedProject.status === "ON_HOLD"
                      ? "secondary"
                      : "outline"
                  }
                  className={cn(
                    "text-xs font-medium",
                    selectedProject.status === "COMPLETED" && "bg-green-100 text-green-800 border-green-200",
                    selectedProject.status === "IN_PROGRESS" && "bg-blue-100 text-blue-800 border-blue-200",
                    selectedProject.status === "ON_HOLD" && "bg-yellow-100 text-yellow-800 border-yellow-200"
                  )}
                >
                  {selectedProject.status === "COMPLETED" ? "Completed" : 
                   selectedProject.status === "IN_PROGRESS" ? "In Progress" : 
                   "On Hold"}
                </Badge>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <Label className="text-sm font-medium text-gray-900 mb-2 block">Description</Label>
                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {selectedProject.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-900">Client Information</Label>
                  <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <p className="text-sm font-medium text-gray-900">{selectedProject.client.name}</p>
                    <p className="text-xs text-gray-600">{selectedProject.client.email}</p>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-900">Budget</Label>
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <p className="text-lg font-bold text-green-700">${selectedProject.budget.toLocaleString()}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-900">Start Date</Label>
                  <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <p className="text-sm text-gray-900">
                      {new Date(selectedProject.startDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-900">End Date</Label>
                  <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <p className="text-sm text-gray-900">
                      {new Date(selectedProject.endDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-900">Current Progress</Label>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-900">Project Progress</span>
                    <span className="text-sm text-gray-600">{selectedProject.progress}% Complete</span>
                  </div>
                  <div className="relative">
                    <Progress 
                      value={selectedProject.progress} 
                      className="h-3 bg-gray-200"
                    />
                    <div 
                      className={cn(
                        "absolute top-0 left-0 h-3 rounded-full transition-all duration-300",
                        getProgressColor(selectedProject.progress)
                      )}
                      style={{ width: `${selectedProject.progress}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="bg-white border-t border-gray-200 pt-4 flex flex-col sm:flex-row gap-2">
            <Button 
              variant="outline" 
              onClick={() => setDetailsModalOpen(false)}
              className="w-full sm:w-auto text-xs sm:text-sm border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Update Progress Modal */}
      <Dialog open={progressModalOpen} onOpenChange={setProgressModalOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-md bg-white border border-gray-200 shadow-xl">
          <DialogHeader className="bg-white">
            <DialogTitle className="text-lg sm:text-xl text-gray-900">Update Project Progress</DialogTitle>
            <DialogDescription className="text-sm text-gray-600">
              Update the progress and status of this project
            </DialogDescription>
          </DialogHeader>
          {selectedProject && (
            <div className="space-y-4 bg-white">
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                <Avatar className="h-8 w-8">
                  <AvatarImage src="" />
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">
                    {selectedProject.client.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-900 truncate">{selectedProject.title}</p>
                  <p className="text-xs text-gray-600">{selectedProject.client.name}</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="progress" className="text-sm font-medium text-gray-900">Progress (%)</Label>
                <Input
                  id="progress"
                  type="number"
                  min="0"
                  max="100"
                  value={progressForm.progress}
                  onChange={(e) => setProgressForm(prev => ({ 
                    ...prev, 
                    progress: parseInt(e.target.value) || 0 
                  }))}
                  className="text-sm bg-white border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="status" className="text-sm font-medium text-gray-900">Status</Label>
                <Select
                  value={progressForm.status}
                  onValueChange={(value: "IN_PROGRESS" | "COMPLETED" | "ON_HOLD") => 
                    setProgressForm(prev => ({ ...prev, status: value }))
                  }
                >
                  <SelectTrigger className="text-sm bg-white border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white border-gray-200">
                    <SelectItem value="IN_PROGRESS" className="text-gray-900 hover:bg-gray-50">In Progress</SelectItem>
                    <SelectItem value="COMPLETED" className="text-gray-900 hover:bg-gray-50">Completed</SelectItem>
                    <SelectItem value="ON_HOLD" className="text-gray-900 hover:bg-gray-50">On Hold</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes" className="text-sm font-medium text-gray-900">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Add any notes about the progress update..."
                  value={progressForm.notes}
                  onChange={(e) => setProgressForm(prev => ({ 
                    ...prev, 
                    notes: e.target.value 
                  }))}
                  className="text-sm resize-none bg-white border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500"
                  rows={3}
                />
              </div>
            </div>
          )}
          <DialogFooter className="bg-white border-t border-gray-200 pt-4 flex flex-col sm:flex-row gap-2">
            <Button 
              variant="outline" 
              onClick={() => setProgressModalOpen(false)}
              className="w-full sm:w-auto text-xs sm:text-sm border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleProgressSubmit}
              className="w-full sm:w-auto text-xs sm:text-sm bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500"
            >
              Update Project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 