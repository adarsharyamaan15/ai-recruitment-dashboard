"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import { Loader2, Calendar, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface ExtensionRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  clientId: string;
  clientName: string;
  projectId?: string | null;
  onRequestSent: () => void;
}

interface Project {
  id: string;
  title?: string;
  projectTitle?: string;
  status: string;
  clientId?: string;
}

interface Deliverable {
  id: string;
  title: string;
  dueDate?: string | null;
  status: string;
  order: number;
}

export default function ExtensionRequestModal({
  isOpen,
  onClose,
  clientId,
  clientName,
  projectId: initialProjectId,
  onRequestSent,
}: ExtensionRequestModalProps) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(initialProjectId || "");
  const [selectedDeliverableId, setSelectedDeliverableId] = useState<string>("");
  const [requestedDueDate, setRequestedDueDate] = useState<Date | undefined>(undefined);
  const [reason, setReason] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);
  const [isLoadingDeliverables, setIsLoadingDeliverables] = useState(false);

  // Fetch active projects when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchActiveProjects();
    }
  }, [isOpen, clientId]);

  // Auto-select project if provided
  useEffect(() => {
    if (initialProjectId && isOpen) {
      setSelectedProjectId(initialProjectId);
      fetchDeliverables(initialProjectId);
    }
  }, [initialProjectId, isOpen]);

  // Fetch deliverables when project is selected
  useEffect(() => {
    if (selectedProjectId && isOpen) {
      fetchDeliverables(selectedProjectId);
    } else {
      setDeliverables([]);
      setSelectedDeliverableId("");
    }
  }, [selectedProjectId, isOpen]);

  const fetchActiveProjects = async () => {
    setIsLoadingProjects(true);
    try {
      const response = await fetch("/api/provider/projects");
      if (response.ok) {
        const data = await response.json();
        // Filter for active projects with this client
        const activeProjects = (data.projects || [])
          .filter((p: Project) => p.status === "IN_PROGRESS" && (!clientId || p.clientId === clientId))
          .map((p: Project) => ({
            ...p,
            title: p.title || p.projectTitle || "Untitled Project",
          }));
        setProjects(activeProjects);
        
        // Auto-select project if initialProjectId is provided
        if (initialProjectId) {
          const matchingProject = activeProjects.find((p: Project) => p.id === initialProjectId);
          if (matchingProject) {
            setSelectedProjectId(initialProjectId);
            fetchDeliverables(initialProjectId);
          }
        } else if (activeProjects.length === 1) {
          // Auto-select if only one project
          setSelectedProjectId(activeProjects[0].id);
          fetchDeliverables(activeProjects[0].id);
        }
      }
    } catch (error) {
      console.error("Error fetching projects:", error);
      toast.error("Failed to load projects");
    } finally {
      setIsLoadingProjects(false);
    }
  };

  const fetchDeliverables = async (projectId: string) => {
    setIsLoadingDeliverables(true);
    try {
      const response = await fetch(`/api/projects/${projectId}/deliverables`);
      if (response.ok) {
        const data = await response.json();
        // Filter for deliverables that are not PAID (can still request extension)
        const activeDeliverables = (data.deliverables || []).filter(
          (d: Deliverable) => d.status !== "PAID"
        );
        setDeliverables(activeDeliverables);
      } else {
        setDeliverables([]);
      }
    } catch (error) {
      console.error("Error fetching deliverables:", error);
      toast.error("Failed to load deliverables");
      setDeliverables([]);
    } finally {
      setIsLoadingDeliverables(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedProjectId) {
      toast.error("Please select a project");
      return;
    }
    if (!selectedDeliverableId) {
      toast.error("Please select a deliverable");
      return;
    }
    if (!requestedDueDate) {
      toast.error("Please select a new due date");
      return;
    }
    if (!reason.trim()) {
      toast.error("Please provide a reason for the extension");
      return;
    }

    // Validate that requested date is in the future
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const requestedDate = new Date(requestedDueDate);
    requestedDate.setHours(0, 0, 0, 0);
    
    if (requestedDate <= today) {
      toast.error("The new due date must be in the future");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/extension-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: selectedProjectId,
          deliverableId: selectedDeliverableId,
          clientId: clientId,
          reason: reason.trim(),
          requestedDueDate: requestedDueDate.toISOString(),
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || error.message || "Failed to submit extension request");
      }

      toast.success("Extension request sent successfully");
      onRequestSent();
      handleClose();
    } catch (error: any) {
      console.error("Error submitting extension request:", error);
      toast.error(error?.message || "Failed to submit extension request");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedProjectId(initialProjectId || "");
    setSelectedDeliverableId("");
    setRequestedDueDate(undefined);
    setReason("");
    setDeliverables([]);
    onClose();
  };

  const selectedDeliverable = deliverables.find(d => d.id === selectedDeliverableId);
  const currentDueDate = selectedDeliverable?.dueDate 
    ? new Date(selectedDeliverable.dueDate)
    : null;
  
  // Find the maximum due date from previous deliverables (deliverables with order < selected deliverable's order)
  const getMinDueDate = (): Date => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (!selectedDeliverable) {
      return today;
    }
    
    const selectedOrder = selectedDeliverable.order;
    
    // Find all deliverables that come before the selected one
    const previousDeliverables = deliverables.filter(
      (d: Deliverable) => d.order < selectedOrder && d.dueDate
    );
    
    // Get the maximum due date from previous deliverables
    let maxPreviousDueDate: Date | null = null;
    if (previousDeliverables.length > 0) {
      const dueDates = previousDeliverables
        .map((d: Deliverable) => d.dueDate ? new Date(d.dueDate) : null)
        .filter((date): date is Date => date !== null);
      
      if (dueDates.length > 0) {
        maxPreviousDueDate = new Date(Math.max(...dueDates.map(d => d.getTime())));
      }
    }
    
    // Use the later of: today, current due date + 1 day, or max previous due date + 1 day
    const candidates: Date[] = [today];
    
    if (currentDueDate) {
      const nextDayAfterCurrent = new Date(currentDueDate);
      nextDayAfterCurrent.setDate(nextDayAfterCurrent.getDate() + 1);
      candidates.push(nextDayAfterCurrent);
    }
    
    if (maxPreviousDueDate) {
      const nextDayAfterPrevious = new Date(maxPreviousDueDate);
      nextDayAfterPrevious.setDate(nextDayAfterPrevious.getDate() + 1);
      candidates.push(nextDayAfterPrevious);
    }
    
    // Return the maximum date (most restrictive)
    return new Date(Math.max(...candidates.map(d => d.getTime())));
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto !bg-white bg-opacity-100">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-blue-600" />
            Request Deadline Extension
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Project Selection */}
          <div className="space-y-2">
            <Label>Project *</Label>
            {isLoadingProjects ? (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading projects...
              </div>
            ) : projects.length === 0 ? (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex items-center gap-2 text-amber-800">
                  <AlertCircle className="h-4 w-4" />
                  <span className="text-sm font-medium">No active project found</span>
                </div>
                <p className="text-xs text-amber-700 mt-1">
                  You need an active project with this client to request an extension.
                </p>
              </div>
            ) : (
              <Select
                value={selectedProjectId}
                onValueChange={setSelectedProjectId}
                disabled={!!initialProjectId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a project" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.title || project.projectTitle || "Untitled Project"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Deliverable Selection */}
          {selectedProjectId && (
            <div className="space-y-2">
              <Label>Deliverable *</Label>
              {isLoadingDeliverables ? (
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading deliverables...
                </div>
              ) : deliverables.length === 0 ? (
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <p className="text-sm text-gray-600">
                    No active deliverables found for this project.
                  </p>
                </div>
              ) : (
                <Select
                  value={selectedDeliverableId}
                  onValueChange={setSelectedDeliverableId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a deliverable" />
                  </SelectTrigger>
                  <SelectContent>
                    {deliverables.map((deliverable) => (
                      <SelectItem key={deliverable.id} value={deliverable.id}>
                        {deliverable.title}
                        {deliverable.dueDate && (
                          <span className="text-xs text-gray-500 ml-2">
                            (Due: {new Date(deliverable.dueDate).toLocaleDateString()})
                          </span>
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          )}

          {/* Current Due Date Display */}
          {selectedDeliverable && currentDueDate && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm font-medium text-blue-900">Current Due Date</p>
              <p className="text-sm text-blue-700">
                {currentDueDate.toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
          )}

          {/* New Due Date */}
          {selectedDeliverableId && (
            <div className="space-y-2">
              <Label>New Due Date *</Label>
              <DatePicker
                value={requestedDueDate}
                onChange={setRequestedDueDate}
                placeholder="Select new due date"
                min={getMinDueDate()}
                className="h-10"
              />
              {requestedDueDate && currentDueDate && requestedDueDate <= currentDueDate && (
                <p className="text-xs text-red-500">
                  New due date must be after the current due date
                </p>
              )}
            </div>
          )}

          {/* Reason */}
          <div className="space-y-2">
            <Label>Reason for Extension *</Label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Please explain why you need an extension for this deliverable..."
              className="min-h-[100px]"
            />
            <p className="text-xs text-gray-500">
              Provide a clear explanation that will help the client understand your request.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={
              isLoading ||
              !selectedProjectId ||
              !selectedDeliverableId ||
              !requestedDueDate ||
              !reason.trim() ||
              (requestedDueDate ? (() => {
                const minDate = getMinDueDate();
                const requestedDate = new Date(requestedDueDate);
                requestedDate.setHours(0, 0, 0, 0);
                minDate.setHours(0, 0, 0, 0);
                return requestedDate < minDate;
              })() : false)
            }
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              "Send Request"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

