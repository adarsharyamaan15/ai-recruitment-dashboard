"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { motion, AnimatePresence } from "framer-motion";
import { 
  MessageSquare, 
  MoreHorizontal, 
  Download, 
  Upload, 
  AlertCircle, 
  Plus, 
  X, 
  FileText,
  Users,
  Calendar,
  DollarSign,
  CheckCircle,
  Clock,
  Star,
  Settings,
  Sparkles,
  Target,
  Briefcase,
  Clipboard
} from "lucide-react";
import { toast } from "sonner";

interface Project {
  id: string;
  clientName: string;
  projectTitle: string;
  budget: number;
  status: "IN_PROGRESS" | "COMPLETED" | "ON_HOLD";
  progress: number;
  clientAvatar?: string;
  startDate: string;
  endDate: string;
  nextMilestone: {
    name: string;
    dueDate: string;
    daysLeft: number;
  };
  files: Array<{
    id: string;
    name: string;
    size: string;
    uploadedAt: string;
    type: string;
  }>;
  chatThread: {
    id: string;
    lastMessage: string;
    lastMessageTime: string;
    unreadCount: number;
    pinnedMessages: string[];
    resolved: boolean;
  };
}

export default function ProjectsPage() {
  const { data: session } = useSession();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);

  // Fetch real projects data
  useEffect(() => {
    const fetchProjects = async () => {
      if (session?.user?.id) {
        setIsLoading(true);
        try {
          const response = await fetch('/api/provider/projects');
          if (response.ok) {
            const data = await response.json();
            const list = Array.isArray(data?.projects) ? data.projects : [];
            const dedup = Array.from(new Map(list.map((p: any) => [p.id, p])).values()) as Project[];
            // Keep both active and completed in this view, but sort so active appear first
            const sorted = dedup.sort((a, b) => {
              if (a.status === 'IN_PROGRESS' && b.status !== 'IN_PROGRESS') return -1;
              if (a.status !== 'IN_PROGRESS' && b.status === 'IN_PROGRESS') return 1;
              if (a.status === 'COMPLETED' && b.status !== 'COMPLETED') return -1;
              if (a.status !== 'COMPLETED' && b.status === 'COMPLETED') return 1;
              return 0;
            });
            setProjects(sorted);
          } else {
            console.error('Failed to fetch projects');
            toast.error('Failed to load projects');
          }
        } catch (error) {
          console.error('Error fetching projects:', error);
          toast.error('Error loading projects');
        } finally {
          setIsLoading(false);
        }
      }
    };

    fetchProjects();
  }, [session]);

  // Helper functions
  const getStatusColor = (status: Project['status']) => {
    switch (status) {
      case 'IN_PROGRESS':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'COMPLETED':
        // Highlight completed projects in green as requested
        return 'bg-green-100 text-green-700 border-green-200';
      case 'ON_HOLD':
        return 'bg-red-100 text-red-700 border-red-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getStatusDisplayName = (status: Project['status']) => {
    switch (status) {
      case 'IN_PROGRESS': return 'In Progress';
      case 'COMPLETED': return 'Completed';
      case 'ON_HOLD': return 'On Hold';
      default: return status;
    }
  };

  const handleProjectAction = (projectId: string, action: string) => {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;

    switch (action) {
      case 'view-details':
        setSelectedProject(project);
        setIsDetailsModalOpen(true);
        break;
      case 'go-timesheet':
        toast.success('Opening timesheet...');
        window.location.href = '/provider-dashboard/timesheet';
        break;
      case 'manage-project':
        setSelectedProject(project);
        setIsManageModalOpen(true);
        break;
      case 'view-files':
        toast.success('Opening project files...');
        // Open files modal
        break;
    }
  };

  const handleFileUpload = (projectId: string, files: FileList) => {
    // Mock file upload - in real implementation, this would upload to server
    const newFiles = Array.from(files).map((file, index) => ({
      id: `new-${Date.now()}-${index}`,
      name: file.name,
      size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
      uploadedAt: 'Just now',
      type: file.type.split('/')[1] || 'file'
    }));

    setProjects(prev => prev.map(project => 
      project.id === projectId 
        ? { ...project, files: [...project.files, ...newFiles] }
        : project
    ));

    toast.success(`${files.length} file(s) uploaded successfully`);
  };

  return (
    <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 2xl:px-16 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Your Matched Projects</h1>
        <p className="text-muted-foreground mt-2">
          Track progress, manage deliverables, and view your matched project details
        </p>
      </div>

      {/* Project Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse">
              <Card className="h-full bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 bg-zinc-800 rounded-full"></div>
                      <div>
                        <div className="h-4 bg-zinc-800 rounded w-32 mb-2"></div>
                        <div className="h-3 bg-zinc-800 rounded w-24"></div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="h-6 bg-zinc-800 rounded w-20 mb-2"></div>
                      <div className="h-5 bg-zinc-800 rounded w-16"></div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="h-2 bg-zinc-800 rounded"></div>
                    <div className="h-2 bg-zinc-800 rounded w-3/4"></div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="space-y-6">
          {/* Welcome Card */}
          <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
            <CardContent className="p-6">
              <div className="flex items-start space-x-4">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-semibold text-gray-900 mb-2">
                    Welcome to Your Matched Projects
                  </h2>
                  <p className="text-gray-600">
                    This is where you'll track progress, manage deliverables, and view all your matched project details. 
                    Your projects will appear here once you get matched with clients and start working on assignments.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* How It Works Section */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-blue-600" />
                How Project Matching Works
              </h3>
              <div className="grid md:grid-cols-2 gap-6">
                {/* Step 1 */}
                <div className="flex space-x-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-sm font-semibold text-blue-600">1</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-1">
                      Complete Your Profile
                    </h4>
                    <p className="text-sm text-gray-600">
                      Fill out your skills, experience, and portfolio to showcase your expertise to potential clients.
                    </p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex space-x-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <span className="text-sm font-semibold text-green-600">2</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-1">
                      Get AI Matched
                    </h4>
                    <p className="text-sm text-gray-600">
                      Our AI system matches you with clients based on your skills, availability, and project requirements.
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex space-x-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                    <span className="text-sm font-semibold text-purple-600">3</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-1">
                      Start Projects
                    </h4>
                    <p className="text-sm text-gray-600">
                      Once matched, you can accept projects and begin working with clients on their assignments.
                    </p>
                  </div>
                </div>

                {/* Step 4 */}
                <div className="flex space-x-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                    <span className="text-sm font-semibold text-orange-600">4</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-1">
                      Track & Deliver
                    </h4>
                    <p className="text-sm text-gray-600">
                      Monitor progress, manage deliverables, and complete projects successfully for your clients.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Project Management Features */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Target className="h-5 w-5 text-green-600" />
                Project Management Features
              </h3>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <Clock className="h-5 w-5 text-blue-500" />
                  <div>
                    <h4 className="font-medium text-sm">Progress Tracking</h4>
                    <p className="text-xs text-gray-500">Monitor project milestones</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <FileText className="h-5 w-5 text-green-500" />
                  <div>
                    <h4 className="font-medium text-sm">File Management</h4>
                    <p className="text-xs text-gray-500">Share and organize files</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <MessageSquare className="h-5 w-5 text-purple-500" />
                  <div>
                    <h4 className="font-medium text-sm">Client Communication</h4>
                    <p className="text-xs text-gray-500">Chat and collaborate</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <Calendar className="h-5 w-5 text-orange-500" />
                  <div>
                    <h4 className="font-medium text-sm">Milestone Tracking</h4>
                    <p className="text-xs text-gray-500">Set and track deadlines</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <DollarSign className="h-5 w-5 text-red-500" />
                  <div>
                    <h4 className="font-medium text-sm">Budget Management</h4>
                    <p className="text-xs text-gray-500">Track project finances</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <Clipboard className="h-5 w-5 text-indigo-500" />
                  <div>
                    <h4 className="font-medium text-sm">Task Management</h4>
                    <p className="text-xs text-gray-500">Organize project tasks</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Next Steps */}
          <Card className="border-orange-200 bg-orange-50">
            <CardContent className="p-6">
              <div className="flex items-start space-x-4">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <Sparkles className="h-6 w-6 text-orange-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 mb-2">
                    Ready to Get Started with Projects?
                  </h3>
                  <p className="text-gray-600 mb-4">
                    Complete your profile, browse available opportunities, and start getting matched with clients. 
                    Your first project will appear here once you begin working on assignments.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Button 
                      variant="default" 
                      className="bg-blue-600 hover:bg-blue-700"
                      onClick={() => window.location.href = '/provider-dashboard/settings'}
                    >
                      Complete Profile
                    </Button>

                    <Button 
                      variant="outline"
                      onClick={() => window.location.href = '/provider-dashboard'}
                    >
                      View Dashboard
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {projects.map((project) => (
          <motion.div
            key={project.id}
            id={`project-${project.id}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="group"
          >
            <Card className="h-full hover:shadow-lg transition-all duration-300 border-0 bg-white/80 backdrop-blur-sm">
              <CardContent className="p-6">
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12 bg-gradient-to-br from-purple-500 to-blue-600">
                      <AvatarFallback className="text-white font-semibold">
                        {project.clientName.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-semibold text-lg text-gray-900">{project.clientName}</h3>
                      <p className="text-sm text-gray-600">{project.projectTitle}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-bold text-gray-900">${project.budget.toLocaleString()}</div>
                    <Badge className={`mt-1 ${getStatusColor(project.status)}`}>
                      {getStatusDisplayName(project.status)}
                    </Badge>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-600">Progress</span>
                    <span className="font-semibold text-gray-900">{project.progress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </div>

                {/* Next Milestone */}
                <div className="mb-4 p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-gray-900 text-sm">Next Milestone</h4>
                      <p className="text-sm text-gray-600">{project.nextMilestone.name}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-gray-500">Due in</div>
                      <div className={`font-bold text-sm ${project.nextMilestone.daysLeft <= 3 ? 'text-red-600' : 'text-gray-900'}`}>
                        {project.nextMilestone.daysLeft} days
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => handleProjectAction(project.id, 'view-details')}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    View Details
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => handleProjectAction(project.id, 'manage-project')}
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Manage Project
                  </Button>

                  <Sheet>
                    <SheetTrigger asChild>
                      <Button variant="outline" size="sm" className="flex-1">
                        <Upload className="h-4 w-4 mr-2" />
                        Files
                      </Button>
                    </SheetTrigger>
                    <SheetContent className="w-96 bg-white/95 backdrop-blur-sm">
                      <SheetHeader>
                        <SheetTitle>Project Files - {project.projectTitle}</SheetTitle>
                      </SheetHeader>
                      <div className="mt-6 space-y-4">
                        {/* File Upload */}
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                          <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                          <p className="text-sm text-gray-600 mb-2">Drop files here or click to upload</p>
                          <input
                            type="file"
                            multiple
                            className="hidden"
                            id={`file-upload-${project.id}`}
                            onChange={(e) => {
                              if (e.target.files) {
                                handleFileUpload(project.id, e.target.files);
                              }
                            }}
                          />
                          <label 
                            htmlFor={`file-upload-${project.id}`}
                            className="cursor-pointer text-blue-600 hover:text-blue-700 text-sm font-medium"
                          >
                            Choose Files
                          </label>
                        </div>

                        {/* File List */}
                        <div className="space-y-2">
                          <h4 className="font-medium text-gray-900">Uploaded Files</h4>
                          {project.files.length > 0 ? (
                            project.files.map((file) => (
                              <div key={file.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                                <div className="flex items-center gap-2">
                                  <FileText className="h-4 w-4 text-gray-500" />
                                  <div>
                                    <p className="text-sm font-medium text-gray-900">{file.name}</p>
                                    <p className="text-xs text-gray-500">{file.size} • {file.uploadedAt}</p>
                                  </div>
                                </div>
                                <Button variant="ghost" size="sm">
                                  <Download className="h-4 w-4" />
                                </Button>
                              </div>
                            ))
                          ) : (
                            <p className="text-sm text-gray-500 text-center py-4">No files uploaded yet</p>
                          )}
                        </div>
                      </div>
                    </SheetContent>
                  </Sheet>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
        </div>
      )}

      {/* Project Details Modal */}
      <Dialog open={isDetailsModalOpen} onOpenChange={setIsDetailsModalOpen}>
        <DialogContent className="max-w-2xl bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              Project Details
            </DialogTitle>
          </DialogHeader>
          {selectedProject && (
            <div className="space-y-6">
              {/* Project Header */}
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">{selectedProject.projectTitle}</h3>
                  <p className="text-gray-600">Client: {selectedProject.clientName}</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-900">${selectedProject.budget.toLocaleString()}</div>
                  <Badge className={`mt-1 ${getStatusColor(selectedProject.status)}`}>
                    {getStatusDisplayName(selectedProject.status)}
                  </Badge>
                </div>
              </div>

              {/* Project Info Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Calendar className="h-4 w-4" />
                    <span>Start Date: {selectedProject.startDate}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Target className="h-4 w-4" />
                    <span>End Date: {selectedProject.endDate}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Clock className="h-4 w-4" />
                    <span>Progress: {selectedProject.progress}%</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <DollarSign className="h-4 w-4" />
                    <span>Budget: ${selectedProject.budget.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">Project Progress</span>
                  <span className="font-semibold text-gray-900">{selectedProject.progress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div 
                    className="bg-gradient-to-r from-blue-500 to-purple-600 h-3 rounded-full transition-all duration-300"
                    style={{ width: `${selectedProject.progress}%` }}
                  />
                </div>
              </div>

              {/* Next Milestone */}
              <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-100">
                <h4 className="font-medium text-gray-900 mb-2">Next Milestone</h4>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">{selectedProject.nextMilestone.name}</p>
                    <p className="text-xs text-gray-500">Due: {selectedProject.nextMilestone.dueDate}</p>
                  </div>
                  <div className="text-right">
                    <div className={`font-bold text-lg ${selectedProject.nextMilestone.daysLeft <= 3 ? 'text-red-600' : 'text-gray-900'}`}>
                      {selectedProject.nextMilestone.daysLeft} days
                    </div>
                    <div className="text-xs text-gray-500">remaining</div>
                  </div>
                </div>
              </div>

              {/* Chat Thread Info */}
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-gray-500" />
                  <span className="text-sm text-gray-600">Last message: {selectedProject.chatThread.lastMessage}</span>
                </div>
                {selectedProject.chatThread.unreadCount > 0 && (
                  <Badge variant="destructive" className="text-xs">
                    {selectedProject.chatThread.unreadCount} new
                  </Badge>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Project Management Modal */}
      <Dialog open={isManageModalOpen} onOpenChange={setIsManageModalOpen}>
        <DialogContent className="max-w-2xl bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-green-600" />
              Project Management
            </DialogTitle>
          </DialogHeader>
          {selectedProject && (
            <div className="space-y-6">
              <div className="text-center">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{selectedProject.projectTitle}</h3>
                <p className="text-gray-600">Manage your project tasks, milestones, and communication</p>
              </div>

              {/* Management Actions */}
              <div className="grid grid-cols-2 gap-4">
                <Button 
                  variant="outline" 
                  className="h-20 flex flex-col items-center justify-center gap-2"
                  onClick={() => {
                    setIsManageModalOpen(false);
                    window.location.href = '/provider-dashboard/timesheet';
                  }}
                >
                  <Calendar className="h-6 w-6 text-blue-600" />
                  <span className="text-sm">Timesheet</span>
                </Button>
                
                <Button 
                  variant="outline" 
                  className="h-20 flex flex-col items-center justify-center gap-2"
                  onClick={() => {
                    setIsManageModalOpen(false);
                    // Open chat or communication
                    toast.success('Opening project communication...');
                  }}
                >
                  <MessageSquare className="h-6 w-6 text-green-600" />
                  <span className="text-sm">Communication</span>
                </Button>

                <Button 
                  variant="outline" 
                  className="h-20 flex flex-col items-center justify-center gap-2"
                  onClick={() => {
                    setIsManageModalOpen(false);
                    // Open milestone management
                    toast.success('Opening milestone management...');
                  }}
                >
                  <Target className="h-6 w-6 text-purple-600" />
                  <span className="text-sm">Milestones</span>
                </Button>

                <Button 
                  variant="outline" 
                  className="h-20 flex flex-col items-center justify-center gap-2"
                  onClick={() => {
                    setIsManageModalOpen(false);
                    // Open file management
                    toast.success('Opening file management...');
                  }}
                >
                  <FileText className="h-6 w-6 text-orange-600" />
                  <span className="text-sm">Files</span>
                </Button>
              </div>

              {/* Quick Status Update */}
              <div className="p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">Quick Status Update</h4>
                <div className="space-y-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-start"
                    onClick={() => {
                      toast.success('Status updated to In Progress');
                      setIsManageModalOpen(false);
                    }}
                  >
                    <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                    Mark as In Progress
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-start"
                    onClick={() => {
                      toast.success('Status updated to Completed');
                      setIsManageModalOpen(false);
                    }}
                  >
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    Mark as Completed
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-start"
                    onClick={() => {
                      toast.success('Status updated to On Hold');
                      setIsManageModalOpen(false);
                    }}
                  >
                    <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>
                    Mark as On Hold
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

    </div>
  );
} 