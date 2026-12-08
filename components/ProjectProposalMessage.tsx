"use client";

import { useMemo, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  FileText, 
  Calendar, 
  DollarSign, 
  Clock,
  Check,
  X,
  Eye,
  MessageSquare,
  HelpCircle,
  User,
  Briefcase,
  Target,
  TrendingUp,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Star,
  Award,
  MapPin,
  Phone,
  Mail,
  Building,
  Globe,
  Users,
  Layers,
  Zap,
  Timer,
  Tag,
  AlertCircle
} from "lucide-react";
import { toast } from "sonner";

interface ProjectProposalMessageProps {
  proposal: {
    id: string;
    title: string;
    description: string;
    timeline?: string;
    budget?: string;
    deliverables?: Array<{ description: string; date: string }>;
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
    createdAt: string;
    client: { id: string; name: string; email: string };
    provider: { id: string; name: string; email: string };
    // Additional project fields
    projectDescription?: string;
    startDate?: string;
    endDate?: string;
    domains?: string[];
    roles?: string[];
    expertiseLevel?: string;
    duration?: string;
    engagementModel?: string;
    companyName?: string;
    companyWebsite?: string;
    companyRole?: string;
  };
  isOwnMessage: boolean;
  currentUserId: string;
  currentUserRole?: string;
  onStatusUpdate?: (proposalId: string, status: 'ACCEPTED') => Promise<void>;
  onRequestClarification?: (proposalId: string, clarificationMessage: string) => Promise<void>;
  onCounterProposal?: (originalProposalId: string, counterData: any) => Promise<void>;
}

