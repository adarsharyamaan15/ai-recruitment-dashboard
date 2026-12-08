"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { getPusherClient } from "@/lib/pusher-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/ui/date-picker";
import { 
  Plus, 
  Edit, 
  Trash2, 
  Calendar, 
  FileText, 
  Loader2,
  Briefcase,
  Clock,
  User,
  Sparkles
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface ClientProject {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  // Only intake form fields
  domain: string;
  companyStage: string;
  serviceType: string;
  primaryGoals: string;
  targetAudience: string;
  techStack?: string | null;
  constraints?: string | null;
  links?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  budget?: string | null;
  deliverables?: string[] | string | null;
}

/** Dark inputs inside project create/edit dialogs (zinc shell). */
const projectDialogInputClass =
  "border-white/15 bg-white/[0.06] text-white placeholder:text-zinc-500 shadow-none focus-visible:border-white/25 focus-visible:ring-1 focus-visible:ring-white/20";
const projectDialogSelectClass =
  "h-10 w-full rounded-md border border-white/15 bg-zinc-950 px-3 text-sm text-white shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/20";
const projectDialogTextareaClass =
  "min-h-[104px] border-white/15 bg-zinc-950/90 text-white placeholder:text-zinc-500 shadow-none focus-visible:border-white/25 focus-visible:ring-2 focus-visible:ring-white/20";

function budgetStoredToFormDisplay(budget: string | null | undefined): string {
  if (budget == null || !String(budget).trim()) return "";
  const raw = String(budget).replace(/[^0-9]/g, "");
  if (!raw) return "";
  const numValue = parseInt(raw, 10);
  if (!Number.isFinite(numValue)) return "";
  return `₹ ${new Intl.NumberFormat("en-IN").format(numValue)}`;
}

export default function ProjectsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [projects, setProjects] = useState<ClientProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ClientProject | null>(null);
  const [editingProject, setEditingProject] = useState<ClientProject | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    // Only intake form fields
    domain: "",
    companyStage: "",
    serviceType: "",
    primaryGoals: "",
    targetAudience: "",
    techStack: "",
    constraints: "",
    links: "",
    budget: "",
    startDate: undefined as Date | undefined,
    endDate: undefined as Date | undefined,
  });
  const [deliverables, setDeliverables] = useState<Array<{ description: string; date: string }>>([
    { description: "", date: "" }
  ]);
  const [isGeneratingDeliverables, setIsGeneratingDeliverables] = useState(false);
  const [dateErrors, setDateErrors] = useState<Record<string, string>>({});

  const formatDeliverables = (input: any): string => {
    if (!input) return "";
    if (Array.isArray(input)) {
      return input
        .map((item) => {
          if (typeof item === 'string') return item;
          if (item && typeof item === 'object') return (item.title || item.description || '').toString();
          return '';
        })
        .filter(Boolean)
        .join(', ');
    }
    if (typeof input === 'string') return input;
    if (typeof input === 'object') return (input.title || input.description || '').toString();
    return '';
  };

  const DOMAIN_OPTIONS = ["tech", "strategy", "finance", "marketing", "entrepreneurship", "creative"] as const;
  const DOMAIN_LABELS: Record<string, string> = {
    tech: "Technology",
    strategy: "Strategy & Growth",
    finance: "Finances",
    marketing: "Marketing",
    entrepreneurship: "Entrepreneurship",
    creative: "Creative",
  };
  const COMPANY_STAGE_OPTIONS = ["idea", "early", "growth", "enterprise"] as const;
  const COMPANY_STAGE_LABELS: Record<string, string> = {
    idea: "Idea Stage",
    early: "Early Stage",
    growth: "Growth Stage",
    enterprise: "Enterprise",
  };
  const SERVICE_TYPE_OPTIONS = ["advisory", "sprint", "dedicated"] as const;
  const SERVICE_TYPE_LABELS: Record<string, string> = {
    advisory: "Expert Advisory (Hourly)",
    sprint: "Specialist Sprint (Deliverable)",
    dedicated: "Dedicated Lead (Ongoing)",
  };
  const EXPERTISE_OPTIONS = ["associate", "mid-management", "senior", "leadership"] as const;
  const DURATION_OPTIONS = ["<1w", "<1m", "1-3m", ">3m", "tbd"] as const;
  const ENGAGEMENT_OPTIONS = ["hourly", "weekly", "project-based", "contractor"] as const;
  const BUDGET_OPTIONS = ["<=25k", "25k-50k", "50k-1L", "1L+", "flexible"] as const;

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  useEffect(() => {
    if (status === "authenticated") {
      fetchProjects();
    }
  }, [status]);

  // Set up Pusher listener for real-time project updates
  useEffect(() => {
    if (status !== "authenticated" || !session?.user?.id) return;

    try {
      const pusher = getPusherClient();
      if (!pusher) return;

      const channelName = `private-user-${session.user.id}`;
      const channel = pusher.subscribe(channelName);

      const handleProjectCreated = (data: { project: ClientProject; timestamp: string }) => {
        setProjects(prev => {
          // Check if project already exists
          if (prev.some(p => p.id === data.project.id)) {
            return prev;
          }
          // Add new project to the beginning of the list
          return [data.project, ...prev];
        });
        toast.success("New project created!");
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
    } catch (error) {
      console.error('Error setting up Pusher listener:', error);
    }
  }, [status, session?.user?.id]);

  const fetchProjects = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/projects');
      if (response.ok) {
        const data = await response.json();
        setProjects(data);
      } else {
        toast.error("Failed to load projects");
      }
    } catch (error) {
      console.error("Error fetching projects:", error);
      toast.error("Failed to load projects");
    } finally {
      setIsLoading(false);
    }
  };

  // Helper function to validate dates
  const validateDates = () => {
    const errors: Record<string, string> = {};
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (isEditModalOpen) {
      if (formData.startDate && formData.endDate) {
        const startDate = new Date(formData.startDate);
        startDate.setHours(0, 0, 0, 0);
        const endDate = new Date(formData.endDate);
        endDate.setHours(0, 0, 0, 0);
        if (endDate < startDate) {
          errors.endDate = "End date cannot be before start date";
        }
      }
      setDateErrors(errors);
      return Object.keys(errors).length === 0;
    }

    // Validate start date - can be today or later (create flow)
    if (formData.startDate) {
      const startDate = new Date(formData.startDate);
      startDate.setHours(0, 0, 0, 0);
      if (startDate < today) {
        errors.startDate = "Start date cannot be before today";
      }
    }

    // Validate end date
    if (formData.endDate) {
      const endDate = new Date(formData.endDate);
      endDate.setHours(0, 0, 0, 0);
      if (endDate < today) {
        errors.endDate = "End date cannot be before today";
      }
      if (formData.startDate) {
        const startDate = new Date(formData.startDate);
        startDate.setHours(0, 0, 0, 0);
        if (endDate < startDate) {
          errors.endDate = "End date cannot be before start date";
        }
      }
    }

    // Validate deliverables
    deliverables.forEach((d, idx) => {
      // Check if deliverable has description but no date (required)
      if (d.description.trim() && !d.date) {
        errors[`deliverable-${idx}`] = "Due date is required for this deliverable";
      }
    });

    if (formData.startDate && formData.endDate) {
      const startDate = new Date(formData.startDate);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(formData.endDate);
      endDate.setHours(0, 0, 0, 0);

      deliverables.forEach((d, idx) => {
        if (d.date) {
          const deliverableDate = new Date(d.date);
          deliverableDate.setHours(0, 0, 0, 0);
          
          if (deliverableDate < today) {
            errors[`deliverable-${idx}`] = "Deliverable date cannot be before today";
          } else {
            // For first deliverable, check if it's at least 1 day after start date
            if (idx === 0) {
              const minDeliverableDate = new Date(startDate);
              minDeliverableDate.setDate(minDeliverableDate.getDate() + 1); // Add 1 day
              minDeliverableDate.setHours(0, 0, 0, 0);
              
              if (deliverableDate < minDeliverableDate) {
                errors[`deliverable-${idx}`] = "First deliverable date must be at least 1 day after project start date";
              } else if (deliverableDate > endDate) {
                errors[`deliverable-${idx}`] = "Deliverable date cannot be after project end date";
              }
            } else {
              // For subsequent deliverables, just check they're after start date
              if (deliverableDate <= startDate) {
                errors[`deliverable-${idx}`] = "Deliverable date cannot be before or equal to project start date";
              } else if (deliverableDate > endDate) {
                errors[`deliverable-${idx}`] = "Deliverable date cannot be after project end date";
              } else {
                // Check chronological order
                const prevDeliverable = deliverables[idx - 1];
                if (prevDeliverable.date) {
                  const prevDate = new Date(prevDeliverable.date);
                  prevDate.setHours(0, 0, 0, 0);
                  if (deliverableDate < prevDate) {
                    errors[`deliverable-${idx}`] = "Deliverable date cannot be before previous deliverable";
                  }
                }
              }
            }
          }
        }
      });
    }

    setDateErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateProject = async () => {
    if (!formData.title.trim() || !formData.primaryGoals.trim()) {
      toast.error("Please add a title and project description");
      return;
    }

    // Validate minimum budget of 1000 rupees
    if (formData.budget) {
      const raw = formData.budget.replace(/[^0-9]/g, '');
      const numValue = raw ? parseInt(raw, 10) : 0;
      if (numValue > 0 && numValue < 1000) {
        toast.error("Minimum budget is ₹ 1,000");
        return;
      }
    }

    // Check that all deliverables with descriptions have dates
    const validDeliverables = deliverables.filter(d => d.description.trim());
    const deliverablesWithoutDates = validDeliverables.filter(d => !d.date || !d.date.trim());
    if (deliverablesWithoutDates.length > 0) {
      toast.error("Please add due dates for all deliverables");
      // Trigger validation to show errors
      validateDates();
      return;
    }

    // Validate dates before submission
    if (!validateDates()) {
      toast.error("Please fix date validation errors before creating the project");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: formData.title,
          // Use project description as the short description as well
          description: formData.primaryGoals,
          projectDetails: {
            // Only intake form fields
            domain: formData.domain,
            companyStage: formData.companyStage,
            serviceType: formData.serviceType,
            primaryGoals: formData.primaryGoals,
            projectDescription: formData.primaryGoals,
            targetAudience: formData.targetAudience,
            techStack: formData.techStack || null,
            constraints: null,
            links: formData.links || null,
            budget: formData.budget || null,
            startDate: formData.startDate ? formData.startDate.toISOString() : null,
            endDate: formData.endDate ? formData.endDate.toISOString() : null,
            // Deliverables (optional)
            deliverables: deliverables
              .map(d => ({ description: d.description.trim(), date: d.date }))
              .filter(d => d.description.length > 0),
          }
        }),
      });

      if (response.ok) {
        const newProject = await response.json();
        setProjects(prev => [newProject, ...prev]);
        setIsCreateModalOpen(false);
        setFormData({
          title: "",
          description: "",
          // Only intake form fields
          domain: "",
          companyStage: "",
          serviceType: "",
          primaryGoals: "",
          targetAudience: "",
          techStack: "",
          constraints: "",
          links: "",
          budget: "",
          startDate: undefined,
          endDate: undefined,
        });
        setDeliverables([{ description: "", date: "" }]);
        toast.success("Project created successfully");
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to create project");
      }
    } catch (error) {
      console.error("Error creating project:", error);
      toast.error("Failed to create project");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!confirm("Are you sure you want to delete this project?")) {
      return;
    }

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setProjects(prev => prev.filter(p => p.id !== projectId));
        toast.success("Project deleted successfully");
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to delete project");
      }
    } catch (error) {
      console.error("Error deleting project:", error);
      toast.error("Failed to delete project");
    }
  };

  const handleViewProject = (project: ClientProject) => {
    setSelectedProject(project);
    setIsViewModalOpen(true);
  };

  const handleEditProject = (project: ClientProject) => {
    setEditingProject(project);
    setDateErrors({});
    setFormData({
      title: project.title,
      description: project.description,
      budget: budgetStoredToFormDisplay(project.budget),
      domain: project.domain || "",
      companyStage: project.companyStage || "",
      serviceType: project.serviceType || "",
      primaryGoals: project.primaryGoals || project.description || "",
      targetAudience: project.targetAudience || "",
      techStack: project.techStack || "",
      constraints: project.constraints || "",
      links: project.links || "",
      startDate: project.startDate ? new Date(project.startDate) : undefined,
      endDate: project.endDate ? new Date(project.endDate) : undefined,
    });
    setIsEditModalOpen(true);
  };

  const handleUpdateProject = async () => {
    if (!editingProject || !formData.title.trim() || !formData.primaryGoals.trim()) {
      toast.error("Please add a title and project description");
      return;
    }

    if (formData.budget) {
      const raw = formData.budget.replace(/[^0-9]/g, "");
      const numValue = raw ? parseInt(raw, 10) : 0;
      if (numValue > 0 && numValue < 1000) {
        toast.error("Minimum budget is ₹ 1,000");
        return;
      }
    }

    if (!validateDates()) {
      toast.error("Please fix date validation errors");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/projects/${editingProject.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: formData.title,
          description: formData.primaryGoals,
          projectDetails: {
            domain: formData.domain,
            companyStage: formData.companyStage,
            serviceType: formData.serviceType || null,
            primaryGoals: formData.primaryGoals,
            projectDescription: formData.primaryGoals,
            targetAudience: formData.targetAudience,
            techStack: formData.techStack || null,
            constraints: formData.constraints || null,
            links: formData.links || null,
            budget: formData.budget || null,
            startDate: formData.startDate ? formData.startDate.toISOString() : null,
            endDate: formData.endDate ? formData.endDate.toISOString() : null,
          }
        }),
      });

      if (response.ok) {
        const updatedProject = await response.json();
        setProjects(prev => prev.map(p => p.id === editingProject.id ? updatedProject : p));
        setIsEditModalOpen(false);
        setEditingProject(null);
        setFormData({ 
          title: "", 
          description: "", 
          budget: "",
          // Only intake form fields
          domain: "",
          companyStage: "",
          serviceType: "",
          primaryGoals: "",
          targetAudience: "",
          techStack: "",
          constraints: "",
          links: "",
          startDate: undefined, 
          endDate: undefined, 
        });
        toast.success("Project updated successfully");
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to update project");
      }
    } catch (error) {
      console.error("Error updating project:", error);
      toast.error("Failed to update project");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (status === "loading" || isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center shadow-[0_0_24px_rgba(59,130,246,0.6)]">
            <Loader2 className="h-8 w-8 animate-spin text-white" />
          </div>
          <p className="text-lg font-semibold text-white">Loading your projects...</p>
          <p className="text-sm text-zinc-400 mt-1">Fetching the latest project data</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 text-white">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600">
            <Briefcase className="h-8 w-8 text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              My Projects
            </h1>
            <p className="text-lg text-muted-foreground">
              Manage your projects and proposals
            </p>
          </div>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        <Card className="border border-blue-500/30 bg-zinc-900/70 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <Briefcase className="h-5 w-5 text-blue-300" />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-400">Total projects</p>
                <p className="text-2xl font-bold text-blue-300">{projects.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-emerald-500/30 bg-zinc-900/70 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/20">
                <User className="h-5 w-5 text-emerald-300" />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-400">Active projects</p>
                <p className="text-2xl font-bold text-emerald-300">
                  {projects.filter(p => (p as any).status === 'IN_PROGRESS').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-purple-500/30 bg-zinc-900/70 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/20">
                <Clock className="h-5 w-5 text-purple-300" />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-400">Completed projects</p>
                <p className="text-2xl font-bold text-purple-300">
                  {projects.filter(p => (p as any).status === 'COMPLETED').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Projects Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <Card className="border border-white/10 bg-zinc-900/70 shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-white">
                <FileText className="h-5 w-5 text-zinc-200" />
                Projects
              </CardTitle>
              <CardDescription className="text-zinc-400">
                Create and manage your project proposals
              </CardDescription>
            </div>
            <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
              <DialogTrigger asChild>
                <Button className="bg-white text-black hover:bg-zinc-200">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Project
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[800px] max-h-[85vh] overflow-y-auto bg-zinc-900 text-white border border-white/10">
                <DialogHeader>
                  <DialogTitle className="text-white">Create new project</DialogTitle>
                  <DialogDescription className="text-zinc-400">
                    Add a new project to your portfolio. Provide as much detail as you can for better matching.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-6 py-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="grid gap-2">
                      <Label htmlFor="title" className="text-zinc-200">Project Title <span className="text-red-500">*</span></Label>
                      <Input id="title" className={projectDialogInputClass} placeholder="Enter project title" value={formData.title} onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))} />
                    </div>
                    <div className="grid gap-2">
                      <Label className="text-zinc-200">Budget (INR)</Label>
                      <Input
                        className={projectDialogInputClass}
                        placeholder="₹ 50,000"
                        value={formData.budget}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/[^0-9]/g, '');
                          // Allow free typing - format only if there's a value
                          if (raw) {
                            const numValue = parseInt(raw, 10);
                            const formatted = `₹ ${new Intl.NumberFormat('en-IN').format(numValue)}`;
                            setFormData(prev => ({ ...prev, budget: formatted }));
                          } else {
                            setFormData(prev => ({ ...prev, budget: '' }));
                          }
                        }}
                        onBlur={(e) => {
                          // Validate minimum only on blur
                          const raw = e.target.value.replace(/[^0-9]/g, '');
                          if (raw) {
                            const numValue = parseInt(raw, 10);
                            if (numValue < 1000) {
                              const formatted = `₹ ${new Intl.NumberFormat('en-IN').format(1000)}`;
                              setFormData(prev => ({ ...prev, budget: formatted }));
                            }
                          }
                        }}
                      />
                      <p className="text-xs text-zinc-400">Minimum budget: ₹ 1,000. Exclusive of 18% GST</p>
                    </div>
                  </div>
                  
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="grid gap-2">
                      <Label className="text-zinc-200">Primary Domain</Label>
                      <select className={projectDialogSelectClass} value={formData.domain} onChange={(e) => setFormData(prev => ({ ...prev, domain: e.target.value }))}>
                        <option value="">Select primary domain</option>
                        {DOMAIN_OPTIONS.map(opt => (<option key={opt} value={opt}>{DOMAIN_LABELS[opt]}</option>))}
                      </select>
                    </div>
                    <div className="grid gap-2">
                      <Label className="text-zinc-200">Company Stage</Label>
                      <select className={projectDialogSelectClass} value={formData.companyStage} onChange={(e) => setFormData(prev => ({ ...prev, companyStage: e.target.value }))}>
                        <option value="">Select company stage</option>
                        {COMPANY_STAGE_OPTIONS.map(opt => (<option key={opt} value={opt}>{COMPANY_STAGE_LABELS[opt]}</option>))}
                      </select>
                    </div>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label className="text-zinc-200">Target Audience</Label>
                    <Input className={projectDialogInputClass} placeholder="Who is this for? e.g., SMB retailers, Gen-Z consumers" value={formData.targetAudience} onChange={(e) => setFormData(prev => ({ ...prev, targetAudience: e.target.value }))} />
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="create-service-type" className="text-zinc-200">Service Type</Label>
                    <select
                      id="create-service-type"
                      className={projectDialogSelectClass}
                      value={formData.serviceType}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          serviceType: e.target.value,
                        }))
                      }
                    >
                      <option value="">Select service type</option>
                      {SERVICE_TYPE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {SERVICE_TYPE_LABELS[opt]}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label className="text-zinc-200">Project description <span className="text-red-500">*</span></Label>
                    <Textarea className={projectDialogTextareaClass} placeholder="Describe the project scope, context, success criteria..." value={formData.primaryGoals} onChange={(e) => setFormData(prev => ({ ...prev, primaryGoals: e.target.value }))} rows={4} />
                  </div>
                  
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="grid gap-2">
                      <Label>Tentative Start Date</Label>
                      <DatePicker 
                        value={formData.startDate} 
                        onChange={(date) => {
                          setFormData(prev => ({ ...prev, startDate: date }));
                          // Clear errors and revalidate
                          setTimeout(() => validateDates(), 0);
                        }} 
                        placeholder="Pick start date" 
                        min={(() => {
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);
                          return today;
                        })()} 
                        className="h-10" 
                      />
                      {dateErrors.startDate && (
                        <p className="text-xs text-red-500">{dateErrors.startDate}</p>
                      )}
                    </div>
                    <div className="grid gap-2">
                      <Label>Tentative End Date</Label>
                      <DatePicker 
                        value={formData.endDate} 
                        onChange={(date) => {
                          setFormData(prev => ({ ...prev, endDate: date }));
                          // Clear errors and revalidate
                          setTimeout(() => validateDates(), 0);
                        }} 
                        placeholder="Pick end date" 
                        min={(() => {
                          if (formData.startDate) {
                            const startDate = new Date(formData.startDate);
                            startDate.setHours(0, 0, 0, 0);
                            return startDate;
                          }
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);
                          return today;
                        })()} 
                        defaultMonth={formData.startDate ? new Date(formData.startDate) : undefined}
                        className="h-10" 
                      />
                      {dateErrors.endDate && (
                        <p className="text-xs text-red-500">{dateErrors.endDate}</p>
                      )}
                    </div>
                  </div>
                  
                {/* Deliverables Section */}
                <div className="grid gap-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium text-zinc-200 mb-1">Deliverables (1–5) <span className="text-red-500">*</span></div>
                      <div className="text-xs text-zinc-400">Add concrete outcomes you expect</div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        if (!formData.primaryGoals || !formData.primaryGoals.trim()) {
                          toast.error('Please fill out the project description first');
                          return;
                        }
                        if (!formData.startDate || !formData.endDate) {
                          toast.error('Please set Tentative Start Date and End Date first');
                          return;
                        }
                        setIsGeneratingDeliverables(true);
                        try {
                          const budgetValue = formData.budget.replace(/[^0-9]/g, '');
                          const response = await fetch('/api/ai/deliverables/suggest', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              title: formData.title,
                              description: formData.primaryGoals,
                              budget: budgetValue || undefined,
                              startDate: formData.startDate.toISOString(),
                              endDate: formData.endDate.toISOString(),
                            }),
                          });
                          if (response.ok) {
                            const data = await response.json();
                            if (data.deliverables && data.deliverables.length > 0) {
                              const items: Array<{ title: string; description?: string }> = (data.deliverables || []).slice(0, 5);
                              
                              // Auto-distribute dates across the project timeline
                              const startDate = new Date(formData.startDate);
                              startDate.setHours(0, 0, 0, 0);
                              const endDate = new Date(formData.endDate);
                              endDate.setHours(0, 0, 0, 0);
                              const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
                              
                              // First deliverable should be 1-2 days after start date (use 2 days for safety)
                              const firstDeliverableDay = totalDays < 3 ? 1 : 2;
                              // Calculate available days from first deliverable to end date
                              const availableDays = Math.max(1, totalDays - firstDeliverableDay);
                              // Distribute remaining deliverables evenly across available days
                              const daysPerDeliverable = items.length > 1 ? availableDays / (items.length - 1) : 0;
                              
                              const newDeliverables = items.map((d, idx) => {
                                const deliverableDate = new Date(startDate);
                                if (idx === 0) {
                                  // First deliverable: 1-2 days after start date
                                  deliverableDate.setDate(deliverableDate.getDate() + firstDeliverableDay);
                                } else {
                                  // Subsequent deliverables: distribute evenly from first deliverable to end date
                                  const daysToAdd = firstDeliverableDay + Math.round(daysPerDeliverable * idx);
                                  deliverableDate.setDate(deliverableDate.getDate() + daysToAdd);
                                }
                                // Ensure date doesn't exceed end date
                                if (deliverableDate > endDate) {
                                  deliverableDate.setTime(endDate.getTime());
                                }
                                // Ensure first deliverable is at least 1 day after start (safety check)
                                if (idx === 0 && deliverableDate <= startDate) {
                                  deliverableDate.setTime(startDate.getTime());
                                  deliverableDate.setDate(deliverableDate.getDate() + firstDeliverableDay);
                                }
                                return {
                                  description: d.title + (d.description ? ` — ${d.description}` : ''),
                                  date: deliverableDate.toISOString().split('T')[0]
                                };
                              });
                              
                              setDeliverables(newDeliverables);
                              toast.success(`${newDeliverables.length} deliverables suggested with auto-filled dates`);
                              // Validate dates after setting
                              setTimeout(() => validateDates(), 100);
                            } else {
                              toast.error("No deliverables generated. Please try again.");
                            }
                          } else {
                            const error = await response.json();
                            toast.error(error.error || "Failed to generate deliverables");
                          }
                        } catch (error) {
                          console.error("Error generating deliverables:", error);
                          toast.error("Failed to generate deliverables");
                        } finally {
                          setIsGeneratingDeliverables(false);
                        }
                      }}
                      disabled={!formData.primaryGoals?.trim() || !formData.startDate || !formData.endDate || isGeneratingDeliverables}
                      className="flex items-center gap-2"
                    >
                      {isGeneratingDeliverables ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          Fill using AI
                        </>
                      )}
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {deliverables.map((d, idx) => {
                      // Calculate min and max dates for this deliverable
                      const today = new Date().toISOString().split('T')[0];
                      const startDateObj = formData.startDate ? new Date(formData.startDate) : null;
                      const minDate = startDateObj 
                        ? (() => {
                            const date = new Date(startDateObj);
                            date.setHours(0, 0, 0, 0);
                            // First deliverable must be at least 1 day after start date
                            if (idx === 0) {
                              date.setDate(date.getDate() + 1);
                            }
                            return date.toISOString().split('T')[0];
                          })()
                        : today;
                      const maxDate = formData.endDate 
                        ? new Date(formData.endDate).toISOString().split('T')[0]
                        : undefined;
                      
                      // Min date should be at least the previous deliverable's date
                      let actualMinDate = minDate;
                      if (idx > 0 && deliverables[idx - 1].date) {
                        const prevDate = deliverables[idx - 1].date;
                        if (prevDate > actualMinDate) {
                          actualMinDate = prevDate;
                        }
                      }
                      // For first deliverable, ensure it's at least 1 day after start date
                      if (idx === 0 && startDateObj) {
                        const minAllowedDate = new Date(startDateObj);
                        minAllowedDate.setHours(0, 0, 0, 0);
                        minAllowedDate.setDate(minAllowedDate.getDate() + 1);
                        const minAllowedDateStr = minAllowedDate.toISOString().split('T')[0];
                        if (minAllowedDateStr > actualMinDate) {
                          actualMinDate = minAllowedDateStr;
                        }
                      }

                      return (
                        <div key={idx} className="space-y-1">
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
                            <div className="md:col-span-8">
                              <Input
                                className={projectDialogInputClass}
                                placeholder={`Deliverable ${idx + 1}`}
                                value={d.description}
                                onChange={(e) => {
                                  const next = [...deliverables];
                                  next[idx] = { ...next[idx], description: e.target.value };
                                  setDeliverables(next);
                                }}
                              />
                            </div>
                            <div className="md:col-span-3">
                              <Label className="text-xs text-zinc-400 mb-1">
                                Due Date <span className="text-red-500">*</span>
                              </Label>
                              <Input
                                className={projectDialogInputClass}
                                type="date"
                                value={d.date}
                                min={actualMinDate}
                                max={maxDate}
                                required
                                onChange={(e) => {
                                  const next = [...deliverables];
                                  next[idx] = { ...next[idx], date: e.target.value };
                                  setDeliverables(next);
                                  // Clear errors and revalidate
                                  setTimeout(() => validateDates(), 0);
                                }}
                              />
                            </div>
                            <div className="md:col-span-1">
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setDeliverables(prev => prev.filter((_, i) => i !== idx));
                                  // Revalidate after removal
                                  setTimeout(() => validateDates(), 0);
                                }}
                                disabled={deliverables.length === 1}
                              >
                                Remove
                              </Button>
                            </div>
                          </div>
                          {dateErrors[`deliverable-${idx}`] && (
                            <p className="text-xs text-red-500 ml-0 md:ml-0">{dateErrors[`deliverable-${idx}`]}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setDeliverables(prev => prev.length < 5 ? [...prev, { description: "", date: "" }] : prev)}
                      disabled={deliverables.length >= 5}
                    >
                      Add Deliverable
                    </Button>
                  </div>
                </div>

                

                
                {/* Tech Stack moved below Deliverables */}
                <div className="grid gap-2">
                  <Label className="text-zinc-200">Tech Stack / Tools (optional)</Label>
                  <Input className={projectDialogInputClass} placeholder="e.g., React, Node, Postgres, AWS, HubSpot" value={formData.techStack} onChange={(e) => setFormData(prev => ({ ...prev, techStack: e.target.value }))} />
                </div>

                <div className="grid gap-2">
                  <Label className="text-zinc-200">Links (optional, comma separated)</Label>
                  <Input className={projectDialogInputClass} placeholder="e.g., Share docs, repos, designs or references" value={formData.links} onChange={(e) => setFormData(prev => ({ ...prev, links: e.target.value }))} />
                </div>
                </div>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setIsCreateModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleCreateProject}
                    disabled={isSubmitting}
                    className="bg-white text-black hover:bg-zinc-200"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      "Create Project"
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            <AnimatePresence>
              {projects.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-12"
                >
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center">
                    <FileText className="h-8 w-8 text-zinc-200" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">No projects yet</h3>
                  <p className="text-zinc-400 mb-4">
                    Create your first project to start matching with experts
                  </p>
                  <Button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="bg-white text-black hover:bg-zinc-200"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Project
                  </Button>
                </motion.div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {projects.map((project, index) => (
                    <motion.div
                      key={project.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card
                        onClick={() => handleViewProject(project)}
                        className="cursor-pointer border border-white/10 bg-zinc-900/70 shadow-lg hover:shadow-xl transition-all duration-300 hover:border-white/20"
                      >
                        <CardHeader className="pb-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-12 w-12 border border-white/15">
                                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-semibold">
                                  {project.title.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <h3 className="font-semibold text-white line-clamp-1">{project.title}</h3>
                                <p className="text-sm text-zinc-400">
                                  Created {new Date(project.createdAt).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                            {(project as any).status === 'COMPLETED' ? (
                              <Badge className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs border-0">
                                Completed
                              </Badge>
                            ) : (project as any).status === 'IN_PROGRESS' ? (
                            <Badge className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-xs border-0">
                                In Progress
                            </Badge>
                            ) : (
                              <Badge className="bg-zinc-700 text-white text-xs border-0">
                                {(project as any).status || 'Draft'}
                              </Badge>
                            )}
                          </div>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-zinc-300 line-clamp-3 mb-4">
                            {project.description}
                          </p>
                          
                          {/* Intake form fields display */}
                          <div className="space-y-2 mb-4">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-200">
                                {DOMAIN_LABELS[project.domain] || project.domain}
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                {COMPANY_STAGE_LABELS[project.companyStage] || project.companyStage}
                              </Badge>
                            </div>
                            {/* Service Type removed per request */}
                            {project.budget && (
                              <p className="text-xs text-zinc-300">
                                <span className="font-semibold text-zinc-100">Budget:</span> {project.budget}
                              </p>
                            )}
                            {project.deliverables && (
                              <p className="text-xs text-zinc-300 line-clamp-2">
                                <span className="font-semibold text-zinc-100">Deliverables:</span> {formatDeliverables(project.deliverables)}
                              </p>
                            )}
                            {project.targetAudience && (
                              <p className="text-xs text-zinc-400">
                                <span className="font-semibold text-zinc-100">Audience:</span> {project.targetAudience}
                              </p>
                            )}
                            {project.primaryGoals && (
                              <p className="text-xs text-zinc-400 line-clamp-2">
                                <span className="font-semibold text-zinc-100">Goals:</span> {project.primaryGoals}
                              </p>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-2 text-xs text-zinc-500 mb-4">
                            <Calendar className="h-3 w-3 text-zinc-400" />
                            <span>Updated {new Date(project.updatedAt).toLocaleDateString()}</span>
                          </div>
            <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={(e) => { e.stopPropagation(); handleViewProject(project); }}
            >
                View
              </Button>
                            <Button
                              size="sm"
                              variant="outline"
              onClick={(e) => { e.stopPropagation(); handleEditProject(project); }}
                              className="flex-1"
                            >
                              <Edit className="h-3 w-3 mr-1" />
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
              onClick={(e) => { e.stopPropagation(); handleDeleteProject(project.id); }}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </motion.div>

      {/* Edit Project Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="sm:max-w-[800px] max-h-[85vh] overflow-y-auto bg-zinc-900 text-white border border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">Edit project</DialogTitle>
            <DialogDescription className="text-zinc-400">
              Same fields as create: update your brief, budget, timeline, and intake details.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="edit-project-title" className="text-zinc-200">
                  Project Title <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="edit-project-title"
                  className={projectDialogInputClass}
                  placeholder="Enter project title"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, title: e.target.value }))
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-project-budget" className="text-zinc-200">
                  Budget (INR)
                </Label>
                <Input
                  id="edit-project-budget"
                  className={projectDialogInputClass}
                  placeholder="₹ 50,000"
                  value={formData.budget}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^0-9]/g, "");
                    if (raw) {
                      const numValue = parseInt(raw, 10);
                      const formatted = `₹ ${new Intl.NumberFormat("en-IN").format(numValue)}`;
                      setFormData((prev) => ({ ...prev, budget: formatted }));
                    } else {
                      setFormData((prev) => ({ ...prev, budget: "" }));
                    }
                  }}
                  onBlur={(e) => {
                    const raw = e.target.value.replace(/[^0-9]/g, "");
                    if (raw) {
                      const numValue = parseInt(raw, 10);
                      if (numValue < 1000) {
                        const formatted = `₹ ${new Intl.NumberFormat("en-IN").format(1000)}`;
                        setFormData((prev) => ({ ...prev, budget: formatted }));
                      }
                    }
                  }}
                />
                <p className="text-xs text-zinc-400">
                  Minimum budget: ₹ 1,000. Exclusive of 18% GST
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label className="text-zinc-200">Primary Domain</Label>
                <select
                  className={projectDialogSelectClass}
                  value={formData.domain}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, domain: e.target.value }))
                  }
                >
                  <option value="">Select primary domain</option>
                  {DOMAIN_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {DOMAIN_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-2">
                <Label className="text-zinc-200">Company Stage</Label>
                <select
                  className={projectDialogSelectClass}
                  value={formData.companyStage}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      companyStage: e.target.value,
                    }))
                  }
                >
                  <option value="">Select company stage</option>
                  {COMPANY_STAGE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {COMPANY_STAGE_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-target-audience" className="text-zinc-200">
                Target Audience
              </Label>
              <Input
                id="edit-target-audience"
                className={projectDialogInputClass}
                placeholder="Who is this for? e.g., SMB retailers, Gen-Z consumers"
                value={formData.targetAudience}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    targetAudience: e.target.value,
                  }))
                }
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-service-type" className="text-zinc-200">
                Service Type
              </Label>
              <select
                id="edit-service-type"
                className={projectDialogSelectClass}
                value={formData.serviceType}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    serviceType: e.target.value,
                  }))
                }
              >
                <option value="">Select service type</option>
                {SERVICE_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {SERVICE_TYPE_LABELS[opt]}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-project-description" className="text-zinc-200">
                Project description <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="edit-project-description"
                className={projectDialogTextareaClass}
                placeholder="Describe the project scope, context, success criteria..."
                value={formData.primaryGoals}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    primaryGoals: e.target.value,
                  }))
                }
                rows={4}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label className="text-zinc-200">Tentative Start Date</Label>
                <DatePicker
                  value={formData.startDate}
                  onChange={(date) => {
                    setFormData((prev) => ({ ...prev, startDate: date }));
                    setTimeout(() => validateDates(), 0);
                  }}
                  placeholder="Pick start date"
                  min={new Date(2000, 0, 1)}
                  className="h-10"
                />
                {dateErrors.startDate && (
                  <p className="text-xs text-red-500">{dateErrors.startDate}</p>
                )}
              </div>
              <div className="grid gap-2">
                <Label className="text-zinc-200">Tentative End Date</Label>
                <DatePicker
                  value={formData.endDate}
                  onChange={(date) => {
                    setFormData((prev) => ({ ...prev, endDate: date }));
                    setTimeout(() => validateDates(), 0);
                  }}
                  placeholder="Pick end date"
                  min={
                    formData.startDate
                      ? (() => {
                          const d = new Date(formData.startDate);
                          d.setHours(0, 0, 0, 0);
                          return d;
                        })()
                      : new Date(2000, 0, 1)
                  }
                  defaultMonth={
                    formData.startDate
                      ? new Date(formData.startDate)
                      : undefined
                  }
                  className="h-10"
                />
                {dateErrors.endDate && (
                  <p className="text-xs text-red-500">{dateErrors.endDate}</p>
                )}
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-tech-stack" className="text-zinc-200">
                Tech Stack / Tools (optional)
              </Label>
              <Input
                id="edit-tech-stack"
                className={projectDialogInputClass}
                placeholder="e.g., React, Node, Postgres, AWS, HubSpot"
                value={formData.techStack ?? ""}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, techStack: e.target.value }))
                }
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-links" className="text-zinc-200">
                Links (optional, comma separated)
              </Label>
              <Input
                id="edit-links"
                className={projectDialogInputClass}
                placeholder="e.g., Share docs, repos, designs or references"
                value={formData.links ?? ""}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, links: e.target.value }))
                }
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              className="border-white/20 text-zinc-200 hover:bg-white/10"
              onClick={() => {
                setIsEditModalOpen(false);
                setEditingProject(null);
                setDateErrors({});
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleUpdateProject()}
              disabled={isSubmitting}
              className="bg-white text-black hover:bg-zinc-200"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating…
                </>
              ) : (
                "Update project"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Project Modal */}
      <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
        <DialogContent className="sm:max-w-[800px] max-h-[85vh] overflow-y-auto bg-zinc-900 text-white border border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">Project details</DialogTitle>
            <DialogDescription className="text-zinc-400">Overview of all information captured</DialogDescription>
          </DialogHeader>
          {selectedProject && (
            <div className="space-y-6 py-2 text-sm text-zinc-200">
              {/* Header */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold text-white">{selectedProject.title}</h3>
                  <span className="inline-flex items-center rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 px-2 py-0.5 text-xs">Active</span>
                </div>
                <div className="text-zinc-500 text-xs flex items-center gap-2">
                  <span>Created {new Date(selectedProject.createdAt).toLocaleDateString()}</span>
                  <span className="text-zinc-700">•</span>
                  <span>Updated {new Date(selectedProject.updatedAt).toLocaleDateString()}</span>
                </div>
              </div>

              {/* Summary */}
              <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-4">
                <div className="text-xs font-medium text-blue-200 mb-1">Summary</div>
                <div className="text-zinc-100">{selectedProject.description || '-'}</div>
              </div>

              {/* Intake Form Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-white/10 bg-zinc-900 p-4">
                    <div className="text-xs font-medium text-zinc-300 mb-2">Domain &amp; stage</div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">Domain</span>
                      <span className="text-zinc-100">{DOMAIN_LABELS[selectedProject.domain] || selectedProject.domain}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">Company stage</span>
                      <span className="text-zinc-100">{COMPANY_STAGE_LABELS[selectedProject.companyStage] || selectedProject.companyStage}</span>
                    </div>
                    {selectedProject.serviceType && (
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-500">Service type</span>
                        <span className="text-zinc-100">
                          {SERVICE_TYPE_LABELS[selectedProject.serviceType] ||
                            selectedProject.serviceType}
                        </span>
                      </div>
                    )}
                    {selectedProject.budget && (
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-500">Budget</span>
                        <span className="text-zinc-100">{selectedProject.budget}</span>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="rounded-lg border border-white/10 bg-zinc-900 p-4">
                  <div className="text-xs font-medium text-zinc-300 mb-2">Timeline</div>
                  <div className="space-y-2 text-zinc-100">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">Start</span>
                      <span>{selectedProject.startDate ? new Date(selectedProject.startDate).toLocaleDateString() : '-'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">End</span>
                      <span>{selectedProject.endDate ? new Date(selectedProject.endDate).toLocaleDateString() : '-'}</span>
                    </div>
                  </div>
                </div>
              </div>
              {/* Deliverables */}
              {selectedProject.deliverables && (
                <div className="rounded-lg border border-white/10 bg-zinc-900 p-4">
                  <div className="text-xs font-medium text-zinc-300 mb-2">Deliverables</div>
                  <div className="text-zinc-100">
                    {formatDeliverables(selectedProject.deliverables)}
                  </div>
                </div>
              )}

              {/* Target Audience & Goals */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-white/10 bg-zinc-900 p-4">
                  <div className="text-xs font-medium text-zinc-300 mb-2">Target audience</div>
                  <div className="text-zinc-100">{selectedProject.targetAudience || '-'}</div>
                </div>
                
                <div className="rounded-lg border border-white/10 bg-zinc-900 p-4">
                  <div className="text-xs font-medium text-zinc-300 mb-2">Primary goals</div>
                  <div className="text-zinc-100 whitespace-pre-wrap">{selectedProject.primaryGoals || '-'}</div>
                </div>
              </div>

              {/* Tech Stack (constraints removed per request) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-white/10 bg-zinc-900 p-4">
                  <div className="text-xs font-medium text-zinc-300 mb-2">Tech stack</div>
                  <div className="text-zinc-100">{selectedProject.techStack || '-'}</div>
                </div>
              </div>

              {/* Links */}
              {selectedProject.links && (
                <div className="rounded-lg border border-white/10 bg-zinc-900 p-4">
                  <div className="text-xs font-medium text-zinc-300 mb-2">Links</div>
                  <div className="text-zinc-100">{selectedProject.links}</div>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewModalOpen(false)} className="border-zinc-700 text-zinc-200 hover:bg-zinc-900">Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 