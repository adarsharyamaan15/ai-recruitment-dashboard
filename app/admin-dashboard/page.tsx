"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef, useMemo } from "react";
import { Menu, X, Plus, ListTodo, Calendar, BarChart2, Settings, LogOut, Check, X as XIcon, Eye, Users, Archive, AlertCircle, Search, Filter, Clock, Mail, ClipboardList, User, FileText, Edit, Download, Loader2, RefreshCw, AlertTriangle, ChevronDown, ChevronUp, MessageSquare, Briefcase, DollarSign, Sparkles, Trash2, Ban } from "lucide-react";
import dynamic from "next/dynamic";

const AdminProjectsInline = dynamic(() => import('./projects/page'), { ssr: false });
const AdminUsersInline = dynamic(() => import('./users/page'), { ssr: false });
const AdminPaymentsInline = dynamic(() => import('./payments/page'), { ssr: false });
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { toast, Toaster } from "react-hot-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { format } from "date-fns";
import EditProviderProfileModal from "@/components/admin/EditProviderProfileModal";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface Provider {
  id: string;
  userId: string;
  bio: string | null;
  experience: any;
  education: any;
  socials: any[];
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
  cvUrl: string | null;
  cvContent: string | null;
  cvFileName: string | null;
  cvFileSize: number | null;
  cvUploadedAt: string | null;
  
  // Enhanced vetting fields
  coreCapability: string | null;
  positioningStatement: string | null;
  tonePreference: string | null;
  subSpecialities: string[] | null;
  industryExpertise: string[] | null;
  advisoryTypes: string[] | null;
  generalAvailability: string | null;
  timeCommitment: string | null;
  engagementType: string | null;
  rateRange: { min: number; max: number; currency: string } | null;
  languages: string[] | null;
  travelWillingness: string | null;
  mobileNumber: string | null;
  ndaAccepted: boolean | null;
  infoAccuracyAccepted: boolean | null;
  vettingStep: number | null;
  yearsOfExperience: number | null;
  profileImageUrl: string | null;
  
  user: {
    name: string | null;
    email: string;
    phone: string | null;
  };
}

interface AutoPopulateQueueItem {
  providerId: string;
  name: string;
  status: "QUEUED" | "RUNNING";
  updatedAt: string;
  attempts?: number;
  error?: string;
}

interface SupportQuery {
  id: string;
  subject: string;
  message: string;
  status: "PENDING" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  response: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  user: {
    name: string | null;
    email: string;
    phone: string | null;
  };
}

interface Client {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  createdAt: string;
  lastLoginAt: string | null;
  lastActiveAt: string | null;
  profile: {
    needs: string | null;
    onboarded: boolean;
    createdAt: string;
    requirements: {
      lookingFor: string;
      preferredSectors: string[];
      timeline: string;
      budgetRange: string;
      expertiseLevel: string;
      startDate: string;
      engagementStyle: string | null;
      industry: string | null;
      projectType: string | null;
      skills: string[];
      talentTypes: string[];
    } | null;
  };
  requirements: {
    domains: string[];
    subdomains: any;
    subdomainLevels: any;
    engagementStyle: string | null;
    industry: string | null;
    projectType: string | null;
    skills: string[];
    talentTypes: string[];
    companyName: string | null;
    companyWebsite: string | null;
    companyRole: string | null;
    duration: string | null;
    engagementModel: string | null;
    urgency: string | null;
  } | null;
  stats: {
    totalMatches: number;
    totalProjects: number;
    totalOwnedProjects: number;
  };
  recentMatches: Array<{
    id: string;
    status: string;
    createdAt: string;
    provider: {
      id: string;
      name: string | null;
      email: string;
    };
  }>;
  recentProjects: Array<{
    id: string;
    title: string;
    createdAt: string;
  }>;
}

// Helper function for status colors
function getStatusColor(status: string) {
  switch (status) {
    case 'APPROVED':
      return 'bg-green-100 text-green-800';
    case 'REJECTED':
      return 'bg-red-100 text-red-800';
    case 'ARCHIVED':
      return 'bg-gray-100 text-gray-800';
    default:
      return 'bg-yellow-100 text-yellow-800';
  }
}

// Helper function to calculate vetting form completion
function calculateVettingCompletion(provider: Provider) {
  const requiredFields = [
    { field: 'coreCapability', value: provider.coreCapability, label: 'Core Capability' },
    { field: 'positioningStatement', value: provider.positioningStatement, label: 'Positioning Statement' },
    { field: 'tonePreference', value: provider.tonePreference, label: 'Tone Preference' },
    { field: 'subSpecialities', value: provider.subSpecialities, label: 'Sub-specialities' },
    { field: 'industryExpertise', value: provider.industryExpertise, label: 'Industry Expertise' },
    { field: 'advisoryTypes', value: provider.advisoryTypes, label: 'Advisory Types' },
    { field: 'generalAvailability', value: provider.generalAvailability, label: 'General Availability' },
    { field: 'timeCommitment', value: provider.timeCommitment, label: 'Time Commitment' },
    { field: 'engagementType', value: provider.engagementType, label: 'Engagement Type' },
    { field: 'rateRange', value: provider.rateRange, label: 'Rate Range' },
    { field: 'languages', value: provider.languages, label: 'Languages' },
    { field: 'travelWillingness', value: provider.travelWillingness, label: 'Travel Willingness' },
    { field: 'mobileNumber', value: provider.mobileNumber, label: 'Mobile Number' },
    { field: 'ndaAccepted', value: provider.ndaAccepted, label: 'NDA Accepted' },
    { field: 'infoAccuracyAccepted', value: provider.infoAccuracyAccepted, label: 'Info Accuracy Accepted' },
    { 
      field: 'cv', 
      value: provider.cvContent || provider.cvUrl || provider.cvFileName, 
      label: 'CV/Resume' 
    }
  ];

  let completedFields = 0;
  const missingFields: string[] = [];

  requiredFields.forEach(({ field, value, label }) => {
    if (value && (
      (Array.isArray(value) && value.length > 0) ||
      (typeof value === 'string' && value.trim() !== '') ||
      (typeof value === 'boolean' && value === true) ||
      (typeof value === 'object' && value !== null && Object.keys(value).length > 0)
    )) {
      completedFields++;
    } else {
      missingFields.push(label);
    }
  });

  const completionPercentage = Math.round((completedFields / requiredFields.length) * 100);
  
  return {
    percentage: completionPercentage,
    completedFields,
    totalFields: requiredFields.length, // Now 17 fields instead of 19
    missingFields,
    isComplete: completionPercentage >= 100
  };
}

interface AdminEmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

// Normalize social/media URLs so they open correctly in a new tab.
// If a protocol is missing, we prefix with https:// to avoid relative URLs like example.com/link.
function normalizeSocialUrl(url: string | null | undefined): string {
  if (!url) return "#";
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  // Avoid leading slashes causing path-based URLs
  const withoutLeadingSlashes = trimmed.replace(/^\/+/, "");
  return `https://${withoutLeadingSlashes}`;
}

// Helper function to get completion color
function getCompletionColor(percentage: number) {
  if (percentage >= 100) return 'text-green-600';
  if (percentage >= 80) return 'text-blue-600';
  if (percentage >= 60) return 'text-yellow-600';
  if (percentage >= 40) return 'text-orange-600';
  return 'text-red-600';
}

// Helper function to get completion badge color
function getCompletionBadgeColor(percentage: number) {
  if (percentage >= 100) return 'bg-green-100 text-green-800';
  if (percentage >= 80) return 'bg-blue-100 text-blue-800';
  if (percentage >= 60) return 'bg-yellow-100 text-yellow-800';
  if (percentage >= 40) return 'bg-orange-100 text-orange-800';
  return 'bg-red-100 text-red-800';
}

  // Helper function to filter providers by expertise
  function filterProvidersByExpertise(providers: Provider[], filter: string) {
    if (filter === "all") return providers;
    
    return providers.filter(provider => {
      if (!provider.coreCapability) return false;
      const capability = provider.coreCapability.toLowerCase();
      const filterLower = filter.toLowerCase();
      
      switch (filterLower) {
        case 'tech':
        case 'technology':
          return capability === 'tech' || capability === 'technology';
        case 'strategy':
          return capability === 'strategy';
        case 'marketing':
          return capability === 'marketing';
        case 'finance':
        case 'finances':
          return capability === 'finance' || capability === 'finances';
        case 'creative':
          return capability === 'creative';
        case 'entrepreneurship':
          return capability === 'entrepreneurship';
        default:
          return false;
      }
    });
  }

  // Helper function to filter providers by name
  function filterProvidersByName(providers: Provider[], searchQuery: string) {
    if (!searchQuery.trim()) return providers;
    
    const query = searchQuery.toLowerCase().trim();
    const filtered = providers.filter(provider => {
      const name = provider.user.name?.toLowerCase() || '';
      const email = provider.user.email.toLowerCase();
      return name.includes(query) || email.includes(query);
    });

    // Sort results to prioritize matches that start with the query
    return filtered.sort((a, b) => {
      const nameA = a.user.name?.toLowerCase() || '';
      const nameB = b.user.name?.toLowerCase() || '';
      const emailA = a.user.email.toLowerCase();
      const emailB = b.user.email.toLowerCase();

      // Check if names start with query
      const aNameStartsWith = nameA.startsWith(query);
      const bNameStartsWith = nameB.startsWith(query);
      const aEmailStartsWith = emailA.startsWith(query);
      const bEmailStartsWith = emailB.startsWith(query);

      // Priority order: name starts with query > email starts with query > name contains query > email contains query
      if (aNameStartsWith && !bNameStartsWith) return -1;
      if (!aNameStartsWith && bNameStartsWith) return 1;
      if (aEmailStartsWith && !bEmailStartsWith && !bNameStartsWith) return -1;
      if (!aEmailStartsWith && bEmailStartsWith && !aNameStartsWith) return 1;

      // If both have same priority, sort alphabetically by name
      return nameA.localeCompare(nameB);
    });
  }

  // Helper function to get expertise color coding
  function getExpertiseColor(coreCapability: string | null) {
  if (!coreCapability) return { border: 'border-gray-300', bg: '#ffffff' };
  
  const capability = coreCapability.toLowerCase();
  switch (capability) {
    case 'tech':
    case 'technology':
      return { border: 'border-blue-400', bg: '#dbeafe' }; // blue-100
    case 'strategy':
      return { border: 'border-yellow-400', bg: '#fef3c7' }; // yellow-100
    case 'marketing':
      return { border: 'border-pink-400', bg: '#fce7f3' }; // pink-100
    case 'finances':
    case 'finance':
      return { border: 'border-green-400', bg: '#dcfce7' }; // green-100
    case 'creative':
      return { border: 'border-purple-400', bg: '#f3e8ff' }; // purple-100
    case 'entrepreneurship':
      return { border: 'border-orange-400', bg: '#fed7aa' }; // orange-100
    default:
      return { border: 'border-gray-300', bg: '#ffffff' };
  }
}

