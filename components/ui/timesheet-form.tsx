"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Calendar, 
  Clock, 
  DollarSign, 
  FileText, 
  Plus, 
  Trash2, 
  Save,
  X,
  AlertCircle,
  CheckCircle,
  Target,
  Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface TimeBlock {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  description: string;
  hours: number;
}

interface TimesheetFormData {
  projectName: string;
  projectDescription: string;
  timeline: {
    startDate: string;
    endDate: string;
  };
  dailyHours: number;
  hourlyRate: number;
  currency: string;
  timeBlocks: TimeBlock[];
  totalHours: number;
  totalAmount: number;
  // New fields for deliverable-based flow
  projectId?: string;
  deliverableId?: string;
  conversationId?: string;
}

interface TimesheetFormProps {
  clientId: string;
  clientName: string;
  onSubmit: (data: TimesheetFormData) => void;
  onCancel: () => void;
  isOpen: boolean;
  // Optional conversation to auto-link project
  conversationId?: string;
}

const currencies = [
  { code: "INR", symbol: "₹", name: "Indian Rupee" },
];

export default function TimesheetForm({ 
  clientId, 
  clientName, 
  onSubmit, 
  onCancel, 
  isOpen,
  conversationId,
}: TimesheetFormProps) {
  const [formData, setFormData] = useState<TimesheetFormData>({
    projectName: "",
    projectDescription: "",
    timeline: {
      startDate: "",
      endDate: ""
    },
    dailyHours: 8,
    hourlyRate: 0,
    currency: "INR",
    timeBlocks: [],
    totalHours: 0,
    totalAmount: 0,
    conversationId,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Deliverable-based: projects and deliverables
  const [projects, setProjects] = useState<Array<{ id: string; title: string }>>([]);
  const [projectId, setProjectId] = useState<string>("");
  const [projectsLoading, setProjectsLoading] = useState<boolean>(false);
  const [deliverables, setDeliverables] = useState<Array<{ id: string; title: string; amount: number; status: string }>>([]);
  const [deliverableId, setDeliverableId] = useState<string>("");
  const [deliverablesLoading, setDeliverablesLoading] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    // Only (re)load projects when the form is open, so newly created projects
    // become available in real time even if the chat was already open.
    if (!isOpen) return;

    (async () => {
      try {
        setProjectsLoading(true);
        const res = await fetch('/api/provider/projects');
        if (res.ok) {
          const json = await res.json();
          const list = Array.isArray(json) ? json : (Array.isArray(json?.projects) ? json.projects : []);
          // Filter to active projects with this client
          const activeProjects = list.filter((p: any) => 
            p.status === 'IN_PROGRESS' && p.clientId === clientId
          );
          
          if (activeProjects.length > 0) {
            // Auto-select the first active project with this client
            const selectedProject = activeProjects[0];
            setProjectId(selectedProject.id);
            // Store project info for display
            setProjects([{
              id: selectedProject.id,
              title: selectedProject.projectTitle || selectedProject.title || 'Project'
            }]);
          } else {
            // Fallback: show all projects (for manual selection if needed)
            const mapped = list.map((p: any) => ({ id: p.id, title: p.projectTitle || p.title || 'Project' }));
            const dedup = Array.from(new Map(mapped.map((p: any) => [p.id, p])).values()) as Array<{ id: string; title: string }>;
            setProjects(dedup);
          }
        }
      } catch (e) {
        console.error('load projects', e);
      } finally {
        setProjectsLoading(false);
      }
    })();
  }, [clientId, isOpen]);

  useEffect(() => {
    if (!projectId) { 
      setDeliverables([]);
      setDeliverableId("");
      setDeliverablesLoading(false);
      return; 
    }
    (async () => {
      try {
        setDeliverablesLoading(true);
        // Fetch deliverables
        const res = await fetch(`/api/projects/${projectId}/deliverables`);
        if (res.ok) {
          const json = await res.json();
          const items = (json.deliverables || []).map((d: any) => ({ 
            id: d.id, 
            title: d.title, 
            amount: d.amount, 
            status: d.status,
            order: d.order || 0
          }));
          // Sort by order
          items.sort((a: any, b: any) => a.order - b.order);
          setDeliverables(items);
          
          // Auto-select the next available deliverable
          // Priority: IN_PROGRESS > PENDING (in order)
          // Skip APPROVED and PAID deliverables
          let availableDeliverable = items.find((d: any) => d.status === 'IN_PROGRESS');
          
          if (!availableDeliverable) {
            // If no IN_PROGRESS, find first PENDING
            availableDeliverable = items.find((d: any) => d.status === 'PENDING');
          }
          
          if (availableDeliverable) {
            setDeliverableId(availableDeliverable.id);
          } else if (items.length > 0) {
            // Fallback: if all deliverables are approved/paid, select the last one
            // This handles edge cases where expert might need to add additional work
            const lastDeliverable = items[items.length - 1];
            setDeliverableId(lastDeliverable.id);
          }
        }
      } catch (e) {
        console.error('load deliverables', e);
      } finally {
        setDeliverablesLoading(false);
      }
    })();
  }, [projectId]);

  // Calculate totals whenever timeBlocks change
  useEffect(() => {
    const totalHours = formData.timeBlocks.reduce((sum, block) => sum + block.hours, 0);
    const totalAmount = totalHours * formData.hourlyRate;
    setFormData(prev => ({
      ...prev,
      totalHours,
      totalAmount
    }));
  }, [formData.timeBlocks, formData.hourlyRate]);

  const addTimeBlock = () => {
    const newBlock: TimeBlock = {
      id: `block-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      startTime: "09:00",
      endTime: "17:00",
      description: "",
      hours: 8
    };
    setFormData(prev => ({
      ...prev,
      timeBlocks: [...prev.timeBlocks, newBlock]
    }));
  };

  const removeTimeBlock = (id: string) => {
    setFormData(prev => ({
      ...prev,
      timeBlocks: prev.timeBlocks.filter(block => block.id !== id)
    }));
  };

  const updateTimeBlock = (id: string, field: keyof TimeBlock, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      timeBlocks: prev.timeBlocks.map(block => {
        if (block.id === id) {
          const updatedBlock = { ...block, [field]: value } as TimeBlock;
          if (field === 'startTime' || field === 'endTime') {
            const start = new Date(`2000-01-01T${(updatedBlock as any).startTime}`);
            const end = new Date(`2000-01-01T${(updatedBlock as any).endTime}`);
            const diffMs = end.getTime() - start.getTime();
            const diffHours = diffMs / (1000 * 60 * 60);
            (updatedBlock as any).hours = Math.max(0, diffHours);
          }
          return updatedBlock;
        }
        return block;
      })
    }));
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!projectId) newErrors.projectId = "Project is required";
    if (!deliverableId) newErrors.deliverableId = "Deliverable is required";

    if (formData.timeBlocks.length === 0) {
      newErrors.timeBlocks = "At least one time block is required";
    }
    formData.timeBlocks.forEach((block, index) => {
      if (!block.description.trim()) newErrors[`block-${index}-description`] = "Description is required";
      if (block.hours <= 0) newErrors[`block-${index}-hours`] = "Hours must be greater than 0";
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error("Please fix the errors before submitting");
      return;
    }

    try {
      setIsSubmitting(true);
      await onSubmit({
        ...formData,
        projectId,
        deliverableId,
        conversationId,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50"
    >
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-hidden bg-zinc-950 border border-white/10 text-zinc-100">
        <CardHeader className="bg-zinc-900/80 border-b border-white/10 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="h-6 w-6 text-blue-400" />
              <div>
                <CardTitle className="text-xl">Create Timesheet</CardTitle>
                <p className="text-xs text-zinc-400">For {clientName}</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onCancel}
              className="text-zinc-300 hover:bg-zinc-800/80 hover:text-white"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-6 overflow-y-auto max-h-[calc(90vh-120px)] space-y-6 bg-zinc-950">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Project & Deliverable Selection - Auto-selected */}
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-zinc-100">Project *</Label>
                {projectId ? (
                  <div className="flex items-center gap-2 p-3 rounded-md bg-zinc-900 border border-blue-500/40">
                    <FileText className="h-4 w-4 text-blue-400" />
                    <span className="text-sm font-medium text-zinc-100">
                      {projects.find(p => p.id === projectId)?.title || 'Loading...'}
                    </span>
                    <Badge
                      variant="outline"
                      className="ml-auto bg-emerald-500/10 text-emerald-300 border-emerald-500/40"
                    >
                      Auto-selected
                    </Badge>
                  </div>
                ) : projectsLoading ? (
                  <div className="mt-2 flex items-center gap-2 p-3 rounded-md bg-zinc-900 border border-zinc-800">
                    <Loader2 className="h-4 w-4 text-zinc-400 animate-spin" />
                    <span className="text-xs text-zinc-300">Loading projects…</span>
                  </div>
                ) : (
                  <Select value={projectId} onValueChange={(v) => setProjectId(v)}>
                    <SelectTrigger className="bg-zinc-900 border-zinc-700 text-zinc-100">
                      <SelectValue placeholder="Select project" />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900 text-zinc-100 border-zinc-700">
                      {projects.map((p, idx) => (
                        <SelectItem key={`${p.id}-${idx}`} value={p.id}>{p.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {errors.projectId && (<p className="text-red-500 text-xs mt-1">{errors.projectId}</p>)}
              </div>

              <div>
                <Label className="text-sm font-medium text-zinc-100">Deliverable *</Label>
                {deliverableId ? (
                  <div className="flex items-center gap-2 p-3 rounded-md bg-zinc-900 border border-purple-500/40">
                    <Target className="h-4 w-4 text-purple-400" />
                    <span className="text-sm font-medium text-zinc-100">
                      {deliverables.find(d => d.id === deliverableId)?.title || 'Loading...'}
                    </span>
                    <Badge
                      variant="outline"
                      className="ml-auto bg-emerald-500/10 text-emerald-300 border-emerald-500/40"
                    >
                      Auto-selected
                    </Badge>
                  </div>
                ) : deliverablesLoading ? (
                  <div className="mt-2 flex items-center gap-2 p-3 rounded-md bg-zinc-900 border border-zinc-800">
                    <Loader2 className="h-4 w-4 text-zinc-400 animate-spin" />
                    <span className="text-xs text-zinc-300">Loading deliverables…</span>
                  </div>
                ) : (
                  <Select value={deliverableId} onValueChange={(v) => setDeliverableId(v)}>
                    <SelectTrigger className="bg-zinc-900 border-zinc-700 text-zinc-100">
                      <SelectValue placeholder="Select deliverable" />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900 text-zinc-100 border-zinc-700">
                      {deliverables.map(d => (
                        <SelectItem key={d.id} value={d.id}>{d.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {errors.deliverableId && (<p className="text-red-500 text-xs mt-1">{errors.deliverableId}</p>)}
              </div>
            </div>

            {/* Time Blocks */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium text-zinc-100">Time Blocks *</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addTimeBlock}
                  className="flex items-center gap-2 border-zinc-700 text-zinc-100 hover:bg-zinc-800"
                >
                  <Plus className="h-4 w-4" />
                  Add Block
                </Button>
              </div>

              {errors.timeBlocks && (
                <p className="text-red-500 text-xs">{errors.timeBlocks}</p>
              )}

              <div className="space-y-3 max-h-96 overflow-y-auto">
                <AnimatePresence>
                  {formData.timeBlocks.map((block, index) => (
                    <motion.div
                      key={block.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="border border-zinc-800 rounded-lg p-4 bg-zinc-900"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <Badge variant="outline" className="border-zinc-700 text-zinc-100">
                          Block {index + 1}
                        </Badge>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeTimeBlock(block.id)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <Label className="text-xs font-medium text-zinc-200">Date</Label>
                          <Input
                            type="date"
                            value={block.date}
                            onChange={(e) => updateTimeBlock(block.id, 'date', e.target.value)}
                            className="bg-zinc-900 border-zinc-700 text-zinc-100"
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-medium text-zinc-200">Start Time</Label>
                          <Input
                            type="time"
                            value={block.startTime}
                            onChange={(e) => updateTimeBlock(block.id, 'startTime', e.target.value)}
                            className="bg-zinc-900 border-zinc-700 text-zinc-100"
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-medium text-zinc-200">End Time</Label>
                          <Input
                            type="time"
                            value={block.endTime}
                            onChange={(e) => updateTimeBlock(block.id, 'endTime', e.target.value)}
                            className="bg-zinc-900 border-zinc-700 text-zinc-100"
                          />
                        </div>
                      </div>

                      <div className="mt-3">
                        <Label className="text-xs font-medium text-zinc-200">Description *</Label>
                        <Textarea
                          value={block.description}
                          onChange={(e) => updateTimeBlock(block.id, 'description', e.target.value)}
                          placeholder="What work was done?"
                          rows={2}
                          className={`bg-zinc-900 border-zinc-700 text-zinc-100 placeholder:text-zinc-500 ${
                            errors[`block-${index}-description`] ? "border-red-500" : ""
                          }`}
                        />
                        {errors[`block-${index}-description`] && (
                          <p className="text-red-500 text-xs mt-1">{errors[`block-${index}-description`]}</p>
                        )}
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <Clock className="h-4 w-4 text-zinc-400" />
                        <span className="text-sm text-zinc-300">
                          {block.hours.toFixed(1)} hours
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-2 flex justify-end gap-3 border-t border-zinc-800 pt-4">
            <Button
              variant="outline"
              onClick={onCancel}
              className="border-zinc-700 text-zinc-100 hover:bg-zinc-800"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-500 hover:to-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Sending…
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Send Timesheet
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
