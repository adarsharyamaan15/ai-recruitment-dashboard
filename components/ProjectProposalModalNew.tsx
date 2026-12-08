"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/ui/date-picker";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter 
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Loader2, Plus, FileText, Calendar, Briefcase, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface ProjectProposalModalNewProps {
  isOpen: boolean;
  onClose: () => void;
  providerId: string;
  providerName: string;
  onSubmit: (data: any) => void;
}

interface ClientProject {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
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
  deliverables?: string[] | string | any[] | null;
}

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

export default function ProjectProposalModalNew({
  isOpen,
  onClose,
  providerId,
  providerName,
  onSubmit,
}: ProjectProposalModalNewProps) {
  const [mode, setMode] = useState<'select' | 'create'>('select');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);
  const [existingProjects, setExistingProjects] = useState<ClientProject[]>([]);
  const [selectedProject, setSelectedProject] = useState<ClientProject | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    domain: "",
    companyStage: "",
    primaryGoals: "",
    targetAudience: "",
    techStack: "",
    links: "",
    budget: "",
    startDate: undefined as Date | undefined,
    endDate: undefined as Date | undefined,
  });
  const [deliverables, setDeliverables] = useState<Array<{ description: string; date: string }>>([{ description: "", date: "" }]);
  const [showBudgetDeliverableModal, setShowBudgetDeliverableModal] = useState(false);
  const [pendingProposalData, setPendingProposalData] = useState<any>(null);
  const [budgetDeliverableData, setBudgetDeliverableData] = useState({
    budget: "",
    deliverables: [{ description: "", date: "" }] as Array<{ description: string; date: string }>,
    startDate: undefined as Date | undefined,
    endDate: undefined as Date | undefined,
  });
  const [deliverableDateErrors, setDeliverableDateErrors] = useState<Record<number, string>>({});
  const [projectDateErrors, setProjectDateErrors] = useState<Record<string, string>>({});
  const [isLoadingAIFill, setIsLoadingAIFill] = useState(false);
  const [isLoadingAIFillModal, setIsLoadingAIFillModal] = useState(false);
  const [showProjectErrors, setShowProjectErrors] = useState(false);
  
  // Check if project dates are in the past
  const needsDateUpdate = () => {
    if (!pendingProposalData) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (pendingProposalData.startDate) {
      const startDate = new Date(pendingProposalData.startDate);
      startDate.setHours(0, 0, 0, 0);
      if (startDate < today) return true;
    }
    
    if (pendingProposalData.endDate) {
      const endDate = new Date(pendingProposalData.endDate);
      endDate.setHours(0, 0, 0, 0);
      if (endDate < today) return true;
    }
    
    return false;
  };

  // Load existing projects when modal opens
  useEffect(() => {
    if (isOpen) {
      loadExistingProjects();
    }
  }, [isOpen]);

  const loadExistingProjects = async () => {
    setIsLoadingProjects(true);
    try {
      const response = await fetch('/api/projects');
      if (response.ok) {
        const projects = await response.json();
        setExistingProjects(projects);
      }
    } catch (error) {
      console.error('Error loading projects:', error);
    } finally {
      setIsLoadingProjects(false);
    }
  };

  const checkBudgetAndDeliverables = (proposalData: any): boolean => {
    // Check if budget is missing or is placeholder
    const hasBudget = proposalData.budget && 
                      proposalData.budget.trim() !== '' && 
                      proposalData.budget !== 'To be discussed' &&
                      proposalData.budget !== 'TBD';
    
    // Check if deliverables are missing
    const hasDeliverables = proposalData.deliverables && 
                            Array.isArray(proposalData.deliverables) && 
                            proposalData.deliverables.length > 0 &&
                            proposalData.deliverables.some((d: any) => 
                              (d.description || d.title || '').trim() !== ''
                            );
    
    return hasBudget && hasDeliverables;
  };

  const validateProjectDates = () => {
    const errors: Record<string, string> = {};
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Validate start date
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

    setProjectDateErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    if (mode === 'select' && !selectedProject) {
      toast.error("Please select a project");
      return;
    }

    if (mode === 'create' && (!formData.title.trim() || !formData.primaryGoals.trim())) {
      toast.error("Please add a title and project description");
      return;
    }
    
    // Validate minimum budget of 1000 rupees
    if (mode === 'create' && formData.budget) {
      const raw = formData.budget.replace(/[^0-9]/g, '');
      const numValue = raw ? parseInt(raw, 10) : 0;
      if (numValue > 0 && numValue < 1000) {
        toast.error("Minimum budget is ₹ 1,000");
        return;
      }
    }
    if (mode === 'create') {
      const validDeliverables = deliverables.filter(d => d.description.trim());
      if (validDeliverables.length === 0) {
        toast.error("Add at least one deliverable");
        return;
      }

      // Check that all deliverables with descriptions have dates
      const deliverablesWithoutDates = validDeliverables.filter(d => !d.date || !d.date.trim());
      if (deliverablesWithoutDates.length > 0) {
        setShowProjectErrors(true);
        toast.error("Please add due dates for all deliverables");
        // Trigger validation to show errors
        validateProjectDates();
        return;
      }

      // Validate dates before submission
      setShowProjectErrors(true);
      if (!validateProjectDates()) {
        toast.error("Please fix date validation errors before submitting");
        return;
      }
    }

    setIsSubmitting(true);
    
    try {
      let proposalData;

      if (mode === 'select' && selectedProject) {
        // Use existing project data
        proposalData = {
          providerId,
          providerName,
          projectId: selectedProject.id,
          title: selectedProject.title,
          description: selectedProject.description,
          domain: selectedProject.domain,
          companyStage: selectedProject.companyStage,
          primaryGoals: selectedProject.primaryGoals,
          targetAudience: selectedProject.targetAudience,
          techStack: selectedProject.techStack || null,
          links: selectedProject.links || null,
          startDate: selectedProject.startDate,
          endDate: selectedProject.endDate,
          timeline: selectedProject.startDate && selectedProject.endDate ? 
            `${new Date(selectedProject.startDate).toLocaleDateString()} to ${new Date(selectedProject.endDate).toLocaleDateString()}` : 
            selectedProject.startDate ? new Date(selectedProject.startDate).toLocaleDateString() : 'Flexible',
          budget: selectedProject.budget || 'To be discussed',
          deliverables: selectedProject.deliverables || []
        };
      } else {
        // Use new project data
        proposalData = {
          providerId,
          providerName,
          title: formData.title.trim(),
          description: formData.primaryGoals.trim(),
          domain: formData.domain,
          companyStage: formData.companyStage,
          primaryGoals: formData.primaryGoals,
          targetAudience: formData.targetAudience,
          techStack: formData.techStack || null,
          links: formData.links || null,
          startDate: formData.startDate ? formData.startDate.toISOString() : null,
          endDate: formData.endDate ? formData.endDate.toISOString() : null,
          timeline: formData.startDate && formData.endDate ? 
            `${formData.startDate.toLocaleDateString()} to ${formData.endDate.toLocaleDateString()}` : 
            formData.startDate ? formData.startDate.toLocaleDateString() : 'Flexible',
          budget: formData.budget || 'To be discussed',
          deliverables: deliverables
        };
      }

      // Check if budget and deliverables are missing
      if (!checkBudgetAndDeliverables(proposalData)) {
        setIsSubmitting(false);
        setPendingProposalData(proposalData);
        // Pre-fill with existing data if available
        setBudgetDeliverableData({
          budget: proposalData.budget && proposalData.budget !== 'To be discussed' && proposalData.budget !== 'TBD' 
            ? proposalData.budget 
            : "",
          deliverables: proposalData.deliverables && Array.isArray(proposalData.deliverables) && proposalData.deliverables.length > 0
            ? proposalData.deliverables.map((d: any) => ({
                description: d.description || d.title || "",
                date: d.date || ""
              }))
            : [{ description: "", date: "" }],
          startDate: undefined,
          endDate: undefined,
        });
        setShowBudgetDeliverableModal(true);
        return;
      }

      await onSubmit(proposalData);
      onClose();
    } catch (error) {
      console.error('Error submitting proposal:', error);
      toast.error('Failed to send proposal. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveProjectTemplate = async () => {
    if (mode !== 'create') {
      return;
    }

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

    const validDeliverables = deliverables.filter(d => d.description.trim());
    const deliverablesWithoutDates = validDeliverables.filter(d => !d.date || !d.date.trim());
    if (deliverablesWithoutDates.length > 0) {
      setShowProjectErrors(true);
      toast.error("Please add due dates for all deliverables");
      validateProjectDates();
      return;
    }

    if (!validateProjectDates()) {
      setShowProjectErrors(true);
      toast.error("Please fix date validation errors before saving the project");
      return;
    }

    try {
      setIsSavingProject(true);
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: formData.title.trim(),
          // Use project description as short description
          description: formData.primaryGoals.trim(),
          projectDetails: {
            domain: formData.domain,
            companyStage: formData.companyStage,
            serviceType: '', // service type is not currently captured in this modal
            primaryGoals: formData.primaryGoals,
            projectDescription: formData.primaryGoals,
            targetAudience: formData.targetAudience,
            techStack: formData.techStack || null,
            constraints: null,
            links: formData.links || null,
            budget: formData.budget || null,
            startDate: formData.startDate ? formData.startDate.toISOString() : null,
            endDate: formData.endDate ? formData.endDate.toISOString() : null,
            deliverables: validDeliverables
              .map(d => ({ description: d.description.trim(), date: d.date }))
              .filter(d => d.description.length > 0),
          },
        }),
      });

      if (!response.ok) {
        const errorJson = await response.json().catch(() => null);
        const message = errorJson?.error || 'Failed to save project';
        toast.error(message);
        return;
      }

      toast.success("Project saved to your Projects");
      // Reload existing projects so the new one shows up in the list
      await loadExistingProjects();
    } catch (error) {
      console.error('Error saving project:', error);
      toast.error('Failed to save project');
    } finally {
      setIsSavingProject(false);
    }
  };

  const validateDeliverableDates = () => {
    const errors: Record<number, string> = {};
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get project dates - use updated dates from modal if available, otherwise use pending proposal dates
    const projectStartDate = budgetDeliverableData.startDate
      ? new Date(budgetDeliverableData.startDate)
      : (pendingProposalData?.startDate 
      ? new Date(pendingProposalData.startDate)
          : null);
    const projectEndDate = budgetDeliverableData.endDate
      ? new Date(budgetDeliverableData.endDate)
      : (pendingProposalData?.endDate 
      ? new Date(pendingProposalData.endDate)
          : null);

    budgetDeliverableData.deliverables.forEach((d, idx) => {
      // Check if deliverable has description but no date (required)
      if (d.description.trim() && !d.date) {
        errors[idx] = "Due date is required for this deliverable";
      }
    });

    if (projectStartDate && projectEndDate) {
      projectStartDate.setHours(0, 0, 0, 0);
      projectEndDate.setHours(0, 0, 0, 0);

      budgetDeliverableData.deliverables.forEach((d, idx) => {
        if (d.date) {
          const deliverableDate = new Date(d.date);
          deliverableDate.setHours(0, 0, 0, 0);

          // Check if date is before today
          if (deliverableDate < today) {
            errors[idx] = "Deliverable date cannot be before today";
          }
          // Check if date is before or equal to project start (first deliverable must be strictly after)
          else if (deliverableDate <= projectStartDate) {
            if (idx === 0) {
              errors[idx] = "First deliverable date must be at least 1 day after project start date";
            } else {
              errors[idx] = "Deliverable date cannot be before or equal to project start date";
            }
          }
          // Check if date is after project end
          else if (deliverableDate > projectEndDate) {
            errors[idx] = "Deliverable date cannot be after project end date";
          }
          // Check chronological order
          else if (idx > 0) {
            const prevDeliverable = budgetDeliverableData.deliverables[idx - 1];
            if (prevDeliverable.date) {
              const prevDate = new Date(prevDeliverable.date);
              prevDate.setHours(0, 0, 0, 0);
              if (deliverableDate < prevDate) {
                errors[idx] = "Deliverable date cannot be before previous deliverable";
              }
            }
          }
        }
      });
    }

    setDeliverableDateErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleBudgetDeliverableSubmit = async () => {
    if (!budgetDeliverableData.budget.trim() || budgetDeliverableData.budget === 'To be discussed' || budgetDeliverableData.budget === 'TBD') {
      toast.error("Please enter a budget");
      return;
    }

    // Validate project dates if they need updating
    if (needsDateUpdate()) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (!budgetDeliverableData.startDate) {
        toast.error("Please provide an updated project start date");
        return;
      }
      
      const startDate = new Date(budgetDeliverableData.startDate);
      startDate.setHours(0, 0, 0, 0);
      if (startDate < today) {
        toast.error("Start date cannot be in the past");
        return;
      }
      
      if (!budgetDeliverableData.endDate) {
        toast.error("Please provide an updated project end date");
        return;
      }
      
      const endDate = new Date(budgetDeliverableData.endDate);
      endDate.setHours(0, 0, 0, 0);
      if (endDate < today) {
        toast.error("End date cannot be in the past");
        return;
      }
      
      if (endDate < startDate) {
        toast.error("End date cannot be before start date");
        return;
      }
    }

    const validDeliverables = budgetDeliverableData.deliverables.filter(d => d.description.trim());
    if (validDeliverables.length === 0) {
      toast.error("Please add at least one deliverable");
      return;
    }

    // Check that all deliverables with descriptions have dates
    const deliverablesWithoutDates = validDeliverables.filter(d => !d.date || !d.date.trim());
    if (deliverablesWithoutDates.length > 0) {
      toast.error("Please add due dates for all deliverables");
      // Trigger validation to show errors
      validateDeliverableDates();
      return;
    }

    // Validate deliverable dates
    if (!validateDeliverableDates()) {
      toast.error("Please fix deliverable date errors before submitting");
      return;
    }

    // Update proposal data with budget, deliverables, and updated dates
    const updatedProposalData = {
      ...pendingProposalData,
      budget: budgetDeliverableData.budget,
      deliverables: validDeliverables,
      // Update dates if they were provided
      startDate: budgetDeliverableData.startDate 
        ? budgetDeliverableData.startDate.toISOString() 
        : pendingProposalData.startDate,
      endDate: budgetDeliverableData.endDate 
        ? budgetDeliverableData.endDate.toISOString() 
        : pendingProposalData.endDate,
      // Update timeline string
      timeline: budgetDeliverableData.startDate && budgetDeliverableData.endDate
        ? `${budgetDeliverableData.startDate.toLocaleDateString()} to ${budgetDeliverableData.endDate.toLocaleDateString()}`
        : pendingProposalData.timeline,
    };

    setShowBudgetDeliverableModal(false);
    setIsSubmitting(true);

    try {
      await onSubmit(updatedProposalData);
      onClose();
    } catch (error) {
      console.error('Error submitting proposal:', error);
      toast.error('Failed to send proposal. Please try again.');
    } finally {
      setIsSubmitting(false);
      setPendingProposalData(null);
      setBudgetDeliverableData({
        budget: "",
        deliverables: [{ description: "", date: "" }],
        startDate: undefined,
        endDate: undefined,
      });
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      domain: "",
      companyStage: "",
      primaryGoals: "",
      targetAudience: "",
      techStack: "",
      links: "",
      budget: "",
      startDate: undefined,
      endDate: undefined,
    });
    setDeliverables([{ description: "", date: "" }]);
    setSelectedProject(null);
    setMode('select');
    setProjectDateErrors({});
    setShowProjectErrors(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleProjectSelect = (project: ClientProject) => {
    setSelectedProject(project);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[800px] max-h-[95vh] sm:max-h-[90vh] bg-white w-[95vw] sm:w-[90vw] sm:max-w-[800px] p-0 flex flex-col overflow-hidden overflow-x-hidden">
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden w-full">
          <DialogHeader className="pb-3 sm:pb-4 px-4 sm:px-6 pt-4 sm:pt-6 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
              <Avatar className="h-8 w-8 sm:h-10 sm:w-10 flex-shrink-0">
                <AvatarFallback className="bg-blue-100 text-blue-700 text-xs sm:text-sm">
                  {providerName?.split(' ').map(n => n[0]).join('').toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <DialogTitle className="text-base sm:text-lg truncate">Start a Project with {providerName}</DialogTitle>
                <p className="text-xs sm:text-sm text-gray-600">
                  Create a project proposal to get started
                </p>
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* Mode Selection */}
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 mb-4 sm:mb-6 px-4 sm:px-6 flex-shrink-0">
          <Button
            variant={mode === 'select' ? 'default' : 'outline'}
            onClick={() => setMode('select')}
            className="flex items-center justify-center gap-2 w-full sm:w-auto text-sm"
          >
            <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Select Existing Project</span>
            <span className="sm:hidden">Select Existing</span>
          </Button>
          <Button
            variant={mode === 'create' ? 'default' : 'outline'}
            onClick={() => setMode('create')}
            className="flex items-center justify-center gap-2 w-full sm:w-auto text-sm"
          >
            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            Create New Project
          </Button>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 px-4 sm:px-6 w-full">
        {mode === 'select' ? (
          /* Project Selection */
          <div className="space-y-4 pb-4 w-full overflow-hidden">
            {isLoadingProjects ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
                <span className="ml-2">Loading projects...</span>
              </div>
            ) : existingProjects.length === 0 ? (
              <div className="text-center py-6 sm:py-8">
                <FileText className="h-10 w-10 sm:h-12 sm:w-12 mx-auto text-gray-400 mb-3 sm:mb-4" />
                <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-1.5 sm:mb-2">No projects found</h3>
                <p className="text-xs sm:text-sm text-gray-600 mb-3 sm:mb-4 px-4">You don't have any projects yet. Create a new one to get started.</p>
                <Button onClick={() => setMode('create')} className="flex items-center gap-2 text-sm">
                  <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  Create New Project
                </Button>
              </div>
            ) : (
              <div className="grid gap-3 sm:gap-4 w-full">
                {existingProjects.map((project) => (
                  <Card 
                    key={project.id} 
                    className={`cursor-pointer transition-all hover:shadow-md w-full max-w-full min-w-0 ${
                      selectedProject?.id === project.id 
                        ? 'ring-2 ring-blue-500 bg-blue-50' 
                        : 'hover:bg-gray-50'
                    }`}
                    onClick={() => handleProjectSelect(project)}
                  >
                    <CardHeader className="pb-2 sm:pb-3 px-3 sm:px-6 pt-3 sm:pt-6">
                      <div className="flex items-start justify-between gap-2 w-full min-w-0">
                        <div className="flex-1 min-w-0 overflow-hidden">
                          <CardTitle className="text-sm sm:text-lg truncate w-full">{project.title}</CardTitle>
                          <CardDescription className="mt-1 text-xs sm:text-sm line-clamp-2 break-words w-full">{project.description}</CardDescription>
                        </div>
                        {selectedProject?.id === project.id && (
                          <div className="w-5 h-5 sm:w-6 sm:h-6 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-white rounded-full"></div>
                          </div>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0 px-3 sm:px-6 pb-3 sm:pb-6 min-w-0 w-full">
                      <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-2 sm:mb-3 w-full">
                        <Badge variant="secondary" className="text-[10px] sm:text-xs whitespace-nowrap">{DOMAIN_LABELS[project.domain] || project.domain}</Badge>
                        <Badge variant="outline" className="text-[10px] sm:text-xs whitespace-nowrap">{COMPANY_STAGE_LABELS[project.companyStage] || project.companyStage}</Badge>
                        <Badge variant="outline" className="text-[10px] sm:text-xs whitespace-nowrap">{SERVICE_TYPE_LABELS[project.serviceType] || project.serviceType}</Badge>
                      </div>
                      <div className="text-xs sm:text-sm text-gray-600 space-y-1 w-full">
                        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                          <Briefcase className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                          <span className="truncate min-w-0 flex-1">{project.primaryGoals}</span>
                        </div>
                        {project.startDate && (
                          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                            <Calendar className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                            <span className="text-[10px] sm:text-xs truncate">
                              {new Date(project.startDate).toLocaleDateString()} 
                              {project.endDate && ` - ${new Date(project.endDate).toLocaleDateString()}`}
                            </span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Create New Project Form */
          <div className="grid gap-4 sm:gap-6 py-2 sm:py-4 pb-4">
            <div className="grid gap-3 sm:gap-4 grid-cols-1 md:grid-cols-2">
              <div className="grid gap-1.5 sm:gap-2">
                <Label htmlFor="title" className="text-xs sm:text-sm">Project Title <span className="text-red-500">*</span></Label>
                <Input 
                  id="title" 
                  placeholder="Enter project title" 
                  value={formData.title} 
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="text-sm sm:text-base"
                />
              </div>
              <div className="grid gap-1.5 sm:gap-2">
                <Label className="text-xs sm:text-sm">Budget (INR)</Label>
                <Input 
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
                  className="text-sm sm:text-base"
                />
                <p className="text-xs text-gray-500">Minimum budget: ₹ 1,000. Exclusive of 18% GST</p>
              </div>
            </div>
          
          <div className="grid gap-3 sm:gap-4 grid-cols-1 md:grid-cols-2">
            <div className="grid gap-1.5 sm:gap-2">
              <Label className="text-xs sm:text-sm">Primary Domain</Label>
              <select 
                className="h-9 sm:h-10 rounded-md border border-gray-300 bg-white px-2 sm:px-3 text-xs sm:text-sm" 
                value={formData.domain} 
                onChange={(e) => setFormData(prev => ({ ...prev, domain: e.target.value }))}
              >
                <option value="">Select primary domain</option>
                {DOMAIN_OPTIONS.map(opt => (
                  <option key={opt} value={opt}>{DOMAIN_LABELS[opt]}</option>
                ))}
              </select>
            </div>
            <div className="grid gap-1.5 sm:gap-2">
              <Label className="text-xs sm:text-sm">Company Stage</Label>
              <select 
                className="h-9 sm:h-10 rounded-md border border-gray-300 bg-white px-2 sm:px-3 text-xs sm:text-sm" 
                value={formData.companyStage} 
                onChange={(e) => setFormData(prev => ({ ...prev, companyStage: e.target.value }))}
              >
                <option value="">Select company stage</option>
                {COMPANY_STAGE_OPTIONS.map(opt => (
                  <option key={opt} value={opt}>{COMPANY_STAGE_LABELS[opt]}</option>
                ))}
              </select>
            </div>
          </div>
          
          <div className="grid gap-1.5 sm:gap-2">
            <Label className="text-xs sm:text-sm">Target Audience</Label>
            <Input 
              placeholder="Who is this for? e.g., SMB retailers, Gen-Z consumers" 
              value={formData.targetAudience} 
              onChange={(e) => setFormData(prev => ({ ...prev, targetAudience: e.target.value }))}
              className="text-sm sm:text-base"
            />
          </div>
          
          <div className="grid gap-1.5 sm:gap-2">
            <Label className="text-xs sm:text-sm">Project description <span className="text-red-500">*</span></Label>
            <Textarea 
              placeholder="Describe the project scope, context, success criteria..." 
              value={formData.primaryGoals} 
              onChange={(e) => setFormData(prev => ({ ...prev, primaryGoals: e.target.value }))} 
              rows={4}
              className="text-sm sm:text-base"
            />
          </div>
          
          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label>Tentative Start Date</Label>
              <DatePicker 
                value={formData.startDate} 
                onChange={(date) => {
                  setFormData(prev => ({ ...prev, startDate: date }));
                }} 
                placeholder="Pick start date" 
                min={(() => {
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  return today;
                })()} 
                className="h-10" 
              />
              {showProjectErrors && projectDateErrors.startDate && (
                <p className="text-xs text-red-500">{projectDateErrors.startDate}</p>
              )}
            </div>
            <div className="grid gap-2">
              <Label>Tentative End Date</Label>
              <DatePicker 
                value={formData.endDate} 
                onChange={(date) => {
                  setFormData(prev => ({ ...prev, endDate: date }));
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
              {showProjectErrors && projectDateErrors.endDate && (
                <p className="text-xs text-red-500">{projectDateErrors.endDate}</p>
              )}
            </div>
          </div>
          
          {/* Deliverables */}
          <div className="grid gap-2">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <Label className="text-xs sm:text-sm">Deliverables (1–5) <span className="text-red-500">*</span></Label>
              <div className="flex gap-1.5 sm:gap-2 w-full sm:w-auto">
                <Button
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
                    setIsLoadingAIFill(true);
                    try {
                      const res = await fetch('/api/ai/deliverables/suggest', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ 
                          title: formData.title, 
                          description: formData.primaryGoals, 
                          budget: formData.budget,
                          startDate: formData.startDate.toISOString(),
                          endDate: formData.endDate.toISOString()
                        })
                      });
                      if (!res.ok) throw new Error('AI error');
                      const json = await res.json();
                      const items: Array<{ title: string; description?: string }> = (json.deliverables || []).slice(0, 5);
                      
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
                      
                      const rows = items.map((d, idx) => {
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
                      
                      if (rows.length) {
                        setDeliverables(rows);
                        toast.success(`${rows.length} deliverables suggested with auto-filled dates`);
                        // Validate dates after setting
                        setTimeout(() => validateProjectDates(), 100);
                      }
                    } catch (e) {
                      console.error(e);
                      toast.error('Failed to suggest deliverables');
                    } finally {
                      setIsLoadingAIFill(false);
                    }
                  }}
                  disabled={!formData.primaryGoals?.trim() || !formData.startDate || !formData.endDate || isLoadingAIFill}
                  className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm flex-1 sm:flex-initial"
                >
                  {isLoadingAIFill ? (
                    <>
                      <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 animate-spin" />
                      <span className="hidden sm:inline">Generating...</span>
                      <span className="sm:hidden">Loading...</span>
                    </>
                  ) : (
                    <>
                  <Sparkles className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">Fill using AI</span>
                  <span className="sm:hidden">AI Fill</span>
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDeliverables(prev => prev.length < 5 ? [...prev, { description: "", date: "" }] : prev)}
                  disabled={deliverables.length >= 5}
                  className="text-xs sm:text-sm flex-1 sm:flex-initial"
                >
                  Add
                </Button>
              </div>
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
                        <Label className="text-xs text-gray-600 mb-1">
                          Due Date <span className="text-red-500">*</span>
                        </Label>
                      <Input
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
                          setTimeout(() => validateProjectDates(), 0);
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
                          setTimeout(() => validateProjectDates(), 0);
                        }}
                        disabled={deliverables.length === 1}
                      >
                        Remove
                      </Button>
                      </div>
                    </div>
                    {showProjectErrors && projectDateErrors[`deliverable-${idx}`] && (
                      <p className="text-xs text-red-500 ml-0 md:ml-0">{projectDateErrors[`deliverable-${idx}`]}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-2">
            <Label>Tech Stack / Tools (optional)</Label>
            <Input 
              placeholder="e.g., React, Node, Postgres, AWS, HubSpot" 
              value={formData.techStack} 
              onChange={(e) => setFormData(prev => ({ ...prev, techStack: e.target.value }))} 
            />
          </div>
          
          <div className="grid gap-2">
            <Label>Links (optional, comma separated)</Label>
            <Input 
              placeholder="e.g., Share docs, repos, designs or references" 
              value={formData.links} 
              onChange={(e) => setFormData(prev => ({ ...prev, links: e.target.value }))} 
            />
          </div>
          </div>
        )}
        </div>

        <DialogFooter className="flex flex-col gap-2 px-4 sm:px-6 py-3 sm:py-4 border-t bg-gray-50 flex-shrink-0">
          {mode === 'create' && (
            <Button
              type="button"
              variant="outline"
              onClick={handleSaveProjectTemplate}
              disabled={isSavingProject || isSubmitting}
              className="w-full justify-center text-sm"
            >
              {isSavingProject ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-2 animate-spin" />
                  Saving project...
                </>
              ) : (
                "Save project to My Projects"
              )}
            </Button>
          )}
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting || isSavingProject}
              className="w-full sm:w-auto text-sm order-2 sm:order-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || isSavingProject || (mode === 'select' && !selectedProject)}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 w-full sm:w-auto text-sm order-1 sm:order-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                "Send Proposal"
              )}
            </Button>
          </div>
        </DialogFooter>
        </div>
      </DialogContent>

      {/* Budget and Deliverables Modal */}
      <Dialog open={showBudgetDeliverableModal} onOpenChange={setShowBudgetDeliverableModal}>
        <DialogContent className="sm:max-w-[800px] max-h-[95vh] sm:max-h-[90vh] bg-white w-[95vw] sm:w-[90vw] sm:max-w-[800px] p-0 flex flex-col overflow-hidden">
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <DialogHeader className="pb-3 sm:pb-4 px-4 sm:px-6 pt-4 sm:pt-6 flex-shrink-0">
              <DialogTitle className="text-base sm:text-lg">Complete Project Details</DialogTitle>
              <p className="text-xs sm:text-sm text-gray-600">
                Please fill in the budget and deliverables before sending the project to {providerName}
              </p>
            </DialogHeader>
            
            {/* Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto min-h-0 px-4 sm:px-6">
            <div className="grid gap-6 py-4 pb-4">
            <div className="grid gap-2">
              <Label>Budget (INR) *</Label>
              <Input
                placeholder="₹ 50,000"
                value={budgetDeliverableData.budget}
                onChange={(e) => {
                  const raw = e.target.value.replace(/[^0-9]/g, '');
                  const formatted = raw ? `₹ ${new Intl.NumberFormat('en-IN').format(parseInt(raw, 10))}` : '';
                  setBudgetDeliverableData(prev => ({ ...prev, budget: formatted }));
                }}
              />
              <p className="text-xs text-gray-500">Exclusive of 18% GST</p>
            </div>

            {/* Project Dates - Show if original dates are in the past */}
            {needsDateUpdate() && (
              <div className="space-y-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex items-center gap-2 text-amber-800">
                  <Calendar className="h-4 w-4" />
                  <Label className="text-sm font-semibold">Update Project Dates *</Label>
                </div>
                <p className="text-xs text-amber-700">
                  The project dates have passed. Please provide updated start and end dates.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label className="text-sm">Project Start Date *</Label>
                    <DatePicker
                      value={budgetDeliverableData.startDate}
                      onChange={(date) => {
                        if (date) {
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);
                          const selectedDate = new Date(date);
                          selectedDate.setHours(0, 0, 0, 0);
                          // Only set if date is today or in the future
                          if (selectedDate >= today) {
                            setBudgetDeliverableData(prev => ({ ...prev, startDate: date }));
                          } else {
                            toast.error("Start date cannot be in the past");
                          }
                        } else {
                          setBudgetDeliverableData(prev => ({ ...prev, startDate: undefined }));
                        }
                      }}
                      placeholder="Select start date"
                      min={(() => {
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);
                        return today;
                      })()}
                      className="h-10"
                    />
                    {budgetDeliverableData.startDate && new Date(budgetDeliverableData.startDate) < new Date(new Date().setHours(0, 0, 0, 0)) && (
                      <p className="text-xs text-red-500">Start date cannot be in the past</p>
                    )}
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-sm">Project End Date *</Label>
                    <DatePicker
                      value={budgetDeliverableData.endDate}
                      onChange={(date) => {
                        if (date) {
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);
                          const selectedDate = new Date(date);
                          selectedDate.setHours(0, 0, 0, 0);
                          
                          // Check if date is in the past
                          if (selectedDate < today) {
                            toast.error("End date cannot be in the past");
                            return;
                          }
                          
                          // Check if date is before start date
                          if (budgetDeliverableData.startDate) {
                            const startDate = new Date(budgetDeliverableData.startDate);
                            startDate.setHours(0, 0, 0, 0);
                            if (selectedDate < startDate) {
                              toast.error("End date cannot be before start date");
                              return;
                            }
                          }
                          
                          setBudgetDeliverableData(prev => ({ ...prev, endDate: date }));
                        } else {
                          setBudgetDeliverableData(prev => ({ ...prev, endDate: undefined }));
                        }
                      }}
                      placeholder="Select end date"
                      min={(() => {
                        if (budgetDeliverableData.startDate) {
                          const startDate = new Date(budgetDeliverableData.startDate);
                          startDate.setHours(0, 0, 0, 0);
                          return startDate;
                        }
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);
                        return today;
                      })()}
                      className="h-10"
                    />
                    {budgetDeliverableData.endDate && budgetDeliverableData.startDate && new Date(budgetDeliverableData.endDate) < new Date(budgetDeliverableData.startDate) && (
                      <p className="text-xs text-red-500">End date cannot be before start date</p>
                    )}
                    {budgetDeliverableData.endDate && new Date(budgetDeliverableData.endDate) < new Date(new Date().setHours(0, 0, 0, 0)) && (
                      <p className="text-xs text-red-500">End date cannot be in the past</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="grid gap-3">
              <div className="flex items-center justify-between">
                <Label>Deliverables *</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      if (!pendingProposalData?.description || !pendingProposalData.description.trim()) {
                        toast.error('Project must have a description to auto-fill deliverables');
                        return;
                      }
                      if (!pendingProposalData?.startDate || !pendingProposalData?.endDate) {
                        toast.error('Project must have start and end dates to auto-fill deliverables');
                        return;
                      }
                      setIsLoadingAIFillModal(true);
                      try {
                        const res = await fetch('/api/ai/deliverables/suggest', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ 
                            title: pendingProposalData?.title || '', 
                            description: pendingProposalData?.description || '', 
                            budget: budgetDeliverableData.budget.replace(/[^0-9]/g, ''),
                            startDate: pendingProposalData.startDate,
                            endDate: pendingProposalData.endDate
                          })
                        });
                        if (!res.ok) throw new Error('AI error');
                        const json = await res.json();
                        const items: Array<{ title: string; description?: string }> = (json.deliverables || []).slice(0, 5);
                        
                        // Auto-distribute dates across the project timeline
                        // Use updated dates from modal if available
                        const projectStartDate = budgetDeliverableData.startDate 
                          ? new Date(budgetDeliverableData.startDate)
                          : new Date(pendingProposalData.startDate);
                        projectStartDate.setHours(0, 0, 0, 0);
                        const projectEndDate = budgetDeliverableData.endDate 
                          ? new Date(budgetDeliverableData.endDate)
                          : new Date(pendingProposalData.endDate);
                        projectEndDate.setHours(0, 0, 0, 0);
                        const totalDays = Math.ceil((projectEndDate.getTime() - projectStartDate.getTime()) / (1000 * 60 * 60 * 24));
                        
                        // First deliverable should be 1-2 days after start date (use 2 days for safety)
                        const firstDeliverableDay = totalDays < 3 ? 1 : 2;
                        // Calculate available days from first deliverable to end date
                        const availableDays = Math.max(1, totalDays - firstDeliverableDay);
                        // Distribute remaining deliverables evenly across available days
                        const daysPerDeliverable = items.length > 1 ? availableDays / (items.length - 1) : 0;
                        
                        const rows = items.map((d, idx) => {
                          const deliverableDate = new Date(projectStartDate);
                          if (idx === 0) {
                            // First deliverable: 1-2 days after start date
                            deliverableDate.setDate(deliverableDate.getDate() + firstDeliverableDay);
                          } else {
                            // Subsequent deliverables: distribute evenly from first deliverable to end date
                            const daysToAdd = firstDeliverableDay + Math.round(daysPerDeliverable * idx);
                            deliverableDate.setDate(deliverableDate.getDate() + daysToAdd);
                          }
                          // Ensure date doesn't exceed end date
                          if (deliverableDate > projectEndDate) {
                            deliverableDate.setTime(projectEndDate.getTime());
                          }
                          // Ensure first deliverable is at least 1 day after start (safety check)
                          if (idx === 0 && deliverableDate <= projectStartDate) {
                            deliverableDate.setTime(projectStartDate.getTime());
                            deliverableDate.setDate(deliverableDate.getDate() + firstDeliverableDay);
                          }
                          return {
                          description: d.title + (d.description ? ` — ${d.description}` : ''), 
                            date: deliverableDate.toISOString().split('T')[0]
                          };
                        });
                        
                        if (rows.length) {
                          setBudgetDeliverableData(prev => ({ ...prev, deliverables: rows }));
                          toast.success(`${rows.length} deliverables suggested with auto-filled dates`);
                          // Validate dates after setting
                          setTimeout(() => validateDeliverableDates(), 100);
                        }
                      } catch (e) {
                        console.error(e);
                        toast.error('Failed to suggest deliverables');
                      } finally {
                        setIsLoadingAIFillModal(false);
                      }
                    }}
                    disabled={!pendingProposalData?.description?.trim() || (!budgetDeliverableData.startDate && !pendingProposalData?.startDate) || (!budgetDeliverableData.endDate && !pendingProposalData?.endDate) || isLoadingAIFillModal}
                  >
                    {isLoadingAIFillModal ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                    <Sparkles className="h-4 w-4 mr-1" />
                    Fill using AI
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setBudgetDeliverableData(prev => ({
                      ...prev,
                      deliverables: prev.deliverables.length < 5 
                        ? [...prev.deliverables, { description: "", date: "" }] 
                        : prev.deliverables
                    }))}
                    disabled={budgetDeliverableData.deliverables.length >= 5}
                  >
                    Add
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                {budgetDeliverableData.deliverables.map((d, idx) => {
                  // Calculate min and max dates for this deliverable
                  // Use updated dates from modal if available, otherwise use pending proposal dates
                  const today = new Date().toISOString().split('T')[0];
                  const startDateObj = budgetDeliverableData.startDate
                    ? budgetDeliverableData.startDate
                    : (pendingProposalData?.startDate 
                    ? new Date(pendingProposalData.startDate)
                        : null);
                  const projectStartDate = startDateObj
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
                  const projectEndDate = budgetDeliverableData.endDate
                    ? budgetDeliverableData.endDate.toISOString().split('T')[0]
                    : (pendingProposalData?.endDate 
                    ? new Date(pendingProposalData.endDate).toISOString().split('T')[0]
                        : undefined);
                  
                  // Min date should be at least the previous deliverable's date
                  let actualMinDate = projectStartDate;
                  if (idx > 0 && budgetDeliverableData.deliverables[idx - 1].date) {
                    const prevDate = budgetDeliverableData.deliverables[idx - 1].date;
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
                  
                  // Ensure actualMinDate is not before today
                  if (actualMinDate < today) {
                    actualMinDate = today;
                  }

                  return (
                    <div key={idx} className="space-y-1">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
                        <div className="md:col-span-8">
                        <Input
                          placeholder={`Deliverable ${idx + 1}`}
                          value={d.description}
                          onChange={(e) => {
                            const next = [...budgetDeliverableData.deliverables];
                            next[idx] = { ...next[idx], description: e.target.value };
                            setBudgetDeliverableData(prev => ({ ...prev, deliverables: next }));
                          }}
                        />
                        </div>
                        <div className="md:col-span-3">
                          <Label className="text-xs text-gray-600 mb-1">
                            Due Date <span className="text-red-500">*</span>
                          </Label>
                        <Input
                          type="date"
                          value={d.date}
                          min={actualMinDate}
                          max={projectEndDate}
                            required
                          onChange={(e) => {
                            const next = [...budgetDeliverableData.deliverables];
                            next[idx] = { ...next[idx], date: e.target.value };
                            setBudgetDeliverableData(prev => ({ ...prev, deliverables: next }));
                            // Validate dates after change
                            setTimeout(() => validateDeliverableDates(), 0);
                          }}
                        />
                        </div>
                        <div className="md:col-span-1">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setBudgetDeliverableData(prev => ({
                              ...prev,
                              deliverables: prev.deliverables.filter((_, i) => i !== idx)
                            }));
                            // Revalidate after removal
                            setTimeout(() => validateDeliverableDates(), 0);
                          }}
                          disabled={budgetDeliverableData.deliverables.length === 1}
                        >
                          Remove
                        </Button>
                        </div>
                      </div>
                      {deliverableDateErrors[idx] && (
                        <p className="text-xs text-red-500 ml-0 md:ml-0">{deliverableDateErrors[idx]}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            </div>
            </div>

            <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0 px-4 sm:px-6 py-3 sm:py-4 border-t bg-gray-50 flex-shrink-0">
            <Button
              variant="outline"
              onClick={() => {
                setShowBudgetDeliverableModal(false);
                setPendingProposalData(null);
                setBudgetDeliverableData({
                  budget: "",
                  deliverables: [{ description: "", date: "" }],
                  startDate: undefined,
                  endDate: undefined,
                });
              }}
              className="w-full sm:w-auto text-sm order-2 sm:order-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleBudgetDeliverableSubmit}
              disabled={isSubmitting}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 w-full sm:w-auto text-sm order-1 sm:order-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                "Send Proposal"
              )}
            </Button>
          </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