export default function ProjectProposalMessage({
  proposal,
  isOwnMessage,
  currentUserId,
  currentUserRole,
  onStatusUpdate,
  onRequestClarification,
  onCounterProposal,
}: ProjectProposalMessageProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showClarificationForm, setShowClarificationForm] = useState(false);
  const [clarificationMessage, setClarificationMessage] = useState("");
  const [showFullProposal, setShowFullProposal] = useState(false);
  const [showAcceptanceForm, setShowAcceptanceForm] = useState(false);
  const [showCounterProposalForm, setShowCounterProposalForm] = useState(false);
  const [showBillingSetupDialog, setShowBillingSetupDialog] = useState(false);
  const [billingErrorMessage, setBillingErrorMessage] = useState("");
  // Project commencement modal for experts is now handled centrally
  // in the provider dashboard layout based on backend state + Pusher events.
  const [counterProposalData, setCounterProposalData] = useState({
    title: "",
    timeline: "",
    budget: "",
    counterMessage: "",
    techStack: "",
    hoursPerWeek: "",
    preferredStartDate: "",
    availabilityNote: "",
  });
  const [counterDeliverables, setCounterDeliverables] = useState<Array<{ description: string; date: string }>>([
    { description: "", date: "" }
  ]);
  const [localProposalStatus, setLocalProposalStatus] = useState(proposal.status);
  const [acceptanceDeliverables, setAcceptanceDeliverables] = useState<Array<{ description: string; date: string }>>([
    { description: "", date: "" }
  ]);
  const [acceptanceAvailability, setAcceptanceAvailability] = useState({
    hoursPerWeek: "",
    preferredStartDate: "",
    availabilityNote: "",
  });
  const [showCounterProposalDetails, setShowCounterProposalDetails] = useState(false);
  const [showAcceptanceIntentDetails, setShowAcceptanceIntentDetails] = useState(false);
  // Keep status fresh when the component mounts or proposal id changes
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/project-proposals/${proposal.id}`);
        if (!res.ok) return;
        const latest = await res.json();
        if (!cancelled && latest?.status && typeof latest.status === 'string') {
          setLocalProposalStatus(latest.status as any);
        }
      } catch {}
    })();
    return () => { cancelled = true; };
  }, [proposal.id]);

  async function suggestDeliverables(setter: (rows: Array<{ description: string; date: string }>) => void) {
    try {
      const res = await fetch('/api/ai/deliverables/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: proposal.title,
          description: proposal.description || proposal.projectDescription || '',
          budget: proposal.budget || '',
        })
      });
      if (!res.ok) throw new Error('AI suggestion failed');
      const json = await res.json();
      const items: Array<{ title: string; description?: string }> = json.deliverables || [];
      const rows = items.slice(0, 5).map(d => ({ description: d.title + (d.description ? ` — ${d.description}` : ''), date: '' }));
      if (rows.length === 0) {
        toast.message('No suggestions returned');
        return;
      }
      setter(rows);
      toast.success('Deliverables suggested. Review and edit as needed.');
    } catch (e) {
      console.error(e);
      toast.error('Failed to suggest deliverables');
    }
  }

  const handleClientDecision = async (decision: 'APPROVE' | 'DECLINE') => {
    setIsUpdating(true);
    try {
      const res = await fetch('/api/project-proposals/acceptance-intent/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proposalId: proposal.id, decision }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({} as any));
        throw new Error(err.error || 'Failed to send response');
      }
      if (decision === 'APPROVE') {
        setLocalProposalStatus('ACCEPTED');
        toast.success('You approved the acceptance details');
      } else {
        toast.message('You declined the acceptance details');
      }
    } catch (e) {
      console.error(e);
      toast.error('Action failed');
    } finally {
      setIsUpdating(false);
    }
  };

  const parseBudgetToNumber = (value: string | undefined): number | null => {
    if (!value) return null;
    // Extract the first continuous number (handles commas, decimals)
    const numeric = value.replace(/[^0-9.]/g, "");
    if (!numeric) return null;
    const num = Number(numeric);
    return Number.isFinite(num) ? num : null;
  };

  const formatINR = (amount: number): string => {
    try {
      return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
    } catch {
      return `₹${Math.round(amount).toLocaleString("en-IN")}`;
    }
  };

  const clientBudgetNumber = useMemo(() => parseBudgetToNumber(proposal.budget), [proposal.budget]);
  const expertBudgetNumber = useMemo(() => parseBudgetToNumber(counterProposalData.budget), [counterProposalData.budget]);
  const budgetDiffInfo = useMemo(() => {
    if (!clientBudgetNumber || !expertBudgetNumber || clientBudgetNumber <= 0) return null;
    const diff = expertBudgetNumber - clientBudgetNumber;
    const pct = (diff / clientBudgetNumber) * 100;
    return { diff, pct };
  }, [clientBudgetNumber, expertBudgetNumber]);

  const displayDeliverables = useMemo(() => {
    const tryList = (arr: any): Array<{ description: string; date?: string }> | null => {
      if (!arr || !Array.isArray(arr)) return null;
      return arr.map((d: any) => ({ description: d?.description || String(d?.title || ''), date: d?.date || '' })).filter(x => x.description);
    };
    return (
      tryList((proposal as any)?.deliverables) ||
      tryList((proposal as any)?.original?.deliverables) ||
      tryList((proposal as any)?.counter?.deliverables) ||
      []
    );
  }, [proposal]);

  const handleStatusUpdate = async (status: 'ACCEPTED') => {
    setIsUpdating(true);
    try {
      console.log('Updating proposal status:', { proposalId: proposal.id, status });
      let projectData: any = null;
      
      if (onStatusUpdate) {
        try {
          await onStatusUpdate(proposal.id, status);
          // Only update local status if the callback succeeded
          setLocalProposalStatus(status);
          toast.success(`Proposal ${status.toLowerCase()} successfully`);
          
          // Fetch the created project to show in modal
          // Wait a bit for the project to be created, then fetch it
          // Try multiple times with delays to ensure project is available
          let attempts = 0;
          const maxAttempts = 5;
          const fetchProject = async (): Promise<any> => {
            try {
              // Try fetching from provider projects endpoint first (more reliable)
              const providerRes = await fetch('/api/provider/projects');
              if (providerRes.ok) {
                const providerData = await providerRes.json();
                const providerProjects = Array.isArray(providerData) ? providerData : (providerData?.projects || []);
                const newProject = providerProjects.find((p: any) => 
                  (p.projectTitle === proposal.title || p.title === proposal.title) && 
                  p.clientId === proposal.client.id &&
                  p.status === 'IN_PROGRESS'
                );
                if (newProject) {
                  return {
                    id: newProject.id,
                    title: newProject.projectTitle || newProject.title,
                    budget: newProject.budget,
                    startDate: newProject.startDate,
                    endDate: newProject.endDate,
                    status: newProject.status,
                  };
                }
              }
              
              // Fallback: try the general projects endpoint
              const projectRes = await fetch(`/api/projects?mine=true&status=IN_PROGRESS`);
              if (projectRes.ok) {
                const projectsData = await projectRes.json();
                const projects = Array.isArray(projectsData) ? projectsData : (projectsData?.projects || []);
                const newProject = projects.find((p: any) => 
                  (p.title === proposal.title || p.projectTitle === proposal.title) && 
                  (p.providerId === currentUserId || p.clientId === currentUserId) &&
                  p.status === 'IN_PROGRESS'
                );
                if (newProject) {
                  return {
                    id: newProject.id,
                    title: newProject.title || newProject.projectTitle,
                    budget: newProject.budget,
                    startDate: newProject.startDate,
                    endDate: newProject.endDate,
                    status: newProject.status,
                  };
                }
              }
            } catch (e) {
              console.error('Error fetching project:', e);
            }
            return null;
          };
          
          // Retry fetching with delays
          while (attempts < maxAttempts && !projectData) {
            if (attempts > 0) {
              // Wait before retrying (exponential backoff)
              await new Promise(resolve => setTimeout(resolve, 500 * attempts));
            }
            projectData = await fetchProject();
            attempts++;
          }
        } catch (error: any) {
          // Check if it's a billing validation error from the callback
          if (error?.requiresBillingSetup || error?.message?.includes('billing') || error?.message?.includes('Billing')) {
            const errorMessage = error?.message || error?.toString() || 'Please complete your billing and banking details before accepting projects.';
            setBillingErrorMessage(errorMessage);
            setShowBillingSetupDialog(true);
            return;
          }
          throw error;
        }
      } else {
        const res = await fetch(`/api/project-proposals/${proposal.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({} as any));
          // Check if it's a billing validation error
          if (err.requiresBillingSetup) {
            setBillingErrorMessage(err.message || 'Please complete your billing and banking details before accepting projects.');
            setShowBillingSetupDialog(true);
            return;
          }
          // If the project has already been accepted by another expert, show a clear message
          if (err.lockedProposalId || err.error === 'Project already accepted') {
            toast.error(err.message || 'This project has already been accepted by another expert and is now locked.');
            // Refresh local status from server so UI reflects the latest state
            try {
              const latestRes = await fetch(`/api/project-proposals/${proposal.id}`);
              if (latestRes.ok) {
                const latest = await latestRes.json();
                if (latest?.status && typeof latest.status === 'string') {
                  setLocalProposalStatus(latest.status as any);
                }
              }
            } catch {
              // ignore refresh errors
            }
            return;
          }
          throw new Error(err.error || 'Failed to update');
        }
        const responseData = await res.json();
        setLocalProposalStatus(status);
        toast.success(`Proposal ${status.toLowerCase()} successfully`);
        
        // Get project data from response if available
        if (responseData.project) {
          projectData = responseData.project;
        } else {
          // Try to fetch the project
          try {
            const projectRes = await fetch(`/api/projects?mine=true&status=IN_PROGRESS`);
            if (projectRes.ok) {
              const projectsData = await projectRes.json();
              const projects = Array.isArray(projectsData) ? projectsData : (projectsData?.projects || []);
              const newProject = projects.find((p: any) => 
                p.title === proposal.title && 
                (p.providerId === currentUserId || p.clientId === currentUserId)
              );
              if (newProject) {
                projectData = newProject;
              }
            }
          } catch (e) {
            console.error('Error fetching project:', e);
          }
        }
      }
      
      // NOTE: Commencement modal is now opened by the provider dashboard layout
      // in response to backend state + Pusher events. We no longer open it here
      // to avoid duplicate popups in the deployed app.
    } catch (error) {
      console.error('Error updating proposal status:', error);
      toast.error('Failed to update proposal status');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRequestClarification = async () => {
    if (!onRequestClarification || !clarificationMessage.trim()) return;

    setIsUpdating(true);
    try {
      await onRequestClarification(proposal.id, clarificationMessage);
      toast.success('Clarification request sent successfully');
      setClarificationMessage("");
      setShowClarificationForm(false);
    } catch (error) {
      console.error('Error requesting clarification:', error);
      toast.error('Failed to send clarification request');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCounterProposal = async () => {
    if (!onCounterProposal || !counterProposalData.title.trim()) {
      toast.error("Missing project title");
      return;
    }

    const validDeliverables = counterDeliverables.filter(d => d.description.trim() && d.date);
    if (validDeliverables.length === 0) {
      toast.error("Add at least one deliverable with a date");
      return;
    }

    setIsUpdating(true);
    try {
      // Ensure budget is sent in INR format if provided
      const parsedBudget = parseBudgetToNumber(counterProposalData.budget);
      const budgetInInr = parsedBudget ? formatINR(parsedBudget) : counterProposalData.budget;
      await onCounterProposal(proposal.id, { ...counterProposalData, budget: budgetInInr, deliverables: validDeliverables });
      toast.success('Counter proposal sent successfully');
      setCounterProposalData({
        title: "",
        timeline: "",
        budget: "",
        counterMessage: "",
        techStack: "",
        hoursPerWeek: "",
        preferredStartDate: "",
        availabilityNote: "",
      });
      setCounterDeliverables([{ description: "", date: "" }]);
      setShowCounterProposalForm(false);
    } catch (error) {
      console.error('Error sending counter proposal:', error);
      toast.error('Failed to send counter proposal');
    } finally {
      setIsUpdating(false);
    }
  };

  const canUpdateStatus = !isOwnMessage && 
    currentUserId === proposal.provider.id && 
    localProposalStatus === 'PENDING' &&
    currentUserRole === 'PROVIDER';


  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACCEPTED':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'REJECTED':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-white/10 text-white border-white/10';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ACCEPTED':
        return <Check className="h-3 w-3" />;
      case 'REJECTED':
        return <X className="h-3 w-3" />;
      default:
        return <Clock className="h-3 w-3" />;
    }
  };

  const handleSendAcceptanceIntent = async () => {
    const validDeliverables = acceptanceDeliverables.filter(d => d.description.trim() && d.date);
    if (validDeliverables.length === 0) {
      toast.error("Add at least one deliverable with a date");
      return;
    }

    setIsUpdating(true);
    try {
      const response = await fetch('/api/project-proposals/acceptance-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originalProposalId: proposal.id,
          deliverables: validDeliverables,
          availability: acceptanceAvailability,
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        // Check if it's a billing validation error
        if (error.requiresBillingSetup) {
          setBillingErrorMessage(error.message || 'Please complete your billing and banking details before accepting projects.');
          setShowBillingSetupDialog(true);
          return;
        }
        throw new Error(error.error || 'Failed to send acceptance details');
      }

      toast.success('Sent to client for approval');
      setShowAcceptanceForm(false);
    } catch (error) {
      console.error('Error sending acceptance intent:', error);
      toast.error('Failed to send acceptance details');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <>
      <div className={`flex w-full ${isOwnMessage ? 'justify-end' : 'justify-start'} mb-1`}>
        <div className={`max-w-[85%] sm:max-w-lg flex flex-col ${isOwnMessage ? 'items-end' : 'items-start'}`}>
          {/* Sender label - always visible on mobile */}
          <div className={`text-[10px] sm:text-xs mb-0.5 px-2 ${isOwnMessage ? 'text-right' : 'text-left'} text-zinc-400`}>
            {isOwnMessage ? 'You' : (proposal.provider.name || 'Expert')}
          </div>
          
          <Card className={`w-full border-2 shadow-lg hover:shadow-xl transition-all duration-200 cursor-pointer overflow-hidden ${
            localProposalStatus === 'ACCEPTED' ? (isOwnMessage ? 'border-blue-400/30 bg-blue-500/20 text-white' : 'border-emerald-500/30 bg-emerald-500/20 text-white') :
            localProposalStatus === 'REJECTED' ? (isOwnMessage ? 'border-blue-400/30 bg-blue-500/20 text-white' : 'border-red-500/30 bg-red-500/20 text-white') :
            isOwnMessage ? 'border-blue-300/40 bg-blue-400/30 text-white' : 'border-white/10 bg-zinc-800/50 text-white'
          } ${isOwnMessage ? 'rounded-2xl rounded-br-sm' : 'rounded-2xl rounded-bl-sm'}`} onClick={() => setShowFullProposal(true)}>
      <CardHeader className="pb-2 sm:pb-3 px-3 sm:px-6 pt-3 sm:pt-6">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <div className={`p-1.5 sm:p-2 rounded-lg flex-shrink-0 border ${
              isOwnMessage ? 'bg-blue-400/30 border-blue-300/40' : 'bg-white/10 border-white/10'
            }`}>
              <FileText className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <CardTitle className="text-sm sm:text-base font-semibold truncate text-white">Project Proposal</CardTitle>
              <p className={`text-[10px] sm:text-xs ${
                isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
              }`}>Click to view full details</p>
            </div>
          </div>
          <Badge 
            variant="outline" 
            className={`text-[10px] sm:text-xs font-medium flex-shrink-0 ${getStatusColor(localProposalStatus)}`}
          >
            <div className="flex items-center gap-1">
              {getStatusIcon(localProposalStatus)}
              <span className="hidden sm:inline">{localProposalStatus}</span>
            </div>
          </Badge>
        </div>
        <div className="mt-2 sm:mt-3">
          <h3 className="text-base sm:text-lg font-bold mb-1.5 sm:mb-2 break-words overflow-hidden text-white">{proposal.title}</h3>
          <div className={`flex items-center gap-2 sm:gap-4 text-xs sm:text-sm flex-wrap ${
            isOwnMessage ? 'text-blue-200' : 'text-zinc-400'
          }`}>
            <div className="flex items-center gap-1 min-w-0">
              <User className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
              <span className="truncate text-[10px] sm:text-xs">{isOwnMessage ? proposal.provider.name : proposal.client.name}</span>
            </div>
            <div className="flex items-center gap-1 min-w-0">
              <Clock className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
              <span className="truncate text-[10px] sm:text-xs">{new Date(proposal.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 sm:space-y-4 px-3 sm:px-6 pb-3 sm:pb-6">
        {/* Description Preview */}
        <div className="overflow-hidden">
          <p className={`text-xs sm:text-sm line-clamp-3 leading-relaxed break-words overflow-hidden ${
            isOwnMessage ? 'text-blue-200' : 'text-zinc-300'
          }`}>
            {proposal.description}
          </p>
        </div>

        {/* Key Information Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4">
          {proposal.timeline && (
            <div className={`rounded-lg p-2 sm:p-3 border ${
              isOwnMessage 
                ? 'bg-blue-400/30 border-blue-300/40' 
                : 'bg-white/10 border-white/10'
            }`}>
              <div className="flex items-center gap-1.5 sm:gap-2 mb-1 text-blue-200">
                <Clock className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0 text-white" />
                <span className="text-[10px] sm:text-xs font-medium">Timeline</span>
              </div>
              <p className="text-xs sm:text-sm font-semibold break-words overflow-hidden text-white">{proposal.timeline}</p>
            </div>
          )}
          {proposal.budget && (
            <div className={`rounded-lg p-2 sm:p-3 border ${
              isOwnMessage 
                ? 'bg-blue-400/30 border-blue-300/40' 
                : 'bg-white/10 border-white/10'
            }`}>
              <div className="flex items-center gap-1.5 sm:gap-2 mb-1 text-blue-200">
                <DollarSign className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0 text-white" />
                <span className="text-[10px] sm:text-xs font-medium">Budget</span>
              </div>
              <p className="text-xs sm:text-sm font-semibold break-words overflow-hidden text-white">{proposal.budget}</p>
            </div>
          )}
        </div>

        {/* Counter Proposal Highlights */}
        {/** When message payload marks a counter proposal, show a box of changes and availability if present */}
        {/** We infer counter by presence of fields on message content (passed through via parent) */}
        {/** Render only if any counter-specific fields exist */}
        {(proposal as any)?.original || (proposal as any)?.counter || (proposal as any)?.availability ? (
          <div className={`rounded-lg border p-3 ${
            isOwnMessage 
              ? 'border-blue-400/30 bg-blue-500/20' 
              : 'border-white/10 bg-white/10'
          }`}>
            <div 
              className={`flex items-center justify-between cursor-pointer rounded-md p-2 -m-2 transition-colors ${
                isOwnMessage 
                  ? 'hover:bg-blue-400/40' 
                  : 'hover:bg-white/20'
              }`}
              onClick={() => setShowCounterProposalDetails(!showCounterProposalDetails)}
            >
              <div className="flex items-center gap-2">
                <MessageSquare className={`h-4 w-4 ${
                  'text-white'
                }`} />
                <span className={`text-sm font-semibold ${
                  'text-white'
                }`}>Proposal Details</span>
              </div>
              {showCounterProposalDetails ? (
                <ChevronUp className={`h-4 w-4 ${
                  'text-white'
                }`} />
              ) : (
                <ChevronDown className={`h-4 w-4 ${
                  'text-white'
                }`} />
              )}
            </div>
            
            {!showCounterProposalDetails && (
              <div className={`mt-2 text-xs ${
                isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
              }`}>
                Click to view detailed proposal information
              </div>
            )}
            
            {showCounterProposalDetails && (
              <div className="mt-3 space-y-3">

            {(proposal as any)?.original && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className={`rounded-md border p-3 ${
                  isOwnMessage 
                    ? 'bg-blue-400/30 border-blue-300/40' 
                    : 'bg-white/10 border-white/10'
                }`}>
                  <div className={`text-xs mb-1 ${
                    isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                  }`}>Original Description</div>
                  <div className={`text-sm whitespace-pre-wrap ${
                    'text-white'
                  }`}>{(proposal as any).original?.description || '-'}</div>
                </div>
                <div className={`rounded-md border p-3 ${
                  isOwnMessage 
                    ? 'bg-blue-400/30 border-blue-300/40' 
                    : 'bg-white/10 border-white/10'
                }`}>
                  <div className={`text-xs mb-1 ${
                    isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                  }`}>Original Timeline</div>
                  <div className={`text-sm ${
                    'text-white'
                  }`}>{(proposal as any).original?.timeline || '-'}</div>
                </div>
                <div className={`rounded-md border p-3 ${
                  isOwnMessage 
                    ? 'bg-blue-400/30 border-blue-300/40' 
                    : 'bg-white/10 border-white/10'
                }`}>
                  <div className={`text-xs mb-1 ${
                    isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                  }`}>Original Budget</div>
                  <div className={`text-sm ${
                    'text-white'
                  }`}>{(proposal as any).original?.budget || '-'}</div>
                </div>
                {(proposal as any).original?.domains && (proposal as any).original.domains.length > 0 && (
                  <div className={`rounded-md border p-3 ${
                  isOwnMessage 
                    ? 'bg-blue-400/30 border-blue-300/40' 
                    : 'bg-white/10 border-white/10'
                }`}>
                    <div className={`text-xs mb-1 ${
                    isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                  }`}>Original Domains</div>
                    <div className={`text-sm ${
                    'text-white'
                  }`}>{(proposal as any).original.domains.join(', ')}</div>
                  </div>
                )}
                {(proposal as any).original?.roles && (proposal as any).original.roles.length > 0 && (
                  <div className={`rounded-md border p-3 ${
                  isOwnMessage 
                    ? 'bg-blue-400/30 border-blue-300/40' 
                    : 'bg-white/10 border-white/10'
                }`}>
                    <div className={`text-xs mb-1 ${
                    isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                  }`}>Original Roles</div>
                    <div className={`text-sm ${
                    'text-white'
                  }`}>{(proposal as any).original.roles.join(', ')}</div>
                  </div>
                )}
                {(proposal as any).original?.deliverables && (proposal as any).original.deliverables.length > 0 && (
                  <div className={`rounded-md border p-3 md:col-span-2 ${
                    isOwnMessage 
                      ? 'bg-blue-400/30 border-blue-300/40' 
                      : 'bg-white/10 border-white/10'
                  }`}>
                    <div className={`text-xs mb-2 ${
                      isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                    }`}>Original Deliverables</div>
                    <div className="space-y-2">
                      {(proposal as any).original.deliverables.map((d: any, idx: number) => (
                        <div key={idx} className="flex items-center justify-between text-sm">
                          <span className={isOwnMessage ? 'text-black' : 'text-white'}>{d.description}</span>
                          <span className={isOwnMessage ? 'text-zinc-600' : 'text-zinc-400'}>{d.date}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {(proposal as any).original?.projectDescription && (
                  <div className={`rounded-md border p-3 md:col-span-2 ${
                    isOwnMessage 
                      ? 'bg-blue-400/30 border-blue-300/40' 
                      : 'bg-white/10 border-white/10'
                  }`}>
                    <div className={`text-xs mb-1 ${
                    isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                  }`}>Original Project Details</div>
                    <div className={`text-sm ${
                    'text-white'
                  } whitespace-pre-wrap`}>{(proposal as any).original.projectDescription}</div>
                  </div>
                )}
              </div>
            )}

            {(proposal as any)?.counter && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className={`rounded-md border p-3 ${
                  isOwnMessage 
                    ? 'bg-blue-400/30 border-blue-300/40' 
                    : 'bg-white/10 border-white/10'
                }`}>
                  <div className={`text-xs mb-1 ${
                    isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                  }`}>Description</div>
                  <div className={`text-sm ${
                    'text-white'
                  } whitespace-pre-wrap`}>{(proposal as any).counter?.description || '-'}</div>
                </div>
                <div className={`rounded-md border p-3 ${
                  isOwnMessage 
                    ? 'bg-blue-400/30 border-blue-300/40' 
                    : 'bg-white/10 border-white/10'
                }`}>
                  <div className={`text-xs mb-1 ${
                    isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                  }`}>Timeline</div>
                  <div className={`text-sm ${
                    'text-white'
                  }`}>{(proposal as any).counter?.timeline || '-'}</div>
                </div>
                <div className={`rounded-md border p-3 ${
                  isOwnMessage 
                    ? 'bg-blue-400/30 border-blue-300/40' 
                    : 'bg-white/10 border-white/10'
                }`}>
                  <div className={`text-xs mb-1 ${
                    isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                  }`}>Budget</div>
                  <div className={`text-sm ${
                    'text-white'
                  }`}>{(proposal as any).counter?.budget || '-'}</div>
                </div>
                {(proposal as any).counter?.techStack && (
                  <div className={`rounded-md border p-3 md:col-span-2 ${
                    isOwnMessage 
                      ? 'bg-blue-400/30 border-blue-300/40' 
                      : 'bg-white/10 border-white/10'
                  }`}>
                    <div className={`text-xs mb-1 ${
                    isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                  }`}>Tech Stack</div>
                    <div className={`text-sm ${
                    'text-white'
                  }`}>{(proposal as any).counter?.techStack}</div>
                  </div>
                )}
                {Array.isArray((proposal as any).counter?.deliverables) && (proposal as any).counter?.deliverables.length > 0 && (
                  <div className={`rounded-md border p-3 md:col-span-2 ${
                    isOwnMessage 
                      ? 'bg-blue-400/30 border-blue-300/40' 
                      : 'bg-white/10 border-white/10'
                  }`}>
                    <div className={`text-xs mb-2 ${
                      isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                    }`}>Deliverables</div>
                    <div className="space-y-2">
                      {(proposal as any).counter.deliverables.map((d: any, idx: number) => (
                        <div key={idx} className="flex items-center justify-between text-sm">
                          <span className={isOwnMessage ? 'text-black' : 'text-white'}>{d.description}</span>
                          <span className={isOwnMessage ? 'text-zinc-600' : 'text-zinc-400'}>{d.date}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {(proposal as any)?.availability && (
              <div className={`rounded-md border p-3 ${
                isOwnMessage 
                  ? 'bg-blue-400/30 border-blue-300/40' 
                  : 'bg-white/10 border-white/10'
              }`}>
                <div className={`text-xs mb-2 ${
                  isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                }`}>Availability</div>
                <div className={`grid grid-cols-1 md:grid-cols-3 gap-2 text-sm ${
                  'text-white'
                }`}>
                  <div>
                    <div className={`text-xs ${
                      isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                    }`}>Hours/Week</div>
                    <div>{(proposal as any).availability?.hoursPerWeek || '-'}</div>
                  </div>
                  <div>
                    <div className={`text-xs ${
                      isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                    }`}>Preferred Start</div>
                    <div>{(proposal as any).availability?.preferredStartDate || '-'}</div>
                  </div>
                  <div>
                    <div className={`text-xs ${
                      isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                    }`}>Note</div>
                    <div>{(proposal as any).availability?.availabilityNote || '-'}</div>
                  </div>
                </div>
              </div>
            )}
              </div>
            )}
          </div>
        ) : null}

        {/* Acceptance Intent Highlights */}
        {(proposal as any)?.isAcceptanceIntent && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-3">
            <div 
              className="flex items-center justify-between cursor-pointer hover:bg-green-100 rounded-md p-2 -m-2 transition-colors"
              onClick={() => setShowAcceptanceIntentDetails(!showAcceptanceIntentDetails)}
            >
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-600" />
                <span className="text-sm font-semibold text-green-800">Acceptance Intent Details</span>
              </div>
              {showAcceptanceIntentDetails ? (
                <ChevronUp className="h-4 w-4 text-green-600" />
              ) : (
                <ChevronDown className="h-4 w-4 text-green-600" />
              )}
            </div>
            
            {!showAcceptanceIntentDetails && (
              <div className="mt-2 text-xs text-green-700">
                Click to view proposed deliverables and availability details
              </div>
            )}
            
            {showAcceptanceIntentDetails && (
              <div className="mt-3 space-y-3">

            {(proposal as any)?.deliverables && Array.isArray((proposal as any).deliverables) && (proposal as any).deliverables.length > 0 && (
              <div className={`rounded-md border p-3 ${
                isOwnMessage 
                  ? 'bg-blue-400/30 border-blue-300/40' 
                  : 'bg-white/10 border-white/10'
              }`}>
                <div className={`text-xs mb-2 ${
                  isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                }`}>Deliverables</div>
                <div className="space-y-2">
                  {(proposal as any).deliverables.map((d: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between text-sm">
                      <span className={isOwnMessage ? 'text-black' : 'text-white'}>{d.description}</span>
                      <span className={isOwnMessage ? 'text-zinc-600' : 'text-zinc-400'}>{d.date}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(proposal as any)?.availability && (
              <div className={`rounded-md border p-3 ${
                isOwnMessage 
                  ? 'bg-blue-400/30 border-blue-300/40' 
                  : 'bg-white/10 border-white/10'
              }`}>
                <div className={`text-xs mb-2 ${
                  isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                }`}>Availability</div>
                <div className={`grid grid-cols-1 md:grid-cols-3 gap-2 text-sm ${
                  'text-white'
                }`}>
                  <div>
                    <div className={`text-xs ${
                      isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                    }`}>Hours/Week</div>
                    <div>{(proposal as any).availability?.hoursPerWeek || '-'}</div>
                  </div>
                  <div>
                    <div className={`text-xs ${
                      isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                    }`}>Preferred Start</div>
                    <div>{(proposal as any).availability?.preferredStartDate || '-'}</div>
                  </div>
                  <div>
                    <div className={`text-xs ${
                      isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                    }`}>Note</div>
                    <div>{(proposal as any).availability?.availabilityNote || '-'}</div>
                  </div>
                </div>
              </div>
            )}
              </div>
            )}

          </div>
        )}

        {/* Client Approval Buttons for Acceptance Intent */}
        {(proposal as any)?.isAcceptanceIntent && (() => {
          console.log('Debug approval buttons:', {
            currentUserId,
            clientId: proposal.client.id,
            isClient: currentUserId === proposal.client.id,
            status: localProposalStatus,
            isPending: localProposalStatus === 'PENDING',
            isOwnMessage,
            isAcceptanceIntent: (proposal as any)?.isAcceptanceIntent,
            shouldShow: currentUserId === proposal.client.id && localProposalStatus === 'PENDING' && !isOwnMessage && (proposal as any)?.isAcceptanceIntent
          });
          return currentUserId === proposal.client.id && localProposalStatus === 'PENDING' && !isOwnMessage;
        })() && (
          <div className="mt-3 flex gap-2">
            <Button
              size="sm"
              className="bg-green-600 hover:bg-green-700 text-white"
              onClick={(e) => { e.stopPropagation(); handleClientDecision('APPROVE'); }}
              disabled={isUpdating}
            >
              <Check className="h-3 w-3 mr-1" /> Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-red-600 border-red-300 bg-white hover:bg-red-50"
              onClick={(e) => { e.stopPropagation(); handleClientDecision('DECLINE'); }}
              disabled={isUpdating}
            >
              <X className="h-3 w-3 mr-1" /> Decline
            </Button>
          </div>
        )}

        {/* Deliverables Preview */}
        {proposal.deliverables && proposal.deliverables.length > 0 && (
          <div className="bg-white/60 rounded-lg p-3 border border-gray-200">
            <div className="flex items-center gap-2 text-gray-700 mb-2">
              <Target className="h-4 w-4 text-purple-600" />
              <span className="text-xs font-medium">Key Deliverables</span>
            </div>
            <div className="space-y-1">
              {proposal.deliverables.slice(0, 2).map((deliverable, index) => (
                <div key={index} className="text-xs text-gray-600 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-purple-400 rounded-full"></div>
                  <span className="break-words overflow-hidden">{deliverable.description}</span>
                </div>
              ))}
              {proposal.deliverables.length > 2 && (
                <p className="text-xs text-gray-500 italic">
                  +{proposal.deliverables.length - 2} more deliverables
                </p>
              )}
            </div>
          </div>
        )}

        {/* Click to View Full Details */}
        <div className="flex items-center justify-center pt-2 border-t border-gray-200">
          <div className="flex items-center gap-2 text-blue-600 hover:text-blue-700 transition-colors">
            <ExternalLink className="h-4 w-4 flex-shrink-0" />
            <span className="text-sm font-medium break-words overflow-hidden">Click to view full proposal details</span>
            <ChevronDown className="h-4 w-4 flex-shrink-0" />
          </div>
        </div>

        {/* Action Buttons */}
        {canUpdateStatus && (
          <div className="space-y-3 pt-2 border-t">
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => handleStatusUpdate('ACCEPTED')}
                disabled={isUpdating}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white"
              >
                <Check className="h-3 w-3 mr-1" />
                Accept
              </Button>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setCounterProposalData(prev => ({ ...prev, title: proposal.title }));
                  setShowCounterProposalForm(true);
                }}
                disabled={isUpdating}
                className="flex-1 text-purple-600 border-purple-300 bg-white hover:bg-purple-50"
              >
                <MessageSquare className="h-3 w-3 mr-1" />
                Counter Proposal
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowClarificationForm(true)}
                disabled={isUpdating}
                className="flex-1 text-blue-600 border-blue-300 bg-white hover:bg-blue-50"
              >
                <HelpCircle className="h-3 w-3 mr-1" />
                Ask for Clarification
              </Button>
            </div>
          </div>
        )}

        {/* Status Message */}
        {localProposalStatus !== 'PENDING' && (
          <div className={`text-xs p-2 rounded ${
            localProposalStatus === 'ACCEPTED' ? 'bg-green-100 text-green-800' :
            'bg-red-100 text-red-800'
          }`}>
            <div className="flex items-center gap-1">
              {getStatusIcon(localProposalStatus)}
              <span>
                Proposal {localProposalStatus.toLowerCase()} by{' '}
                {localProposalStatus === 'ACCEPTED' ? proposal.provider.name : proposal.client.name}
              </span>
            </div>
          </div>
        )}

        {/* Timestamp */}
        <div className="text-[10px] sm:text-xs text-gray-500 text-center pt-2 border-t">
          {new Date(proposal.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </CardContent>
    </Card>
        </div>
      </div>

    {/* Clarification Request Dialog */}
    <Dialog open={showClarificationForm} onOpenChange={setShowClarificationForm}>
      <DialogContent className="max-w-md bg-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-blue-600" />
            Request Clarification
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Ask the client for more details about this project proposal. Your message will be sent as a regular chat message.
          </p>
          <Textarea
            placeholder="What specific details would you like clarified about this project?"
            value={clarificationMessage}
            onChange={(e) => setClarificationMessage(e.target.value)}
            className="min-h-[100px]"
          />
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setShowClarificationForm(false)}
            disabled={isUpdating}
          >
            Cancel
          </Button>
          <Button
            onClick={handleRequestClarification}
            disabled={!clarificationMessage.trim() || isUpdating}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Send Request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Full Proposal Details Modal */}
    <Dialog open={showFullProposal} onOpenChange={setShowFullProposal}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white border border-gray-200 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 text-xl">
            <div className="p-2 rounded-lg bg-blue-100">
              <FileText className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <span>Project Proposal Details</span>
              <div className="flex items-center gap-2 mt-1">
                <Badge 
                  variant="outline" 
                  className={`text-sm ${getStatusColor(localProposalStatus)}`}
                >
                  <div className="flex items-center gap-1">
                    {getStatusIcon(localProposalStatus)}
                    {localProposalStatus}
                  </div>
                </Badge>
                <span className="text-sm text-gray-500">
                  Created {new Date(proposal.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Project Overview */}
          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">{proposal.title}</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">Project Description</h4>
                  <p className="text-gray-600 leading-relaxed whitespace-pre-wrap">
                    {proposal.description}
                  </p>
                </div>
                {proposal.projectDescription && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-2">Detailed Project Description</h4>
                    <p className="text-gray-600 leading-relaxed whitespace-pre-wrap">
                      {proposal.projectDescription}
                    </p>
                  </div>
                )}
              </div>
              <div className="space-y-4">
                <div className="bg-white rounded-lg p-4 border border-gray-200">
                  <div className="flex items-center gap-2 text-gray-700 mb-2">
                    <User className="h-5 w-5 text-purple-600" />
                    <span className="font-semibold">Proposal From</span>
                  </div>
                  <p className="text-gray-900 font-medium">{proposal.provider.name}</p>
                  <p className="text-sm text-gray-600">{proposal.provider.email}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Project Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Timeline & Duration */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="flex items-center gap-2 text-gray-700 mb-2">
                <Clock className="h-5 w-5 text-blue-600" />
                <span className="font-semibold">Timeline</span>
              </div>
              {proposal.timeline && (
                <p className="text-gray-900 font-medium mb-2">{proposal.timeline}</p>
              )}
              {proposal.duration && (
                <p className="text-sm text-gray-600">Duration: {proposal.duration}</p>
              )}
              {proposal.startDate && (
                <p className="text-sm text-gray-600">Start: {new Date(proposal.startDate).toLocaleDateString()}</p>
              )}
              {proposal.endDate && (
                <p className="text-sm text-gray-600">End: {new Date(proposal.endDate).toLocaleDateString()}</p>
              )}
            </div>

            {/* Budget */}
            {proposal.budget && (
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <div className="flex items-center gap-2 text-gray-700 mb-2">
                  <DollarSign className="h-5 w-5 text-green-600" />
                  <span className="font-semibold">Budget</span>
                </div>
                <p className="text-gray-900 font-medium text-lg">{proposal.budget}</p>
              </div>
            )}

            {/* Engagement Model */}
            {proposal.engagementModel && (
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <div className="flex items-center gap-2 text-gray-700 mb-2">
                  <Briefcase className="h-5 w-5 text-orange-600" />
                  <span className="font-semibold">Engagement</span>
                </div>
                <p className="text-gray-900 font-medium">{proposal.engagementModel}</p>
              </div>
            )}

            {/* Expertise Level */}
            {proposal.expertiseLevel && (
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <div className="flex items-center gap-2 text-gray-700 mb-2">
                  <Star className="h-5 w-5 text-yellow-600" />
                  <span className="font-semibold">Expertise Level</span>
                </div>
                <p className="text-gray-900 font-medium capitalize">{proposal.expertiseLevel}</p>
              </div>
            )}

            {/* Company Information */}
            {(proposal.companyName || proposal.companyWebsite || proposal.companyRole) && (
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <div className="flex items-center gap-2 text-gray-700 mb-2">
                  <Building className="h-5 w-5 text-indigo-600" />
                  <span className="font-semibold">Company Info</span>
                </div>
                {proposal.companyName && (
                  <p className="text-gray-900 font-medium">{proposal.companyName}</p>
                )}
                {proposal.companyRole && (
                  <p className="text-sm text-gray-600">Role: {proposal.companyRole}</p>
                )}
                {proposal.companyWebsite && (
                  <a 
                    href={proposal.companyWebsite} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
                  >
                    <Globe className="h-3 w-3" />
                    {proposal.companyWebsite}
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Domains & Roles */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Domains */}
            {proposal.domains && proposal.domains.length > 0 && (
              <div className="bg-white rounded-lg border border-gray-200">
                <div className="p-4 border-b border-gray-200">
                  <div className="flex items-center gap-2 text-gray-700">
                    <Layers className="h-5 w-5 text-purple-600" />
                    <h3 className="font-semibold">Project Domains</h3>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex flex-wrap gap-2">
                    {proposal.domains.map((domain, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {domain}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Roles */}
            {proposal.roles && proposal.roles.length > 0 && (
              <div className="bg-white rounded-lg border border-gray-200">
                <div className="p-4 border-b border-gray-200">
                  <div className="flex items-center gap-2 text-gray-700">
                    <Users className="h-5 w-5 text-blue-600" />
                    <h3 className="font-semibold">Required Roles</h3>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex flex-wrap gap-2">
                    {proposal.roles.map((role, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {role}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Deliverables Section */}
          {displayDeliverables.length > 0 && (
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center gap-2 text-gray-700">
                  <Target className="h-5 w-5 text-purple-600" />
                  <h3 className="text-lg font-semibold">Project Deliverables</h3>
                </div>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {displayDeliverables.map((deliverable, index) => (
                    <div key={index} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-semibold text-purple-600">{index + 1}</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                          <Calendar className="h-4 w-4" />
                          <span className="font-medium">{deliverable.date}</span>
                        </div>
                      </div>
                      <p className="text-gray-700 leading-relaxed ml-11">
                        {deliverable.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {canUpdateStatus && (
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Proposal Actions</h3>
              <div className="flex gap-3">
                <Button
                  onClick={() => {
                    setShowFullProposal(false);
                    handleStatusUpdate('ACCEPTED');
                  }}
                  disabled={isUpdating}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                >
                  <Check className="h-4 w-4 mr-2" />
                  Accept Proposal
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowFullProposal(false);
                    setShowClarificationForm(true);
                  }}
                  disabled={isUpdating}
                  className="flex-1 text-blue-600 border-blue-300 bg-white hover:bg-blue-50"
                >
                  <HelpCircle className="h-4 w-4 mr-2" />
                  Request Clarification
                </Button>
              </div>
            </div>
          )}

          {/* Status Message */}
          {localProposalStatus !== 'PENDING' && (
            <div className={`rounded-lg p-4 ${
              localProposalStatus === 'ACCEPTED' ? 'bg-green-50 border border-green-200' :
              'bg-red-50 border border-red-200'
            }`}>
              <div className="flex items-center gap-2">
                {getStatusIcon(localProposalStatus)}
                <span className={`font-medium ${
                  localProposalStatus === 'ACCEPTED' ? 'text-green-800' : 'text-red-800'
                }`}>
                  Proposal {localProposalStatus.toLowerCase()} by{' '}
                  {localProposalStatus === 'ACCEPTED' ? proposal.provider.name : proposal.client.name}
                </span>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>

    {/* Counter Proposal Dialog */}
    <Dialog open={showCounterProposalForm} onOpenChange={setShowCounterProposalForm}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-purple-600" />
            Send Proposal
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Propose modifications to the original project requirements. This will create a new proposal for the client to review.
          </p>
          
          <div className="grid gap-4">
            <div className="grid gap-1">
              <Label htmlFor="counter-title">Project Title</Label>
              <div className="text-base font-semibold text-gray-900" id="counter-title">
                {proposal.title}
              </div>
            </div>
            
            {/* Removed description field as per requirements */}
            
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="counter-timeline">Timeline</Label>
                <Input
                  id="counter-timeline"
                  placeholder="e.g., 2-3 weeks, 1 month"
                  value={counterProposalData.timeline}
                  onChange={(e) => setCounterProposalData(prev => ({ ...prev, timeline: e.target.value }))}
                />
              </div>
            <div className="grid gap-2">
              <Label htmlFor="counter-budget">Budget (INR)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₹</span>
                <Input
                  id="counter-budget"
                  inputMode="numeric"
                  placeholder="e.g., 500000"
                  className="pl-7"
                  value={counterProposalData.budget}
                  onChange={(e) => {
                    // Allow only digits (and optional dot), but keep raw to avoid cursor jumps
                    const next = e.target.value.replace(/[^0-9.]/g, '');
                    setCounterProposalData(prev => ({ ...prev, budget: next }));
                  }}
                />
              </div>
              {clientBudgetNumber && expertBudgetNumber && budgetDiffInfo && (
                <p className="text-xs text-gray-600">
                  Client budget: {formatINR(clientBudgetNumber)} · Your bid: {formatINR(expertBudgetNumber)} · {
                    budgetDiffInfo.pct === 0
                      ? 'same as client'
                      : budgetDiffInfo.pct > 0
                        ? `${Math.abs(budgetDiffInfo.pct).toFixed(0)}% higher`
                        : `${Math.abs(budgetDiffInfo.pct).toFixed(0)}% lower`
                  }
                </p>
              )}
            </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="counter-techstack">Tech Stack / Tools (optional)</Label>
              <Input
                id="counter-techstack"
                placeholder="e.g., React, Node.js, PostgreSQL, AWS"
                value={counterProposalData.techStack}
                onChange={(e) => setCounterProposalData(prev => ({ ...prev, techStack: e.target.value }))}
              />
              <p className="text-xs text-gray-500">Comma-separated list. Update if you propose different technologies.</p>
            </div>

            {/* Deliverables for counter proposal */}
            <div className="space-y-3">
              <Label>Deliverables</Label>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => suggestDeliverables(setCounterDeliverables)}
                  >
                    Suggest deliverables
                  </Button>
                  <span className="text-xs text-gray-500">AI will pre-fill up to 5 items</span>
                </div>
                {counterDeliverables.map((d, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <Input
                      className="flex-1"
                      placeholder={`Deliverable ${idx + 1}`}
                      value={d.description}
                      onChange={(e) => {
                        const next = [...counterDeliverables];
                        next[idx] = { ...next[idx], description: e.target.value };
                        setCounterDeliverables(next);
                      }}
                    />
                    <Input
                      className="w-40"
                      type="date"
                      value={d.date}
                      onChange={(e) => {
                        const next = [...counterDeliverables];
                        next[idx] = { ...next[idx], date: e.target.value };
                        setCounterDeliverables(next);
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-20 flex-shrink-0"
                      onClick={() => setCounterDeliverables(prev => prev.filter((_, i) => i !== idx))}
                      disabled={counterDeliverables.length === 1}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCounterDeliverables(prev => [...prev, { description: "", date: "" }])}
                  >
                    Add Deliverable
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="counter-hours">Hours per week</Label>
                <Input
                  id="counter-hours"
                  inputMode="numeric"
                  placeholder="e.g., 20"
                  value={counterProposalData.hoursPerWeek}
                  onChange={(e) => setCounterProposalData(prev => ({ ...prev, hoursPerWeek: e.target.value.replace(/[^0-9]/g, '') }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="counter-startdate">Preferred start date</Label>
                <Input
                  id="counter-startdate"
                  type="date"
                  value={counterProposalData.preferredStartDate}
                  onChange={(e) => setCounterProposalData(prev => ({ ...prev, preferredStartDate: e.target.value }))}
                />
              </div>
              <div className="grid gap-2 md:col-span-1 md:col-start-auto">
                <Label htmlFor="counter-availability">Availability note (optional)</Label>
                <Input
                  id="counter-availability"
                  placeholder="e.g., available afternoons, timezone IST"
                  value={counterProposalData.availabilityNote}
                  onChange={(e) => setCounterProposalData(prev => ({ ...prev, availabilityNote: e.target.value }))}
                />
              </div>
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="counter-message">Message to Client (Optional)</Label>
              <Textarea
                id="counter-message"
                placeholder="Add a personal message explaining your counter proposal..."
                value={counterProposalData.counterMessage}
                onChange={(e) => setCounterProposalData(prev => ({ ...prev, counterMessage: e.target.value }))}
                rows={3}
              />
            </div>
          </div>
        </div>
        
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setShowCounterProposalForm(false)}
            disabled={isUpdating}
          >
            Cancel
          </Button>
          <Button
            onClick={handleCounterProposal}
            disabled={
              isUpdating ||
              !counterProposalData.title.trim() ||
              counterDeliverables.filter(d => d.description.trim() && d.date).length === 0
            }
            className="bg-white text-purple-600 border-purple-300 hover:bg-purple-50"
          >
            {isUpdating ? "Sending..." : "Send Proposal"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Acceptance Details Dialog removed per new flow */}

    {/* Billing Setup Required Dialog */}
    <Dialog open={showBillingSetupDialog} onOpenChange={setShowBillingSetupDialog}>
      <DialogContent className="max-w-md bg-white opacity-100">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-orange-600">
            <AlertCircle className="h-5 w-5" />
            Billing Details Required
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            {billingErrorMessage}
          </p>
          <p className="text-sm text-gray-600">
            You need to complete your billing address and bank information in Settings before you can accept projects. This ensures we can process payments to you correctly.
          </p>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setShowBillingSetupDialog(false)}
          >
            Cancel
          </Button>
          <Button
            onClick={() => {
              window.location.href = '/provider-dashboard/settings';
            }}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Go to Settings
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    </>
  );
}