// Helper function to get field category and page information
function getFieldCategoryInfo(fieldName: string) {
  const fieldInfo: Record<string, { page: string; section: string; description: string; options?: string[] }> = {
    'Core Capability': {
      page: 'Page 1: Domain Expertise',
      section: 'Core Capability',
      description: 'Primary area of expertise',
      options: ['Technology', 'Strategy', 'Finances', 'Marketing', 'Entrepreneurship', 'Creative']
    },
    'Positioning Statement': {
      page: 'Page 1: Domain Expertise',
      section: 'Positioning Statement',
      description: 'Powerful one-liner positioning you uniquely'
    },
    'Tone Preference': {
      page: 'Page 2: Consulting Style',
      section: 'Tone Preference',
      description: 'How you prefer to communicate with clients',
      options: ['Executive', 'Analytical', 'Bold', 'Human-centered']
    },
    'Sub-specialities': {
      page: 'Page 1: Domain Expertise',
      section: 'Sub-specialities',
      description: 'Specific areas within your core capability (up to 5)'
    },
    'Industry Expertise': {
      page: 'Page 1: Domain Expertise',
      section: 'Industry Expertise',
      description: 'Industries where you have deep expertise (up to 4)',
      options: ['Aerospace', 'Automotive', 'Banking & Finance', 'Consulting', 'E-commerce', 'Energy', 'Fashion', 'Food & Beverage', 'Government', 'Healthcare', 'Insurance', 'Manufacturing', 'Media & Entertainment', 'Non-profit', 'Pharmaceuticals', 'Real Estate', 'Retail', 'Sports', 'Transportation', 'Travel & Tourism']
    },
    'Advisory Types': {
      page: 'Page 2: Consulting Style',
      section: 'Advisory Types',
      description: 'Your preferred advisory styles',
      options: ['Strategic Thinking', 'Hands-on Implementation', 'Coaching & Mentoring', 'Problem Solving', 'Workshop Facilitation', 'Technical Review', 'Due Diligence', 'Research & Analysis']
    },
    'General Availability': {
      page: 'Page 3: Engagement Preferences',
      section: 'General Availability',
      description: 'Your availability for client work',
      options: ['Part-time', 'Full-time']
    },
    'Time Commitment': {
      page: 'Page 3: Engagement Preferences',
      section: 'Time Commitment',
      description: 'Hours per week you can commit',
      options: ['Up to 5 hours', '5-10 hours', '10-20 hours', '20-30 hours', '30-40 hours', '40+ hours']
    },
    'Engagement Type': {
      page: 'Page 3: Engagement Preferences',
      section: 'Engagement Type',
      description: 'What engagement works best for you',
      options: ['Hourly', 'Weekly', 'Monthly', 'Project-based']
    },
    'Rate Range': {
      page: 'Page 3: Engagement Preferences',
      section: 'Rate Range',
      description: 'Your hourly rate range and currency'
    },
    'Languages': {
      page: 'Page 2: Consulting Style',
      section: 'Languages',
      description: 'Languages you can work in',
      options: ['English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 'Arabic', 'Chinese (Mandarin)', 'Chinese (Cantonese)', 'Japanese', 'Korean', 'Hindi', 'Other']
    },
    'Travel Willingness': {
      page: 'Page 3: Engagement Preferences',
      section: 'Travel Willingness',
      description: 'Are you willing to travel for client engagements',
      options: ['Open to Travel', 'Remote Only']
    },
    'Mobile Number': {
      page: 'Page 3: Engagement Preferences',
      section: 'Mobile Number',
      description: 'Your contact number for client communications'
    },
    'NDA Accepted': {
      page: 'Page 4: Career Journey',
      section: 'Terms Acceptance',
      description: 'Accept the terms and conditions'
    },
    'Info Accuracy Accepted': {
      page: 'Page 4: Career Journey',
      section: 'Information Accuracy',
      description: 'Confirm the accuracy of your information'
    },
    'CV/Resume': {
      page: 'Page 3: Engagement Preferences',
      section: 'Resume Upload',
      description: 'Upload your resume for client review (PDF, DOC, DOCX)'
    }
  };
  
  return fieldInfo[fieldName] || {
    page: 'Unknown',
    section: fieldName,
    description: 'Required field'
  };
}

export default function AdminDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  type CompletionSortOrder = "none" | "asc" | "desc";
  const [providers, setProviders] = useState<Provider[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingProviderId, setEditingProviderId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("pending");
  const [supportQueries, setSupportQueries] = useState<SupportQuery[]>([]);
  const [selectedQuery, setSelectedQuery] = useState<SupportQuery | null>(null);
  const [isQueryDialogOpen, setIsQueryDialogOpen] = useState(false);
  const [queryResponse, setQueryResponse] = useState("");
  const [supportFilter, setSupportFilter] = useState("all");
  const [supportSearchQuery, setSupportSearchQuery] = useState("");
  const [supportSortBy, setSupportSortBy] = useState("newest");
  const pendingSupportCount = useMemo(() =>
    supportQueries.filter(q => q.status === "PENDING").length,
    [supportQueries]
  );
  // 1. Add state for demo leads
  const [demoLeads, setDemoLeads] = useState<any[]>([]);
  const [landingSearchLeads, setLandingSearchLeads] = useState<any[]>([]);
  const [isLoadingLandingSearchLeads, setIsLoadingLandingSearchLeads] = useState(false);
  const [landingSearchFilters, setLandingSearchFilters] = useState<{
    placement: string;
    startDate: string;
    endDate: string;
  }>({ placement: "all", startDate: "", endDate: "" });
  const [selectedLandingLeadIds, setSelectedLandingLeadIds] = useState<Set<string>>(new Set());
  const [isDeletingLandingLeads, setIsDeletingLandingLeads] = useState(false);
  const [isLoadingLandingInsights, setIsLoadingLandingInsights] = useState(false);
  const [landingInsights, setLandingInsights] = useState<{
    summary: string;
    topQueries: { query: string; count: number }[];
    hourlyDistribution: { hour: string; count: number }[];
    dailyCounts: { date: string; count: number }[];
    themes?: {
      name: string;
      total: number;
      queries: { query: string; count: number }[];
    }[];
  } | null>(null);
  const [isLoadingLeads, setIsLoadingLeads] = useState(false);
  const [expandedProviders, setExpandedProviders] = useState<Set<string>>(new Set());
  const [expertiseFilter, setExpertiseFilter] = useState<string>("all");
  const [nameSearchQuery, setNameSearchQuery] = useState<string>("");
  const [exportStartDate, setExportStartDate] = useState<string>("");
  const [exportEndDate, setExportEndDate] = useState<string>("");
  const [pendingCompletionSort, setPendingCompletionSort] = useState<CompletionSortOrder>("none");
  const [approvedCompletionSort, setApprovedCompletionSort] = useState<CompletionSortOrder>("none");
  const hasFetchedDemoLeads = useRef(false);
  const hasFetchedLandingSearchLeads = useRef(false);

  // Add state for clients
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoadingClients, setIsLoadingClients] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isClientDialogOpen, setIsClientDialogOpen] = useState(false);
  const [clientSearchQuery, setClientSearchQuery] = useState<string>("");
  const [clientFilter, setClientFilter] = useState<string>("onboarded");
  const [deletingClientId, setDeletingClientId] = useState<string | null>(null);
  const hasFetchedClients = useRef(false);

  // Add state for jobs
  const [jobs, setJobs] = useState<any[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [selectedJob, setSelectedJob] = useState<any | null>(null);
  const [isJobDialogOpen, setIsJobDialogOpen] = useState(false);
  const [isDeletingJob, setIsDeletingJob] = useState<string | null>(null);
  const hasFetchedJobs = useRef(false);
  const [jobApplications, setJobApplications] = useState<Record<string, any[]>>({});
  const [emailBlacklistEntries, setEmailBlacklistEntries] = useState<
    { id: string; email: string; reason: string | null; createdAt: string; createdById: string | null }[]
  >([]);
  const [emailBlacklistLoading, setEmailBlacklistLoading] = useState(false);
  const [newBlacklistEmail, setNewBlacklistEmail] = useState("");
  const [newBlacklistReason, setNewBlacklistReason] = useState("");
  const [addingBlacklist, setAddingBlacklist] = useState(false);
  const [removingBlacklistId, setRemovingBlacklistId] = useState<string | null>(null);
  const hasFetchedEmailBlacklist = useRef(false);
  const [jobApplicationsLoading, setJobApplicationsLoading] = useState<Record<string, boolean>>({});

  // Change password modal state
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [changePasswordProviderId, setChangePasswordProviderId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [autoPopulatingProviders, setAutoPopulatingProviders] = useState<Set<string>>(new Set());
  const [autoPopulateQueue, setAutoPopulateQueue] = useState<Record<string, AutoPopulateQueueItem>>({});
  const [autoPopulateSelectedProviderIds, setAutoPopulateSelectedProviderIds] = useState<Set<string>>(new Set());
  const [isQueuePanelOpen, setIsQueuePanelOpen] = useState(false);
  const [deletingProviders, setDeletingProviders] = useState<Set<string>>(new Set());
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [emailStatuses, setEmailStatuses] = useState<Provider["status"][]>(["PENDING"]);
  const [emailSelectedProviderIds, setEmailSelectedProviderIds] = useState<Set<string>>(new Set());
  const [emailSearchQuery, setEmailSearchQuery] = useState("");
  const [emailCompletionFilter, setEmailCompletionFilter] = useState<string>("all");
  const [emailAttachments, setEmailAttachments] = useState<File[]>([]);
  const [emailDraftSavedAt, setEmailDraftSavedAt] = useState<string | null>(null);
  const [includeAttachmentsInBody, setIncludeAttachmentsInBody] = useState(true);
  const [emailTemplates, setEmailTemplates] = useState<AdminEmailTemplate[]>([]);
  const [selectedEmailTemplateId, setSelectedEmailTemplateId] = useState<string>("");
  const [newTemplateName, setNewTemplateName] = useState("");
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [isDeletingTemplate, setIsDeletingTemplate] = useState<string | null>(null);
  const [isSendingEmails, setIsSendingEmails] = useState(false);
  
  const onOpenChangePassword = (providerId: string) => {
    setChangePasswordProviderId(providerId);
    setIsChangePasswordOpen(true);
  };

  const emailDraftKey = "admin-email-draft";

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = window.localStorage.getItem(emailDraftKey);
      if (!stored) return;
      const draft = JSON.parse(stored) as {
        subject?: string;
        body?: string;
        statuses?: Provider["status"][];
        selectedIds?: string[];
        completionFilter?: string;
        includeAttachmentsInBody?: boolean;
        savedAt?: string;
      };
      if (draft.subject !== undefined) setEmailSubject(draft.subject);
      if (draft.body !== undefined) setEmailBody(draft.body);
      if (Array.isArray(draft.statuses)) setEmailStatuses(draft.statuses);
      if (Array.isArray(draft.selectedIds)) setEmailSelectedProviderIds(new Set(draft.selectedIds));
      if (draft.completionFilter) setEmailCompletionFilter(draft.completionFilter);
      if (typeof draft.includeAttachmentsInBody === "boolean") {
        setIncludeAttachmentsInBody(draft.includeAttachmentsInBody);
      }
      setEmailDraftSavedAt(draft.savedAt ?? null);
    } catch (error) {
      console.error("Failed to load email draft", error);
    }
  }, []);

  const toggleEmailStatus = (statusValue: Provider["status"]) => {
    setEmailStatuses(prev => {
      if (prev.includes(statusValue)) {
        return prev.filter(status => status !== statusValue);
      }
      return [...prev, statusValue];
    });
  };

  const toggleEmailProvider = (providerId: string) => {
    setEmailSelectedProviderIds(prev => {
      const next = new Set(prev);
      if (next.has(providerId)) {
        next.delete(providerId);
      } else {
        next.add(providerId);
      }
      return next;
    });
  };

  const handleSelectAllEmailProviders = () => {
    const ids = emailAvailableProviders.map(provider => provider.id);
    setEmailSelectedProviderIds(prev => new Set([...Array.from(prev), ...ids]));
  };

  const handleClearEmailSelection = () => {
    setEmailSelectedProviderIds(new Set());
  };

  const handleSendEmails = async () => {
    if (!emailSubject.trim()) {
      toast.error("Please add an email subject.");
      return;
    }
    if (!emailBody.trim()) {
      toast.error("Please add an email body.");
      return;
    }
    if (emailRecipients.length === 0) {
      toast.error("Select at least one recipient.");
      return;
    }

    // Validate email addresses before sending
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const invalidEmails = emailRecipients.filter(email => !emailRegex.test(email));
    if (invalidEmails.length > 0) {
      toast.error(`Invalid email addresses: ${invalidEmails.join(", ")}`);
      return;
    }

    setIsSendingEmails(true);
    try {
      const attachmentPayload = await Promise.all(
        emailAttachments.map(
          (file) =>
            new Promise<{ filename: string; content: string; contentType: string }>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => {
                const result = reader.result;
                if (typeof result !== "string") {
                  reject(new Error("Failed to read attachment"));
                  return;
                }
                const base64 = result.split(",")[1] || "";
                resolve({
                  filename: file.name,
                  content: base64,
                  contentType: file.type || "application/octet-stream",
                });
              };
              reader.onerror = () => reject(new Error("Failed to read attachment"));
              reader.readAsDataURL(file);
            })
        )
      );

      const attachmentLines = attachmentPayload.length > 0 && includeAttachmentsInBody
        ? `\n\nAttachments:\n${attachmentPayload.map(item => `- ${item.filename}`).join("\n")}`
        : "";

      const response = await fetch("/api/admin/emails/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: emailSubject.trim(),
          body: `${emailBody.trim()}${attachmentLines}`,
          recipients: emailRecipients,
          attachments: attachmentPayload,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        const errorMessage = data?.error || "Failed to send emails";
        const errorDetails = data?.details ? ` ${data.details}` : "";
        const failedCount = data?.failed || 0;
        const sentCount = data?.sent || 0;
        
        if (sentCount > 0) {
          toast.error(
            `Partially sent: ${sentCount} succeeded, ${failedCount} failed. ${errorMessage}${errorDetails}`
          );
        } else {
          throw new Error(`${errorMessage}${errorDetails}`);
        }
      } else {
        const data = await response.json();
        const sentCount = data?.sent ?? emailRecipients.length;
        const failedCount = data?.failed ?? 0;
        
        if (failedCount > 0) {
          toast.success(
            `Emails sent to ${sentCount} recipients. ${failedCount} failed.`,
            { duration: 5000 }
          );
        } else {
          toast.success(`Emails sent to ${sentCount} recipients.`);
        }
        
        setEmailSubject("");
        setEmailBody("");
        setEmailSelectedProviderIds(new Set());
        setEmailAttachments([]);
      }
    } catch (error) {
      console.error("Failed to send admin emails", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to send emails";
      toast.error(errorMessage, { duration: 6000 });
    } finally {
      setIsSendingEmails(false);
    }
  };

  const handleSaveEmailDraft = () => {
    if (typeof window === "undefined") return;
    try {
      const payload = {
        subject: emailSubject,
        body: emailBody,
        statuses: emailStatuses,
        selectedIds: Array.from(emailSelectedProviderIds),
        completionFilter: emailCompletionFilter,
        includeAttachmentsInBody,
        savedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(emailDraftKey, JSON.stringify(payload));
      setEmailDraftSavedAt(payload.savedAt);
      if (emailAttachments.length > 0) {
        toast.success("Draft saved (attachments are not stored).");
      } else {
        toast.success("Draft saved.");
      }
    } catch (error) {
      console.error("Failed to save email draft", error);
      toast.error("Failed to save draft.");
    }
  };

  const handleLoadEmailDraft = () => {
    if (typeof window === "undefined") return;
    try {
      const stored = window.localStorage.getItem(emailDraftKey);
      if (!stored) {
        toast.error("No saved draft found.");
        return;
      }
      const draft = JSON.parse(stored) as {
        subject?: string;
        body?: string;
        statuses?: Provider["status"][];
        selectedIds?: string[];
        completionFilter?: string;
        includeAttachmentsInBody?: boolean;
        savedAt?: string;
      };
      setEmailSubject(draft.subject ?? "");
      setEmailBody(draft.body ?? "");
      setEmailStatuses(Array.isArray(draft.statuses) ? draft.statuses : ["PENDING"]);
      setEmailSelectedProviderIds(new Set(Array.isArray(draft.selectedIds) ? draft.selectedIds : []));
      setEmailCompletionFilter(draft.completionFilter ?? "all");
      if (typeof draft.includeAttachmentsInBody === "boolean") {
        setIncludeAttachmentsInBody(draft.includeAttachmentsInBody);
      }
      setEmailDraftSavedAt(draft.savedAt ?? null);
      toast.success("Draft loaded.");
    } catch (error) {
      console.error("Failed to load email draft", error);
      toast.error("Failed to load draft.");
    }
  };

  const handleSaveTemplate = async () => {
    if (!newTemplateName.trim()) {
      toast.error("Please enter a template name.");
      return;
    }
    if (!emailSubject.trim() || !emailBody.trim()) {
      toast.error("Subject and body are required to save a template.");
      return;
    }
    setIsSavingTemplate(true);
    try {
      const response = await fetch("/api/admin/email-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newTemplateName.trim(),
          subject: emailSubject.trim(),
          body: emailBody.trim(),
        }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || "Failed to save template");
      }
      const data = await response.json();
      setEmailTemplates(prev => [data.template, ...prev]);
      setNewTemplateName("");
      toast.success("Template saved.");
    } catch (error) {
      console.error("Failed to save template", error);
      toast.error(error instanceof Error ? error.message : "Failed to save template");
    } finally {
      setIsSavingTemplate(false);
    }
  };

  const handleApplyTemplate = (templateId: string) => {
    const template = emailTemplates.find(item => item.id === templateId);
    if (!template) return;
    setEmailSubject(template.subject);
    setEmailBody(template.body);
    setSelectedEmailTemplateId(template.id);
    toast.success(`Template "${template.name}" loaded.`);
  };

  const handleDeleteTemplate = async (templateId: string) => {
    setIsDeletingTemplate(templateId);
    try {
      const response = await fetch(`/api/admin/email-templates/${templateId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || "Failed to delete template");
      }
      setEmailTemplates(prev => prev.filter(item => item.id !== templateId));
      if (selectedEmailTemplateId === templateId) {
        setSelectedEmailTemplateId("");
      }
      toast.success("Template deleted.");
    } catch (error) {
      console.error("Failed to delete template", error);
      toast.error(error instanceof Error ? error.message : "Failed to delete template");
    } finally {
      setIsDeletingTemplate(null);
    }
  };

  const fetchJobApplications = async (jobId: string) => {
    try {
      setJobApplicationsLoading(prev => ({ ...prev, [jobId]: true }));
      const res = await fetch(`/api/jobs/${jobId}/applications`);
      if (!res.ok) {
        const error = await res.json().catch(() => null);
        toast.error(error?.error ?? "Failed to load applications");
        return;
      }
      const data = await res.json();
      setJobApplications(prev => ({ ...prev, [jobId]: data ?? [] }));
    } catch (error) {
      console.error("Failed to fetch job applications", error);
      toast.error("Failed to load applications");
    } finally {
      setJobApplicationsLoading(prev => ({ ...prev, [jobId]: false }));
    }
  };

  const handleDeleteProvider = async (providerId: string) => {
    // Confirm deletion
    if (!confirm('Are you sure you want to permanently delete this provider profile? This action cannot be undone.')) {
      return;
    }

    // Check if already deleting
    if (deletingProviders.has(providerId)) {
      return;
    }

    setDeletingProviders(prev => new Set(prev).add(providerId));
    
    try {
      const response = await fetch(`/api/admin/providers/${providerId}/delete`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Provider profile deleted successfully');
        
        // Refresh the providers list
        await fetchProviders();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to delete provider profile');
      }
    } catch (error) {
      console.error('Error deleting provider:', error);
      toast.error('Failed to delete provider profile');
    } finally {
      setDeletingProviders(prev => {
        const newSet = new Set(prev);
        newSet.delete(providerId);
        return newSet;
      });
    }
  };


  useEffect(() => {
    if (status === "loading") {
      return;
    }

    // Ensure only authenticated admins can access this page
    if (status === "unauthenticated" || (session?.user as any)?.role !== "ADMIN") {
      // Redirect to the secret admin login gate (protected by key)
      router.push("/login/super-secret-admin?key=secret");
      return;
    }

    // Only fetch if we have a valid session
    if (session?.user && (session.user as any)?.role === "ADMIN") {
      fetchProviders();
    }
  }, [status, session, router]);

  useEffect(() => {
    const fetchSupportQueries = async () => {
      try {
        const response = await fetch("/api/admin/support");
        if (!response.ok) {
          throw new Error("Failed to fetch support queries");
        }
        const data = await response.json();
        setSupportQueries(data);
      } catch (error) {
        console.error("Error fetching support queries:", error);
        toast.error("Failed to load support queries");
      }
    };

    fetchSupportQueries();
  }, []);

  const fetchProviders = async () => {
    try {
      const response = await fetch("/api/admin/providers");
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch providers");
      }
      const data = await response.json();
      setProviders(data);
    } catch (error) {
      console.error("Error fetching providers:", error);
      setError(error instanceof Error ? error.message : "Failed to load providers");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchClients = async () => {
    try {
      setIsLoadingClients(true);
      const response = await fetch("/api/admin/clients");
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch clients");
      }
      const data = await response.json();
      setClients(data);
    } catch (error) {
      console.error("Error fetching clients:", error);
      toast.error("Failed to load clients");
    } finally {
      setIsLoadingClients(false);
    }
  };

  // 2. Fetch demo leads when tab is selected
  useEffect(() => {
    if (activeTab === "demoLeads" && !isLoadingLeads && !hasFetchedDemoLeads.current) {
      setIsLoadingLeads(true);
      hasFetchedDemoLeads.current = true; // Reset the ref to allow refetching
      fetch("/api/admin/demo-leads")
        .then((res) => {
          if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
          }
          return res.json();
        })
        .then((data) => {
          console.log("Demo leads fetched:", data);
          setDemoLeads(data.leads || []);
        })
        .catch((error) => {
          console.error("Error fetching demo leads:", error);
          toast.error("Failed to load demo leads");
          setDemoLeads([]);
        })
        .finally(() => setIsLoadingLeads(false));
    }
  }, [activeTab]);  

  // Fetch landing search leads when tab is selected
  useEffect(() => {
    if (activeTab === "landingSearchLeads" && !isLoadingLandingSearchLeads && !hasFetchedLandingSearchLeads.current) {
      setIsLoadingLandingSearchLeads(true);
      hasFetchedLandingSearchLeads.current = true;
      const params = new URLSearchParams();
      params.set("limit", "500");
      if (landingSearchFilters.placement && landingSearchFilters.placement !== "all") {
        params.set("placement", landingSearchFilters.placement);
      }
      if (landingSearchFilters.startDate) {
        params.set("startDate", landingSearchFilters.startDate);
      }
      if (landingSearchFilters.endDate) {
        params.set("endDate", landingSearchFilters.endDate);
      }
      fetch(`/api/landing-search-leads?${params.toString()}`)
        .then((res) => {
          if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
          }
          return res.json();
        })
        .then((data) => {
          setLandingSearchLeads(data.leads || []);
        })
        .catch((error) => {
          console.error("Error fetching landing search leads:", error);
          toast.error("Failed to load landing search leads");
          setLandingSearchLeads([]);
        })
        .finally(() => setIsLoadingLandingSearchLeads(false));
    }
  }, [activeTab, isLoadingLandingSearchLeads, landingSearchFilters]);

  // Fetch email templates when Email Center is selected
  useEffect(() => {
    if (activeTab !== "emails") return;
    if (isLoadingTemplates) return;
    const fetchTemplates = async () => {
      setIsLoadingTemplates(true);
      try {
        const res = await fetch("/api/admin/email-templates");
        if (!res.ok) {
          throw new Error("Failed to load templates");
        }
        const data = await res.json();
        setEmailTemplates(data.templates || []);
      } catch (error) {
        console.error("Failed to fetch email templates", error);
        toast.error("Failed to load email templates");
      } finally {
        setIsLoadingTemplates(false);
      }
    };
    fetchTemplates();
  }, [activeTab, isLoadingTemplates]);

  // Fetch clients when tab is selected
  useEffect(() => {
    if (activeTab === "clients" && !isLoadingClients && !hasFetchedClients.current) {
      hasFetchedClients.current = true;
      fetchClients();
    }
  }, [activeTab]);  

  // Fetch jobs function
  const fetchJobs = async () => {
    setIsLoadingJobs(true);
    try {
      const response = await fetch("/api/admin/jobs");
      if (!response.ok) {
        throw new Error("Failed to fetch jobs");
      }
      const data = await response.json();
      setJobs(data);
    } catch (error) {
      console.error("Error fetching jobs:", error);
      toast.error("Failed to load jobs");
      setJobs([]);
    } finally {
      setIsLoadingJobs(false);
    }
  };

  // Fetch jobs when tab is selected
  useEffect(() => {
    if (activeTab === "jobs" && !isLoadingJobs && !hasFetchedJobs.current) {
      hasFetchedJobs.current = true;
      fetchJobs();
    }
  }, [activeTab]);  

  const fetchEmailBlacklist = async () => {
    setEmailBlacklistLoading(true);
    try {
      const res = await fetch("/api/admin/email-blacklist");
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setEmailBlacklistEntries(Array.isArray(data) ? data : []);
    } catch {
      toast.error("Failed to load email blacklist");
      setEmailBlacklistEntries([]);
    } finally {
      setEmailBlacklistLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "emailBlacklist" && !hasFetchedEmailBlacklist.current) {
      hasFetchedEmailBlacklist.current = true;
      void fetchEmailBlacklist();
    }
  }, [activeTab]);  

  // Delete client function
  const handleDeleteClient = async (clientId: string) => {
    if (
      !confirm(
        "Remove this client? Their account and all associated data will be permanently deleted. This cannot be undone."
      )
    ) {
      return;
    }

    setDeletingClientId(clientId);
    try {
      const response = await fetch(`/api/admin/clients/${clientId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        toast.success("Client removed successfully");
        setClients((prev) => prev.filter((c) => c.id !== clientId));
        if (selectedClient?.id === clientId) {
          setSelectedClient(null);
          setIsClientDialogOpen(false);
        }
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to remove client");
      }
    } catch (error) {
      console.error("Error removing client:", error);
      toast.error("Failed to remove client");
    } finally {
      setDeletingClientId(null);
    }
  };

  // Delete job function
  const handleDeleteJob = async (jobId: string) => {
    if (!confirm('Are you sure you want to delete this job? This action cannot be undone.')) {
      return;
    }

    setIsDeletingJob(jobId);
    try {
      const response = await fetch(`/api/admin/jobs/${jobId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Job deleted successfully');
        // Refresh the jobs list
        await fetchJobs();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to delete job');
      }
    } catch (error) {
      console.error("Error deleting job:", error);
      toast.error("Failed to delete job");
    } finally {
      setIsDeletingJob(null);
    }
  };

  const handleLogout = async () => {
    // Sign out admin and send them back to the secret admin login gate
    await signOut({ callbackUrl: "/login/super-secret-admin?key=secret" });
  };

  const handleEditProfile = (providerId: string) => {
    setEditingProviderId(providerId);
    setIsEditModalOpen(true);
  };

  const handleProfileUpdated = () => {
    // Refresh the providers list after profile update
    fetchProviders();
  };

  const getProviderLabel = (providerId: string) => {
    const provider = providers.find(item => item.id === providerId);
    return provider?.user?.name || provider?.user?.email || providerId;
  };

  const toggleAutoPopulateSelection = (providerId: string) => {
    setAutoPopulateSelectedProviderIds((prev) => {
      const next = new Set(prev);
      if (next.has(providerId)) {
        next.delete(providerId);
      } else {
        next.add(providerId);
      }
      return next;
    });
  };

  // Best-effort check for whether a provider has already been auto-populated
  // from their CV. We treat presence of structured experience/education or a
  // non-zero yearsOfExperience as "already populated".
  const hasBeenAutoPopulatedFromCv = (provider: Provider) => {
    const exp = Array.isArray(provider.experience) ? provider.experience : [];
    const edu = Array.isArray(provider.education) ? provider.education : [];
    const hasStructuredExperience = exp.length > 0;
    const hasStructuredEducation = edu.length > 0;
    const hasYears =
      typeof provider.yearsOfExperience === "number" &&
      provider.yearsOfExperience > 0;

    return hasStructuredExperience || hasStructuredEducation || hasYears;
  };

  const upsertQueueItem = (
    providerId: string,
    status: "QUEUED" | "RUNNING",
    meta?: { attempts?: number; error?: string }
  ) => {
    setAutoPopulateQueue(prev => {
      const existing = prev[providerId];
      return {
        ...prev,
        [providerId]: {
          providerId,
          name: existing?.name || getProviderLabel(providerId),
          status,
          updatedAt: new Date().toISOString(),
          attempts: meta?.attempts ?? existing?.attempts,
          error: meta?.error ?? existing?.error,
        },
      };
    });
    setIsQueuePanelOpen(true);
  };

  const removeQueueItem = (providerId: string) => {
    setAutoPopulateQueue(prev => {
      const next = { ...prev };
      delete next[providerId];
      return next;
    });
  };

  const handleQueueUpdate = (
    providerId: string,
    status: "QUEUED" | "RUNNING" | "SUCCEEDED" | "FAILED",
    error?: string
  ) => {
    if (status === "SUCCEEDED" || status === "FAILED") {
      removeQueueItem(providerId);
      return;
    }
    upsertQueueItem(providerId, status, { error });
  };

  const handleAutoPopulateFromCV = async (providerId: string) => {
    // Check if already auto-populating
    if (autoPopulatingProviders.has(providerId)) {
      return;
    }

    setAutoPopulatingProviders(prev => new Set(prev).add(providerId));
    
    try {
      const maxPolls = 240;
      const triggerProcessing = async () => {
        try {
          await fetch(`/api/admin/providers/${providerId}/auto-populate-from-cv/process`, {
            method: 'POST',
          });
        } catch (error) {
          console.error('Error triggering auto-populate processing:', error);
        }
      };

      const pollStatus = async (pollCount = 0) => {
        try {
          const statusResponse = await fetch(
            `/api/admin/providers/${providerId}/auto-populate-from-cv/status`
          );

          if (statusResponse.ok) {
            const statusData = await statusResponse.json();
          if (statusData.status === 'QUEUED' || statusData.status === 'RUNNING') {
            upsertQueueItem(providerId, statusData.status, {
              attempts: statusData.attempts,
              error: statusData.error,
            });
          }
            if (statusData.status === 'SUCCEEDED') {
              toast.success('Profile auto-populated from CV successfully!');
              await fetchProviders();
            removeQueueItem(providerId);
              setAutoPopulatingProviders(prev => {
                const newSet = new Set(prev);
                newSet.delete(providerId);
                return newSet;
              });
              return;
            }

            if (statusData.status === 'FAILED') {
              toast.error(statusData.error || 'Failed to auto-populate profile from CV');
            removeQueueItem(providerId);
              setAutoPopulatingProviders(prev => {
                const newSet = new Set(prev);
                newSet.delete(providerId);
                return newSet;
              });
              return;
            }

            if (statusData.status === 'QUEUED' && pollCount % 2 === 0) {
              await triggerProcessing();
            }
          }
        } catch (error) {
          console.error('Error polling auto-populate status:', error);
        }

        if (pollCount >= maxPolls) {
          toast('Auto-populate is still processing. Check back later.');
          setAutoPopulatingProviders(prev => {
            const newSet = new Set(prev);
            newSet.delete(providerId);
            return newSet;
          });
          return;
        }

        setTimeout(() => {
          void pollStatus(pollCount + 1);
        }, 5000);
      };

      const enqueueResponse = await fetch(
        `/api/admin/providers/${providerId}/auto-populate-from-cv/queue`,
        { method: 'POST' }
      );

      if (!enqueueResponse.ok) {
        const error = await enqueueResponse.json().catch(() => ({}));
        toast.error(error.error || 'Failed to enqueue auto-populate job');
        setAutoPopulatingProviders(prev => {
          const newSet = new Set(prev);
          newSet.delete(providerId);
          return newSet;
        });
        return;
      }

      await enqueueResponse.json().catch(() => null);
      upsertQueueItem(providerId, "QUEUED");
      toast('Auto-populate queued. We will update once it finishes.');

      await triggerProcessing();
      void pollStatus();
    } catch (error) {
      console.error('Error auto-populating from CV:', error);
      toast.error('Failed to auto-populate profile from CV');
    } finally {
      // handled by poller
    }
  };

  // Mass auto-populate for all approved providers with a CV
  const handleAutoPopulateAllApproved = async () => {
    const eligibleProviders = providers.filter(
      (p) =>
        p.status === "APPROVED" &&
        (p.cvFileName || p.cvContent || p.cvUrl)
    );

    if (eligibleProviders.length === 0) {
      toast("No approved providers with CVs found to auto-populate.");
      return;
    }

    // Avoid re-triggering for providers already in progress
    const targets = eligibleProviders.filter(
      (p) => !autoPopulatingProviders.has(p.id)
    );

    if (targets.length === 0) {
      toast("All approved providers with CVs are already being auto-populated.");
      return;
    }

    toast(`Starting auto-populate for ${targets.length} approved providers...`);

    let completed = 0;
    let failed = 0;

    await Promise.all(
      targets.map(async (provider) => {
        try {
          await handleAutoPopulateFromCV(provider.id);
          completed += 1;
        } catch (error) {
          console.error("Error in mass auto-populate for provider:", provider.id, error);
          failed += 1;
        }
      })
    );

    toast(
      `Auto-populate finished for ${completed} provider(s)${
        failed ? `, ${failed} failed` : ""
      }.`
    );
  };

  // Mass auto-populate only providers that have not yet been auto-populated
  // (no structured experience/education and no yearsOfExperience).
  const handleAutoPopulateAllNotAutoPopulated = async () => {
    const eligibleProviders = providers.filter(
      (p) =>
        p.status === "APPROVED" &&
        (p.cvFileName || p.cvContent || p.cvUrl) &&
        !hasBeenAutoPopulatedFromCv(p)
    );

    if (eligibleProviders.length === 0) {
      toast("No remaining approved providers without auto-populated data.");
      return;
    }

    const targets = eligibleProviders.filter(
      (p) => !autoPopulatingProviders.has(p.id)
    );

    if (targets.length === 0) {
      toast("All remaining eligible providers are already being auto-populated.");
      return;
    }

    toast(`Starting auto-populate for ${targets.length} remaining providers...`);

    let completed = 0;
    let failed = 0;

    await Promise.all(
      targets.map(async (provider) => {
        try {
          await handleAutoPopulateFromCV(provider.id);
          completed += 1;
        } catch (error) {
          console.error(
            "Error in mass auto-populate (remaining) for provider:",
            provider.id,
            error
          );
          failed += 1;
        }
      })
    );

    toast(
      `Remaining auto-populate finished for ${completed} provider(s)${
        failed ? `, ${failed} failed` : ""
      }.`
    );
  };

  const handleSelectAllApprovedVisible = () => {
    setAutoPopulateSelectedProviderIds((prev) => {
      const visibleIds = approvedProvidersSorted.map((p) => p.id);
      const allSelected = visibleIds.every((id) => prev.has(id));
      const next = new Set(prev);

      if (allSelected) {
        visibleIds.forEach((id) => next.delete(id));
      } else {
        visibleIds.forEach((id) => next.add(id));
      }

      return next;
    });
  };

  const handleAutoPopulateSelected = async () => {
    const selectedIds = Array.from(autoPopulateSelectedProviderIds);
    if (selectedIds.length === 0) {
      toast("No providers selected for auto-populate.");
      return;
    }

    const selectedProviders = providers.filter((p) => selectedIds.includes(p.id));
    const targets = selectedProviders.filter(
      (p) =>
        p.status === "APPROVED" &&
        (p.cvFileName || p.cvContent || p.cvUrl) &&
        !autoPopulatingProviders.has(p.id)
    );

    if (targets.length === 0) {
      toast("No selected providers are eligible for auto-populate.");
      return;
    }

    toast(`Starting auto-populate for ${targets.length} selected providers...`);

    let completed = 0;
    let failed = 0;

    await Promise.all(
      targets.map(async (provider) => {
        try {
          await handleAutoPopulateFromCV(provider.id);
          completed += 1;
        } catch (error) {
          console.error(
            "Error in auto-populate for selected provider:",
            provider.id,
            error
          );
          failed += 1;
        }
      })
    );

    toast(
      `Selected auto-populate finished for ${completed} provider(s)${
        failed ? `, ${failed} failed` : ""
      }.`
    );
  };

  // Toggle expanded state for provider cards
  const toggleProviderExpanded = (providerId: string) => {
    setExpandedProviders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(providerId)) {
        newSet.delete(providerId);
      } else {
        newSet.add(providerId);
      }
      return newSet;
    });
  };

  const isProviderExpanded = (providerId: string) => {
    return expandedProviders.has(providerId);
  };

  const handleStatusUpdate = async (providerId: string, newStatus: 'APPROVED' | 'REJECTED' | 'ARCHIVED') => {
    setIsUpdating(true);
    try {
      const response = await fetch(`/api/admin/providers/${providerId}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update status");
      }

      const updatedProvider = await response.json();
      setProviders(providers.map(p => p.id === providerId ? updatedProvider : p));
      toast.success(`Provider ${newStatus.toLowerCase()} successfully`);
      setIsViewDialogOpen(false);
    } catch (error) {
      console.error("Error updating provider status:", error);
      toast.error(error instanceof Error ? error.message : "Failed to update provider status");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleQueryStatusUpdate = async (queryId: string, status: SupportQuery["status"], responseText?: string) => {
    try {
      const response = await fetch("/api/admin/support", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          queryId,
          status,
          response: responseText || undefined,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update query status");
      }

      const updatedQuery = await response.json();
      setSupportQueries(queries =>
        queries.map(q => q.id === queryId ? updatedQuery : q)
      );
      toast.success("Query status updated successfully");
      setIsQueryDialogOpen(false);
    } catch (error) {
      console.error("Error updating query status:", error);
      toast.error("Failed to update query status");
    }
  };

  const getFilteredAndSortedQueries = () => {
    let filtered = supportQueries;

    // Apply status filter
    if (supportFilter !== "all") {
      filtered = filtered.filter(query => query.status === supportFilter);
    }

    // Apply search filter
    if (supportSearchQuery) {
      const searchLower = supportSearchQuery.toLowerCase();
      filtered = filtered.filter(query => 
        query.subject.toLowerCase().includes(searchLower) ||
        query.message.toLowerCase().includes(searchLower) ||
        query.user.email.toLowerCase().includes(searchLower) ||
        (query.user.name?.toLowerCase().includes(searchLower) ?? false)
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (supportSortBy) {
        case "newest":
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case "oldest":
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case "status":
          return a.status.localeCompare(b.status);
        default:
          return 0;
      }
    });

    return filtered;
  };

  const sortProvidersByCompletion = (list: Provider[], order: CompletionSortOrder) => {
    if (order === "none") return list;
    return [...list].sort((a, b) => {
      const aCompletion = calculateVettingCompletion(a).percentage;
      const bCompletion = calculateVettingCompletion(b).percentage;
      return order === "asc" ? aCompletion - bCompletion : bCompletion - aCompletion;
    });
  };


  const pendingProviders = filterProvidersByName(
    filterProvidersByExpertise(providers.filter(p => p.status === 'PENDING'), expertiseFilter),
    nameSearchQuery
  );
  const approvedProviders = filterProvidersByName(
    filterProvidersByExpertise(providers.filter(p => p.status === 'APPROVED'), expertiseFilter),
    nameSearchQuery
  );
  const rejectedProviders = filterProvidersByName(
    filterProvidersByExpertise(providers.filter(p => p.status === 'REJECTED'), expertiseFilter),
    nameSearchQuery
  );
  const archivedProviders = filterProvidersByName(
    filterProvidersByExpertise(providers.filter(p => p.status === 'ARCHIVED'), expertiseFilter),
    nameSearchQuery
  );

  const pendingProvidersSorted = useMemo(
    () => sortProvidersByCompletion(pendingProviders, pendingCompletionSort),
    [pendingProviders, pendingCompletionSort]
  );
  const approvedProvidersSorted = useMemo(
    () => sortProvidersByCompletion(approvedProviders, approvedCompletionSort),
    [approvedProviders, approvedCompletionSort]
  );

  const emailAvailableProviders = useMemo(() => {
    const statuses = new Set(emailStatuses);
    const search = emailSearchQuery.trim().toLowerCase();
    const completionFilter = emailCompletionFilter;
    return providers.filter(provider => {
      if (!statuses.has(provider.status)) return false;
      const completion = calculateVettingCompletion(provider).percentage;
      if (completionFilter === "lt60" && completion >= 60) return false;
      if (completionFilter === "60to79" && (completion < 60 || completion > 79)) return false;
      if (completionFilter === "80to99" && (completion < 80 || completion > 99)) return false;
      if (completionFilter === "100" && completion < 100) return false;
      if (!search) return true;
      const name = provider.user?.name?.toLowerCase() ?? "";
      const email = provider.user?.email?.toLowerCase() ?? "";
      return name.includes(search) || email.includes(search);
    });
  }, [providers, emailStatuses, emailSearchQuery, emailCompletionFilter]);

  const emailRecipients = useMemo(() => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const statusEmails = providers
      .filter(provider => emailStatuses.includes(provider.status))
      .map(provider => provider.user?.email?.trim().toLowerCase())
      .filter((email): email is string => Boolean(email) && emailRegex.test(email));
    const manualEmails = providers
      .filter(provider => emailSelectedProviderIds.has(provider.id))
      .map(provider => provider.user?.email?.trim().toLowerCase())
      .filter((email): email is string => Boolean(email) && emailRegex.test(email));
    return Array.from(new Set([...statusEmails, ...manualEmails]));
  }, [providers, emailStatuses, emailSelectedProviderIds]);

  const analyticsData = {
    totalProviders: providers.length,
    activeProviders: approvedProviders.length,
    pendingProviders: pendingProviders.length,
    rejectedProviders: rejectedProviders.length,
    archivedProviders: archivedProviders.length,
    statusDistribution: [
      { name: 'Pending', value: pendingProviders.length },
      { name: 'Approved', value: approvedProviders.length },
      { name: 'Rejected', value: rejectedProviders.length },
      { name: 'Archived', value: archivedProviders.length },
    ],
  };

  const clientAnalytics = useMemo(() => {
    const totalClients = clients.length;
    const onboardedClients = clients.filter((client) => client.profile?.onboarded).length;
    const activeClients = clients.filter((client) =>
      client.stats.totalMatches > 0 ||
      client.stats.totalProjects > 0 ||
      client.stats.totalOwnedProjects > 0
    ).length;
    const totalProjects = clients.reduce(
      (sum, client) => sum + client.stats.totalProjects + client.stats.totalOwnedProjects,
      0
    );
    const clientsWithMatches = clients.filter((client) => client.stats.totalMatches > 0).length;

    return {
      totalClients,
      onboardedClients,
      activeClients,
      totalProjects,
      clientsWithMatches,
    };
  }, [clients]);

  const filteredAdminClients = useMemo(() => {
    return clients.filter((client) => {
      const matchesSearch =
        !clientSearchQuery ||
        client.name?.toLowerCase().includes(clientSearchQuery.toLowerCase()) ||
        client.email.toLowerCase().includes(clientSearchQuery.toLowerCase());

      const matchesFilter = (() => {
        switch (clientFilter) {
          case "onboarded":
            return Boolean(client.profile?.onboarded);
          case "recent": {
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            return new Date(client.createdAt) > thirtyDaysAgo;
          }
          case "active":
            return client.stats.totalMatches > 0;
          case "projects":
            return client.stats.totalProjects > 0 || client.stats.totalOwnedProjects > 0;
          default:
            return true;
        }
      })();

      return matchesSearch && matchesFilter;
    });
  }, [clients, clientSearchQuery, clientFilter]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <Alert className="max-w-md">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Toaster position="top-right" />
      <div className="flex h-screen">
        {/* Mobile overlay */}
        {isSidebarOpen && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}
        
        {/* Sidebar: header fixed, nav scrolls when many items */}
        <aside className={`
          fixed lg:static inset-y-0 left-0 z-50 flex h-screen w-64 min-h-0 flex-col bg-white shadow-lg transform transition-transform duration-300 ease-in-out
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}>
          <div className="flex min-h-0 flex-1 flex-col px-6 pt-6 pb-4">
            <div className="mb-4 shrink-0 flex items-center justify-between gap-2 border-b border-gray-100 pb-4">
              <div className="flex min-w-0 items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsSidebarOpen(false)}
                  className="shrink-0 lg:hidden text-gray-600 hover:text-gray-900"
                >
                  <X className="h-5 w-5" />
                </Button>
                <h2 className="truncate text-lg font-bold lg:text-xl">Admin Dashboard</h2>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  router.push('/admin-dashboard/profile');
                  setIsSidebarOpen(false);
                }}
                className="shrink-0 text-gray-600 hover:text-gray-900"
              >
                <User className="h-4 w-4 mr-1" />
                <span className="hidden sm:inline">Profile</span>
              </Button>
            </div>
            <nav
              className="min-h-0 flex-1 space-y-2 overflow-y-auto overflow-x-hidden overscroll-y-contain py-1 [-webkit-overflow-scrolling:touch] scroll-smooth"
              aria-label="Admin navigation"
            >
              <Button 
                variant={activeTab === "pending" ? "default" : "ghost"} 
                className="w-full justify-start"
                onClick={() => {
                  setActiveTab("pending");
                  setIsSidebarOpen(false);
                }}
              >
                <ListTodo className="h-5 w-5 mr-2" />
                <span className="hidden sm:inline">Pending Approvals</span>
                <span className="sm:hidden">Pending</span>
              </Button>
              <Button 
                variant={activeTab === "approved" ? "default" : "ghost"} 
                className="w-full justify-start"
                onClick={() => {
                  setActiveTab("approved");
                  setIsSidebarOpen(false);
                }}
              >
                <Check className="h-5 w-5 mr-2" />
                <span className="hidden sm:inline">Approved Providers</span>
                <span className="sm:hidden">Approved</span>
              </Button>
              <Button 
                variant={activeTab === "rejected" ? "default" : "ghost"} 
                className="w-full justify-start"
                onClick={() => {
                  setActiveTab("rejected");
                  setIsSidebarOpen(false);
                }}
              >
                <XIcon className="h-5 w-5 mr-2" />
                <span className="hidden sm:inline">Rejected Providers</span>
                <span className="sm:hidden">Rejected</span>
              </Button>
              <Button 
                variant={activeTab === "archived" ? "default" : "ghost"} 
                className="w-full justify-start"
                onClick={() => {
                  setActiveTab("archived");
                  setIsSidebarOpen(false);
                }}
              >
                <Archive className="h-5 w-5 mr-2" />
                <span className="hidden sm:inline">Archived Providers</span>
                <span className="sm:hidden">Archived</span>
              </Button>
              <Button 
                variant={activeTab === "support" ? "default" : "ghost"} 
                className="w-full justify-start relative"
                onClick={() => {
                  setActiveTab("support");
                  setIsSidebarOpen(false);
                }}
              >
                <Users className="h-5 w-5 mr-2" />
                <span className="hidden sm:inline">Support Queries</span>
                <span className="sm:hidden">Support</span>
                {pendingSupportCount > 0 && (
                  <span className="ml-2 inline-flex items-center justify-center rounded-full bg-red-600 text-white text-xs px-2 py-0.5">
                    +{pendingSupportCount}
                  </span>
                )}
              </Button>
              <Button 
                variant={activeTab === "demoLeads" ? "default" : "ghost"}
                className="w-full justify-start"
                onClick={() => {
                  setActiveTab("demoLeads");
                  setIsSidebarOpen(false);
                }}
              >
                <Mail className="h-5 w-5 mr-2" />
                <span className="hidden sm:inline">Demo Video Leads</span>
                <span className="sm:hidden">Demo Leads</span>
              </Button>
              <Button 
                variant={activeTab === "landingSearchLeads" ? "default" : "ghost"}
                className="w-full justify-start"
                onClick={() => {
                  setActiveTab("landingSearchLeads");
                  setIsSidebarOpen(false);
                }}
              >
                <Search className="h-5 w-5 mr-2" />
                <span className="hidden sm:inline">Landing Search Leads</span>
                <span className="sm:hidden">Search Leads</span>
              </Button>
              <Button 
                variant={activeTab === "emails" ? "default" : "ghost"}
                className="w-full justify-start"
                onClick={() => {
                  setActiveTab("emails");
                  setIsSidebarOpen(false);
                }}
              >
                <Mail className="h-5 w-5 mr-2" />
                <span className="hidden sm:inline">Email Center</span>
                <span className="sm:hidden">Emails</span>
              </Button>
              <Button 
                variant={activeTab === "clients" ? "default" : "ghost"}
                className="w-full justify-start"
                onClick={() => {
                  setActiveTab("clients");
                  setIsSidebarOpen(false);
                }}
              >
                <Users className="h-5 w-5 mr-2" />
                <span className="hidden sm:inline">Onboarded Clients</span>
                <span className="sm:hidden">Clients</span>
              </Button>
              <Button 
                variant={activeTab === "vetting" ? "default" : "ghost"}
                className="w-full justify-start"
                onClick={() => {
                  setActiveTab("vetting");
                  setIsSidebarOpen(false);
                }}
              >
                <ClipboardList className="h-5 w-5 mr-2" />
                <span className="hidden sm:inline">Vetting Completion</span>
                <span className="sm:hidden">Vetting</span>
              </Button>
              <Button 
                variant={activeTab === 'projects' ? 'default' : 'ghost'}
                className="w-full justify-start"
                onClick={() => {
                  setActiveTab('projects');
                  setIsSidebarOpen(false);
                }}
              >
                <Briefcase className="h-5 w-5 mr-2" />
                <span className="hidden sm:inline">Ongoing Projects</span>
                <span className="sm:hidden">Projects</span>
              </Button>
              <Button 
                variant={activeTab === 'usersChat' ? 'default' : 'ghost'}
                className="w-full justify-start"
                onClick={() => {
                  setActiveTab('usersChat');
                  setIsSidebarOpen(false);
                }}
              >
                <MessageSquare className="h-5 w-5 mr-2" />
                <span className="hidden sm:inline">Users & Chat</span>
                <span className="sm:hidden">Chat</span>
              </Button>
              <Button 
                variant={activeTab === 'payments' ? 'default' : 'ghost'}
                className="w-full justify-start"
                onClick={() => {
                  setActiveTab('payments');
                  setIsSidebarOpen(false);
                }}
              >
                <DollarSign className="h-5 w-5 mr-2" />
                <span className="hidden sm:inline">Payments</span>
                <span className="sm:hidden">Payments</span>
              </Button>
              <Button 
                variant={activeTab === 'jobs' ? 'default' : 'ghost'}
                className="w-full justify-start"
                onClick={() => {
                  setActiveTab('jobs');
                  setIsSidebarOpen(false);
                }}
              >
                <Briefcase className="h-5 w-5 mr-2" />
                <span className="hidden sm:inline">Jobs</span>
                <span className="sm:hidden">Jobs</span>
              </Button>
              <Button
                variant={activeTab === "emailBlacklist" ? "default" : "ghost"}
                className="w-full justify-start"
                onClick={() => {
                  setActiveTab("emailBlacklist");
                  setIsSidebarOpen(false);
                }}
              >
                <Ban className="h-5 w-5 mr-2" />
                <span className="hidden sm:inline">Blocked emails</span>
                <span className="sm:hidden">Blocked</span>
              </Button>
            </nav>
            <div className="mt-3 shrink-0 border-t border-gray-100 pt-3">
              <Button
                variant="ghost"
                className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
                onClick={() => {
                  handleLogout();
                  setIsSidebarOpen(false);
                }}
              >
                <LogOut className="h-5 w-5 mr-2" />
                <span className="hidden sm:inline">Logout</span>
                <span className="sm:hidden">Logout</span>
              </Button>
            </div>
          </div>
        </aside>

        {/* Mobile Header */}
        <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white shadow-sm border-b">
          <div className="flex items-center justify-between p-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsSidebarOpen(true)}
              className="text-gray-600 hover:text-gray-900"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <h1 className="text-lg font-semibold">Admin Dashboard</h1>
            <div className="w-9"></div> {/* Spacer for centering */}
          </div>
        </div>

        {/* Main content */}
        <main className="flex-1 p-4 lg:p-8 overflow-auto pt-16 lg:pt-8">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'projects' && (
              <div className="mb-6">
                <AdminProjectsInline />
              </div>
            )}
            {activeTab === 'usersChat' && (
              <div className="mb-6">
                <AdminUsersInline />
              </div>
            )}
            {activeTab === 'payments' && (
              <div className="mb-6">
                <AdminPaymentsInline />
              </div>
            )}

            {activeTab === "emailBlacklist" && (
              <div className="mb-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900">Blocked emails</h1>
                    <p className="text-sm text-gray-600 mt-1 max-w-2xl">
                      These addresses cannot register as a client or expert or sign in with those roles.
                      Admin accounts using a blocked email can still sign in via the admin login flow.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      hasFetchedEmailBlacklist.current = false;
                      void fetchEmailBlacklist();
                    }}
                    disabled={emailBlacklistLoading}
                  >
                    {emailBlacklistLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Refreshing…
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Refresh
                      </>
                    )}
                  </Button>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Add email to block list</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="blacklist-email">Email</Label>
                        <Input
                          id="blacklist-email"
                          type="email"
                          placeholder="user@example.com"
                          value={newBlacklistEmail}
                          onChange={(e) => setNewBlacklistEmail(e.target.value)}
                          autoComplete="off"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="blacklist-reason">Reason (optional)</Label>
                        <Input
                          id="blacklist-reason"
                          placeholder="e.g. Spam, chargeback, ToS violation"
                          value={newBlacklistReason}
                          onChange={(e) => setNewBlacklistReason(e.target.value)}
                          maxLength={500}
                        />
                      </div>
                    </div>
                    <Button
                      disabled={addingBlacklist || !newBlacklistEmail.trim()}
                      onClick={async () => {
                        setAddingBlacklist(true);
                        try {
                          const res = await fetch("/api/admin/email-blacklist", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              email: newBlacklistEmail.trim(),
                              reason: newBlacklistReason.trim() || undefined,
                            }),
                          });
                          const data = await res.json().catch(() => ({}));
                          if (!res.ok) {
                            toast.error(
                              typeof data.error === "string" ? data.error : "Failed to add email"
                            );
                            return;
                          }
                          toast.success("Email blocked");
                          setNewBlacklistEmail("");
                          setNewBlacklistReason("");
                          setEmailBlacklistEntries((prev) => [data, ...prev]);
                        } catch {
                          toast.error("Failed to add email");
                        } finally {
                          setAddingBlacklist(false);
                        }
                      }}
                    >
                      {addingBlacklist ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Adding…
                        </>
                      ) : (
                        <>
                          <Ban className="h-4 w-4 mr-2" />
                          Block email
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Blocked list ({emailBlacklistEntries.length})</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {emailBlacklistLoading && emailBlacklistEntries.length === 0 ? (
                      <div className="flex items-center justify-center py-12 text-gray-500">
                        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                        Loading…
                      </div>
                    ) : emailBlacklistEntries.length === 0 ? (
                      <p className="text-sm text-gray-500 py-8 text-center">No blocked emails yet.</p>
                    ) : (
                      <div className="overflow-x-auto rounded-md border border-gray-200">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b bg-gray-50 text-left">
                              <th className="py-3 px-4 font-medium text-gray-700">Email</th>
                              <th className="py-3 px-4 font-medium text-gray-700">Reason</th>
                              <th className="py-3 px-4 font-medium text-gray-700 whitespace-nowrap">
                                Added
                              </th>
                              <th className="py-3 px-4 font-medium text-gray-700 w-28">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {emailBlacklistEntries.map((row) => (
                              <tr key={row.id} className="border-b last:border-0 hover:bg-gray-50/80">
                                <td className="py-3 px-4 font-mono text-gray-900">{row.email}</td>
                                <td className="py-3 px-4 text-gray-600 max-w-xs truncate" title={row.reason ?? ""}>
                                  {row.reason || "—"}
                                </td>
                                <td className="py-3 px-4 text-gray-500 whitespace-nowrap">
                                  {format(new Date(row.createdAt), "MMM d, yyyy HH:mm")}
                                </td>
                                <td className="py-3 px-4">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-red-600 border-red-200 hover:bg-red-50"
                                    disabled={removingBlacklistId === row.id}
                                    onClick={async () => {
                                      if (
                                        !confirm(
                                          `Remove ${row.email} from the block list? They will be allowed to register and sign in again.`
                                        )
                                      ) {
                                        return;
                                      }
                                      setRemovingBlacklistId(row.id);
                                      try {
                                        const res = await fetch(
                                          `/api/admin/email-blacklist/${row.id}`,
                                          { method: "DELETE" }
                                        );
                                        if (!res.ok) {
                                          const err = await res.json().catch(() => ({}));
                                          toast.error(
                                            typeof err.error === "string"
                                              ? err.error
                                              : "Failed to remove"
                                          );
                                          return;
                                        }
                                        toast.success("Removed from block list");
                                        setEmailBlacklistEntries((prev) =>
                                          prev.filter((e) => e.id !== row.id)
                                        );
                                      } catch {
                                        toast.error("Failed to remove");
                                      } finally {
                                        setRemovingBlacklistId(null);
                                      }
                                    }}
                                  >
                                    {removingBlacklistId === row.id ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      "Unblock"
                                    )}
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Only show provider-related sections when not on payments/projects/usersChat/jobs/emails/clients/landingSearchLeads tabs */}
            {!['payments', 'projects', 'usersChat', 'jobs', 'emails', 'clients', 'landingSearchLeads', 'emailBlacklist'].includes(activeTab) && (
              <>
            {/* Expertise Color Legend */}
            <div className="mb-4 lg:mb-6 p-3 lg:p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
              <h3 className="text-xs lg:text-sm font-semibold text-gray-700 mb-2 lg:mb-3">Expertise Color Coding:</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 lg:gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded border-2 border-blue-400" style={{ backgroundColor: '#dbeafe' }}></div>
                  <span className="text-xs font-medium">Technology</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded border-2 border-yellow-400" style={{ backgroundColor: '#fef3c7' }}></div>
                  <span className="text-xs font-medium">Strategy</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded border-2 border-pink-400" style={{ backgroundColor: '#fce7f3' }}></div>
                  <span className="text-xs font-medium">Marketing</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded border-2 border-green-400" style={{ backgroundColor: '#dcfce7' }}></div>
                  <span className="text-xs font-medium">Finance</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded border-2 border-purple-400" style={{ backgroundColor: '#f3e8ff' }}></div>
                  <span className="text-xs font-medium">Creative</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded border-2 border-orange-400" style={{ backgroundColor: '#fed7aa' }}></div>
                  <span className="text-xs font-medium">Entrepreneurship</span>
                </div>
              </div>
            </div>

            {/* Expertise Filter and Export Controls */}
            <div className="mb-4 p-3 lg:p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 lg:gap-4">
                {/* Expertise Filter */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-gray-600" />
                    <Label htmlFor="expertise-filter" className="text-xs lg:text-sm font-medium text-gray-700">
                      Filter by Expertise:
                    </Label>
                  </div>
                  <Select value={expertiseFilter} onValueChange={setExpertiseFilter}>
                    <SelectTrigger className="w-full sm:w-48">
                      <SelectValue placeholder="Select expertise" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Expertise Areas</SelectItem>
                      <SelectItem value="technology">Technology</SelectItem>
                      <SelectItem value="strategy">Strategy</SelectItem>
                      <SelectItem value="marketing">Marketing</SelectItem>
                      <SelectItem value="finance">Finance</SelectItem>
                      <SelectItem value="creative">Creative</SelectItem>
                      <SelectItem value="entrepreneurship">Entrepreneurship</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex items-center gap-2 ml-auto">
                    <Input
                      type="date"
                      value={exportStartDate}
                      onChange={(e) => setExportStartDate(e.target.value)}
                      className="w-44"
                    />
                    <Input
                      type="date"
                      value={exportEndDate}
                      onChange={(e) => setExportEndDate(e.target.value)}
                      className="w-44"
                    />
                    <Button
                      variant="outline"
                      onClick={async () => {
                        const scope = activeTab === 'approved' ? 'approved' : activeTab === 'rejected' ? 'rejected' : activeTab === 'archived' ? 'archived' : 'pending';
                        const params = new URLSearchParams({ scope });
                        if (exportStartDate) params.set('startDate', exportStartDate);
                        if (exportEndDate) params.set('endDate', exportEndDate);
                        if (expertiseFilter && expertiseFilter !== 'all') params.set('expertise', expertiseFilter);
                        const res = await fetch(`/api/admin/providers/export?${params.toString()}`);
                        const blob = await res.blob();
                        const url = window.URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `providers_${scope}_${new Date().toISOString().slice(0,10)}.csv`;
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                        window.URL.revokeObjectURL(url);
                      }}
                    >
                      Download CSV
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Name Search */}
            <div className="mb-6 p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-gray-600" />
                <Label htmlFor="name-search" className="text-sm font-medium text-gray-700">
                  Search by Name:
                </Label>
                <Input
                  id="name-search"
                  type="text"
                  placeholder="Search providers by name or email..."
                  value={nameSearchQuery}
                  onChange={(e) => setNameSearchQuery(e.target.value)}
                  className="w-full sm:w-64"
                />
              </div>
            </div>

            {(activeTab === "pending" || activeTab === "approved") && (
              <div className="mb-6 p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-gray-600" />
                  <Label htmlFor="completion-sort" className="text-sm font-medium text-gray-700">
                    Sort by Completion:
                  </Label>
                  <Select
                    value={activeTab === "pending" ? pendingCompletionSort : approvedCompletionSort}
                    onValueChange={(value) => {
                      const order = value as CompletionSortOrder;
                      if (activeTab === "pending") {
                        setPendingCompletionSort(order);
                      } else {
                        setApprovedCompletionSort(order);
                      }
                    }}
                  >
                    <SelectTrigger id="completion-sort" className="w-full sm:w-56">
                      <SelectValue placeholder="Completion order" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Default Order</SelectItem>
                      <SelectItem value="asc">Completion %: Low → High</SelectItem>
                      <SelectItem value="desc">Completion %: High → Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
            
            {/* Approval Status Summary */}
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Approval Status Overview</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Pending Approval</p>
                        <p className="text-2xl font-bold text-yellow-600">{analyticsData.pendingProviders}</p>
                      </div>
                      <Clock className="h-8 w-8 text-yellow-600" />
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Approved</p>
                        <p className="text-2xl font-bold text-green-600">{analyticsData.activeProviders}</p>
                      </div>
                      <Check className="h-8 w-8 text-green-600" />
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Rejected</p>
                        <p className="text-2xl font-bold text-red-600">{analyticsData.rejectedProviders}</p>
                      </div>
                      <XIcon className="h-8 w-8 text-red-600" />
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">All Providers</p>
                        <p className="text-2xl font-bold text-blue-600">{analyticsData.totalProviders}</p>
                      </div>
                      <Users className="h-8 w-8 text-blue-600" />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* CV Statistics */}
            <div className="mb-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Total CVs</p>
                        <p className="text-2xl font-bold">
                          {providers.filter(p => p.cvFileName || p.cvContent || p.cvUrl).length}
                        </p>
                      </div>
                      <FileText className="h-8 w-8 text-blue-600" />
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">CVs with Files</p>
                        <p className="text-2xl font-bold">
                          {providers.filter(p => p.cvFileName).length}
                        </p>
                      </div>
                      <Download className="h-8 w-8 text-green-600" />
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Total Size</p>
                        <p className="text-2xl font-bold">
                          {(() => {
                            const totalSize = providers.reduce((sum, p) => sum + (p.cvFileSize || 0), 0);
                            const mb = totalSize / (1024 * 1024);
                            return mb > 1 ? `${mb.toFixed(1)} MB` : `${(totalSize / 1024).toFixed(1)} KB`;
                          })()}
                        </p>
                      </div>
                      <BarChart2 className="h-8 w-8 text-purple-600" />
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">CV Management</p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push('/admin-dashboard/cv-management')}
                          className="mt-2"
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          Manage CVs
                        </Button>
                      </div>
                      <Settings className="h-8 w-8 text-orange-600" />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
              </>
            )}
            {activeTab === "pending" && (
              <div>
                <div className="flex justify-between items-center mb-8">
                  <h1 className="text-3xl font-bold">Pending Approvals</h1>
                </div>
                <div className="grid grid-cols-1 gap-6">
                  {pendingProvidersSorted.length > 0 ? (
                    pendingProvidersSorted.map((provider) => (
                      <ProviderCard 
                        key={provider.id} 
                        provider={provider} 
                        onView={() => {
                          setSelectedProvider(provider);
                          setIsViewDialogOpen(true);
                        }}
                        onEdit={handleEditProfile}
                        onStatusUpdate={handleStatusUpdate}
                        isUpdating={isUpdating}
                        isExpanded={isProviderExpanded(provider.id)}
                        onToggleExpanded={() => toggleProviderExpanded(provider.id)}
                        onOpenChangePassword={onOpenChangePassword}
                        onAutoPopulateFromCV={handleAutoPopulateFromCV}
                        isAutoPopulating={autoPopulatingProviders.has(provider.id)}
                      />
                    ))
                  ) : (
                    <Card className="p-8 flex flex-col items-center justify-center col-span-full bg-white">
                      <div className="text-lg font-semibold text-muted-foreground">No pending approvals</div>
                      <div className="text-sm text-muted-foreground">All provider profiles have been reviewed.</div>
                    </Card>
                  )}
                </div>
              </div>
            )}

            {activeTab === "approved" && (
              <div>
                <div className="flex justify-between items-center mb-8">
                  <h1 className="text-3xl font-bold">Approved Providers</h1>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSelectAllApprovedVisible}
                    >
                      <Sparkles className="h-4 w-4 mr-2" />
                      {approvedProvidersSorted.every((p) =>
                        autoPopulateSelectedProviderIds.has(p.id)
                      )
                        ? "Clear selection"
                        : "Select all in view"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleAutoPopulateSelected}
                      disabled={autoPopulateSelectedProviderIds.size === 0}
                    >
                      <Sparkles className="h-4 w-4 mr-2" />
                      Auto-populate selected
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-6">
                  {approvedProvidersSorted.length > 0 ? (
                    approvedProvidersSorted.map((provider) => (
                      <div key={provider.id} className="flex items-start gap-3 w-full">
                        <Checkbox
                          checked={autoPopulateSelectedProviderIds.has(provider.id)}
                          onCheckedChange={() =>
                            toggleAutoPopulateSelection(provider.id)
                          }
                          className="mt-2"
                        />
                        <ProviderCard
                          provider={provider}
                          onView={() => {
                            setSelectedProvider(provider);
                            setIsViewDialogOpen(true);
                          }}
                          onEdit={handleEditProfile}
                          onStatusUpdate={handleStatusUpdate}
                          isUpdating={isUpdating}
                          isExpanded={isProviderExpanded(provider.id)}
                          onToggleExpanded={() => toggleProviderExpanded(provider.id)}
                          onOpenChangePassword={onOpenChangePassword}
                          onAutoPopulateFromCV={handleAutoPopulateFromCV}
                          isAutoPopulating={autoPopulatingProviders.has(provider.id)}
                        />
                      </div>
                    ))
                  ) : (
                    <Card className="p-8 flex flex-col items-center justify-center col-span-full bg-white">
                      <div className="text-lg font-semibold text-muted-foreground">No approved providers</div>
                      <div className="text-sm text-muted-foreground">No providers have been approved yet.</div>
                    </Card>
                  )}
                </div>
              </div>
            )}

            {activeTab === "rejected" && (
              <div>
                <div className="flex justify-between items-center mb-8">
                  <h1 className="text-3xl font-bold">Rejected Providers</h1>
                </div>
                <div className="grid grid-cols-1 gap-6">
                  {rejectedProviders.length > 0 ? (
                    rejectedProviders.map((provider) => (
                      <ProviderCard 
                        key={provider.id} 
                        provider={provider} 
                        onView={() => {
                          setSelectedProvider(provider);
                          setIsViewDialogOpen(true);
                        }}
                        onEdit={handleEditProfile}
                        onStatusUpdate={handleStatusUpdate}
                        isUpdating={isUpdating}
                        isExpanded={isProviderExpanded(provider.id)}
                        onToggleExpanded={() => toggleProviderExpanded(provider.id)}
                        onOpenChangePassword={onOpenChangePassword}
                        onAutoPopulateFromCV={handleAutoPopulateFromCV}
                        isAutoPopulating={autoPopulatingProviders.has(provider.id)}
                      />
                    ))
                  ) : (
                    <Card className="p-8 flex flex-col items-center justify-center col-span-full bg-white">
                      <div className="text-lg font-semibold text-muted-foreground">No rejected providers</div>
                      <div className="text-sm text-muted-foreground">No providers have been rejected yet.</div>
                    </Card>
                  )}
                </div>
              </div>
            )}

            {activeTab === "archived" && (
              <div>
                <div className="flex justify-between items-center mb-8">
                  <h1 className="text-3xl font-bold">Archived Providers</h1>
                </div>
                <div className="grid grid-cols-1 gap-6">
                  {archivedProviders.length > 0 ? (
                    archivedProviders.map((provider) => (
                      <ProviderCard 
                        key={provider.id} 
                        provider={provider} 
                        onView={() => {
                          setSelectedProvider(provider);
                          setIsViewDialogOpen(true);
                        }}
                        onEdit={handleEditProfile}
                        onStatusUpdate={handleStatusUpdate}
                        isUpdating={isUpdating}
                        isExpanded={isProviderExpanded(provider.id)}
                        onToggleExpanded={() => toggleProviderExpanded(provider.id)}
                        onOpenChangePassword={onOpenChangePassword}
                        onAutoPopulateFromCV={handleAutoPopulateFromCV}
                        isAutoPopulating={autoPopulatingProviders.has(provider.id)}
                        onDelete={handleDeleteProvider}
                        isDeleting={deletingProviders.has(provider.id)}
                      />
                    ))
                  ) : (
                    <Card className="p-8 flex flex-col items-center justify-center col-span-full bg-white">
                      <div className="text-lg font-semibold text-muted-foreground">No archived providers</div>
                      <div className="text-sm text-muted-foreground">No providers have been archived yet.</div>
                    </Card>
                  )}
                </div>
              </div>
            )}

            {activeTab === "emails" && (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                  <div>
                    <h1 className="text-3xl font-bold">Email Center</h1>
                    <p className="text-sm text-gray-600 mt-1">
                      Draft custom emails and target pending, approved, or archived experts.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEmailSubject("");
                      setEmailBody("");
                      setEmailSelectedProviderIds(new Set());
                    }}
                  >
                    Clear Draft
                  </Button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <Card className="lg:col-span-2">
                    <CardHeader>
                      <CardTitle>Compose Email</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-sm text-gray-600">Email Templates</Label>
                        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                          <Select
                            value={selectedEmailTemplateId}
                            onValueChange={(value) => handleApplyTemplate(value)}
                          >
                            <SelectTrigger className="w-full lg:w-80">
                              <SelectValue
                                placeholder={isLoadingTemplates ? "Loading templates..." : "Select a template"}
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {emailTemplates.length === 0 && (
                                <SelectItem value="none" disabled>
                                  No templates saved
                                </SelectItem>
                              )}
                              {emailTemplates.map((template) => (
                                <SelectItem key={template.id} value={template.id}>
                                  {template.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            variant="outline"
                            onClick={() => {
                              if (!selectedEmailTemplateId) return;
                              handleDeleteTemplate(selectedEmailTemplateId);
                            }}
                            disabled={!selectedEmailTemplateId || isDeletingTemplate === selectedEmailTemplateId}
                          >
                            {isDeletingTemplate === selectedEmailTemplateId ? "Deleting..." : "Delete Template"}
                          </Button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email-subject">Subject</Label>
                        <Input
                          id="email-subject"
                          placeholder="Enter email subject"
                          value={emailSubject}
                          onChange={(e) => setEmailSubject(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email-body">Body</Label>
                        <Textarea
                          id="email-body"
                          placeholder="Write your email here..."
                          value={emailBody}
                          onChange={(e) => setEmailBody(e.target.value)}
                          className="min-h-[220px]"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="template-name">Save as Template</Label>
                        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                          <Input
                            id="template-name"
                            placeholder="Template name"
                            value={newTemplateName}
                            onChange={(e) => setNewTemplateName(e.target.value)}
                          />
                          <Button
                            variant="outline"
                            onClick={handleSaveTemplate}
                            disabled={isSavingTemplate}
                          >
                            {isSavingTemplate ? "Saving..." : "Save Template"}
                          </Button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email-attachments">Attachments</Label>
                        <Input
                          id="email-attachments"
                          type="file"
                          multiple
                          onChange={(e) => {
                            const files = Array.from(e.target.files ?? []);
                            setEmailAttachments(files);
                          }}
                        />
                        <div className="flex items-center gap-2">
                          <Checkbox
                            id="include-attachments-in-body"
                            checked={includeAttachmentsInBody}
                            onCheckedChange={() => setIncludeAttachmentsInBody((prev) => !prev)}
                          />
                          <Label htmlFor="include-attachments-in-body" className="text-sm">
                            Append attachment list to the email body
                          </Label>
                        </div>
                        {emailAttachments.length > 0 && (
                          <div className="rounded-md border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600">
                            <p className="font-medium text-gray-700">Selected files</p>
                            <ul className="mt-2 space-y-1">
                              {emailAttachments.map((file) => (
                                <li key={file.name} className="flex items-center justify-between gap-2">
                                  <span className="truncate">{file.name}</span>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      setEmailAttachments((prev) => prev.filter((item) => item.name !== file.name))
                                    }
                                  >
                                    Remove
                                  </Button>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        <p className="text-xs text-gray-500">
                          Attachments are sent with the email. Drafts do not store files.
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Recipients</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-sm text-gray-600">Target statuses</Label>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Checkbox
                              id="email-status-pending"
                              checked={emailStatuses.includes("PENDING")}
                              onCheckedChange={() => toggleEmailStatus("PENDING")}
                            />
                            <Label htmlFor="email-status-pending" className="text-sm">
                              Pending ({providers.filter(p => p.status === "PENDING").length})
                            </Label>
                          </div>
                          <div className="flex items-center gap-2">
                            <Checkbox
                              id="email-status-approved"
                              checked={emailStatuses.includes("APPROVED")}
                              onCheckedChange={() => toggleEmailStatus("APPROVED")}
                            />
                            <Label htmlFor="email-status-approved" className="text-sm">
                              Approved ({providers.filter(p => p.status === "APPROVED").length})
                            </Label>
                          </div>
                          <div className="flex items-center gap-2">
                            <Checkbox
                              id="email-status-archived"
                              checked={emailStatuses.includes("ARCHIVED")}
                              onCheckedChange={() => toggleEmailStatus("ARCHIVED")}
                            />
                            <Label htmlFor="email-status-archived" className="text-sm">
                              Archived ({providers.filter(p => p.status === "ARCHIVED").length})
                            </Label>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm">
                        <p className="text-gray-700 font-medium">Recipient summary</p>
                        <p className="text-gray-600 mt-1">
                          {emailRecipients.length} total recipients
                        </p>
                        <p className="text-gray-600 mt-1">
                          {emailSelectedProviderIds.size} manually selected
                        </p>
                        <p className="text-gray-500 mt-1">
                          Includes selected statuses + manual selections.
                        </p>
                      </div>

                      <Button
                        className="w-full"
                        onClick={handleSendEmails}
                        disabled={isSendingEmails || emailRecipients.length === 0}
                      >
                        {isSendingEmails ? (
                          <span className="flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Sending...
                          </span>
                        ) : (
                          "Send Email"
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                <Card className="mt-6">
                  <CardHeader>
                    <CardTitle>Select Recipients</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                      <div className="flex items-center gap-2 w-full">
                        <Search className="h-4 w-4 text-gray-600" />
                        <Input
                          placeholder="Search by name or email..."
                          value={emailSearchQuery}
                          onChange={(e) => setEmailSearchQuery(e.target.value)}
                        />
                      </div>
                      <div className="flex items-center gap-2 w-full lg:w-auto">
                        <Select value={emailCompletionFilter} onValueChange={setEmailCompletionFilter}>
                          <SelectTrigger className="w-full lg:w-48">
                            <SelectValue placeholder="Completion %" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Completion</SelectItem>
                            <SelectItem value="lt60">Below 60%</SelectItem>
                            <SelectItem value="60to79">60% - 79%</SelectItem>
                            <SelectItem value="80to99">80% - 99%</SelectItem>
                            <SelectItem value="100">100% Complete</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          onClick={handleSelectAllEmailProviders}
                          disabled={emailAvailableProviders.length === 0}
                        >
                          Select All
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={handleClearEmailSelection}
                          disabled={emailSelectedProviderIds.size === 0}
                        >
                          Clear
                        </Button>
                      </div>
                    </div>

                    <div className="max-h-80 overflow-auto rounded-lg border border-gray-200 bg-white">
                      {emailStatuses.length === 0 && (
                        <div className="p-4 text-sm text-gray-600">
                          Select at least one status to view recipients.
                        </div>
                      )}
                      {emailStatuses.length > 0 && emailAvailableProviders.length === 0 && (
                        <div className="p-4 text-sm text-gray-600">
                          No providers match the current filters.
                        </div>
                      )}
                      {emailAvailableProviders.length > 0 && (
                        <div className="divide-y divide-gray-100">
                          {emailAvailableProviders.map(provider => (
                            <div key={provider.id} className="flex items-center gap-3 p-3">
                              <Checkbox
                                checked={emailSelectedProviderIds.has(provider.id)}
                                onCheckedChange={() => toggleEmailProvider(provider.id)}
                              />
                              <div className="flex-1">
                                <p className="text-sm font-medium">
                                  {provider.user?.name || "Unnamed"}
                                </p>
                                <p className="text-xs text-gray-500">{provider.user?.email}</p>
                              </div>
                              <Badge className={getCompletionBadgeColor(calculateVettingCompletion(provider).percentage)}>
                                {calculateVettingCompletion(provider).percentage}% complete
                              </Badge>
                              <Badge className={getStatusColor(provider.status)}>{provider.status}</Badge>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card className="mt-6">
                  <CardHeader>
                    <CardTitle>Draft Controls</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="text-sm text-gray-600">
                      {emailDraftSavedAt
                        ? `Last saved: ${new Date(emailDraftSavedAt).toLocaleString()}`
                        : "No draft saved yet."}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button variant="outline" onClick={handleSaveEmailDraft}>
                        Save Draft
                      </Button>
                      <Button variant="ghost" onClick={handleLoadEmailDraft}>
                        Load Draft
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === "support" && (
              <div>
                <div className="flex justify-between items-center mb-8">
                  <h1 className="text-3xl font-bold">Support Queries</h1>
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                      <Input
                        type="text"
                        placeholder="Search queries..."
                        className="pl-10 w-64"
                        value={supportSearchQuery}
                        onChange={(e) => setSupportSearchQuery(e.target.value)}
                      />
                    </div>
                    <Select value={supportFilter} onValueChange={setSupportFilter}>
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="Filter by status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="PENDING">Pending</SelectItem>
                        <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                        <SelectItem value="RESOLVED">Resolved</SelectItem>
                        <SelectItem value="CLOSED">Closed</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={supportSortBy} onValueChange={setSupportSortBy}>
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="Sort by" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="newest">Newest First</SelectItem>
                        <SelectItem value="oldest">Oldest First</SelectItem>
                        <SelectItem value="status">By Status</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid gap-6">
                  {getFilteredAndSortedQueries().length > 0 ? (
                    getFilteredAndSortedQueries().map((query) => (
                      <Card key={query.id} className="hover:shadow-md transition-shadow bg-white">
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <div className="space-y-1">
                              <CardTitle className="flex items-center gap-2">
                                <Mail className="h-4 w-4 text-gray-500" />
                                {query.subject}
                              </CardTitle>
                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <span>From: {query.user.name || query.user.email}</span>
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {format(new Date(query.createdAt), "MMM d, yyyy 'at' h:mm a")}
                                </span>
                              </div>
                            </div>
                            <Badge
                              variant={
                                query.status === "RESOLVED"
                                  ? "default"
                                  : query.status === "IN_PROGRESS"
                                  ? "secondary"
                                  : query.status === "CLOSED"
                                  ? "outline"
                                  : "destructive"
                              }
                              className="capitalize"
                            >
                              {query.status.toLowerCase().replace("_", " ")}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            <div className="bg-muted/50 p-4 rounded-lg">
                              <p className="text-sm whitespace-pre-wrap">{query.message}</p>
                            </div>
                            {query.response && (
                              <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-100">
                                <p className="text-sm font-medium text-blue-900 mb-2">Admin Response:</p>
                                <p className="text-sm text-blue-800 whitespace-pre-wrap">{query.response}</p>
                                <p className="text-xs text-blue-600 mt-2">
                                  Last updated: {format(new Date(query.updatedAt), "MMM d, yyyy 'at' h:mm a")}
                                </p>
                              </div>
                            )}
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedQuery(query);
                                  setQueryResponse(query.response || "");
                                  setIsQueryDialogOpen(true);
                                }}
                              >
                                {query.response ? "Update Response" : "Respond"}
                              </Button>
                              {query.status === "PENDING" && (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => handleQueryStatusUpdate(query.id, "IN_PROGRESS")}
                                >
                                  Mark In Progress
                                </Button>
                              )}
                              {query.status !== "RESOLVED" && query.status !== "CLOSED" && (
                                <Button
                                  size="sm"
                                  onClick={() => handleQueryStatusUpdate(query.id, "RESOLVED")}
                                >
                                  Mark as Resolved
                                </Button>
                              )}
                              {query.status === "RESOLVED" && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleQueryStatusUpdate(query.id, "CLOSED")}
                                >
                                  Close Query
                                </Button>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  ) : (
                    <Card>
                      <CardContent className="p-8 flex flex-col items-center justify-center">
                        <Mail className="h-12 w-12 text-muted-foreground mb-4" />
                        <p className="text-lg font-semibold text-muted-foreground">No support queries found</p>
                        <p className="text-sm text-muted-foreground mt-2">
                          {supportSearchQuery || supportFilter !== "all"
                            ? "Try adjusting your search or filters"
                            : "No support queries have been submitted yet"}
                        </p>
                        {(supportSearchQuery || supportFilter !== "all") && (
                          <Button
                            variant="outline"
                            className="mt-4"
                            onClick={() => {
                              setSupportSearchQuery("");
                              setSupportFilter("all");
                            }}
                          >
                            Clear Filters
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  )}
                </div>

                {/* Response Dialog */}
                <Dialog open={isQueryDialogOpen} onOpenChange={setIsQueryDialogOpen}>
                  <DialogContent className="max-w-2xl bg-white">
                    <DialogHeader>
                      <DialogTitle>Respond to Support Query</DialogTitle>
                      <DialogDescription>
                        Respond to the query from {selectedQuery?.user.name || selectedQuery?.user.email}
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="bg-muted/50 p-4 rounded-lg">
                        <p className="text-sm font-medium mb-2">Original Query:</p>
                        <p className="text-sm whitespace-pre-wrap">{selectedQuery?.message}</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="response">Your Response</Label>
                        <Textarea
                          id="response"
                          value={queryResponse}
                          onChange={(e) => setQueryResponse(e.target.value)}
                          placeholder="Type your response here..."
                          className="min-h-[200px]"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setIsQueryDialogOpen(false);
                            setQueryResponse("");
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={() => {
                            if (selectedQuery) {
                              handleQueryStatusUpdate(
                                selectedQuery.id,
                                selectedQuery.status === "PENDING" ? "IN_PROGRESS" : selectedQuery.status,
                                queryResponse
                              );
                            }
                          }}
                        >
                          Submit Response
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            )}
            {/* 4. Add a new tab content for demoLeads */}
            {activeTab === "demoLeads" && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h1 className="text-3xl font-bold">Demo Video Leads</h1>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsLoadingLeads(true);
                      hasFetchedDemoLeads.current = false; // Reset the ref to allow refetching
                      fetch("/api/admin/demo-leads")
                        .then((res) => {
                          if (!res.ok) {
                            throw new Error(`HTTP error! status: ${res.status}`);
                          }
                          return res.json();
                        })
                        .then((data) => {
                          console.log("Demo leads refreshed:", data);
                          setDemoLeads(data.leads || []);
                          toast.success("Demo leads refreshed");
                        })
                        .catch((error) => {
                          console.error("Error refreshing demo leads:", error);
                          toast.error("Failed to refresh demo leads");
                        })
                        .finally(() => setIsLoadingLeads(false));
                    }}
                    disabled={isLoadingLeads}
                  >
                    {isLoadingLeads ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Refreshing...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Refresh
                      </>
                    )}
                  </Button>
                </div>
                
                {isLoadingLeads ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-400" />
                      <p className="text-gray-500">Loading demo leads...</p>
                    </div>
                  </div>
                ) : demoLeads.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-gray-400 mb-4">
                      <Users className="h-12 w-12 mx-auto" />
                    </div>
                    <p className="text-gray-500 text-lg mb-2">No demo leads yet</p>
                    <p className="text-gray-400 text-sm">Demo leads will appear here when users submit the demo form</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {demoLeads.map((lead) => (
                      <Card key={lead.id} className="shadow-md hover:shadow-lg transition-shadow">
                        <CardContent className="p-6">
                          <div className="flex items-center justify-between mb-4">
                            <Badge variant={lead.type === "expert" ? "secondary" : "default"}>
                              {lead.type === "expert" ? "Expert" : "Client"}
                            </Badge>
                            <span className="text-xs text-gray-400">
                              {new Date(lead.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="space-y-3">
                            <div>
                              <p className="text-sm font-medium text-gray-500">Name</p>
                              <p className="font-semibold text-gray-900">
                                {lead.name || <span className="text-gray-400 italic">Not provided</span>}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-500">Email</p>
                              <p className="text-gray-900">
                                {lead.email || <span className="text-gray-400 italic">Not provided</span>}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-500">Phone</p>
                              <p className="text-gray-900">
                                {lead.phone || <span className="text-gray-400 italic">Not provided</span>}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Landing Search Leads Tab */}
            {activeTab === "landingSearchLeads" && (
              <div>
                <div className="flex flex-col gap-4 mb-6">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <h1 className="text-3xl font-bold">Landing Page Search Leads</h1>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setIsLoadingLandingSearchLeads(true);
                          hasFetchedLandingSearchLeads.current = false;
                        }}
                        disabled={isLoadingLandingSearchLeads}
                      >
                        {isLoadingLandingSearchLeads ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Refreshing...
                          </>
                        ) : (
                          <>
                            <RefreshCw className="h-4 w-4 mr-2" />
                            Refresh
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          try {
                            setIsLoadingLandingInsights(true);
                            const params = new URLSearchParams();
                            params.set("days", "30");
                            const res = await fetch(`/api/landing-search-leads/insights?${params.toString()}`, {
                              method: "POST",
                            });
                            if (!res.ok) {
                              throw new Error("Failed to load insights");
                            }
                            const data = await res.json();
                            setLandingInsights(data);
                            toast.success("AI insights generated");
                          } catch (error) {
                            console.error("Error fetching landing search insights:", error);
                            toast.error("Failed to generate AI insights");
                          } finally {
                            setIsLoadingLandingInsights(false);
                          }
                        }}
                        disabled={isLoadingLandingInsights}
                      >
                        {isLoadingLandingInsights ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Analyzing...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4 mr-2" />
                            AI Insights
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          try {
                            const params = new URLSearchParams();
                            if (landingSearchFilters.placement && landingSearchFilters.placement !== "all") {
                              params.set("placement", landingSearchFilters.placement);
                            }
                            if (landingSearchFilters.startDate) {
                              params.set("startDate", landingSearchFilters.startDate);
                            }
                            if (landingSearchFilters.endDate) {
                              params.set("endDate", landingSearchFilters.endDate);
                            }
                            const res = await fetch(`/api/landing-search-leads/export?${params.toString()}`);
                            if (!res.ok) {
                              throw new Error("Failed to export leads");
                            }
                            const blob = await res.blob();
                            const url = window.URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.href = url;
                            a.download = `landing-search-leads_${new Date().toISOString().slice(0, 10)}.csv`;
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                            window.URL.revokeObjectURL(url);
                          } catch (error) {
                            console.error("Error exporting landing search leads:", error);
                            toast.error("Failed to export CSV");
                          }
                        }}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Export CSV
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={selectedLandingLeadIds.size === 0 || isDeletingLandingLeads}
                        onClick={async () => {
                          if (selectedLandingLeadIds.size === 0) return;
                          if (!confirm(`Delete ${selectedLandingLeadIds.size} selected leads? This cannot be undone.`)) {
                            return;
                          }
                          try {
                            setIsDeletingLandingLeads(true);
                            const ids = Array.from(selectedLandingLeadIds);
                            const res = await fetch("/api/landing-search-leads", {
                              method: "DELETE",
                              headers: {
                                "Content-Type": "application/json",
                              },
                              body: JSON.stringify({ ids }),
                            });
                            if (!res.ok) {
                              throw new Error("Failed to delete leads");
                            }
                            setLandingSearchLeads((prev) => prev.filter((lead) => !selectedLandingLeadIds.has(lead.id)));
                            setSelectedLandingLeadIds(new Set());
                            toast.success("Selected leads deleted");
                          } catch (error) {
                            console.error("Error deleting landing search leads:", error);
                            toast.error("Failed to delete leads");
                          } finally {
                            setIsDeletingLandingLeads(false);
                          }
                        }}
                      >
                        {isDeletingLandingLeads ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Deleting...
                          </>
                        ) : (
                          <>
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete Selected
                          </>
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 bg-white border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center gap-2">
                      <Filter className="h-4 w-4 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">Filters:</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="landing-placement" className="text-xs text-gray-600">
                        Placement
                      </Label>
                      <Select
                        value={landingSearchFilters.placement}
                        onValueChange={(value) =>
                          setLandingSearchFilters((prev) => ({ ...prev, placement: value }))
                        }
                      >
                        <SelectTrigger id="landing-placement" className="w-40 h-8">
                          <SelectValue placeholder="Placement" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All</SelectItem>
                          <SelectItem value="landing_hero">Landing Hero</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="landing-start" className="text-xs text-gray-600">
                        From
                      </Label>
                      <Input
                        id="landing-start"
                        type="date"
                        className="h-8 w-36"
                        value={landingSearchFilters.startDate}
                        onChange={(e) =>
                          setLandingSearchFilters((prev) => ({ ...prev, startDate: e.target.value }))
                        }
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="landing-end" className="text-xs text-gray-600">
                        To
                      </Label>
                      <Input
                        id="landing-end"
                        type="date"
                        className="h-8 w-36"
                        value={landingSearchFilters.endDate}
                        onChange={(e) =>
                          setLandingSearchFilters((prev) => ({ ...prev, endDate: e.target.value }))
                        }
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs text-gray-600"
                      onClick={() =>
                        setLandingSearchFilters({ placement: "all", startDate: "", endDate: "" })
                      }
                    >
                      Clear
                    </Button>
                  </div>
                </div>

                {isLoadingLandingSearchLeads ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-400" />
                      <p className="text-gray-500">Loading landing search leads...</p>
                    </div>
                  </div>
                ) : landingSearchLeads.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-gray-400 mb-4">
                      <Search className="h-12 w-12 mx-auto" />
                    </div>
                    <p className="text-gray-500 text-lg mb-2">No search leads yet</p>
                    <p className="text-gray-400 text-sm">
                      Searches from the landing page hero will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {landingInsights && (
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        <Card className="lg:col-span-2">
                          <CardHeader className="flex flex-row items-center justify-between gap-2">
                            <CardTitle className="flex items-center gap-2">
                              <BarChart2 className="h-5 w-5 text-emerald-600" />
                              AI Summary & Recommendations
                            </CardTitle>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-gray-400 hover:text-gray-700"
                              onClick={() => setLandingInsights(null)}
                              aria-label="Dismiss AI insights"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </CardHeader>
                          <CardContent>
                            <div className="prose prose-sm max-w-none">
                              <p className="whitespace-pre-wrap text-sm text-gray-800">
                                {landingInsights.summary}
                              </p>
                            </div>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardHeader>
                            <CardTitle className="text-sm">Top Queries</CardTitle>
                          </CardHeader>
                          <CardContent>
                            {landingInsights.topQueries.length === 0 ? (
                              <p className="text-xs text-gray-500">No top queries yet.</p>
                            ) : (
                              <ul className="space-y-1 max-h-64 overflow-y-auto">
                                {landingInsights.topQueries.slice(0, 10).map((q) => (
                                  <li
                                    key={q.query}
                                    className="flex items-center justify-between gap-2 text-xs"
                                  >
                                    <span className="truncate" title={q.query}>
                                      {q.query}
                                    </span>
                                    <Badge variant="outline">{q.count}</Badge>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </CardContent>
                        </Card>
                        {landingInsights.themes && landingInsights.themes.length > 0 && (
                          <Card className="lg:col-span-3">
                            <CardHeader>
                              <CardTitle className="text-sm">
                                Thematic Demand (Grouped Searches)
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                                <div className="lg:col-span-2 h-64">
                                  <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                      data={landingInsights.themes.map((t) => ({
                                        name: t.name,
                                        total: t.total,
                                      }))}
                                    >
                                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                      <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                                      <YAxis tick={{ fontSize: 10 }} />
                                      <Tooltip />
                                      <Bar
                                        dataKey="total"
                                        fill="#6366f1"
                                        radius={[4, 4, 0, 0]}
                                      />
                                    </BarChart>
                                  </ResponsiveContainer>
                                </div>
                                <div className="space-y-2 max-h-64 overflow-y-auto">
                                  {landingInsights.themes.map((t) => (
                                    <div key={t.name} className="border rounded-md p-2">
                                      <div className="flex items-center justify-between gap-2 mb-1">
                                        <span className="text-xs font-semibold truncate">
                                          {t.name}
                                        </span>
                                        <Badge variant="outline" className="text-[10px]">
                                          {t.total} searches
                                        </Badge>
                                      </div>
                                      <ul className="space-y-0.5">
                                        {t.queries.slice(0, 3).map((q) => (
                                          <li
                                            key={q.query}
                                            className="text-[11px] text-gray-600 truncate"
                                            title={q.query}
                                          >
                                            {q.query}{" "}
                                            <span className="text-gray-400">({q.count})</span>
                                          </li>
                                        ))}
                                        {t.queries.length > 3 && (
                                          <li className="text-[11px] text-gray-400">
                                            +{t.queries.length - 3} more variations
                                          </li>
                                        )}
                                      </ul>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-sm">Daily Searches</CardTitle>
                        </CardHeader>
                        <CardContent className="h-56">
                          {landingInsights?.dailyCounts?.length ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={landingInsights.dailyCounts}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                                <YAxis tick={{ fontSize: 10 }} />
                                <Tooltip />
                                <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          ) : (
                            <p className="text-xs text-gray-500">No daily data yet.</p>
                          )}
                        </CardContent>
                      </Card>
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-sm">Hourly Distribution</CardTitle>
                        </CardHeader>
                        <CardContent className="h-56">
                          {landingInsights?.hourlyDistribution?.length ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={landingInsights.hourlyDistribution}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
                                <YAxis tick={{ fontSize: 10 }} />
                                <Tooltip />
                                <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          ) : (
                            <p className="text-xs text-gray-500">No hourly data yet.</p>
                          )}
                        </CardContent>
                      </Card>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3">
                              <Checkbox
                                checked={
                                  landingSearchLeads.length > 0 &&
                                  selectedLandingLeadIds.size === landingSearchLeads.length
                                }
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    setSelectedLandingLeadIds(
                                      new Set(landingSearchLeads.map((lead) => lead.id))
                                    );
                                  } else {
                                    setSelectedLandingLeadIds(new Set());
                                  }
                                }}
                                aria-label="Select all"
                              />
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Query
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Placement
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Path
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              User
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Date &amp; Time
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {landingSearchLeads.map((lead) => (
                            <tr key={lead.id}>
                              <td className="px-4 py-3">
                                <Checkbox
                                  checked={selectedLandingLeadIds.has(lead.id)}
                                  onCheckedChange={(checked) => {
                                    setSelectedLandingLeadIds((prev) => {
                                      const next = new Set(prev);
                                      if (checked) {
                                        next.add(lead.id);
                                      } else {
                                        next.delete(lead.id);
                                      }
                                      return next;
                                    });
                                  }}
                                  aria-label="Select lead"
                                />
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-900 max-w-xs">
                                <span className="line-clamp-2">{lead.query}</span>
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-700">
                                <Badge variant="outline">
                                  {lead.placement || "landing_hero"}
                                </Badge>
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-500">
                                {lead.landingPath || "/"}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-500">
                                {lead.userId ? (
                                  lead.userId
                                ) : (
                                  <span className="italic text-gray-400">Anonymous</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-500 whitespace-nowrap">
                                {new Date(lead.createdAt).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Clients Tab */}
            {activeTab === "clients" && (
              <div>
                {/* Client Stats */}
                <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Total Clients</p>
                          <p className="text-2xl font-bold text-blue-600">
                            {clientAnalytics.totalClients}
                          </p>
                        </div>
                        <Users className="h-8 w-8 text-blue-600" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Active Clients</p>
                          <p className="text-2xl font-bold text-emerald-600">
                            {clientAnalytics.activeClients}
                          </p>
                        </div>
                        <BarChart2 className="h-8 w-8 text-emerald-600" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Active Projects</p>
                          <p className="text-2xl font-bold text-purple-600">
                            {clientAnalytics.totalProjects}
                          </p>
                        </div>
                        <Briefcase className="h-8 w-8 text-purple-600" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Onboarded</p>
                          <p className="text-2xl font-bold text-teal-600">
                            {clientAnalytics.onboardedClients}
                          </p>
                        </div>
                        <Check className="h-8 w-8 text-teal-600" />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Search and Filter */}
                <div className="flex gap-4 mb-6">
                  <div className="flex-1">
                    <Input
                      placeholder="Search clients by name or email..."
                      value={clientSearchQuery}
                      onChange={(e) => setClientSearchQuery(e.target.value)}
                      className="w-full"
                    />
                  </div>
                  <Select value={clientFilter} onValueChange={setClientFilter}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Filter by..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="onboarded">Onboarded only</SelectItem>
                      <SelectItem value="all">All Clients</SelectItem>
                      <SelectItem value="recent">Recent (Last 30 days)</SelectItem>
                      <SelectItem value="active">Active (Has matches)</SelectItem>
                      <SelectItem value="projects">With Projects</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {isLoadingClients ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-400" />
                      <p className="text-gray-500">Loading clients...</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-6">
                    {filteredAdminClients.map((client) => (
                        <Card key={client.id} className="hover:shadow-lg transition-shadow">
                          <CardContent className="p-6">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between mb-4">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-3 mb-2">
                                  <Avatar className="h-10 w-10">
                                    <AvatarFallback className="bg-gradient-to-br from-green-500 to-teal-600 text-white text-lg font-bold">
                                      {client.name?.[0]?.toUpperCase() || client.email[0].toUpperCase()}
                                    </AvatarFallback>
                                  </Avatar>
                                  <h3 className="text-xl font-bold text-gray-900">
                                    {client.name || 'Unnamed Client'}
                                  </h3>
                                  {client.profile?.onboarded ? (
                                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                      Onboarded
                                    </Badge>
                                  ) : (
                                    <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200">
                                      Not onboarded
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-gray-600 mb-1">{client.email}</p>
                                {client.phone && (
                                  <p className="text-gray-500 text-sm mb-2">{client.phone}</p>
                                )}
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
                                  <span>Joined: {format(new Date(client.createdAt), 'MMM dd, yyyy')}</span>
                                  {client.lastLoginAt && (
                                    <span>Last login: {format(new Date(client.lastLoginAt), 'MMM dd, yyyy')}</span>
                                  )}
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedClient(client);
                                    setIsClientDialogOpen(true);
                                  }}
                                >
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Details
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleDeleteClient(client.id)}
                                  disabled={deletingClientId === client.id}
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                                >
                                  {deletingClientId === client.id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <>
                                      <Trash2 className="h-4 w-4 mr-2" />
                                      Remove client
                                    </>
                                  )}
                                </Button>
                              </div>
                            </div>

                            {/* Stats */}
                            <div className="grid grid-cols-3 gap-4 mb-4">
                              <div className="text-center p-3 bg-blue-50 rounded-lg">
                                <div className="text-2xl font-bold text-blue-600">{client.stats.totalMatches}</div>
                                <div className="text-sm text-blue-600">Matches</div>
                              </div>
                              <div className="text-center p-3 bg-green-50 rounded-lg">
                                <div className="text-2xl font-bold text-green-600">{client.stats.totalProjects}</div>
                                <div className="text-sm text-green-600">Projects</div>
                              </div>
                              <div className="text-center p-3 bg-purple-50 rounded-lg">
                                <div className="text-2xl font-bold text-purple-600">{client.stats.totalOwnedProjects}</div>
                                <div className="text-sm text-purple-600">Owned Projects</div>
                              </div>
                            </div>

                            {/* Requirements Summary */}
                            {client.requirements && (
                              <div className="mb-4">
                                <h4 className="font-semibold text-gray-900 mb-2">Requirements</h4>
                                <div className="flex flex-wrap gap-2">
                                  {client.requirements.domains.slice(0, 5).map((domain, idx) => (
                                    <Badge key={idx} variant="secondary" className="text-xs">
                                      {domain}
                                    </Badge>
                                  ))}
                                  {client.requirements.domains.length > 5 && (
                                    <Badge variant="secondary" className="text-xs">
                                      +{client.requirements.domains.length - 5} more
                                    </Badge>
                                  )}
                                </div>
                                {client.requirements.companyName && (
                                  <p className="text-sm text-gray-600 mt-2">
                                    Company: {client.requirements.companyName}
                                  </p>
                                )}
                              </div>
                            )}

                            {/* Recent Activity */}
                            {(client.recentMatches.length > 0 || client.recentProjects.length > 0) && (
                              <div>
                                <h4 className="font-semibold text-gray-900 mb-2">Recent Activity</h4>
                                <div className="space-y-2">
                                  {client.recentMatches.slice(0, 2).map((match) => (
                                    <div key={match.id} className="text-sm text-gray-600">
                                      <span className="font-medium">Match:</span> {match.provider.name || match.provider.email} 
                                      <Badge variant="outline" className="ml-2 text-xs">
                                        {match.status}
                                      </Badge>
                                    </div>
                                  ))}
                                  {client.recentProjects.slice(0, 2).map((project) => (
                                    <div key={project.id} className="text-sm text-gray-600">
                                      <span className="font-medium">Project:</span> {project.title}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    
                    {filteredAdminClients.length === 0 && (
                      <div className="text-center py-12">
                        <Users className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">No clients found</h3>
                        <p className="text-gray-500">
                          {clients.length === 0
                            ? "No client records loaded yet."
                            : "Try changing the filter or search to see more clients."}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Jobs Tab */}
            {activeTab === "jobs" && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h1 className="text-3xl font-bold">Jobs Management</h1>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      hasFetchedJobs.current = false;
                      fetchJobs();
                    }}
                    disabled={isLoadingJobs}
                  >
                    {isLoadingJobs ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Refreshing...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Refresh
                      </>
                    )}
                  </Button>
                </div>

                {/* Stats Panel */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <Card>
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Total Jobs</p>
                          <p className="text-3xl font-bold text-gray-900 mt-2">{jobs.length}</p>
                        </div>
                        <Briefcase className="h-8 w-8 text-blue-500" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Active Jobs</p>
                          <p className="text-3xl font-bold text-green-600 mt-2">
                            {jobs.filter(job => job.status === "ACTIVE").length}
                          </p>
                        </div>
                        <Check className="h-8 w-8 text-green-500" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Draft Jobs</p>
                          <p className="text-3xl font-bold text-yellow-600 mt-2">
                            {jobs.filter(job => job.status === "DRAFT").length}
                          </p>
                        </div>
                        <FileText className="h-8 w-8 text-yellow-500" />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {isLoadingJobs ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-400" />
                      <p className="text-gray-500">Loading jobs...</p>
                    </div>
                  </div>
                ) : jobs.length === 0 ? (
                  <div className="text-center py-12">
                    <Briefcase className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No jobs found</h3>
                    <p className="text-gray-500">No jobs have been posted yet.</p>
                  </div>
                ) : (
                  <div className="grid gap-6">
                    {jobs.map((job) => (
                      <Card key={job.id} className="hover:shadow-lg transition-shadow">
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <h3 className="text-xl font-bold text-gray-900">{job.title}</h3>
                                <Badge 
                                  variant={
                                    job.status === "ACTIVE" ? "default" : 
                                    job.status === "DRAFT" ? "secondary" : 
                                    "outline"
                                  }
                                  className={
                                    job.status === "ACTIVE" ? "bg-green-100 text-green-700" :
                                    job.status === "DRAFT" ? "bg-yellow-100 text-yellow-700" :
                                    "bg-gray-100 text-gray-700"
                                  }
                                >
                                  {job.status}
                                </Badge>
                                {job.visibility === "INVITE_ONLY" && (
                                  <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                                    Invite Only
                                  </Badge>
                                )}
                              </div>
                              <p className="text-gray-600 mb-2">{job.category} • {job.subcategory}</p>
                              <div className="flex items-center gap-4 text-sm text-gray-500 mb-2">
                                <span>Posted by: {job.client?.name || 'Unknown'} ({job.client?.email || 'Unknown'})</span>
                                <span>•</span>
                                <span>Client ID: {job.clientId}</span>
                              </div>
                              {job.postedAt && (
                                <p className="text-sm text-gray-500">
                                  Posted: {format(new Date(job.postedAt), 'MMM dd, yyyy HH:mm')}
                                </p>
                              )}
                              {job.description && (
                                <p className="text-gray-600 mt-3 line-clamp-2">{job.description}</p>
                              )}
                              {job.applicationCount > 0 && (
                                <div className="mt-3">
                                  <Badge variant="secondary" className="bg-blue-50 text-blue-700">
                                    {job.applicationCount} {job.applicationCount === 1 ? 'application' : 'applications'}
                                  </Badge>
                                </div>
                              )}
                            </div>
                            <div className="flex gap-2 ml-4">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedJob(job);
                                  setIsJobDialogOpen(true);
                                }}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                View Details
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeleteJob(job.id)}
                                disabled={isDeletingJob === job.id}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                {isDeletingJob === job.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <>
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>

                          {/* Applications Summary for this job */}
                          {job.applicationCount > 0 && (
                            <div className="mt-4 border-t pt-4">
                              <div className="flex items-center justify-between mb-3">
                                <h4 className="text-sm font-semibold text-gray-900">
                                  Applications ({job.applicationCount})
                                </h4>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => fetchJobApplications(job.id)}
                                  disabled={jobApplicationsLoading[job.id]}
                                >
                                  {jobApplicationsLoading[job.id] ? (
                                    <>
                                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                      Loading
                                    </>
                                  ) : (
                                    "Load Applications"
                                  )}
                                </Button>
                              </div>

                              {jobApplications[job.id] && jobApplications[job.id].length > 0 && (
                                <div className="space-y-3">
                                  {jobApplications[job.id].map((app: any) => (
                                    <div
                                      key={app.id}
                                      className="rounded-lg border border-gray-200 p-3 bg-gray-50"
                                    >
                                      <div className="flex items-start justify-between gap-3">
                                        <div className="space-y-1">
                                          <p className="text-sm font-semibold text-gray-900">
                                            {app.expert?.name || "Applicant"}{" "}
                                            <span className="text-xs font-normal text-gray-500">
                                              ({app.expert?.email || "No email"})
                                            </span>
                                          </p>
                                          <p className="text-xs text-gray-500">
                                            Applied{" "}
                                            {app.createdAt
                                              ? new Date(app.createdAt).toLocaleString()
                                              : ""}
                                          </p>
                                          {app.coverLetter && (
                                            <p className="mt-1 text-sm text-gray-700 line-clamp-3">
                                              {app.coverLetter}
                                            </p>
                                          )}
                                        </div>
                                        <div className="flex flex-col gap-1 items-end">
                                          <Badge
                                            variant="outline"
                                            className="text-xs px-2 py-0.5 capitalize"
                                          >
                                            {app.status}
                                          </Badge>
                                          <div className="flex gap-1 mt-2">
                                            <Button
                                              size="sm"
                                              variant="outline"
                                              className="h-7 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                                              onClick={async () => {
                                                try {
                                                  const res = await fetch(
                                                    `/api/jobs/${job.id}/applications/${app.id}`,
                                                    {
                                                      method: "PATCH",
                                                      headers: {
                                                        "Content-Type": "application/json",
                                                      },
                                                      body: JSON.stringify({
                                                        status: "REJECTED",
                                                      }),
                                                    }
                                                  );
                                                  if (!res.ok) {
                                                    const err = await res.json().catch(
                                                      () => null
                                                    );
                                                    toast.error(
                                                      err?.error ??
                                                        "Failed to reject application"
                                                    );
                                                    return;
                                                  }
                                                  toast.success("Application rejected");
                                                  await fetchJobApplications(job.id);
                                                } catch (error) {
                                                  console.error(
                                                    "Failed to reject application",
                                                    error
                                                  );
                                                  toast.error(
                                                    "Failed to reject application"
                                                  );
                                                }
                                              }}
                                            >
                                              Reject
                                            </Button>
                                            <Button
                                              size="sm"
                                              variant="outline"
                                              className="h-7 px-2 text-xs text-red-700 border-red-200 hover:bg-red-50"
                                              onClick={async () => {
                                                if (
                                                  !confirm(
                                                    "Delete this application permanently? This cannot be undone."
                                                  )
                                                ) {
                                                  return;
                                                }
                                                try {
                                                  const res = await fetch(
                                                    `/api/jobs/${job.id}/applications/${app.id}`,
                                                    {
                                                      method: "DELETE",
                                                    }
                                                  );
                                                  if (!res.ok) {
                                                    const err = await res.json().catch(
                                                      () => null
                                                    );
                                                    toast.error(
                                                      err?.error ??
                                                        "Failed to delete application"
                                                    );
                                                    return;
                                                  }
                                                  toast.success("Application deleted");
                                                  await fetchJobApplications(job.id);
                                                } catch (error) {
                                                  console.error(
                                                    "Failed to delete application",
                                                    error
                                                  );
                                                  toast.error(
                                                    "Failed to delete application"
                                                  );
                                                }
                                              }}
                                            >
                                              Delete
                                            </Button>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Vetting Completion Tab */}
            {activeTab === "vetting" && (
              <div>
                <div className="flex justify-between items-center mb-8">
                  <div>
                    <h1 className="text-3xl font-bold">Vetting Form Completion</h1>
                    <p className="text-gray-600 mt-2">Track provider vetting form completion and identify profiles ready for review</p>
                  </div>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                  {(() => {
                    const completionStats = providers.reduce((acc, provider) => {
                      const completion = calculateVettingCompletion(provider);
                      if (completion.percentage === 100) acc.complete++;
                      else if (completion.percentage >= 80) acc.nearComplete++;
                      else if (completion.percentage >= 50) acc.partial++;
                      else acc.incomplete++;
                      return acc;
                    }, { complete: 0, nearComplete: 0, partial: 0, incomplete: 0 });

                    return (
                      <>
                        <Card className="bg-green-50 border-green-200">
                          <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm font-medium text-green-600">Complete</p>
                                <p className="text-2xl font-bold text-green-700">{completionStats.complete}</p>
                              </div>
                              <Check className="h-8 w-8 text-green-600" />
                            </div>
                          </CardContent>
                        </Card>
                        <Card className="bg-blue-50 border-blue-200">
                          <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm font-medium text-blue-600">Near Complete</p>
                                <p className="text-2xl font-bold text-blue-700">{completionStats.nearComplete}</p>
                              </div>
                              <Clock className="h-8 w-8 text-blue-600" />
                            </div>
                          </CardContent>
                        </Card>
                        <Card className="bg-yellow-50 border-yellow-200">
                          <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm font-medium text-yellow-600">Partial</p>
                                <p className="text-2xl font-bold text-yellow-700">{completionStats.partial}</p>
                              </div>
                              <AlertCircle className="h-8 w-8 text-yellow-600" />
                            </div>
                          </CardContent>
                        </Card>
                        <Card className="bg-red-50 border-red-200">
                          <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm font-medium text-red-600">Incomplete</p>
                                <p className="text-2xl font-bold text-red-700">{completionStats.incomplete}</p>
                              </div>
                              <XIcon className="h-8 w-8 text-red-600" />
                            </div>
                          </CardContent>
                        </Card>
                      </>
                    );
                  })()}
                </div>

                {/* Providers List */}
                <div className="grid grid-cols-1 gap-6">
                  {filterProvidersByName(filterProvidersByExpertise(providers, expertiseFilter), nameSearchQuery).length > 0 ? (
                    filterProvidersByName(filterProvidersByExpertise(providers, expertiseFilter), nameSearchQuery).map((provider) => {
                      const completion = calculateVettingCompletion(provider);
                      const isExpanded = isProviderExpanded(provider.id);
                      return (
                        <Card 
                          key={provider.id} 
                          className={`hover:shadow-lg transition-all duration-300 border-4 ${getExpertiseColor(provider.coreCapability).border}`}
                          style={{ backgroundColor: getExpertiseColor(provider.coreCapability).bg }}
                        >
                          <CardContent className="p-6">
                            {/* Header - Always Visible */}
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center gap-4">
                                <Avatar className="h-12 w-12">
                                  <AvatarImage src={provider.profileImageUrl || undefined} />
                                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-lg font-bold">
                                    {provider.user.name?.[0]?.toUpperCase() || provider.user.email[0].toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <div className="flex items-center gap-2 mb-1">
                                    <h3 className="font-bold text-xl text-gray-900">
                                      {provider.user.name || 'Unnamed Provider'}
                                    </h3>
                                    {provider.coreCapability && (
                                      <Badge variant="outline" className="text-xs px-2 py-1 capitalize font-semibold">
                                        {provider.coreCapability}
                                      </Badge>
                                    )}
                                  </div>
                                  <p className="text-gray-600 text-base">{provider.user.email}</p>
                                </div>
                                <Badge className={`${getCompletionBadgeColor(completion.percentage)} text-sm px-3 py-2 whitespace-nowrap font-semibold`}>
                                  {completion.percentage}% Complete
                                </Badge>
                              </div>
                              <div className="flex items-center gap-3">
                                <Badge className={`${getStatusColor(provider.status)} text-sm px-3 py-2 whitespace-nowrap font-semibold`}>
                                  {provider.status}
                                </Badge>
                                {provider.status === 'PENDING' && completion.percentage < 100 && (
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={async () => {
                                      try {
                                        const res = await fetch(`/api/admin/providers/${provider.id}/remind`, { method: 'POST' });
                                        if (!res.ok) throw new Error('Failed');
                                        toast.success('Reminder email sent');
                                      } catch {
                                        toast.error('Failed to send reminder');
                                      }
                                    }}
                                    className="font-semibold"
                                  >
                                    <Mail className="h-4 w-4 mr-2" />
                                    Send Reminder
                                  </Button>
                                )}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedProvider(provider);
                                    setIsViewDialogOpen(true);
                                  }}
                                  className="font-semibold"
                                >
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Details
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => toggleProviderExpanded(provider.id)}
                                  className="font-semibold"
                                >
                                  {isExpanded ? (
                                    <ChevronUp className="h-4 w-4" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4" />
                                  )}
                                </Button>
                              </div>
                            </div>

                            {/* Progress Bar - Always Visible */}
                            <div className="mb-4">
                              <div className="flex justify-between text-base text-gray-700 mb-2 font-medium">
                                <span>Progress: {completion.completedFields}/{completion.totalFields} fields</span>
                                <span className={`font-bold ${getCompletionColor(completion.percentage)}`}>
                                  {completion.percentage}%
                                </span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-3">
                                <div
                                  className={`h-3 rounded-full transition-all duration-300 ${
                                    completion.percentage >= 100 ? 'bg-green-500' :
                                    completion.percentage >= 80 ? 'bg-blue-500' :
                                    completion.percentage >= 60 ? 'bg-yellow-500' :
                                    completion.percentage >= 40 ? 'bg-orange-500' : 'bg-red-500'
                                  }`}
                                  style={{ width: `${completion.percentage}%` }}
                                />
                              </div>
                            </div>

                            {/* Missing Fields Summary - Always Visible */}
                            {completion.missingFields.length > 0 && (
                              <div className="mb-4">
                                <div className="flex items-center gap-2 mb-2">
                                  <AlertTriangle className="h-4 w-4 text-red-600" />
                                  <span className="font-semibold text-red-700">
                                    {completion.missingFields.length} missing field{completion.missingFields.length !== 1 ? 's' : ''}
                                  </span>
                                  <Button
                                    variant="link"
                                    size="sm"
                                    onClick={() => toggleProviderExpanded(provider.id)}
                                    className="text-blue-600 hover:text-blue-800 p-0 h-auto font-normal"
                                  >
                                    {isExpanded ? 'Hide details' : 'Show details'}
                                  </Button>
                                </div>
                              </div>
                            )}

                            {/* Expandable Content */}
                            {isExpanded && (
                              <div className="border-t pt-4 mt-4">
                                {/* Missing Fields - Enhanced */}
                                {completion.missingFields.length > 0 && (
                                  <div className="mb-6">
                                    <div className="flex items-center gap-2 mb-4">
                                      <AlertTriangle className="h-5 w-5 text-red-600" />
                                      <h4 className="text-lg font-bold text-red-700">Missing Required Fields</h4>
                                    </div>
                                    
                                    <div className="space-y-4">
                                      {completion.missingFields.map((field, idx) => {
                                        const fieldInfo = getFieldCategoryInfo(field);
                                        return (
                                          <div key={idx} className="bg-red-50 border border-red-200 rounded-lg p-4">
                                            <div className="flex items-start justify-between mb-2">
                                              <h5 className="font-bold text-red-800 text-base">{field}</h5>
                                              <Badge variant="outline" className="text-xs bg-red-100 text-red-700 border-red-300">
                                                {fieldInfo.page}
                                              </Badge>
                                            </div>
                                            <p className="text-sm text-red-700 mb-2">{fieldInfo.description}</p>
                                            {fieldInfo.options && (
                                              <div className="mt-2">
                                                <p className="text-xs font-medium text-red-600 mb-1">Available Options:</p>
                                                <div className="flex flex-wrap gap-1">
                                                  {fieldInfo.options.map((option, optIdx) => (
                                                    <Badge key={optIdx} variant="outline" className="text-xs bg-white text-red-600 border-red-300">
                                                      {option}
                                                    </Badge>
                                                  ))}
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}

                                {/* Ready for Review Indicator */}
                                {completion.isComplete && provider.status === 'PENDING' && (
                                  <div className="p-4 bg-green-50 border-2 border-green-200 rounded-lg">
                                    <div className="flex items-center gap-3">
                                      <Check className="h-5 w-5 text-green-600" />
                                      <div>
                                        <span className="text-base font-bold text-green-800">
                                          ✅ Ready for Review
                                        </span>
                                        <p className="text-sm text-green-700 mt-1">
                                          All vetting fields completed - ready for approval
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}


                          </CardContent>
                        </Card>
                      );
                    })
                  ) : (
                    <Card className="p-8 flex flex-col items-center justify-center col-span-full">
                      <div className="text-xl font-semibold text-muted-foreground">No providers found</div>
                      <div className="text-base text-muted-foreground">No provider profiles have been created yet.</div>
                    </Card>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>

        {/* View Provider Dialog */}
        <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col bg-white">
            <DialogHeader>
              <DialogTitle>Provider Profile Details</DialogTitle>
              <DialogDescription>
                Review the provider's complete profile before making a decision.
              </DialogDescription>
            </DialogHeader>

            {selectedProvider && (
              <div className="space-y-6 overflow-y-auto pr-4">
                {/* Basic Information Section */}
                <div>
                  <h3 className="font-semibold mb-2">Basic Information</h3>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">Name:</span>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={selectedProvider.profileImageUrl || undefined} />
                          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-sm font-bold">
                            {selectedProvider.user.name?.[0]?.toUpperCase() || selectedProvider.user.email[0].toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-gray-600">{selectedProvider.user.name || 'Not provided'}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">Email:</span>
                      <span className="text-gray-600">{selectedProvider.user.email}</span>
                    </div>
                    {selectedProvider.user.phone && (
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">Phone:</span>
                        <span className="text-gray-600">{selectedProvider.user.phone}</span>
                      </div>
                    )}
                    {selectedProvider.mobileNumber && (
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">Mobile:</span>
                        <span className="text-gray-600">{selectedProvider.mobileNumber}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">Profile Created:</span>
                      <span className="text-gray-600">{new Date(selectedProvider.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">Last Updated:</span>
                      <span className="text-gray-600">{new Date(selectedProvider.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                {/* Enhanced Vetting Completion Section */}
                <div>
                  <h3 className="font-semibold mb-4 text-lg">Vetting Form Completion Status</h3>
                  {(() => {
                    const completion = calculateVettingCompletion(selectedProvider);
                    return (
                      <div className="space-y-4">
                        {/* Completion Overview */}
                        <div className="bg-gray-50 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-base font-semibold text-gray-800">Overall Progress</span>
                            <Badge className={`${getCompletionBadgeColor(completion.percentage)} text-sm px-3 py-1 whitespace-nowrap font-semibold`}>
                              {completion.percentage}% Complete
                            </Badge>
                          </div>
                          
                          <div className="mb-3">
                            <div className="flex justify-between text-sm text-gray-700 mb-2 font-medium">
                              <span>Fields Completed: {completion.completedFields}/{completion.totalFields}</span>
                              <span className={`font-bold ${getCompletionColor(completion.percentage)}`}>
                                {completion.percentage}%
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-3">
                              <div
                                className={`h-3 rounded-full transition-all duration-300 ${
                                  completion.percentage >= 100 ? 'bg-green-500' :
                                  completion.percentage >= 80 ? 'bg-blue-500' :
                                  completion.percentage >= 60 ? 'bg-yellow-500' :
                                  completion.percentage >= 40 ? 'bg-orange-500' : 'bg-red-500'
                                }`}
                                style={{ width: `${completion.percentage}%` }}
                              />
                            </div>
                          </div>

                          {/* Ready for Review Indicator */}
                          {completion.isComplete && selectedProvider.status === 'PENDING' && (
                            <div className="p-3 bg-green-100 border border-green-300 rounded-lg">
                              <div className="flex items-center gap-2">
                                <Check className="h-5 w-5 text-green-600" />
                                <div>
                                  <span className="text-sm font-bold text-green-800">
                                    ✅ Ready for Review
                                  </span>
                                  <p className="text-xs text-green-700 mt-1">
                                    All vetting fields completed - ready for approval
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Missing Fields - Enhanced */}
                        {completion.missingFields.length > 0 && (
                          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                            <div className="flex items-center gap-2 mb-4">
                              <AlertTriangle className="h-5 w-5 text-red-600" />
                              <h4 className="text-lg font-bold text-red-700">
                                Missing Required Fields ({completion.missingFields.length})
                              </h4>
                            </div>
                            
                            <div className="space-y-3">
                              {completion.missingFields.map((field, idx) => {
                                const fieldInfo = getFieldCategoryInfo(field);
                                return (
                                  <div key={idx} className="bg-white border border-red-300 rounded-lg p-3">
                                    <div className="flex items-start justify-between mb-2">
                                      <h5 className="font-bold text-red-800 text-sm">{field}</h5>
                                      <Badge variant="outline" className="text-xs bg-red-100 text-red-700 border-red-300">
                                        {fieldInfo.page}
                                      </Badge>
                                    </div>
                                    <p className="text-xs text-red-700 mb-2">{fieldInfo.description}</p>
                                    {fieldInfo.options && (
                                      <div className="mt-2">
                                        <p className="text-xs font-medium text-red-600 mb-1">Available Options:</p>
                                        <div className="flex flex-wrap gap-1">
                                          {fieldInfo.options.map((option, optIdx) => (
                                            <Badge key={optIdx} variant="outline" className="text-xs bg-white text-red-600 border-red-300">
                                              {option}
                                            </Badge>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Completed Fields Summary */}
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <Check className="h-5 w-5 text-green-600" />
                            <h4 className="text-lg font-bold text-green-700">
                              Completed Fields ({completion.completedFields})
                            </h4>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-2">
                            {Object.entries(selectedProvider).map(([key, value]) => {
                              // Skip certain fields that are always present or not part of vetting
                              if (['id', 'userId', 'status', 'createdAt', 'updatedAt', 'socials', 'cvUrl', 'cvContent', 'cvFileName', 'cvFileSize', 'cvUploadedAt', 'vettingStep'].includes(key)) {
                                return null;
                              }
                              
                              // Check if the field has a meaningful value
                              if (value && 
                                  (typeof value === 'string' && value.trim() !== '') ||
                                  (Array.isArray(value) && value.length > 0) ||
                                  (typeof value === 'object' && value !== null && Object.keys(value).length > 0) ||
                                  (typeof value === 'boolean' && value === true)) {
                                
                                const fieldInfo = getFieldCategoryInfo(key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()));
                                return (
                                  <div key={key} className="bg-white border border-green-300 rounded p-2">
                                    <div className="flex items-start justify-between mb-1">
                                      <span className="text-xs font-semibold text-green-800">{fieldInfo.section}</span>
                                      <Badge variant="outline" className="text-xs bg-green-100 text-green-700 border-green-300">
                                        {fieldInfo.page}
                                      </Badge>
                                    </div>
                                    <div className="text-xs text-green-700">
                                      {Array.isArray(value) ? (
                                        <div className="flex flex-wrap gap-1">
                                          {value.slice(0, 3).map((item, idx) => (
                                            <span key={idx} className="px-1 py-0.5 bg-green-100 text-green-700 rounded text-xs">
                                              {typeof item === 'object' && item !== null 
                                                ? (key === 'experience' 
                                                    ? `${item.position || 'Position'} at ${item.company || 'Company'}`
                                                    : key === 'education'
                                                    ? `${item.degree || 'Degree'} from ${item.institution || 'Institution'}`
                                                    : '✓ Completed')
                                                : String(item)}
                                            </span>
                                          ))}
                                          {value.length > 3 && (
                                            <span className="px-1 py-0.5 bg-green-100 text-green-700 rounded text-xs">
                                              +{value.length - 3} more
                                            </span>
                                          )}
                                        </div>
                                      ) : typeof value === 'object' && value !== null ? (
                                        <span className="text-xs">
                                          {key === 'rateRange' ? `${value.min}-${value.max} ${value.currency}` : '✓ Completed'}
                                        </span>
                                      ) : typeof value === 'boolean' ? (
                                        <span className="text-xs">✓ Accepted</span>
                                      ) : (
                                        <span className="text-xs truncate block">{String(value).substring(0, 30)}{String(value).length > 30 ? '...' : ''}</span>
                                      )}
                                    </div>
                                  </div>
                                );
                              }
                              return null;
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Social Media Links Section */}
                <div className="mt-6">
                  <h3 className="font-semibold mb-2">Social Media Links</h3>
                  {Array.isArray(selectedProvider.socials) && selectedProvider.socials.length > 0 ? (
                    <ul className="space-y-1">
                      {selectedProvider.socials.map((soc: any, idx: number) => (
                        <li key={idx} className="flex items-center gap-2">
                          <span className="font-medium text-xs min-w-[80px]">
                            {soc.platform === 'Other' ? (soc.custom || 'Other') : soc.platform}:
                          </span>
                          <a
                            href={normalizeSocialUrl(soc.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline text-xs"
                          >
                            {soc.url}
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500">Not specified</p>
                  )}
                </div>

                {/* Enhanced Vetting Fields */}
                {selectedProvider.coreCapability && (
                  <div>
                    <h3 className="font-semibold mb-2">Core Capability</h3>
                    <p className="text-gray-600 capitalize">{selectedProvider.coreCapability}</p>
                  </div>
                )}

                {selectedProvider.positioningStatement && (
                  <div>
                    <h3 className="font-semibold mb-2">Positioning Statement</h3>
                    <p className="text-gray-600">{selectedProvider.positioningStatement}</p>
                  </div>
                )}

                {selectedProvider.tonePreference && (
                  <div>
                    <h3 className="font-semibold mb-2">Tone Preference</h3>
                    <p className="text-gray-600 capitalize">{selectedProvider.tonePreference}</p>
                  </div>
                )}



                {selectedProvider.subSpecialities && selectedProvider.subSpecialities.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-2">Sub-Specialities</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedProvider.subSpecialities.map((speciality: string, idx: number) => (
                        <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                          {speciality}
                        </span>
                      ))}
                    </div>
                  </div>
                )}




                {selectedProvider.industryExpertise && selectedProvider.industryExpertise.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-2">Industry Expertise</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedProvider.industryExpertise.map((industry: string, idx: number) => (
                        <span key={idx} className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">
                          {industry}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedProvider.advisoryTypes && Array.isArray(selectedProvider.advisoryTypes) && selectedProvider.advisoryTypes.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-2">Advisory Types</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedProvider.advisoryTypes.map((type: string, idx: number) => (
                        <span key={idx} className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-sm">
                          {type}
                        </span>
                      ))}
                    </div>
                  </div>
                )}



                {selectedProvider.timeCommitment && (
                  <div>
                    <h3 className="font-semibold mb-2">Time Commitment</h3>
                    <p className="text-gray-600">{selectedProvider.timeCommitment}</p>
                  </div>
                )}

                {selectedProvider.rateRange && (
                  <div>
                    <h3 className="font-semibold mb-2">Rate Range</h3>
                    <p className="text-gray-600">
                      {selectedProvider.rateRange.min} - {selectedProvider.rateRange.max} {selectedProvider.rateRange.currency}
                    </p>
                  </div>
                )}

                {selectedProvider.languages && selectedProvider.languages.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-2">Languages</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedProvider.languages.map((language: string, idx: number) => (
                        <span key={idx} className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm">
                          {language}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedProvider.travelWillingness && (
                  <div>
                    <h3 className="font-semibold mb-2">Travel Willingness</h3>
                    <p className="text-gray-600 capitalize">{selectedProvider.travelWillingness.replace('-', ' ')}</p>
                  </div>
                )}

                {selectedProvider.mobileNumber && (
                  <div>
                    <h3 className="font-semibold mb-2">Mobile Number</h3>
                    <p className="text-gray-600">{selectedProvider.mobileNumber}</p>
                  </div>
                )}

                {selectedProvider.generalAvailability && (
                  <div>
                    <h3 className="font-semibold mb-2">General Availability</h3>
                    <p className="text-gray-600 capitalize">{selectedProvider.generalAvailability.replace('-', ' ')}</p>
                  </div>
                )}

                {selectedProvider.engagementType && (
                  <div>
                    <h3 className="font-semibold mb-2">Engagement Type</h3>
                    <p className="text-gray-600 capitalize">{selectedProvider.engagementType.replace('-', ' ')}</p>
                  </div>
                )}

                {selectedProvider.ndaAccepted && (
                  <div>
                    <h3 className="font-semibold mb-2">NDA Accepted</h3>
                    <p className="text-green-600">✓ Yes</p>
                  </div>
                )}

                {selectedProvider.infoAccuracyAccepted && (
                  <div>
                    <h3 className="font-semibold mb-2">Information Accuracy Confirmed</h3>
                    <p className="text-green-600">✓ Yes</p>
                  </div>
                )}



                {(selectedProvider.cvUrl || selectedProvider.cvFileName || selectedProvider.cvContent) && (
                  <div>
                    <h3 className="font-semibold mb-2">CV</h3>
                    <div className="space-y-2">
                      {selectedProvider.cvFileName && (
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">File:</span>
                          <span className="text-sm text-gray-600">{selectedProvider.cvFileName}</span>
                        </div>
                      )}
                      {selectedProvider.cvFileSize && (
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">File size:</span>
                          <span className="text-sm text-gray-600">{(selectedProvider.cvFileSize / 1024).toFixed(1)} KB</span>
                        </div>
                      )}
                      {selectedProvider.cvUploadedAt && (
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">Uploaded:</span>
                          <span className="text-sm text-gray-600">{new Date(selectedProvider.cvUploadedAt).toLocaleDateString()}</span>
                        </div>
                      )}
                      
                      {/* CV Actions */}
                      <div className="flex gap-2 mt-3">
                        {selectedProvider.cvUrl ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(selectedProvider.cvUrl!, '_blank')}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            View CV
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(`/api/provider/cv/${selectedProvider.userId}`, '_blank')}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            View CV
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const link = document.createElement('a');
                            link.href = `/api/provider/cv/${selectedProvider.userId}`;
                            link.download = selectedProvider.cvFileName || "resume.pdf";
                            link.click();
                          }}
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Download CV
                        </Button>
                      </div>
                      
                      {selectedProvider.cvContent && (
                        <div className="mt-3">
                          <h4 className="font-medium text-sm mb-2">CV Content Preview:</h4>
                          <div className="bg-gray-50 p-3 rounded-md max-h-40 overflow-y-auto">
                            <p className="text-sm text-gray-700 whitespace-pre-wrap">
                              {selectedProvider.cvContent.length > 500 
                                ? selectedProvider.cvContent.substring(0, 500) + '...'
                                : selectedProvider.cvContent
                              }
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
              {selectedProvider && selectedProvider.status === 'PENDING' && (
                <>
                  <Button
                    variant="default"
                    onClick={() => handleStatusUpdate(selectedProvider.id, 'APPROVED')}
                    disabled={isUpdating}
                  >
                    Approve
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => handleStatusUpdate(selectedProvider.id, 'REJECTED')}
                    disabled={isUpdating}
                  >
                    Reject
                  </Button>
                </>
              )}
              {selectedProvider && selectedProvider.status !== 'ARCHIVED' && (
                <Button
                  variant="secondary"
                  onClick={() => handleStatusUpdate(selectedProvider.id, 'ARCHIVED')}
                  disabled={isUpdating}
                >
                  Archive
                </Button>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* Client Details Dialog */}
        <Dialog open={isClientDialogOpen} onOpenChange={setIsClientDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white">
            <DialogHeader>
              <DialogTitle>Client Details</DialogTitle>
              <DialogDescription>
                Complete profile information for {selectedClient?.name || selectedClient?.email}
              </DialogDescription>
            </DialogHeader>
            
            {selectedClient && (
              <div className="space-y-6">
                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Basic Information</h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">Name:</span>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-gradient-to-br from-green-500 to-teal-600 text-white text-sm font-bold">
                              {selectedClient.name?.[0]?.toUpperCase() || selectedClient.email[0].toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span>{selectedClient.name || 'Not provided'}</span>
                        </div>
                      </div>
                      <p><span className="font-medium">Email:</span> {selectedClient.email}</p>
                      <p><span className="font-medium">Phone:</span> {selectedClient.phone || 'Not provided'}</p>
                      <p><span className="font-medium">Joined:</span> {format(new Date(selectedClient.createdAt), 'MMM dd, yyyy HH:mm')}</p>
                      {selectedClient.lastLoginAt && (
                        <p><span className="font-medium">Last Login:</span> {format(new Date(selectedClient.lastLoginAt), 'MMM dd, yyyy HH:mm')}</p>
                      )}
                      {selectedClient.lastActiveAt && (
                        <p><span className="font-medium">Last Active:</span> {format(new Date(selectedClient.lastActiveAt), 'MMM dd, yyyy HH:mm')}</p>
                      )}
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Activity Stats</h3>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="text-center p-3 bg-blue-50 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">{selectedClient.stats.totalMatches}</div>
                        <div className="text-sm text-blue-600">Total Matches</div>
                      </div>
                      <div className="text-center p-3 bg-green-50 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">{selectedClient.stats.totalProjects}</div>
                        <div className="text-sm text-green-600">Projects</div>
                      </div>
                      <div className="text-center p-3 bg-purple-50 rounded-lg">
                        <div className="text-2xl font-bold text-purple-600">{selectedClient.stats.totalOwnedProjects}</div>
                        <div className="text-sm text-purple-600">Owned Projects</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Profile Information */}
                {selectedClient.profile && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Profile Information</h3>
                    <div className="space-y-2">
                      <p><span className="font-medium">Needs:</span> {selectedClient.profile.needs || 'Not specified'}</p>
                      <p><span className="font-medium">Onboarded:</span> {selectedClient.profile.onboarded ? 'Yes' : 'No'}</p>
                      <p><span className="font-medium">Profile Created:</span> {format(new Date(selectedClient.profile.createdAt), 'MMM dd, yyyy')}</p>
                    </div>
                  </div>
                )}

                {/* Requirements */}
                {selectedClient.requirements && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Requirements</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="font-medium mb-2">Domains:</p>
                        <div className="flex flex-wrap gap-1">
                          {selectedClient.requirements.domains.map((domain, idx) => (
                            <Badge key={idx} variant="secondary" className="text-xs">
                              {domain}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      
                      {selectedClient.requirements.skills.length > 0 && (
                        <div>
                          <p className="font-medium mb-2">Skills:</p>
                          <div className="flex flex-wrap gap-1">
                            {selectedClient.requirements.skills.map((skill, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {selectedClient.requirements.talentTypes.length > 0 && (
                        <div>
                          <p className="font-medium mb-2">Talent Types:</p>
                          <div className="flex flex-wrap gap-1">
                            {selectedClient.requirements.talentTypes.map((type, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {type}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {selectedClient.requirements.companyName && (
                        <div>
                          <p className="font-medium mb-2">Company Information:</p>
                          <p className="text-sm">{selectedClient.requirements.companyName}</p>
                          {selectedClient.requirements.companyWebsite && (
                            <a 
                              href={selectedClient.requirements.companyWebsite} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline text-sm"
                            >
                              {selectedClient.requirements.companyWebsite}
                            </a>
                          )}
                          {selectedClient.requirements.companyRole && (
                            <p className="text-sm text-gray-600">{selectedClient.requirements.companyRole}</p>
                          )}
                        </div>
                      )}
                      
                      {selectedClient.requirements.engagementStyle && (
                        <div>
                          <p><span className="font-medium">Engagement Style:</span> {selectedClient.requirements.engagementStyle}</p>
                        </div>
                      )}
                      
                      {selectedClient.requirements.industry && (
                        <div>
                          <p><span className="font-medium">Industry:</span> {selectedClient.requirements.industry}</p>
                        </div>
                      )}
                      
                      {selectedClient.requirements.projectType && (
                        <div>
                          <p><span className="font-medium">Project Type:</span> {selectedClient.requirements.projectType}</p>
                        </div>
                      )}
                      
                      {selectedClient.requirements.duration && (
                        <div>
                          <p><span className="font-medium">Duration:</span> {selectedClient.requirements.duration}</p>
                        </div>
                      )}
                      
                      {selectedClient.requirements.engagementModel && (
                        <div>
                          <p><span className="font-medium">Engagement Model:</span> {selectedClient.requirements.engagementModel}</p>
                        </div>
                      )}
                      
                      {selectedClient.requirements.urgency && (
                        <div>
                          <p><span className="font-medium">Urgency:</span> {selectedClient.requirements.urgency}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Consumer Requirements */}
                {selectedClient.profile?.requirements && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Detailed Requirements</h3>
                    <div className="space-y-2">
                      <p><span className="font-medium">Looking For:</span> {selectedClient.profile.requirements.lookingFor}</p>
                      <p><span className="font-medium">Timeline:</span> {selectedClient.profile.requirements.timeline}</p>
                      <p><span className="font-medium">Budget Range:</span> {selectedClient.profile.requirements.budgetRange}</p>
                      <p><span className="font-medium">Expertise Level:</span> {selectedClient.profile.requirements.expertiseLevel}</p>
                      <p><span className="font-medium">Start Date:</span> {format(new Date(selectedClient.profile.requirements.startDate), 'MMM dd, yyyy')}</p>
                      
                      {selectedClient.profile.requirements.preferredSectors.length > 0 && (
                        <div>
                          <p className="font-medium mb-2">Preferred Sectors:</p>
                          <div className="flex flex-wrap gap-1">
                            {selectedClient.profile.requirements.preferredSectors.map((sector, idx) => (
                              <Badge key={idx} variant="secondary" className="text-xs">
                                {sector}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Recent Matches */}
                {selectedClient.recentMatches.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Recent Matches</h3>
                    <div className="space-y-3">
                      {selectedClient.recentMatches.map((match) => (
                        <div key={match.id} className="p-3 border rounded-lg">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium">{match.provider.name || match.provider.email}</p>
                              <p className="text-sm text-gray-600">Matched on {format(new Date(match.createdAt), 'MMM dd, yyyy')}</p>
                            </div>
                            <Badge variant="outline">{match.status}</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recent Projects */}
                {selectedClient.recentProjects.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Recent Projects</h3>
                    <div className="space-y-3">
                      {selectedClient.recentProjects.map((project) => (
                        <div key={project.id} className="p-3 border rounded-lg">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium">{project.title}</p>
                              <p className="text-sm text-gray-600">Created on {format(new Date(project.createdAt), 'MMM dd, yyyy')}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <DialogFooter className="pt-4 border-t">
                  <Button
                    variant="outline"
                    onClick={() => selectedClient && handleDeleteClient(selectedClient.id)}
                    disabled={deletingClientId === selectedClient?.id}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                  >
                    {deletingClientId === selectedClient?.id ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4 mr-2" />
                    )}
                    Remove client
                  </Button>
                </DialogFooter>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Job Details Dialog */}
        <Dialog open={isJobDialogOpen} onOpenChange={setIsJobDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white">
            <DialogHeader>
              <DialogTitle>Job Details</DialogTitle>
              <DialogDescription>
                Complete information for {selectedJob?.title}
              </DialogDescription>
            </DialogHeader>
            
            {selectedJob && (
              <div className="space-y-6">
                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Basic Information</h3>
                    <div className="space-y-2">
                      <p><span className="font-medium">Title:</span> {selectedJob.title}</p>
                      <p><span className="font-medium">Category:</span> {selectedJob.category}</p>
                      <p><span className="font-medium">Subcategory:</span> {selectedJob.subcategory}</p>
                      <div>
                        <span className="font-medium">Status:</span>{" "}
                        <Badge 
                          variant={
                            selectedJob.status === "ACTIVE" ? "default" : 
                            selectedJob.status === "DRAFT" ? "secondary" : 
                            "outline"
                          }
                          className={
                            selectedJob.status === "ACTIVE" ? "bg-green-100 text-green-700" :
                            selectedJob.status === "DRAFT" ? "bg-yellow-100 text-yellow-700" :
                            "bg-gray-100 text-gray-700"
                          }
                        >
                          {selectedJob.status}
                        </Badge>
                      </div>
                      <div>
                        <span className="font-medium">Visibility:</span>{" "}
                        <Badge variant="outline" className={selectedJob.visibility === "INVITE_ONLY" ? "bg-purple-50 text-purple-700 border-purple-200" : ""}>
                          {selectedJob.visibility}
                        </Badge>
                      </div>
                      <p><span className="font-medium">Created:</span> {format(new Date(selectedJob.createdAt), 'MMM dd, yyyy HH:mm')}</p>
                      {selectedJob.postedAt && (
                        <p><span className="font-medium">Posted:</span> {format(new Date(selectedJob.postedAt), 'MMM dd, yyyy HH:mm')}</p>
                      )}
                      <p><span className="font-medium">Updated:</span> {format(new Date(selectedJob.updatedAt), 'MMM dd, yyyy HH:mm')}</p>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Client Information</h3>
                    <div className="space-y-2">
                      <p><span className="font-medium">Client Name:</span> {selectedJob.client?.name || 'Unknown'}</p>
                      <p><span className="font-medium">Client Email:</span> {selectedJob.client?.email || 'Unknown'}</p>
                      <p><span className="font-medium">Client ID:</span> {selectedJob.clientId}</p>
                      {selectedJob.applicationCount !== undefined && (
                        <div>
                          <span className="font-medium">Applications:</span>{" "}
                          <Badge variant="secondary" className="bg-blue-50 text-blue-700">
                            {selectedJob.applicationCount} {selectedJob.applicationCount === 1 ? 'application' : 'applications'}
                          </Badge>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Description */}
                {selectedJob.description && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Description</h3>
                    <p className="text-gray-600 whitespace-pre-wrap">{selectedJob.description}</p>
                  </div>
                )}

                {/* Skills */}
                {(selectedJob.preferredSkills || selectedJob.skills) && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Preferred Skills</h3>
                    <div className="flex flex-wrap gap-2">
                      {Array.isArray(selectedJob.preferredSkills) && selectedJob.preferredSkills.length > 0 ? (
                        selectedJob.preferredSkills.map((skill: string, idx: number) => (
                          <Badge key={idx} variant="secondary" className="text-xs">
                            {skill}
                          </Badge>
                        ))
                      ) : Array.isArray(selectedJob.skills) && selectedJob.skills.length > 0 ? (
                        selectedJob.skills.map((skill: string, idx: number) => (
                          <Badge key={idx} variant="secondary" className="text-xs">
                            {skill}
                          </Badge>
                        ))
                      ) : null}
                    </div>
                  </div>
                )}

                {/* Compensation */}
                {(selectedJob.compensationMin || selectedJob.compensationMax) && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Compensation</h3>
                    <p className="text-gray-600">
                      {selectedJob.compensationMin && selectedJob.compensationMax
                        ? `₹${selectedJob.compensationMin.toLocaleString()} - ₹${selectedJob.compensationMax.toLocaleString()} per annum`
                        : selectedJob.compensationMin
                        ? `₹${selectedJob.compensationMin.toLocaleString()}+ per annum`
                        : selectedJob.compensationMax
                        ? `Up to ₹${selectedJob.compensationMax.toLocaleString()} per annum`
                        : 'Not specified'}
                    </p>
                  </div>
                )}

                {/* Legacy Budget Fields */}
                {(selectedJob.budgetFixedAmount || selectedJob.hourlyMinRate || selectedJob.hourlyMaxRate) && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Budget</h3>
                    <div className="space-y-2">
                      {selectedJob.engagementModel && (
                        <p><span className="font-medium">Engagement Model:</span> {selectedJob.engagementModel}</p>
                      )}
                      {selectedJob.budgetFixedAmount && (
                        <p><span className="font-medium">Fixed Amount:</span> ₹{selectedJob.budgetFixedAmount.toLocaleString()}</p>
                      )}
                      {(selectedJob.hourlyMinRate || selectedJob.hourlyMaxRate) && (
                        <p>
                          <span className="font-medium">Hourly Rate:</span>{" "}
                          {selectedJob.hourlyMinRate && selectedJob.hourlyMaxRate
                            ? `₹${selectedJob.hourlyMinRate.toLocaleString()} - ₹${selectedJob.hourlyMaxRate.toLocaleString()}/hour`
                            : selectedJob.hourlyMinRate
                            ? `₹${selectedJob.hourlyMinRate.toLocaleString()}+/hour`
                            : `Up to ₹${selectedJob.hourlyMaxRate.toLocaleString()}/hour`}
                        </p>
                      )}
                      {selectedJob.billingCadence && (
                        <p><span className="font-medium">Billing Cadence:</span> {selectedJob.billingCadence}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Additional Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {selectedJob.location && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Location</h3>
                      <p className="text-gray-600">{selectedJob.location}</p>
                    </div>
                  )}
                  
                  {selectedJob.yearsOfExperience && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Years of Experience</h3>
                      <p className="text-gray-600">{selectedJob.yearsOfExperience} years</p>
                    </div>
                  )}

                  {selectedJob.startDate && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Start Date</h3>
                      <p className="text-gray-600">{format(new Date(selectedJob.startDate), 'MMM dd, yyyy')}</p>
                    </div>
                  )}

                  {selectedJob.expectedDuration && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Expected Duration</h3>
                      <p className="text-gray-600">{selectedJob.expectedDuration}</p>
                    </div>
                  )}

                  {selectedJob.timeZonePref && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Timezone Preference</h3>
                      <p className="text-gray-600">{selectedJob.timeZonePref}</p>
                    </div>
                  )}

                  {selectedJob.overlapPercent !== null && selectedJob.overlapPercent !== undefined && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Overlap Percentage</h3>
                      <p className="text-gray-600">{selectedJob.overlapPercent}%</p>
                    </div>
                  )}
                </div>

                {/* About Company */}
                {selectedJob.aboutCompany && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">About Company</h3>
                    <p className="text-gray-600 whitespace-pre-wrap">{selectedJob.aboutCompany}</p>
                  </div>
                )}

                {/* Company Name */}
                {selectedJob.companyName && (
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Company Name</h3>
                    <p className="text-gray-600">{selectedJob.companyName}</p>
                  </div>
                )}

                {/* Legacy Fields */}
                {selectedJob.projectType && (
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Project Type</h3>
                    <p className="text-gray-600">{selectedJob.projectType}</p>
                  </div>
                )}

                {selectedJob.seniority && (
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Seniority Level</h3>
                    <p className="text-gray-600">{selectedJob.seniority}</p>
                  </div>
                )}

                {selectedJob.scopeSize && (
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Scope Size</h3>
                    <p className="text-gray-600">{selectedJob.scopeSize}</p>
                  </div>
                )}

                {/* Deliverables */}
                {selectedJob.deliverables && Array.isArray(selectedJob.deliverables) && selectedJob.deliverables.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Deliverables</h3>
                    <ul className="list-disc list-inside space-y-1">
                      {selectedJob.deliverables.map((deliverable: string, idx: number) => (
                        <li key={idx} className="text-gray-600">{deliverable}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Collaboration Modes */}
                {selectedJob.collaborationModes && Array.isArray(selectedJob.collaborationModes) && selectedJob.collaborationModes.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Collaboration Modes</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedJob.collaborationModes.map((mode: string, idx: number) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {mode}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Screening Questions */}
                {selectedJob.screeningQuestions && Array.isArray(selectedJob.screeningQuestions) && selectedJob.screeningQuestions.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Screening Questions</h3>
                    <ul className="space-y-2">
                      {selectedJob.screeningQuestions.map((question: string, idx: number) => (
                        <li key={idx} className="text-gray-600">
                          <span className="font-medium">Q{idx + 1}:</span> {question}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Requirements */}
                <div>
                  <h3 className="text-lg font-semibold mb-3">Requirements</h3>
                  <div className="space-y-2">
                    <p><span className="font-medium">Require CV/Portfolio:</span> {selectedJob.requireCvPortfolio ? 'Yes' : 'No'}</p>
                    <p><span className="font-medium">NDA Required:</span> {selectedJob.ndaRequired ? 'Yes' : 'No'}</p>
                  </div>
                </div>

                {/* Attachments */}
                {selectedJob.attachments && Array.isArray(selectedJob.attachments) && selectedJob.attachments.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Attachments</h3>
                    <div className="space-y-2">
                      {selectedJob.attachments.map((attachment: any, idx: number) => (
                        <div key={idx} className="p-2 border rounded">
                          {attachment.name && <p className="font-medium">{attachment.name}</p>}
                          {attachment.url && (
                            <a href={attachment.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-sm">
                              {attachment.url}
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Provider Profile Modal */}
        <EditProviderProfileModal
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingProviderId(null);
          }}
          providerId={editingProviderId}
          onProfileUpdated={handleProfileUpdated}
          onAutoPopulateQueueUpdate={handleQueueUpdate}
        />
        <ChangePasswordModal 
          isOpen={isChangePasswordOpen}
          onClose={() => {
            setIsChangePasswordOpen(false);
            setChangePasswordProviderId(null);
          }}
          providerId={changePasswordProviderId}
        />

        <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
          {isQueuePanelOpen && (
            <Card className="w-80 shadow-lg bg-white text-gray-900 border border-gray-200">
              <CardHeader className="py-3">
                <CardTitle className="text-sm flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4" />
                    Auto-populate Queue
                  </span>
                  <Badge variant="outline">{Object.keys(autoPopulateQueue).length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="max-h-64 overflow-auto space-y-3 text-sm">
                {Object.keys(autoPopulateQueue).length === 0 ? (
                  <p className="text-gray-500">No profiles queued.</p>
                ) : (
                  <>
                    <div className="flex justify-end mb-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-xs text-red-600 hover:text-red-700"
                        onClick={async () => {
                          const items = Object.values(autoPopulateQueue);
                          if (items.length === 0) return;

                          await Promise.all(
                            items.map(async (item) => {
                              try {
                                await fetch(
                                  `/api/admin/providers/${item.providerId}/auto-populate-from-cv/cancel`,
                                  {
                                    method: "POST",
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({ jobId: undefined }),
                                  }
                                );
                              } catch (error) {
                                console.error(
                                  "Error cancelling auto-populate job for provider:",
                                  item.providerId,
                                  error
                                );
                              } finally {
                                removeQueueItem(item.providerId);
                              }
                            })
                          );

                          toast.success("Cancelled all queued auto-populate jobs.");
                        }}
                      >
                        Cancel all
                      </Button>
                    </div>
                    {Object.values(autoPopulateQueue).map((item) => (
                      <div
                        key={item.providerId}
                        className="flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-medium truncate">{item.name}</p>
                          <p className="text-xs text-gray-500">
                            {item.attempts != null ? `Attempt ${item.attempts}` : "Waiting"}
                          </p>
                          {item.error && (
                            <p className="text-xs text-red-500 truncate">{item.error}</p>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <Badge variant={item.status === "RUNNING" ? "default" : "outline"}>
                            {item.status === "RUNNING" ? "Running" : "Queued"}
                          </Badge>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 px-1 text-xs text-red-600 hover:text-red-700"
                            onClick={async () => {
                              try {
                                await fetch(
                                  `/api/admin/providers/${item.providerId}/auto-populate-from-cv/cancel`,
                                  {
                                    method: "POST",
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({ jobId: undefined }),
                                  }
                                );
                              } catch (error) {
                                console.error(
                                  "Error cancelling auto-populate job for provider:",
                                  item.providerId,
                                  error
                                );
                              } finally {
                                removeQueueItem(item.providerId);
                              }
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </CardContent>
            </Card>
          )}
          <Button
            size="sm"
            variant="secondary"
            className="flex items-center gap-2 shadow"
            onClick={() => setIsQueuePanelOpen(prev => !prev)}
          >
            {isQueuePanelOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            Queue
          </Button>
        </div>
      </div>
    </div>
  );
}

// Provider Card Component
function ProviderCard({ 
  provider, 
  onView, 
  onEdit,
  onStatusUpdate, 
  isUpdating,
  isExpanded,
  onToggleExpanded,
  onOpenChangePassword,
  onAutoPopulateFromCV,
  isAutoPopulating,
  onDelete,
  isDeleting,
}: { 
  provider: Provider; 
  onView: () => void; 
  onEdit: (id: string) => void;
  onStatusUpdate: (id: string, status: 'APPROVED' | 'REJECTED' | 'ARCHIVED') => void;
  isUpdating: boolean;
  isExpanded: boolean;
  onToggleExpanded: () => void;
  onOpenChangePassword?: (id: string) => void;
  onAutoPopulateFromCV?: (id: string) => void;
  isAutoPopulating?: boolean;
  onDelete?: (id: string) => void;
  isDeleting?: boolean;
}) {
  return (
    <Card 
      className={`w-full hover:shadow-lg transition-shadow border-4 ${getExpertiseColor(provider.coreCapability).border}`}
      style={{ backgroundColor: getExpertiseColor(provider.coreCapability).bg }}
    >
      <CardContent className="p-4 lg:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
              <div className="flex items-center gap-2">
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarImage src={provider.profileImageUrl || undefined} />
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs font-bold">
                    {provider.user.name?.[0]?.toUpperCase() || provider.user.email[0].toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <h3 className="font-semibold truncate text-sm lg:text-base">{provider.user.name}</h3>
              </div>
              {provider.coreCapability && (
                <Badge variant="outline" className="text-xs px-2 py-1 capitalize w-fit">
                  {provider.coreCapability}
                </Badge>
              )}
            </div>
            <p className="text-xs lg:text-sm text-gray-500 truncate">{provider.user.email}</p>
            {(() => {
              const lastLoginAt = (provider.user as any)?.lastLoginAt ? new Date((provider.user as any).lastLoginAt) : null;
              const lastActiveAt = (provider.user as any)?.lastActiveAt ? new Date((provider.user as any).lastActiveAt) : null;
              const isOnline = (provider.user as any)?.isOnline === true;
              return (
                <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                  <span className={`inline-flex items-center gap-1 ${isOnline ? 'text-green-600' : 'text-gray-500'}`}>
                    <span className={`h-2 w-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-gray-400'}`} />
                    {isOnline ? 'Online now' : 'Offline'}
                  </span>
                  <span>•</span>
                  <span>
                    Last active: {lastActiveAt ? format(lastActiveAt, "MMM d, yyyy 'at' h:mm a") : '—'}
                  </span>
                  <span>•</span>
                  <span>
                    Last login: {lastLoginAt ? format(lastLoginAt, "MMM d, yyyy 'at' h:mm a") : '—'}
                  </span>
                </div>
              );
            })()}
          </div>
          <div className="flex items-center gap-1 sm:ml-2 flex-shrink-0">
            {(() => {
              const completion = calculateVettingCompletion(provider);
              return (
                <Badge className={`${getCompletionBadgeColor(completion.percentage)} text-xs px-2 py-1 whitespace-nowrap`}>
                  {completion.percentage}%
                </Badge>
              );
            })()}
            <Badge className={`${getStatusColor(provider.status)} text-xs px-2 py-1 whitespace-nowrap`}>
              {provider.status}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleExpanded}
              className="h-8 w-8 p-0"
            >
              {isExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Expandable Content */}
        {isExpanded && (
          <div className="border-t pt-4 mt-4">
            {/* Vetting Progress Bar */}
            {(() => {
              const completion = calculateVettingCompletion(provider);
              return (
                <div className="mb-4">
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>Vetting Progress: {completion.completedFields}/{completion.totalFields}</span>
                    <span className={getCompletionColor(completion.percentage)}>
                      {completion.percentage}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        completion.percentage >= 100 ? 'bg-green-500' :
                        completion.percentage >= 80 ? 'bg-blue-500' :
                        completion.percentage >= 60 ? 'bg-yellow-500' :
                        completion.percentage >= 40 ? 'bg-orange-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${completion.percentage}%` }}
                    />
                  </div>
                </div>
              );
            })()}

        <div className="space-y-2 mb-4">
          {/* Core Capability */}
          {provider.coreCapability && (
            <p className="text-sm">
              <span className="font-medium">Core Capability:</span> {provider.coreCapability}
            </p>
          )}
          
          {/* Industry Expertise */}
          {provider.industryExpertise && Array.isArray(provider.industryExpertise) && provider.industryExpertise.length > 0 && (
            <p className="text-sm">
              <span className="font-medium">Industry Expertise:</span> {provider.industryExpertise.join(', ')}
            </p>
          )}
          
          {/* Sub Specialities */}
          {provider.subSpecialities && Array.isArray(provider.subSpecialities) && provider.subSpecialities.length > 0 && (
            <p className="text-sm">
              <span className="font-medium">Sub Specialities:</span> {provider.subSpecialities.join(', ')}
            </p>
          )}
          
          {/* Rate Range */}
          {provider.rateRange && (
            <p className="text-sm">
              <span className="font-medium">Rate Range:</span> {provider.rateRange.min}-{provider.rateRange.max} {provider.rateRange.currency}
            </p>
          )}
          
          {/* Time Commitment */}
          {provider.timeCommitment && (
            <p className="text-sm">
              <span className="font-medium">Time Commitment:</span> {provider.timeCommitment}
            </p>
          )}
          
          {/* Engagement Type */}
          {provider.engagementType && (
            <p className="text-sm">
              <span className="font-medium">Engagement Type:</span> {provider.engagementType}
            </p>
          )}
          
          {/* Mobile Number */}
          {provider.mobileNumber && (
            <p className="text-sm">
              <span className="font-medium">Mobile:</span> {provider.mobileNumber}
            </p>
          )}
          
          {/* CV Link */}
          {(provider.cvUrl || provider.cvFileName || provider.cvContent) && (
            <div className="text-sm">
              <span className="font-medium">CV:</span>{' '}
              <div className="flex gap-2 mt-1">
                {provider.cvUrl ? (
                  <a
                    href={provider.cvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline text-xs"
                  >
                    View CV
                  </a>
                ) : (
                  <a
                    href={`/api/provider/cv/${provider.userId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline text-xs"
                  >
                    View CV
                  </a>
                )}
                <a
                  href={`/api/provider/cv/${provider.userId}`}
                  download={provider.cvFileName || "resume.pdf"}
                  className="text-green-600 hover:underline text-xs"
                >
                  Download CV
                </a>
                {provider.cvFileName && (
                  <span className="text-gray-500 text-xs">({provider.cvFileName})</span>
                )}
                {provider.cvFileSize && (
                  <span className="text-gray-500 text-xs">({(provider.cvFileSize / 1024).toFixed(1)} KB)</span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Positioning Statement */}
        {provider.positioningStatement && (
          <div className="mb-4">
            <p className="text-sm text-gray-700 italic">
              "{provider.positioningStatement}"
            </p>
          </div>
        )}
        
        {/* Languages */}
        {provider.languages && Array.isArray(provider.languages) && provider.languages.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            <span className="text-xs font-medium text-gray-500">Languages:</span>
            {provider.languages.map((language, index) => (
              <span
                key={index}
                className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs"
              >
                {language}
              </span>
            ))}
          </div>
        )}
        
        {/* Advisory Types */}
        {provider.advisoryTypes && Array.isArray(provider.advisoryTypes) && provider.advisoryTypes.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            <span className="text-xs font-medium text-gray-500">Advisory Types:</span>
            {provider.advisoryTypes.map((type, index) => (
              <span
                key={index}
                className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs"
              >
                {type}
              </span>
            ))}
          </div>
        )}


        {Array.isArray(provider.socials) && provider.socials.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {provider.socials.slice(0, 3).map((soc: any, idx: number) => (
              <a
                key={idx}
                href={soc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-600 hover:underline px-2 py-1 bg-gray-50 rounded-full"
                title={soc.platform === 'Other' ? (soc.custom || 'Other') : soc.platform}
              >
                {soc.platform === 'Other' ? (soc.custom || 'Other') : soc.platform}
              </a>
            ))}
          </div>
        )}

        {/* Ready for Review Indicator */}
        {(() => {
          const completion = calculateVettingCompletion(provider);
          if (completion.isComplete && provider.status === 'PENDING') {
            return (
              <div className="mb-3 p-2 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <Check className="h-3 w-3 text-green-600" />
                  <span className="text-xs font-medium text-green-800">
                    Ready for Review
                  </span>
                </div>
              </div>
            );
          }
          return null;
        })()}

        {/* Profile completion indicators (always visible in expanded card) */}
        <div className="mb-3 grid gap-2 rounded-lg bg-white/70 p-3 text-xs text-gray-900 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100">
              {provider.profileImageUrl ? (
                <Check className="h-3 w-3 text-green-600" />
              ) : (
                <AlertCircle className="h-3 w-3 text-amber-500" />
              )}
            </div>
            <div className="flex flex-col">
              <span className="font-medium">Profile picture</span>
              <span className="text-[11px] text-gray-500">
                {provider.profileImageUrl ? "Uploaded" : "Not uploaded"}
              </span>
            </div>
          </div>
          {(() => {
            // Treat AI fill as "done" only when BOTH structured CV fields are present
            // (education and experience), which come from the auto-populate-from-CV flow.
            const hasExperience =
              Array.isArray(provider.experience) && provider.experience.length > 0;
            const hasEducation =
              Array.isArray(provider.education) && provider.education.length > 0;
            const hasAIFill = hasExperience && hasEducation;

            return (
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100">
                  {hasAIFill ? (
                    <Sparkles className="h-3 w-3 text-indigo-600" />
                  ) : (
                    <AlertCircle className="h-3 w-3 text-amber-500" />
                  )}
                </div>
                <div className="flex flex-col">
                  <span className="font-medium">AI fill status</span>
                  <span className="text-[11px] text-gray-500">
                    {hasAIFill ? "AI profile fill complete" : "AI fill not run yet"}
                  </span>
                </div>
              </div>
            );
          })()}
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={onView}
              className="flex-1"
            >
              View Details
            </Button>
            <Button
              variant="outline"
              onClick={() => onEdit(provider.id)}
              className="flex-1"
            >
              <Edit className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
          </div>
          
          {/* Quick CV Actions */}
          {(provider.cvUrl || provider.cvFileName || provider.cvContent) && (
            <>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => window.open(`/api/provider/cv/${provider.userId}`, '_blank')}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  <span className="hidden sm:inline">View CV</span>
                  <span className="sm:hidden">View</span>
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = `/api/provider/cv/${provider.userId}`;
                    link.download = provider.cvFileName || "resume.pdf";
                    link.click();
                  }}
                >
                  <Download className="h-4 w-4 mr-2" />
                  <span className="hidden sm:inline">Download CV</span>
                  <span className="sm:hidden">Download</span>
                </Button>
              </div>
              {/* Auto-populate from CV button */}
              {onAutoPopulateFromCV && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => onAutoPopulateFromCV(provider.id)}
                  disabled={isAutoPopulating}
                >
                  {isAutoPopulating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Auto-populating from CV...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Auto-populate Profile from CV
                    </>
                  )}
                </Button>
              )}
            </>
          )}

          {(provider.status === 'PENDING' || provider.status === 'ARCHIVED') && (
            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                variant="default"
                className="flex-1"
                onClick={() => onStatusUpdate(provider.id, 'APPROVED')}
                disabled={isUpdating}
              >
                Approve
              </Button>
              <Button
                variant="destructive"
                className="flex-1"
                onClick={() => onStatusUpdate(provider.id, 'REJECTED')}
                disabled={isUpdating}
              >
                Reject
              </Button>
            </div>
          )}

          {/* Archive button for APPROVED profiles */}
          {provider.status === 'APPROVED' && (
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => onStatusUpdate(provider.id, 'ARCHIVED')}
              disabled={isUpdating}
            >
              <Archive className="h-4 w-4 mr-2" />
              Archive
            </Button>
          )}

          {/* Delete button for ARCHIVED profiles */}
          {provider.status === 'ARCHIVED' && onDelete && (
            <Button
              variant="destructive"
              className="w-full"
              onClick={() => onDelete(provider.id)}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Profile
                </>
              )}
            </Button>
          )}

          {(provider.status === 'PENDING' || provider.status === 'REJECTED') && (
            <div className="flex flex-col sm:flex-row gap-2">
              {/* Archive */}
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => onStatusUpdate(provider.id, 'ARCHIVED')}
                disabled={isUpdating}
              >
                Archive
              </Button>
              {/* Send Reminder (only when pending and incomplete) */}
              {(() => {
                const completion = calculateVettingCompletion(provider);
                if (provider.status === 'PENDING' && completion.percentage < 100) {
                  return (
                    <Button
                      variant="secondary"
                      className="flex-1"
                      onClick={async () => {
                        try {
                          const res = await fetch(`/api/admin/providers/${provider.id}/remind`, { method: 'POST' });
                          if (!res.ok) throw new Error('Failed');
                          toast.success('Reminder email sent');
                        } catch {
                          toast.error('Failed to send reminder');
                        }
                      }}
                    >
                      <Mail className="h-4 w-4 mr-2" />
                      Send Reminder
                    </Button>
                  );
                }
                return null;
              })()}
            </div>
          )}
          {onOpenChangePassword && (
            <div className="flex justify-end">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-8 px-2">
                    More
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem onClick={() => onEdit(provider.id)}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Profile
                  </DropdownMenuItem>
                  {(provider.cvUrl || provider.cvFileName || provider.cvContent) && onAutoPopulateFromCV && (
                    <DropdownMenuItem 
                      onClick={() => onAutoPopulateFromCV(provider.id)}
                      disabled={isAutoPopulating}
                    >
                      {isAutoPopulating ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Auto-populating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4 mr-2" />
                          Auto-populate from CV
                        </>
                      )}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={() => onOpenChangePassword?.(provider.id)}>
                    Change Password
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
} 

// Change Password Modal (admin)
function ChangePasswordModal({
  isOpen,
  onClose,
  providerId,
}: {
  isOpen: boolean;
  onClose: () => void;
  providerId: string | null;
}) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canSubmit = password.length >= 8 && password === confirm && !!providerId;

  const handleSubmit = async () => {
    if (!providerId) return;
    if (!canSubmit) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/providers/${providerId}/password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: password }),
      });
      const text = await res.text();
      let data: any = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        throw new Error('Unexpected response from server');
      }
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to change password');
      }
      setPassword("");
      setConfirm("");
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-md bg-white text-gray-900 border border-gray-200 shadow-2xl sm:rounded-lg">
        <DialogHeader>
          <DialogTitle>Change Password</DialogTitle>
          <DialogDescription>
            Set a new password for this user. Minimum 8 characters.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="new-password">New password</Label>
            <Input id="new-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirm new password</Label>
            <Input id="confirm-password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!canSubmit || loading}>
            {loading ? 'Saving...' : 'Save Password'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}