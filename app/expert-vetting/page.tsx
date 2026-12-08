"use client";
import BrandMark from "@/components/BrandMark";

import { BRAND } from "@/lib/brand";
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import Image from "next/image";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";

import { toast } from "sonner";
import { Plus, Trash2, ArrowRight, ArrowLeft, User, Briefcase, Award, FileText, CheckCircle, Building, DollarSign, MessageSquare, AlertTriangle, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { getCountriesList, getStatesList, getCitiesList } from '@/lib/location-data';
import { Badge } from "@/components/ui/badge";
import { AIFieldWrapper } from "@/components/ui/ai-field-wrapper";
import BrandLogo from "@/components/BrandLogo";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { MonthPicker } from "@/components/ui/month-picker";
import { formatCurrency, getSuggestedRateRanges, validateRateRange, CURRENCY_INFO } from "@/lib/currency-conversion";
import { useExpertVettingStore, validateGitHubURL, validateCVFileType, ExpertVettingFormData } from "@/lib/expert-vetting-store";
import { DismissibleAlert } from "@/components/ui/dismissible-alert";
import { RequiredFieldLabel } from "@/components/ui/required-field-label";
import { EnhancedMultiSelect } from "@/components/ui/enhanced-multi-select";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";

// Import validation functions for each page
import { validatePage1, PAGE1_ERROR_MESSAGES } from '@/app/api/provider/expert-vetting/page1/validation';
import { validatePage2, PAGE2_ERROR_MESSAGES } from '@/app/api/provider/expert-vetting/page2/validation';
import { validatePage3, PAGE3_ERROR_MESSAGES } from '@/app/api/provider/expert-vetting/page3/validation';

// Import all existing validation schemas and options from the original form
const expertiseOptions = [
  { value: "Technology", label: "Technology" },
  { value: "Strategy", label: "Strategy" },
  { value: "Financial", label: "Financial" },
  { value: "Marketing", label: "Marketing" },
  { value: "Data and Analytics", label: "Data and Analytics" },
];

const subdomainOptions: Record<string, { value: string; label: string }[]> = {
  TECHNOLOGY: [
    { value: "Tech Stack Selection & Architecture Planning", label: "Tech Stack Selection & Architecture Planning" },
    { value: "DevOps Strategy", label: "DevOps Strategy" },
    { value: "Platform Scalability", label: "Platform Scalability" },
    { value: "Custom Software Planning", label: "Custom Software Planning" },
    { value: "Cloud Migration & Infra Setup", label: "Cloud Migration & Infra Setup" },
    { value: "Application Services & Modernisation", label: "Application Services & Modernisation" },
    { value: "Artificial Intelligence (AI)", label: "Artificial Intelligence (AI)" },
    { value: "Emerging Tech", label: "Emerging Tech" },
    { value: "UI/UX Design", label: "UI/UX Design" },
    { value: "Software Dev", label: "Software Dev" },
    // New Technology sub-specialities
    { value: "ML Engineers", label: "ML Engineers" },
    { value: "Prompt Engineers", label: "Prompt Engineers" },
    { value: "AI Strategists", label: "AI Strategists" },
    { value: "Shopify/ONDC Engineers", label: "Shopify/ONDC Engineers" },
    { value: "IoT Experts", label: "IoT Experts" },
    { value: "ERP Specialists", label: "ERP Specialists" },
    { value: "Unity Developers", label: "Unity Developers" },
    { value: "GIS Analysts", label: "GIS Analysts" },
    { value: "BIM Experts", label: "BIM Experts" },
    { value: "CRM Architects", label: "CRM Architects" },
    { value: "Platform Product Managers", label: "Platform Product Managers" },
  ],
  STRATEGY: [
    { value: "Business Strategy (Growth, Marketing, competitive Positioning)", label: "Business Strategy (Growth, Marketing, competitive Positioning)" },
    { value: "Corporate Strategy (M&A; JV; Diversification)", label: "Corporate Strategy (M&A; JV; Diversification)" },
    { value: "Startup Strategy (MVP Planning; GTM; Product Market Fit)", label: "Startup Strategy (MVP Planning; GTM; Product Market Fit)" },
    { value: "Turnaround / Restructuring", label: "Turnaround / Restructuring" },
    { value: "Business Model Innovation", label: "Business Model Innovation" },
    { value: "People & Organisation Management", label: "People & Organisation Management" },
    { value: "Customer Experience Consulting", label: "Customer Experience Consulting" },
    // New Strategy sub-specialities
    { value: "GTM Consultants", label: "GTM Consultants" },
    { value: "Pricing Experts", label: "Pricing Experts" },
    { value: "SaaS Growth Experts", label: "SaaS Growth Experts" },
    { value: "B2B Growth Strategists", label: "B2B Growth Strategists" },
    { value: "Digital Monetization Consultants", label: "Digital Monetization Consultants" },
    { value: "Brand Strategists", label: "Brand Strategists" },
  ],
  FINANCIAL: [
    { value: "Fundraising Strategy (Pitch deck, Term Sheet Review)", label: "Fundraising Strategy (Pitch deck, Term Sheet Review)" },
    { value: "Valuation & Financial Modeling", label: "Valuation & Financial Modeling" },
    { value: "Due Diligence (for investment or Acquisition)", label: "Due Diligence (for investment or Acquisition)" },
    { value: "Virtual CFO Services", label: "Virtual CFO Services" },
    { value: "Cash Flow & Unit Economics Advisory", label: "Cash Flow & Unit Economics Advisory" },
    { value: "Equity Structuring & Cap Table Advisory", label: "Equity Structuring & Cap Table Advisory" },
    { value: "Audit Preparation & Compliance", label: "Audit Preparation & Compliance" },
    { value: "Budgeting & Forecasting", label: "Budgeting & Forecasting" },
    // New Finance sub-specialities
    { value: "Project Finance Consultants", label: "Project Finance Consultants" },
    { value: "PPA Negotiators", label: "PPA Negotiators" },
    { value: "Insurance Product Consultants", label: "Insurance Product Consultants" },
    { value: "IRDAI Advisors", label: "IRDAI Advisors" },
    { value: "Contract Experts", label: "Contract Experts" },
  ],
  MARKETING: [
    { value: "Digital Strategy & Performance Marketing", label: "Digital Strategy & Performance Marketing" },
    { value: "SEO/ASO Strategy", label: "SEO/ASO Strategy" },
    { value: "Growth Hacking & Retention GTM Planning (Launch & Relaunch)", label: "Growth Hacking & Retention GTM Planning (Launch & Relaunch)" },
    { value: "Funnel Optimization", label: "Funnel Optimization" },
    { value: "Email & Lifecycle Marketing", label: "Email & Lifecycle Marketing" },
    { value: "Influencer & Affiliate Strategy", label: "Influencer & Affiliate Strategy" },
    // New Marketing sub-specialities
    { value: "Growth Hackers", label: "Growth Hackers" },
    { value: "Operations Designers", label: "Operations Designers" },
    { value: "Fashion Operations Leads", label: "Fashion Operations Leads" },
    { value: "Merchandisers", label: "Merchandisers" },
    { value: "D2C Brand Managers", label: "D2C Brand Managers" },
  ],
  "DATA AND ANALYTICS": [
    { value: "Data Engineering [ETL, pipelines, warehouse]", label: "Data Engineering [ETL, pipelines, warehouse]" },
    { value: "Business Intelligence [Dashboard & KPIs]", label: "Business Intelligence [Dashboard & KPIs]" },
    { value: "Advanced Analytics [Forecasting, Optimization]", label: "Advanced Analytics [Forecasting, Optimization]" },
    { value: "Machine Learning [Model Learning]", label: "Machine Learning [Model Learning]" },
    { value: "Customer Insight & Segmentation", label: "Customer Insight & Segmentation" },
    { value: "Data Governance & Quality Audits", label: "Data Governance & Quality Audits" },
    { value: "AWS Consulting", label: "AWS Consulting" },
    { value: "Cybersecurity Consulting Services", label: "Cybersecurity Consulting Services" },
  ],
  ENTREPRENEURSHIP: [
    { value: "Startup Strategy & Business Model Design", label: "Startup Strategy & Business Model Design" },
    { value: "MVP Development & Product Strategy", label: "MVP Development & Product Strategy" },
    { value: "Go-to-Market Strategy & Launch Planning", label: "Go-to-Market Strategy & Launch Planning" },
    { value: "Fundraising & Investor Relations", label: "Fundraising & Investor Relations" },
    { value: "Scaling Strategy & Growth Hacking", label: "Scaling Strategy & Growth Hacking" },
    { value: "Team Building & Culture Development", label: "Team Building & Culture Development" },
    { value: "Exit Strategy & M&A Planning", label: "Exit Strategy & M&A Planning" },
    { value: "Innovation Management", label: "Innovation Management" },
  ],
  CREATIVE: [
    { value: "Brand Strategy & Identity Design", label: "Brand Strategy & Identity Design" },
    { value: "Creative Direction & Visual Design", label: "Creative Direction & Visual Design" },
    { value: "Content Strategy & Copywriting", label: "Content Strategy & Copywriting" },
    { value: "User Experience (UX) Design", label: "User Experience (UX) Design" },
    { value: "Digital Marketing & Social Media", label: "Digital Marketing & Social Media" },
    { value: "Video Production & Animation", label: "Video Production & Animation" },
    { value: "Photography & Visual Storytelling", label: "Photography & Visual Storytelling" },
    { value: "Creative Consulting & Workshops", label: "Creative Consulting & Workshops" },
  ],
};

// Mapping from coreCapability values to subdomainOptions keys
const capabilityToSubdomainMap: Record<string, string> = {
  tech: "TECHNOLOGY",
  strategy: "STRATEGY",
  finances: "FINANCIAL",
  marketing: "MARKETING",
  entrepreneurship: "ENTREPRENEURSHIP",
  creative: "CREATIVE"
};

// New data for additional fields
const advisoryTypes = [
  "Strategic Advisory",
  "Operational Consulting",
  "Technical Implementation",
  "Training & Workshops",
  "Interim Leadership",
  "Project Management",
  "Audit & Compliance",
  "Performance Optimization"
];

const currencies = [
  { code: "INR", symbol: "₹", name: "Indian Rupee", rate: 83.5 },
  { code: "USD", symbol: "$", name: "US Dollar", rate: 1 },
  { code: "EUR", symbol: "€", name: "Euro", rate: 0.85 },
  { code: "GBP", symbol: "£", name: "British Pound", rate: 0.73 },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar", rate: 1.35 },
  { code: "AUD", symbol: "A$", name: "Australian Dollar", rate: 1.52 },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar", rate: 1.34 },
  { code: "JPY", symbol: "¥", name: "Japanese Yen", rate: 150 },
];

const industryOptions = [
  "Agriculture",
  "AI & Machine Learning",
  "Automotive & Transportation",
  "B2B Marketplaces",
  "Banking & Financial Services",
  "Content & Creator Economy",
  "Cybersecurity & Infra Risk",
  "E-Commerce & D2C",
  "EdTech & Skilling",
  "Energy",
  "Enterprise SaaS",
  "Fashion & Beauty D2C",
  "Fintech",
  "Gaming / Web3 / AR-VR",
  "Government & Defence",
  "Green Energy / EV / Solar",
  "Healthcare & Pharmaceuticals",
  "HealthTech & Pharma",
  "Hospitality & Luxury",
  "Insurance",
  "Insurance Tech",
  "LegalTech & Compliance",
  "Logistics",
  "Logistics & Supply Chain",
  "Manufacturing & Industrial",
  "Manufacturing & MSME Automation",
  "Media & Entertainment",
  "Mining & Natural Resources",
  "Non-Profit & Community Services",
  "Real Estate & Construction",
  "Real Estate & ConstructionTech",
  "Retail",
  "Social and Public Sector",
  "Sustainability & ESG",
  "Technology",
  "Telecommunications",
  "Tourism & Hospitality",
];

const socialPlatforms = [
  { value: "LinkedIn", label: "LinkedIn" },
  { value: "Twitter", label: "Twitter" },
  { value: "GitHub", label: "GitHub" },
  { value: "Portfolio/Website", label: "Portfolio/Website" },
  { value: "YouTube", label: "YouTube" },
  { value: "Other", label: "Other" },
];

function getPlatformLabel(platform: string, custom?: string) {
  return platform === 'Other' ? (custom || 'Other') : platform;
}

// Relaxed: no platform URL validation (allow any link text)
const validatePlatformURL = (_platform: string, _url: string): boolean => true;

// Simplified validation schema for the 4-step form
const profileFormSchema = z.object({
  // Page 1: Domain Expertise
  coreCapability: z.enum(["tech", "strategy", "finances", "marketing", "entrepreneurship", "creative"], {
    required_error: "Please select your core capability.",
  }),
  subSpecialities: z.array(z.string()).min(1, "Please select at least one sub-speciality.").max(5, "You can select up to 5 sub-specialities."),
  industryExpertise: z.array(z.string()).min(1, "Please select at least one industry expertise.").max(4, "You can select up to 4 industries."),
  positioningStatement: z.string()
  .min(1, "Please write a positioning statement.")
  .max(200, "Positioning statement must be 200 characters or less."),
  topExperiences: z.array(z.string()).optional(),
  engagementModels: z.array(z.string()).optional(),
  
  // Page 2: Communication Style
  tonePreference: z.string().min(1, "Please select your tone preference.").refine(
    (value) => ["executive", "analytical", "bold", "human-centered"].includes(value),
    "Please select your tone preference."
  ),
  advisoryTypes: z.array(z.string()).optional(),
  languages: z.array(z.string()).min(1, "Please select at least one language."),
  
  // Page 3: Background
  generalAvailability: z.enum(["part-time", "full-time"], {
    required_error: "Please select your general availability.",
  }),
  timeCommitment: z.enum(["upto-5hrs", "5-10hrs", "10-20hrs", "20-30hrs", "30-40hrs", "40+hrs"], {
    required_error: "Please select your time commitment.",
  }),
  engagementType: z.enum(["hourly", "weekly", "monthly", "project-based"], {
    required_error: "Please select your preferred engagement type.",
  }),
  rateRange: z.object({
    min: z.number().min(0, "Minimum rate must be at least $0"),
    max: z.number().min(0, "Maximum rate must be at least $0"),
    currency: z.string().min(1, "Please select a currency."),
  }).superRefine((data, ctx) => {
    // Basic validation - ensure min is not greater than max
    if (data.min > data.max) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Minimum rate cannot be greater than maximum rate",
        path: ["min"],
      });
      return;
    }
    
    // For all currencies, use suggested ranges as guidance but allow flexibility
    const ranges = getSuggestedRateRanges(data.currency as keyof typeof CURRENCY_INFO);
    
    // Only warn if values are way outside the suggested range (50% below to 150% above)
    // Allow zero as minimum rate without warning
    if (data.min > 0 && data.min < ranges.min * 0.5) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Minimum rate seems low for ${data.currency}. Consider at least ${formatCurrency(ranges.min, data.currency as keyof typeof CURRENCY_INFO)}`,
        path: ["min"],
      });
    }
    
    if (data.max > ranges.max * 1.5) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Maximum rate seems high for ${data.currency}. Consider up to ${formatCurrency(ranges.max, data.currency as keyof typeof CURRENCY_INFO)}`,
        path: ["max"],
      });
    }
  }),
  travelWillingness: z.enum(["open-to-travel", "remote-only"], {
    required_error: "Please select your travel preference.",
  }),
  mobileNumber: z.string().min(1, "Please enter your mobile number.").regex(/^\+?[\d\s\-\(\)]+$/, "Please enter a valid mobile number."),
  socials: z.array(z.object({
    platform: z.string().min(1, "Please select a social media platform."),
    // Allow any link text; no URL format validation
    url: z.string().optional().or(z.literal("")),
    custom: z.string().optional(),
  })).min(1, "Please add at least one professional link.")
    .superRefine((socials, ctx) => {
      // Check if at least one platform has a URL
      const hasRequiredPlatform = socials.some(social => 
        social.url && social.url.trim() !== ""
      );
      
      if (!hasRequiredPlatform) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Please add at least one professional link.",
        });
      }
    }),
  resumeUpload: z.any().optional(),
  cvUrl: z.string().optional(),
  cvContent: z.string().optional(),
  cvFileName: z.string().optional(),
  cvFileSize: z.number().optional(),
  
  // Terms and conditions (moved to Page 3)
  ndaAccepted: z.boolean(),
  infoAccuracyAccepted: z.boolean(),
  
  // Legacy fields (keeping for backward compatibility)
  mainDomain: z.string().optional(),
  bio: z.string().optional(),
  experience: z.array(z.object({
    company: z.string().optional(),
    years: z.string().optional(),
    description: z.string().optional(),
  })).optional(),
  industry: z.array(z.string()).optional(),
  expertise: z.string().optional(),
  subdomains: z.record(z.string(), z.array(z.string())).optional(),
  subdomainLevels: z.record(z.string(), z.record(z.string(), z.enum(["beginner", "intermediate", "advanced", ""]))).optional(),
  videoUrl: z.string().optional(),
}).superRefine((data, ctx) => {
  // Check resume upload requirement: either new upload OR existing CV data
  const hasNewUpload = data.resumeUpload && (
    (data.resumeUpload.length > 0) || 
    (Array.isArray(data.resumeUpload) && data.resumeUpload.length > 0) ||
    (data.resumeUpload instanceof FileList && data.resumeUpload.length > 0)
  );
  const hasExistingCV = (data.cvUrl && data.cvUrl !== "") || 
                        (data.cvContent && data.cvContent !== "") || 
                        (data.cvFileName && data.cvFileName !== "");
  
  // Make CV upload optional to prevent blocking the form
  // if (!hasNewUpload && !hasExistingCV) {
  //   ctx.addIssue({
  //     code: z.ZodIssueCode.custom,
  //     message: "Resume upload is required. Please select a PDF, DOC, or DOCX file.",
  //     path: ["resumeUpload"],
  //   });
  // }
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;



// Custom Error Tooltip Component
interface ErrorTooltipProps {
  error?: string;
  children: React.ReactNode;
  fieldName: string;
  showErrorSummary?: boolean;
  currentStep?: number;
}

function ErrorTooltip({ error, children, fieldName, showErrorSummary, currentStep }: ErrorTooltipProps) {
  // Only show tooltip if there's an error AND we're showing error summary (on step navigation)
  // AND the field belongs to the current page
  const getCurrentPageFields = (step: number): string[] => {
    switch (step) {
      case 0: // Domain Expertise
        return ['coreCapability', 'subSpecialities', 'industryExpertise', 'positioningStatement'];
      case 1: // Communication Style
        return ['tonePreference', 'advisoryTypes', 'languages'];
      case 2: // Background
        return ['generalAvailability', 'timeCommitment', 'engagementType', 'rateRange', 'travelWillingness', 'mobileNumber', 'socials', 'ndaAccepted', 'infoAccuracyAccepted', 'resumeUpload'];
      default:
        return [];
    }
  };
  
  const currentPageFields = currentStep !== undefined ? getCurrentPageFields(currentStep) : [];
  const isFieldOnCurrentPage = currentPageFields.includes(fieldName);
  const shouldShowTooltip = error && showErrorSummary && isFieldOnCurrentPage;

  if (!shouldShowTooltip) {
    return <>{children}</>;
  }

  return (
    <TooltipProvider>
      <Tooltip open={shouldShowTooltip}>
        <TooltipTrigger asChild>
          <div className="w-full">
            {children}
          </div>
        </TooltipTrigger>
        <TooltipContent 
          side="top" 
          className="bg-red-50 border-red-200 text-red-700 max-w-xs"
          data-field={fieldName}
        >
          <p className="text-sm">{error}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// Define the new 3-page form steps
const FORM_STEPS = [
  {
    id: 'domain-expertise',
    title: 'Domain Expertise',
    description: 'Define your core capabilities and industry focus',
    icon: Award,
    fields: ['coreCapability', 'subSpecialities', 'industryExpertise', 'positioningStatement']
  },
  {
    id: 'communication-style',
    title: 'Consulting Style',
    description: 'Set your communication preferences and languages',
    icon: MessageSquare,
    fields: ['tonePreference', 'advisoryTypes', 'languages']
  },
  {
    id: 'engagement-preferences',
    title: 'Engagement Preferences',
    description: 'Set your availability, rates, and engagement preferences',
    icon: User,
    fields: ['generalAvailability', 'timeCommitment', 'engagementType', 'rateRange', 'travelWillingness', 'mobileNumber', 'socials', 'ndaAccepted', 'infoAccuracyAccepted', 'resumeUpload']
  }
];

interface StepIndicatorProps {
  steps: typeof FORM_STEPS;
  currentStep: number;
}

function StepIndicator({ steps, currentStep }: StepIndicatorProps) {
  const progressPercentage = Math.round(((currentStep + 1) / steps.length) * 100);
  
  return (
    <div className="w-full max-w-4xl mx-auto mb-8">
      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-700">Onboarding Progress</span>
          <span className="text-sm font-semibold text-blue-600">{progressPercentage}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div 
            className="h-3 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full transition-all duration-500 ease-out shadow-sm"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>

      {/* Mobile view - single step display */}
      <div className="block md:hidden">
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 rounded-full bg-blue-600 text-white flex items-center justify-center mb-4 shadow-lg">
            {React.createElement(steps[currentStep].icon, { className: "w-7 h-7" })}
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-blue-600 mb-1">
              {steps[currentStep].title}
            </div>
            <div className="text-xs text-gray-500">
              Step {currentStep + 1} of {steps.length}
            </div>
          </div>
        </div>
      </div>

      {/* Desktop view - all steps display */}
      <div className="hidden md:block">
        <div className="flex items-center justify-between relative">
          {/* Progress line */}
          <div className="absolute top-8 left-0 w-full h-0.5 bg-gray-200 z-0">
            <div 
              className="h-full bg-gradient-to-r from-blue-500 to-blue-600 transition-all duration-500 ease-out"
              style={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
            />
          </div>
          
          {steps.map((step, index) => {
            const isActive = index === currentStep;
            const isCompleted = index < currentStep;
            const Icon = step.icon;
            
            return (
              <div key={step.id} className="relative z-10 flex flex-col items-center bg-white rounded-lg px-3 py-2 shadow-sm">
                <div className={`
                  w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 shadow-md
                  ${isActive ? 'bg-blue-600 text-white scale-110 shadow-lg' : 
                    isCompleted ? 'bg-green-600 text-white shadow-lg' : 
                    'bg-gray-200 text-gray-500'}
                `}>
                  {isCompleted ? <CheckCircle className="w-6 h-6" /> : <Icon className="w-6 h-6" />}
                </div>
                <div className="mt-3 text-center">
                  <div className={`text-sm font-semibold ${isActive ? 'text-blue-600' : isCompleted ? 'text-green-600' : 'text-gray-500'}`}>
                    {step.title}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function ExpertVettingPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const userEmail = (session?.user?.email || "").toLowerCase();
  
  // Use Zustand store for state management
  const {
    formData,
    currentStep,
    isSubmitting,
    isSaving,
    lastSaveTime,
    hasUnsavedChanges,
    dismissedAlerts,
    updateFormData,
    setCurrentStep,
    setIsSubmitting,
    setIsSaving,
    setLastSaveTime,
    setHasUnsavedChanges,
    dismissAlert,
    resetForm,
    setCVFile,
    setCVData,
    clearCV,
    syncCVState,
    getCompletionPercentage,
    isStepComplete,
  } = useExpertVettingStore();

  // Scope persisted zustand storage to the current user's email
  useEffect(() => {
    const keyName = userEmail ? `expert-vetting-storage:${userEmail}` : `expert-vetting-storage:guest`;
    try {
      // Change persist options at runtime and rehydrate from the user-scoped key
      (useExpertVettingStore as any).persist?.setOptions?.({ name: keyName });
      (useExpertVettingStore as any).persist?.rehydrate?.();
    } catch (e) {
      console.error("Failed to set user-scoped storage key", e);
    }
  }, [userEmail]);

  // Local component state (non-persistent)
  const [isNextStepLoading, setIsNextStepLoading] = useState(false);
  const [showErrorSummary, setShowErrorSummary] = useState(false);
  const [firstErrorField, setFirstErrorField] = useState<string | null>(null);
  const [manualValidationErrors, setManualValidationErrors] = useState<string[]>([]);

  // Debug: Log when error summary state changes
  useEffect(() => {
    if (showErrorSummary) {
      console.log("🎯 ERROR SUMMARY STATE CHANGED TO TRUE!", {
        showErrorSummary,
        currentStep,
        isFinalStep: currentStep === FORM_STEPS.length - 1
      });
    } else {
      console.log("❌ Error summary state is FALSE");
    }
  }, [showErrorSummary, currentStep]);
  const [customSubSpeciality, setCustomSubSpeciality] = useState("");
  const [customIndustry, setCustomIndustry] = useState("");
  const [customLanguage, setCustomLanguage] = useState("");
  const [showSubSpecialityInput, setShowSubSpecialityInput] = useState(false);
  const [showIndustryInput, setShowIndustryInput] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(false);

  // Country/State selection
  const [selectedCountry, setSelectedCountry] = useState<string>("");
    const [selectedState, setSelectedState] = useState<string>("");
  const [stateOptions, setStateOptions] = useState<string[]>([]);

  // Optional operating-region restriction for Indian experts, e.g. "Delhi,Uttar Pradesh".
  // Empty (the default) allows every state.
  const restrictedStates = useMemo(
    () =>
      (process.env.NEXT_PUBLIC_EXPERT_ALLOWED_REGIONS || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    []
  );
  const [filteredStates, setFilteredStates] = useState<string[]>(restrictedStates);

  // Form state watchers (moved outside render to prevent infinite loops)
  const [formExpertise, setFormExpertise] = useState<string[]>([]);
  const [formSubdomains, setFormSubdomains] = useState<Record<string, string[]>>({});
  const formRef = useRef<any>(null);
  
  // Get current date in YYYY-MM format for MonthPicker max prop
  const currentDate = new Date();
  const currentYearMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;

  // Initialize form hook with Zustand store data
  const form = useForm<any>({
    resolver: zodResolver(profileFormSchema) as any,
    defaultValues: {
      ...formData,
      ndaAccepted: formData.ndaAccepted !== undefined ? formData.ndaAccepted : false,
      infoAccuracyAccepted: formData.infoAccuracyAccepted !== undefined ? formData.infoAccuracyAccepted : false,
    },
    mode: "onChange",
    shouldFocusError: false,
  });
  
  // Track if we're programmatically resetting to prevent infinite loops
  const [isResettingForm, setIsResettingForm] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [currentCVState, setCurrentCVState] = useState<'none' | 'uploaded' | 'existing'>('none');
  const [currentFileSize, setCurrentFileSize] = useState<number | null>(null);
  
  // Helper function to clear CV state completely
  const clearCVState = () => {
    setCVFile(null);
    form.setValue("cvUrl", "");
    form.setValue("cvContent", "");
    form.setValue("cvFileName", "");
    form.setValue("cvFileSize", 0);
    form.setValue("resumeUpload", undefined);
    
    // Update CV state
    setCurrentCVState('none');
    setCurrentFileSize(null);
    
    // Reset file input
    const fileInput = document.getElementById('resume-upload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
      // Force a re-render by triggering a change event
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    }
    
    // Increment key to force re-render of file input
    setFileInputKey(prev => prev + 1);
    
    // Force form to re-render by triggering a watch update
    form.trigger("resumeUpload");
    
    // Preserve checkbox values when clearing CV
    const currentNdaAccepted = form.getValues("ndaAccepted");
    const currentInfoAccuracyAccepted = form.getValues("infoAccuracyAccepted");
    
    // Restore checkbox values after a brief delay
    setTimeout(() => {
      if (currentNdaAccepted !== undefined) {
        form.setValue("ndaAccepted", currentNdaAccepted);
      }
      if (currentInfoAccuracyAccepted !== undefined) {
        form.setValue("infoAccuracyAccepted", currentInfoAccuracyAccepted);
      }
    }, 100);
  };

  // Sync form values only when navigating to step 2 (avoid constant resets on every store change)
  useEffect(() => {
    if (currentStep !== 2) return;
    console.log('🔄 DEBUG: Initializing step 2 form values on navigation');
    setIsResettingForm(true);
    const currentNdaAccepted = form.getValues("ndaAccepted");
    const currentInfoAccuracyAccepted = form.getValues("infoAccuracyAccepted");
    const step2Data = {
      ...formData,
      rateRange: formData.rateRange || { min: 0, max: 500, currency: "INR" },
      socials: Array.isArray(formData.socials) && formData.socials.length > 0 
        ? formData.socials 
        : [{ platform: "LinkedIn", url: "", custom: "" }],
      generalAvailability: formData.generalAvailability || "",
      timeCommitment: formData.timeCommitment || "",
      engagementType: formData.engagementType || "",
      travelWillingness: formData.travelWillingness || "remote-only",
      mobileNumber: formData.mobileNumber || "",
      // Keep current values (unchecked by default unless user checked)
      ndaAccepted: currentNdaAccepted === true,
      infoAccuracyAccepted: currentInfoAccuracyAccepted === true,
    } as any;
    form.reset(step2Data);
    setTimeout(() => setIsResettingForm(false), 0);
  }, [currentStep]);

  // Sync store with form data when form values change (but not during programmatic resets)
  useEffect(() => {
    const subscription = form.watch((value, { name, type }) => {
      if (type === 'change' && name && !isResettingForm) {
        // Update store with form changes only if not resetting
        updateFormData(value);
      }
    });
    return () => subscription.unsubscribe();
  }, [form, updateFormData, isResettingForm]);

  // Do not auto-check NDA/Info; they should remain user-controlled

  // Handle CV state synchronization when form loads
  useEffect(() => {
    if (!isResettingForm && form.getValues("cvFileName")) {
      // If form has CV data, sync it with store
      const cvData = {
        cvUrl: form.getValues("cvUrl") || "",
        cvContent: form.getValues("cvContent") || "",
        cvFileName: form.getValues("cvFileName") || "",
        cvFileSize: form.getValues("cvFileSize") || 0,
      };
      console.log('Syncing CV data from form:', cvData);
      syncCVState(cvData);
    }
  }, [isResettingForm, form, syncCVState]);

  // Helper function to get user-friendly field names
  const getFieldDisplayName = useCallback((fieldName: string): string => {
    const fieldNameMap: Record<string, string> = {
      coreCapability: "Core Capability",
      subSpecialities: "Sub-Specialities", 
      industryExpertise: "Industry Expertise",
      positioningStatement: "Positioning Statement",
      tonePreference: "Tone Preference",
      advisoryTypes: "Advisory Types",
      languages: "Languages",
      generalAvailability: "General Availability",
      timeCommitment: "Time Commitment",
      engagementType: "Engagement Type",
      rateRange: "Rate Range",
      travelWillingness: "Travel Preference",
      mobileNumber: "Mobile Number",
      socials: "Professional Links",
      resumeUpload: "Resume Upload",
      
      ndaAccepted: "NDA Acceptance",
      infoAccuracyAccepted: "Information Accuracy Confirmation"
    };
    

    
    // Handle array index notation [0], [1], etc.
    const baseFieldName = fieldName.replace(/\[\d+\].*$/, '');
    return fieldNameMap[baseFieldName] || fieldNameMap[fieldName] || fieldName;
  }, []);

  // Auto-dismiss errors when user starts fixing them
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name && showErrorSummary) {
        // Check if the field being updated is on the current page
        const currentPageFields = getCurrentPageFields(currentStep);
        
        // If a field on the current page is being updated, clear errors for that field
        if (currentPageFields.includes(name)) {
          console.log(`Field "${name}" updated, clearing field-specific errors`);
          
          // Clear specific field error if it exists
          const fieldError = form.formState.errors[name];
          if (fieldError) {
            form.clearErrors(name);
          }
          
          // If this was the first error field, clear the error summary
          if (firstErrorField === name) {
            setShowErrorSummary(false);
            setFirstErrorField(null);
            toast.success(`"${getFieldDisplayName(name)}" field is being updated!`);
          }
          
          // For critical fields on page 3, check if all required fields are now filled
          // TEMPORARILY DISABLED - This might be causing auto-submission issues
          // if (currentStep === 2 && ['generalAvailability', 'timeCommitment', 'engagementType', 'mobileNumber', 'socials'].includes(name)) {
          //   setTimeout(() => {
          //     const formValues = form.getValues();
          //     const pageData = getPageData(currentStep, formValues);
          //     const validationError = validateSaveData(pageData, currentStep);
          //     
          //     console.log(`Checking validation after ${name} update:`, validationError);
          //     
          //     if (!validationError) {
          //       console.log('All validation passed after field update, clearing all error states');
          //       setShowErrorSummary(false);
          //       setFirstErrorField(null);
          //       
          //       // Clear any react-hook-form errors
          //       form.clearErrors();
          //       
          //       // Ensure loading state is cleared
          //       setIsNextStepLoading(false);
          //       
          //       toast.success('✓ All required fields completed! You can now proceed to the next step.', { 
          //         duration: 4000,
          //         position: 'top-center'
          //       });
          //     } else {
          //       console.log('Validation still failing:', validationError);
          //     }
          //   }, 1000); // Increased delay to ensure all field updates are processed
          // }
        }
        

      }
    });
    
    return () => subscription.unsubscribe();
  }, [form, showErrorSummary, firstErrorField, getFieldDisplayName, currentStep]);

  // Store form ref for stable access
  formRef.current = form;

  // Wrapper function to update currentStep
  const updateCurrentStep = (step: number) => {
    // Debug logging for step 2 navigation
    console.log('🚀 DEBUG: Navigating to step:', step);
    if (step === 2) {
      console.log('Navigating to step 2 (third page)');
      console.log('Current form data in store:', formData);
      console.log('Current form values:', form.getValues());
    }
    
    setIsNavigating(true);
    setCurrentStep(step);
    // Persist step to localStorage, scoped by email
    if (typeof window !== 'undefined') {
      const stepKey = userEmail ? `expert-vetting-step:${userEmail}` : 'expert-vetting-step:guest';
      localStorage.setItem(stepKey, step.toString());
    }
    // Reset navigation flag after a short delay
    setTimeout(() => setIsNavigating(false), 1000);
  };



  // Function to ensure form data is loaded and synchronized
  const ensureFormDataLoaded = async () => {
    // Don't load data if profile was just submitted
    const submittedKey = userEmail ? `profile-submitted:${userEmail}` : 'profile-submitted:guest';
    if (typeof window !== 'undefined' && localStorage.getItem(submittedKey) === 'true') {
      console.log("Profile submitted, skipping form data load");
      return;
    }
    
    if (status === "authenticated" && session?.user?.id && !isDataLoading) {
      try {
        // Load from database
        console.log("Loading from database for step navigation...");
        let allData: any = {};
        
        const responses = await Promise.all([
          fetch('/api/provider/expert-vetting/page1'),
          fetch('/api/provider/expert-vetting/page2'),
          fetch('/api/provider/expert-vetting/page3'),
        ]);

        const pageData = await Promise.all(responses.map(async (res, index) => {
          if (!res.ok) {
            console.warn(`Page ${index + 1} API returned error:`, res.status, res.statusText);
            return null;
          }
          try {
            const contentType = res.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
              console.warn(`Page ${index + 1} returned non-JSON content:`, contentType);
              return null;
            }
            const data = await res.json();
            return data;
          } catch (error) {
            console.error(`Error parsing page ${index + 1} response:`, error);
            return null;
          }
        }));
        
        // Set form data from database
        pageData.forEach((data, index) => {
          if (data && data.profile && typeof data.profile === 'object') {
            Object.assign(allData, data.profile);
          } else if (data && data.error) {
            console.warn(`Page ${index + 1} returned error:`, data.error);
          }
        });

        // Update form with existing data if we have any
        if (Object.keys(allData).length > 0) {
          try {
            // Sanitize data to ensure no null values for text fields
            const sanitizedData = { ...allData };
            
            // Ensure string fields are never null
            const stringFields = [
              'positioningStatement', 'tonePreference', 
              'timeCommitment', 'generalAvailability', 'engagementType',
              'mobileNumber', 'bio', 'expertise', 'videoUrl',
              'cvUrl', 'cvContent', 'cvFileName'
            ];
            
            stringFields.forEach(field => {
              if (sanitizedData[field] === null || sanitizedData[field] === undefined) {
                sanitizedData[field] = "";
              }
            });
            
            // Ensure arrays are properly initialized
            if (!Array.isArray(sanitizedData.socials)) {
              sanitizedData.socials = [{ platform: "LinkedIn", url: "", custom: "" }];
            }
            if (!Array.isArray(sanitizedData.advisoryTypes)) {
              sanitizedData.advisoryTypes = [];
            }
            if (!Array.isArray(sanitizedData.languages)) {
              sanitizedData.languages = [];
            }
            if (!Array.isArray(sanitizedData.subSpecialities)) {
              sanitizedData.subSpecialities = [];
            }
            if (!Array.isArray(sanitizedData.industryExpertise)) {
              sanitizedData.industryExpertise = [];
            }
            // Career journey fields removed - no longer needed
            if (!Array.isArray(sanitizedData.topExperiences)) {
              sanitizedData.topExperiences = [];
            }
            if (!Array.isArray(sanitizedData.engagementModels)) {
              sanitizedData.engagementModels = [];
            }
            
            // Ensure rate range is properly structured
            if (!sanitizedData.rateRange || typeof sanitizedData.rateRange !== 'object') {
              sanitizedData.rateRange = { min: 0, max: 500, currency: "INR" };
            }
            
            // Ensure legacy fields are properly initialized as optional
            if (!sanitizedData.mainDomain) sanitizedData.mainDomain = "";
            if (!sanitizedData.bio) sanitizedData.bio = "";
            if (!Array.isArray(sanitizedData.experience)) sanitizedData.experience = [];
            if (!Array.isArray(sanitizedData.industry)) sanitizedData.industry = [];
            if (!sanitizedData.expertise) sanitizedData.expertise = "";
            if (!sanitizedData.subdomains) sanitizedData.subdomains = {};
            if (!sanitizedData.subdomainLevels) sanitizedData.subdomainLevels = {};

            if (!sanitizedData.videoUrl) sanitizedData.videoUrl = "";
            
            // Ensure boolean fields are properly initialized
            if (typeof sanitizedData.ndaAccepted !== 'boolean') sanitizedData.ndaAccepted = false;
            if (typeof sanitizedData.infoAccuracyAccepted !== 'boolean') sanitizedData.infoAccuracyAccepted = false;
            // Career journey fields removed - no longer needed
            
            // Ensure CV fields are properly initialized (but preserve existing data)
            if (sanitizedData.cvUrl === undefined || sanitizedData.cvUrl === null) sanitizedData.cvUrl = "";
            if (sanitizedData.cvContent === undefined || sanitizedData.cvContent === null) sanitizedData.cvContent = "";
            if (sanitizedData.cvFileName === undefined || sanitizedData.cvFileName === null) sanitizedData.cvFileName = "";
            if (typeof sanitizedData.cvFileSize !== 'number') sanitizedData.cvFileSize = 0;
            
            console.log("📄 CV DATA CHECK (Instance 1):", {
              cvUrl: sanitizedData.cvUrl,
              cvContent: sanitizedData.cvContent ? 'HAS_CONTENT' : 'NO_CONTENT',
              cvFileName: sanitizedData.cvFileName,
              cvFileSize: sanitizedData.cvFileSize
            });
            
            // Ensure required fields have proper default values if missing
            // Note: coreCapability and tonePreference should not be auto-selected - let user choose
            // Note: generalAvailability, timeCommitment, engagementType should not be auto-selected - let user choose
            // Only set travelWillingness default as it's less critical
            if (!sanitizedData.travelWillingness) sanitizedData.travelWillingness = "remote-only";
            
            // Update form with sanitized data
            setIsResettingForm(true);
            form.reset(sanitizedData);
            setTimeout(() => setIsResettingForm(false), 0);
            
            // Mark as having unsaved changes since we loaded existing data
            setHasUnsavedChanges(true);
            
            // Clear resumeUpload field - we don't persist files to localStorage
            sanitizedData.resumeUpload = undefined;
            
            // Ensure CV state is properly synchronized
            // Don't override CV state if user just uploaded a new CV
            const hasRecentUpload = form.getValues("resumeUpload")?.[0];
            if (!hasRecentUpload) {
              if (!sanitizedData.cvFileName || sanitizedData.cvFileName === "") {
                // If no CV exists in database, clear all CV-related state
                sanitizedData.cvUrl = "";
                sanitizedData.cvContent = "";
                sanitizedData.cvFileName = "";
                sanitizedData.cvFileSize = 0;
                setCurrentCVState('none');
                setCurrentFileSize(null);
              } else {
                setCurrentCVState('existing');
                setCurrentFileSize(sanitizedData.cvFileSize || null);
              }
            } else {
              // User has uploaded a new CV - keep it as 'uploaded' (green)
              console.log('Preserving uploaded CV state - not overriding with database state');
            }
            
            // Sync CV state with store
            syncCVState({
              cvUrl: sanitizedData.cvUrl,
              cvContent: sanitizedData.cvContent,
              cvFileName: sanitizedData.cvFileName,
              cvFileSize: sanitizedData.cvFileSize,
            });
            
            console.log('Form data synchronized for step navigation');
          } catch (error) {
            console.error('Error setting form data during step navigation:', error);
          }
        }
      } catch (error) {
        console.error('Error ensuring form data loaded:', error);
      }
    }
  };



  const countryOptions = getCountriesList().map((c: { code: string; name: string }) => ({ code: c.code, name: c.name }));



  // All useEffect hooks should be at the top level
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login/provider");
    } else if (status === "authenticated" && (session?.user as any)?.role !== "PROVIDER") {
      router.push("/select-role");
    }
  }, [status, session, router]);

  // Cleanup localStorage on component unmount
  useEffect(() => {
    return () => {
      // Don't clear localStorage on unmount - let it persist for next visit
    };
  }, []);

  // Load existing data from database
  useEffect(() => {
    try {
      const loadExistingData = async () => {
        // Don't load data if profile was just submitted
        const submittedKey2 = userEmail ? `profile-submitted:${userEmail}` : 'profile-submitted:guest';
        if (typeof window !== 'undefined' && localStorage.getItem(submittedKey2) === 'true') {
          console.log("Profile submitted, skipping data load to prevent redirect interference");
          return;
        }
        
        if (status === "authenticated" && session?.user?.id && !isResetting && !isDataLoading) {
          setIsDataLoading(true);
          try {
            console.log("Loading existing data for user:", session.user.id);
            console.log("Session data:", session);
            // Load from database
            let allData: any = {};
            console.log("Loading from database...");
            
            const responses = await Promise.all([
              fetch('/api/provider/expert-vetting/page1'),
              fetch('/api/provider/expert-vetting/page2'),
              fetch('/api/provider/expert-vetting/page3'),
            ]);

            const pageData = await Promise.all(responses.map(async (res, index) => {
              if (!res.ok) {
                console.warn(`Page ${index + 1} API returned error:`, res.status, res.statusText);
                return null;
              }
              try {
                const contentType = res.headers.get('content-type');
                if (!contentType || !contentType.includes('application/json')) {
                  console.warn(`Page ${index + 1} returned non-JSON content:`, contentType);
                  return null;
                }
                const data = await res.json();
                return data;
              } catch (error) {
                console.error(`Error parsing page ${index + 1} response:`, error);
                // Log the actual response text for debugging
                try {
                  const responseText = await res.text();
                  console.error(`Page ${index + 1} response text:`, responseText.substring(0, 200));
                } catch (textError) {
                  console.error(`Could not read response text:`, textError);
                }
                return null;
              }
            }));
            
            // Set form data from database
            pageData.forEach((data, index) => {
              if (data && data.profile && typeof data.profile === 'object') {
                Object.assign(allData, data.profile);
              } else if (data && data.error) {
                console.warn(`Page ${index + 1} returned error:`, data.error);
              }
            });

                                  // Update form with existing data
            console.log("Final data to load into form:", allData);
            if (Object.keys(allData).length > 0) {
              try {
                // Sanitize data to ensure no null values for text fields
                const sanitizedData = { ...allData };
            

            
            // Ensure string fields are never null
            const stringFields = [
              'positioningStatement', 'tonePreference', 
              'timeCommitment', 'generalAvailability', 'engagementType',
              'mobileNumber', 'bio', 'expertise', 'videoUrl',
              'cvUrl', 'cvContent', 'cvFileName'
            ];
            
            stringFields.forEach(field => {
              if (sanitizedData[field] === null || sanitizedData[field] === undefined) {
                sanitizedData[field] = "";
              }
              // Debug mobileNumber specifically
              if (field === 'mobileNumber') {
                console.log('MobileNumber before sanitization:', sanitizedData[field], 'Type:', typeof sanitizedData[field]);
                if (typeof sanitizedData[field] !== 'string') {
                  console.log('Converting mobileNumber to string from:', sanitizedData[field]);
                  sanitizedData[field] = String(sanitizedData[field]);
                }
                console.log('MobileNumber after sanitization:', sanitizedData[field], 'Type:', typeof sanitizedData[field]);
              }
            });
            
            // Ensure arrays are properly initialized
            if (!Array.isArray(sanitizedData.socials)) {
              sanitizedData.socials = [{ platform: "LinkedIn", url: "", custom: "" }];
            }
            if (!Array.isArray(sanitizedData.advisoryTypes)) {
              sanitizedData.advisoryTypes = [];
            }
            if (!Array.isArray(sanitizedData.languages)) {
              sanitizedData.languages = [];
            }
            if (!Array.isArray(sanitizedData.subSpecialities)) {
              sanitizedData.subSpecialities = [];
            }
            if (!Array.isArray(sanitizedData.industryExpertise)) {
              sanitizedData.industryExpertise = [];
            }
            // Career journey fields removed - no longer needed
            if (!Array.isArray(sanitizedData.topExperiences)) {
              sanitizedData.topExperiences = [];
            }
            if (!Array.isArray(sanitizedData.engagementModels)) {
              sanitizedData.engagementModels = [];
            }
            
            // Ensure rate range is properly structured
            if (!sanitizedData.rateRange || typeof sanitizedData.rateRange !== 'object') {
              sanitizedData.rateRange = { min: 0, max: 500, currency: "INR" };
            }
            
            // Ensure legacy fields are properly initialized as optional
            if (!sanitizedData.mainDomain) sanitizedData.mainDomain = "";
            if (!sanitizedData.bio) sanitizedData.bio = "";
            if (!Array.isArray(sanitizedData.experience)) sanitizedData.experience = [];
            if (!Array.isArray(sanitizedData.industry)) sanitizedData.industry = [];
            if (!sanitizedData.expertise) sanitizedData.expertise = "";
            if (!sanitizedData.subdomains) sanitizedData.subdomains = {};
            if (!sanitizedData.subdomainLevels) sanitizedData.subdomainLevels = {};

            if (!sanitizedData.videoUrl) sanitizedData.videoUrl = "";
            
            // Ensure boolean fields are properly initialized
            if (typeof sanitizedData.ndaAccepted !== 'boolean') sanitizedData.ndaAccepted = false;
            if (typeof sanitizedData.infoAccuracyAccepted !== 'boolean') sanitizedData.infoAccuracyAccepted = false;
            // Career journey fields removed - no longer needed
            
            // Ensure CV fields are properly initialized (but preserve existing data)
            if (sanitizedData.cvUrl === undefined || sanitizedData.cvUrl === null) sanitizedData.cvUrl = "";
            if (sanitizedData.cvContent === undefined || sanitizedData.cvContent === null) sanitizedData.cvContent = "";
            if (sanitizedData.cvFileName === undefined || sanitizedData.cvFileName === null) sanitizedData.cvFileName = "";
            if (typeof sanitizedData.cvFileSize !== 'number') sanitizedData.cvFileSize = 0;
            
            console.log("📄 CV DATA CHECK (Instance 1):", {
              cvUrl: sanitizedData.cvUrl,
              cvContent: sanitizedData.cvContent ? 'HAS_CONTENT' : 'NO_CONTENT',
              cvFileName: sanitizedData.cvFileName,
              cvFileSize: sanitizedData.cvFileSize
            });
            
            // Ensure required fields have proper default values if missing
            // Note: coreCapability and tonePreference should not be auto-selected - let user choose
            // Note: generalAvailability, timeCommitment, engagementType should not be auto-selected - let user choose
            // Only set travelWillingness default as it's less critical
            if (!sanitizedData.travelWillingness) sanitizedData.travelWillingness = "remote-only";
            
            setIsResettingForm(true);
            form.reset(sanitizedData);
            setTimeout(() => setIsResettingForm(false), 0);
            
            // Clear resumeUpload field - we don't persist files to localStorage
            sanitizedData.resumeUpload = undefined;
            
            // Ensure CV state is properly synchronized
            if (!sanitizedData.cvFileName || sanitizedData.cvFileName === "") {
              // If no CV exists in database, clear all CV-related state
              sanitizedData.cvUrl = "";
              sanitizedData.cvContent = "";
              sanitizedData.cvFileName = "";
              sanitizedData.cvFileSize = 0;
              setCurrentCVState('none');
              setCurrentFileSize(null);
            } else {
              setCurrentCVState('existing');
              setCurrentFileSize(sanitizedData.cvFileSize || null);
            }
            
            // Sync CV state with store
            syncCVState({
              cvUrl: sanitizedData.cvUrl,
              cvContent: sanitizedData.cvContent,
              cvFileName: sanitizedData.cvFileName,
              cvFileSize: sanitizedData.cvFileSize,
            });
            
            // Mark as having unsaved changes since we loaded existing data
            setHasUnsavedChanges(true);
            
            // Set current step based on vetting progress only if no step is already saved
            if (sanitizedData.vettingStep && currentStep === 0) {
              const stepKey3 = userEmail ? `expert-vetting-step:${userEmail}` : 'expert-vetting-step:guest';
              const savedStep = localStorage.getItem(stepKey3);
              if (!savedStep) {
                setCurrentStep(Math.min(sanitizedData.vettingStep - 1, FORM_STEPS.length - 1));
                // Persist the step from database
                localStorage.setItem(stepKey3, (sanitizedData.vettingStep - 1).toString());
              }
            }
              } catch (error) {
                console.error('Error setting form data:', error);
              }
          }
        } catch (error) {
          console.error('Error loading existing data:', error);
        } finally {
          setIsDataLoading(false);
        }
      }
    };

    if (status === "authenticated" && session?.user?.id) {
      loadExistingData();
    }
    } catch (error) {
      console.error('Error in useEffect for loading existing data:', error);
      setIsDataLoading(false);
    }
  }, [status, session?.user?.id, isResetting]);

  // Update state options when country changes
  useEffect(() => {
    if (selectedCountry) {
      const stateObjs = getStatesList(selectedCountry);
      let stateNames = stateObjs.map((s: { code: string; name: string }) => s.name);
      
      // Restrict Indian states only when NEXT_PUBLIC_EXPERT_ALLOWED_REGIONS is set
      if (selectedCountry === 'IN' && restrictedStates.length > 0) {
        stateNames = stateNames.filter(name => 
          restrictedStates.some(restrictedState => 
            name.toLowerCase().includes(restrictedState.toLowerCase()) ||
            restrictedState.toLowerCase().includes(name.toLowerCase())
          )
        );
      }
      
      setStateOptions(stateNames);
      setSelectedState("");
    }
  }, [selectedCountry, restrictedStates]);

  // Ensure form data is loaded whenever currentStep changes
  useEffect(() => {
    if (status === "authenticated" && session?.user?.id && currentStep > 0 && !isDataLoading) {
      // Small delay to ensure the step change is complete
      const timer = setTimeout(() => {
        ensureFormDataLoaded();
      }, 100);
      
      return () => clearTimeout(timer);
    }
  }, [currentStep, status, session?.user?.id]);

  // Remove auto-setting NDA/Info to true on final step; leave unchecked by default



  // Note: Data loading is now handled in the first useEffect to avoid conflicts



  // Clear sub-specialities when core capability changes
  useEffect(() => {
    const subscription = form.watch((values, { name }) => {
      if (name === "coreCapability" && values?.coreCapability) {
        // Clear sub-specialities when core capability changes
        form.setValue("subSpecialities", []);
        
        // Auto-set main domain based on core capability
        const mainDomainMap = {
          tech: "TECHNOLOGY",
          strategy: "STRATEGY", 
          finances: "FINANCIAL",
          marketing: "MARKETING",
          entrepreneurship: "ENTREPRENEURSHIP",
          creative: "CREATIVE"
        };
        const mainDomain = mainDomainMap[values.coreCapability as keyof typeof mainDomainMap];
        if (mainDomain) {
          form.setValue("mainDomain", mainDomain);
        }
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Set main domain on initial load if core capability is already selected
  useEffect(() => {
    const coreCapability = form.getValues("coreCapability");
    if (coreCapability && !form.getValues("mainDomain")) {
      const mainDomainMap = {
        tech: "TECHNOLOGY",
        strategy: "STRATEGY", 
        finances: "FINANCIAL",
        marketing: "MARKETING",
        entrepreneurship: "ENTREPRENEURSHIP",
        creative: "CREATIVE"
      };
      const mainDomain = mainDomainMap[coreCapability as keyof typeof mainDomainMap];
      if (mainDomain) {
        form.setValue("mainDomain", mainDomain);
      }
    }
  }, []);



  // Career journey step removed - no longer needed

  // Ensure at least one social link is available when on Background step
  useEffect(() => {
    if (currentStep === 2) { // Background step
      const currentSocials = form.getValues("socials") || [];
      // Always ensure at least one social link is available
      if (currentSocials.length === 0) {
        form.setValue("socials", [{ platform: "LinkedIn", url: "", custom: "" }]);
      }
    }
    }, [currentStep, form]);

  // Ensure default items are available on component mount
  useEffect(() => {
    // Use setTimeout to ensure the form is fully initialized
    setTimeout(() => {
      // Ensure at least one social link
      const currentSocials = form.getValues("socials") || [];
      if (currentSocials.length === 0) {
        form.setValue("socials", [{ platform: "LinkedIn", url: "", custom: "" }]);
      }
      
      // Career journey step removed - no longer needed
    }, 200);
  }, [currentStep]);

  // Ensure main domain is set whenever we're on step 1 and core capability exists
  useEffect(() => {
    if (currentStep === 1) {
      const coreCapability = form.getValues("coreCapability");
      const mainDomain = form.getValues("mainDomain");
      
      if (coreCapability && !mainDomain) {
        const mainDomainMap = {
          tech: "TECHNOLOGY",
          strategy: "STRATEGY", 
          finances: "FINANCIAL",
          marketing: "MARKETING",
          entrepreneurship: "ENTREPRENEURSHIP",
          creative: "CREATIVE"
        };
        const domainValue = mainDomainMap[coreCapability as keyof typeof mainDomainMap];
        if (domainValue) {
          form.setValue("mainDomain", domainValue);
        }
      }
    }
  }, [currentStep]);

  // Ensure industryExpertise is always an array
  useEffect(() => {
    const industryExpertise = form.getValues("industryExpertise");
    if (!Array.isArray(industryExpertise)) {
      form.setValue("industryExpertise", []);
    }
  }, []);

  // Ensure mobileNumber is always a string
  useEffect(() => {
    const mobileNumber = form.getValues("mobileNumber");
    if (mobileNumber === undefined || mobileNumber === null) {
      form.setValue("mobileNumber", "");
    }
  }, []);

  // Career journey step removed - no longer needed

  // Global fallback to ensure default boxes are always present
  useEffect(() => {
    // Use setTimeout to ensure the form is fully initialized
    setTimeout(() => {
      // Career journey fields removed - no longer needed
    }, 300); // Longer timeout for global initialization
  }, []); // Run only once on mount

  // Memoized handlers to prevent infinite loops
  const handleExpertiseChange = useCallback((expertise: string, checked: boolean) => {
    const current = formExpertise;
    let updated: string[];
    
    if (checked && !current.includes(expertise)) {
      updated = [...current, expertise];
    } else if (!checked && current.includes(expertise)) {
      updated = current.filter(e => e !== expertise);
      // Also remove subdomains for this expertise
      const newSubdomains = { ...formSubdomains };
      delete newSubdomains[expertise];
      formRef.current?.setValue("subdomains", newSubdomains);
    } else {
      return; // No change needed
    }
    
    formRef.current?.setValue("expertise", updated);
  }, [formExpertise, formSubdomains]);

  const handleSubdomainChange = useCallback((expertise: string, subdomain: string, checked: boolean) => {
    const current = formSubdomains;
    const expertiseSubdomains = Array.isArray(current[expertise]) ? current[expertise] : [];
    
    let updated: string[];
    if (checked && !expertiseSubdomains.includes(subdomain)) {
      updated = [...expertiseSubdomains, subdomain];
    } else if (!checked && expertiseSubdomains.includes(subdomain)) {
      updated = expertiseSubdomains.filter(s => s !== subdomain);
    } else {
      return; // No change needed
    }
    
    formRef.current?.setValue("subdomains", {
      ...current,
      [expertise]: updated
    });
  }, [formSubdomains]);

  // Early return for loading state - moved after all hooks
  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  // New clean submit application handler
  const handleSubmitApplication = async () => {
    console.log("=== handleSubmitApplication called ===");
    
    
    // Prevent multiple submissions
    if (isSubmitting) {
      console.log("Form is already submitting, ignoring duplicate submission");
      toast.info("Application is already being submitted. Please wait...", {
        duration: 3000,
        position: 'top-center'
      });
      return;
    }
    
    // Ensure we're on the final step
    if (currentStep !== FORM_STEPS.length - 1) {
      console.error("Cannot submit: not on final step");
      toast.error("Please complete all steps before submitting.", { 
        duration: 3000,
        position: 'top-center'
      });
      return;
    }
    
    // Clear previous error states
    setShowErrorSummary(false);
    setManualValidationErrors([]);
    
    // Get current form data
    const formData = form.getValues();
    console.log("Form data for submission:", formData);
    
    // Validate form using React Hook Form
    const isValid = await form.trigger();
    console.log("Form validation result:", isValid);
    
    if (!isValid) {
      console.log("Form validation failed");
      setShowErrorSummary(true);
      
      // Get validation errors
      const errors = form.formState.errors;
      const errorMessages = Object.keys(errors).map(fieldName => {
        const error = (errors as any)[fieldName];
        return error?.message || `${fieldName} is required`;
      });
      
      toast.error(`Please fix ${errorMessages.length} validation error(s) before submitting.`, {
        duration: 5000,
        position: 'top-center'
      });
      
      // Scroll to first error
      const firstErrorField = Object.keys(errors)[0];
      if (firstErrorField) {
        const errorElement = document.querySelector(`[name="${firstErrorField}"]`);
        if (errorElement) {
          errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      
      return;
    }
    
    // Additional manual validation for final page only
    const validationErrors: string[] = [];
    
    // Check required final step fields
    if (!formData.ndaAccepted) {
      validationErrors.push("You must accept the NDA and Terms of Service");
    }
    
    if (!formData.infoAccuracyAccepted) {
      validationErrors.push("You must confirm that all information provided is accurate");
    }
    
    if (currentStep === FORM_STEPS.length - 1 && validationErrors.length > 0) {
      console.log("Manual validation errors:", validationErrors);
      setManualValidationErrors(validationErrors);
      setShowErrorSummary(true);
      
      toast.error(`Please complete all required fields: ${validationErrors.join(', ')}`, {
        duration: 5000,
        position: 'top-center'
      });
      
      return;
    }
    
    // Show confirmation dialog before submission (final step)
    const confirmed = window.confirm(
      "Are you sure you want to submit your application? This action cannot be undone and your profile will be sent for review."
    );
    
    if (!confirmed) {
      console.log("User cancelled submission");
      return;
    }
    
    // All validation passed - proceed with submission
    console.log("All validation passed, proceeding with submission");
    setIsSubmitting(true);
    
    // Show initial submission toast
    toast.info("Submitting your application...", {
      duration: 2000,
      position: 'top-center'
    });
    
    try {
      // Call the existing onSubmit function with the form data
      await onSubmit(formData);
    } catch (error) {
      console.error("Error in handleSubmitApplication:", error);
      toast.error("Failed to submit application. Please try again.", {
        duration: 5000,
        position: 'top-center'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Form submission (simplified - validation handled by handleSubmitApplication)
  async function onSubmit(data: ProfileFormValues) {
    console.log("=== onSubmit called ===");
    console.log("onSubmit called with data:", data);
    
    // Validation is already handled by handleSubmitApplication
    // This function only handles the actual submission logic
    
    // If validation passed, proceed with submission
    console.log("✅ VALIDATION PASSED - PROCEEDING WITH SUBMISSION");
    setIsSubmitting(true);
    try {
      // Submit the complete profile using the existing API
      const formData = new FormData();
      
      // Handle CV upload - check if there's a new upload or existing CV data
      console.log('CV data check before submission:', {
        hasNewUpload: !!data.resumeUpload?.[0],
        hasExistingCV: !!(data.cvUrl || data.cvContent || data.cvFileName),
        cvUrl: data.cvUrl,
        cvFileName: data.cvFileName,
        cvFileSize: data.cvFileSize,
        hasContent: !!data.cvContent
      });
      
      if (data.resumeUpload?.[0]) {
        // New CV upload
        console.log('Adding new CV file:', data.resumeUpload[0].name, 'Size:', data.resumeUpload[0].size);
        formData.append("resume", data.resumeUpload[0]);
        formData.append("cvUrl", data.cvUrl || "");
        // Don't append cvContent to avoid 413 errors - it's already stored in database
        formData.append("cvFileName", data.cvFileName || data.resumeUpload[0].name);
        formData.append("cvFileSize", data.cvFileSize?.toString() || data.resumeUpload[0].size.toString());
      } else if (data.cvUrl || data.cvFileName) {
        // Existing CV data from database - pass minimal data without large content
        console.log('Including existing CV data:', {
          cvUrl: data.cvUrl,
          cvFileName: data.cvFileName,
          cvFileSize: data.cvFileSize
        });
        formData.append("cvUrl", data.cvUrl || "");
        // Don't append cvContent to avoid 413 errors - it's already stored in database
        formData.append("cvFileName", data.cvFileName || "");
        formData.append("cvFileSize", data.cvFileSize?.toString() || "0");
        // Don't append a resume file - let the API handle existing CV data
      } else {
        // No CV data - continue without CV (make it optional)
        console.log('No CV data available for submission');
        // Don't append any CV data to formData
      }

      // Add all the data that was already saved page by page
      formData.append("coreCapability", data.coreCapability);
      formData.append("subSpecialities", JSON.stringify(data.subSpecialities));
      formData.append("industryExpertise", JSON.stringify(data.industryExpertise));
      formData.append("positioningStatement", data.positioningStatement);
      formData.append("tonePreference", data.tonePreference);
      formData.append("advisoryTypes", JSON.stringify(data.advisoryTypes));
      formData.append("languages", JSON.stringify(data.languages));
      formData.append("generalAvailability", data.generalAvailability);
      formData.append("timeCommitment", data.timeCommitment);
      formData.append("engagementType", data.engagementType);
      formData.append("rateRange", JSON.stringify(data.rateRange));
      formData.append("travelWillingness", data.travelWillingness);
      formData.append("mobileNumber", data.mobileNumber);
      formData.append("socials", JSON.stringify(data.socials));

      // Career journey fields removed - no longer needed
      // Ensure checkbox values are properly set
      console.log('Submitting checkbox values:', {
        ndaAccepted: data.ndaAccepted,
        infoAccuracyAccepted: data.infoAccuracyAccepted
      });
      formData.append("ndaAccepted", (data.ndaAccepted || false).toString());
      formData.append("infoAccuracyAccepted", (data.infoAccuracyAccepted || false).toString());

      // Legacy fields for backward compatibility
      formData.append("mainDomain", data.mainDomain || "");
      formData.append("bio", data.bio || "");
      formData.append("experience", JSON.stringify(data.experience || []));
      formData.append("industry", JSON.stringify(data.industry || []));
      formData.append("expertise", data.expertise || "");
      formData.append("subdomains", JSON.stringify(data.subdomains || {}));
      formData.append("subdomainLevels", JSON.stringify(data.subdomainLevels || {}));

      formData.append("videoUrl", data.videoUrl || "");

      console.log("Submitting form data to /api/provider/profile...");
      
      // Simple fetch with error handling
      const response = await fetch("/api/provider/profile", {
        method: "POST",
        body: formData,
      });

      console.log("Response status:", response.status);
      console.log("Response ok:", response.ok);

      if (!response.ok) {
        let responseData;
        try {
          // Check if response is JSON
          const contentType = response.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            responseData = await response.json();
          } else {
            // If not JSON, get text for debugging
            const responseText = await response.text();
            console.error("Non-JSON response:", responseText.substring(0, 200));
            throw new Error(`Server error (${response.status}): ${response.statusText}`);
          }
        } catch (parseError) {
          console.error("Failed to parse error response:", parseError);
          throw new Error(`Server error (${response.status}): ${response.statusText}`);
        }
        
        console.error("Response error data:", responseData);
        if (responseData.errors) {
          const errorMessage = responseData.errors
            .map((err: any) => `${err.path}: ${err.message}`)
            .join(", ");
          throw new Error(errorMessage);
        }
        throw new Error(responseData.error || "Failed to update profile");
      }

      let responseData;
      try {
        responseData = await response.json();
      } catch (parseError) {
        console.error("Failed to parse success response as JSON:", parseError);
        throw new Error("Server returned invalid response format");
      }
      console.log("Profile update successful:", responseData);
      console.log("Updated profile data:", {
        vettingStep: responseData.vettingStep,
        status: responseData.status,
        isApproved: responseData.isApproved
      });

      toast.success("Profile submitted successfully! Your profile is now under review.");
      setHasUnsavedChanges(false);
      
      // Clear any saved form data from localStorage and set submission flag (scoped by email)
      if (typeof window !== 'undefined') {
        const stepKey = userEmail ? `expert-vetting-step:${userEmail}` : 'expert-vetting-step:guest';
        const draftKey = userEmail ? `expert-vetting-draft:${userEmail}` : 'expert-vetting-draft:guest';
        const submittedKey = userEmail ? `profile-submitted:${userEmail}` : 'profile-submitted:guest';
        localStorage.removeItem(stepKey);
        localStorage.removeItem(draftKey);
        localStorage.setItem(submittedKey, 'true');
      }
      
      console.log("Redirecting to profile approval page...");
      
      // Immediate redirect - no delay needed since we're using a flag
      console.log("Using window.location.href for redirect...");
      window.location.href = "/profile-approval";
      
      return; // Prevent any further execution
    } catch (error: any) {
      setShowErrorSummary(true);
      console.error("Error updating profile:", error);
      console.error("Error details:", {
        name: error.name,
        message: error.message,
        stack: error.stack,
        cause: error.cause
      });
      
      // More specific error messages
      let errorMessage = "Failed to update profile. Please try again.";
      if (error.message.includes("Failed to save final page data")) {
        errorMessage = "Failed to save your application data. Please check your internet connection and try again.";
      } else if (error.message.includes("Failed to update profile")) {
        errorMessage = "Failed to submit your application. Please verify all required fields are completed and try again.";
      } else if (error.message.includes("Validation error")) {
        errorMessage = "Some required information is missing or invalid. Please review your application and try again.";
      }
      
      toast.error(error instanceof Error ? error.message : errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  }



  function handleResetForm() {
    setIsResetting(true);
    setShowErrorSummary(false);
    setIsResettingForm(true);
    
    // Reset store instantly using react-hook-form reset()
    resetForm();
    form.reset(formData);
    
    // Reset the flags with slight delay to ensure reset completes
    setTimeout(() => {
      setIsResetting(false);
      setIsResettingForm(false);
    }, 0);
    toast.success("Form reset successfully. Please fill in all required fields.");
  }



  // Helper functions for custom inputs
  const handleAddCustomSubSpeciality = () => {
    if (customSubSpeciality.trim() && customSubSpeciality.trim().length > 0) {
      const currentValues = form.getValues("subSpecialities");
      const valuesArray = Array.isArray(currentValues) ? currentValues : [];
      if (valuesArray.length < 5 && !valuesArray.includes(customSubSpeciality.trim())) {
        form.setValue("subSpecialities", [...valuesArray, customSubSpeciality.trim()]);
        setCustomSubSpeciality("");
        setShowSubSpecialityInput(false);
      }
    }
  };

  const handleAddCustomIndustry = () => {
    if (customIndustry.trim() && customIndustry.trim().length > 0) {
      const currentValues = form.getValues("industryExpertise");
      const valuesArray = Array.isArray(currentValues) ? currentValues : [];
      if (valuesArray.length < 4 && !valuesArray.includes(customIndustry.trim())) {
        form.setValue("industryExpertise", [...valuesArray, customIndustry.trim()]);
        setCustomIndustry("");
        setShowIndustryInput(false);
      }
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent, type: 'subSpeciality' | 'industry') => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (type === 'subSpeciality') {
        handleAddCustomSubSpeciality();
      } else {
        handleAddCustomIndustry();
      }
    }
  };

  // Helper function to get current page field names
  const getCurrentPageFields = (step: number): string[] => {
    switch (step) {
      case 0: // Domain Expertise
        return ['coreCapability', 'subSpecialities', 'industryExpertise', 'positioningStatement'];
      case 1: // Communication Style
        return ['tonePreference', 'advisoryTypes', 'languages'];
      case 2: // Background
        return ['generalAvailability', 'timeCommitment', 'engagementType', 'rateRange', 'travelWillingness', 'mobileNumber', 'socials', 'ndaAccepted', 'infoAccuracyAccepted', 'resumeUpload'];
      default:
        return [];
    }
  };

  // Helper function to extract page-specific data
  const getPageData = (step: number, formData: any) => {
    switch (step) {
      case 0: // Page 1: Domain Expertise
        return {
          coreCapability: formData.coreCapability,
          subSpecialities: formData.subSpecialities,
          industryExpertise: formData.industryExpertise,
          positioningStatement: formData.positioningStatement,
        };
      case 1: // Page 2: Communication Style
        return {
          tonePreference: formData.tonePreference,
          advisoryTypes: formData.advisoryTypes,
          languages: formData.languages,
        };
      case 2: // Page 3: Engagement Preferences + CV Upload
        return {
          generalAvailability: formData.generalAvailability,
          timeCommitment: formData.timeCommitment,
          engagementType: formData.engagementType,
          rateRange: formData.rateRange,
          travelWillingness: formData.travelWillingness,
          mobileNumber: formData.mobileNumber,
          socials: formData.socials,
          ndaAccepted: formData.ndaAccepted,
          infoAccuracyAccepted: formData.infoAccuracyAccepted,
          // Include CV data for page 3
          resumeUpload: formData.resumeUpload,
          cvUrl: formData.cvUrl,
          cvContent: formData.cvContent,
          cvFileName: formData.cvFileName,
          cvFileSize: formData.cvFileSize,
        };

      default:
        return {};
    }
  };




  const nextStep = async () => {
    // Trigger validation for current step
    const currentStepFields = FORM_STEPS[currentStep]?.fields || [];
    const isValid = await form.trigger(currentStepFields as any);
    

    
    if (!isValid) {
      // Handle validation errors with user-friendly messages
      setShowErrorSummary(true);
      
      // Find first error field from form validation
      const errors = form.formState.errors;
      const firstError = currentStepFields.find((field: string) => errors[field as any]);
      const errorMessage = firstError ? `Please complete the "${getFieldDisplayName(firstError)}" field to continue.` : "Please fix the validation errors to continue.";
      
      if (firstError) {
        setFirstErrorField(firstError);
        
        // Scroll to the error field with enhanced targeting
        setTimeout(() => {
          const errorElement = document.querySelector(`[data-field="${firstError}"]`);
          if (errorElement) {
            // Scroll to the error field with proper offset
            const elementRect = errorElement.getBoundingClientRect();
            const absoluteElementTop = elementRect.top + window.pageYOffset;
            const offset = 100; // Account for header and spacing
            
            window.scrollTo({
              top: Math.max(0, absoluteElementTop - offset),
              behavior: 'smooth'
            });
            
            // Add visual highlight to the error field
            const textareaElement = errorElement.querySelector('textarea');
            if (textareaElement) {
              textareaElement.focus();
              textareaElement.style.transition = 'all 0.3s ease';
              textareaElement.style.boxShadow = '0 0 0 3px rgba(239, 68, 68, 0.3)';
              
              setTimeout(() => {
                textareaElement.style.boxShadow = '';
              }, 2000);
            }
          } else {
            // Fallback scroll to form section
            const formElement = document.querySelector(`[data-field="${firstError.split('.')[0]}"]`);
            if (formElement) {
              formElement.scrollIntoView({ 
                behavior: 'smooth', 
                block: 'center',
                inline: 'nearest'
              });
            }
          }
        }, 100);
        
        // Show user-friendly error message
        toast.error(errorMessage, {
          duration: 5000,
          position: 'top-center'
        });
      }
      
      return;
    }

    setIsNextStepLoading(true);
    
    try {
      // Save current page data to database
      const formValues = form.getValues();
      const pageData = getPageData(currentStep, formValues);
      
      // Clear any existing error state first
      setShowErrorSummary(false);
      setFirstErrorField(null);
      
      // Validate data before saving
      const validationError = validateSaveData(pageData, currentStep);
      if (validationError) {
        console.error('Client-side validation failed in nextStep:', validationError);
        console.error('Page data:', pageData);
        console.error('Current form values:', form.getValues());
        
        // Immediately clear loading state for validation errors
        setIsNextStepLoading(false);
        
        // Re-trigger form validation to ensure react-hook-form is in sync
        await form.trigger();
        
        setShowErrorSummary(true);
        toast.error(validationError, { duration: 6000 });
        
        // Don't throw here, just return to allow user to retry
        return;
      }
      
      // If validation passes, ensure error summary is cleared
      console.log('Validation passed, proceeding to save...');
      console.log('Loading state:', isNextStepLoading);
      console.log('Error summary state:', showErrorSummary);
          
      // For page 3 (step 2), always use FormData to handle potential CV uploads and data
      if (currentStep === 2) {
        console.log("Using FormData for page 3 with CV data");
        console.log("Page data for FormData:", pageData);
        
        const formData = new FormData();
        
        // Add the CV file if there's a new upload
        if (formValues.resumeUpload?.[0]) {
          console.log("Adding CV file to FormData:", formValues.resumeUpload[0].name);
          formData.append("resume", formValues.resumeUpload[0]);
        }
        
        // Add other page 3 data as JSON fields - only if they have values
        const requiredFields = {
          generalAvailability: pageData.generalAvailability,
          timeCommitment: pageData.timeCommitment,
          engagementType: pageData.engagementType,
          rateRange: pageData.rateRange,
          travelWillingness: pageData.travelWillingness,
          mobileNumber: pageData.mobileNumber,
          socials: pageData.socials
        };
        
        // Check for missing required fields and provide defaults where needed
        const processedFields = {
          generalAvailability: pageData.generalAvailability || '',
          timeCommitment: pageData.timeCommitment || '',
          engagementType: pageData.engagementType || '',
          rateRange: pageData.rateRange || { min: 0, max: 500, currency: 'INR' },
          travelWillingness: pageData.travelWillingness || 'remote-only',
          mobileNumber: pageData.mobileNumber || '',
          socials: pageData.socials || [],
          ndaAccepted: !!formValues.ndaAccepted,
          infoAccuracyAccepted: !!formValues.infoAccuracyAccepted
        };
        
        // Validate that critical fields are not empty
        const criticalFields = ['generalAvailability', 'timeCommitment', 'engagementType', 'mobileNumber'];
        const missingCriticalFields = criticalFields.filter(field => !processedFields[field as keyof typeof processedFields]);
        
        if (missingCriticalFields.length > 0) {
          console.error("Missing critical fields for FormData:", missingCriticalFields);
          console.error("Current page data:", pageData);
          throw new Error(`Please complete the following required fields: ${missingCriticalFields.join(', ')}`);
        }

        // Add CV data if available, but don't require it
        if (formValues.cvUrl) {
          formData.append("cvUrl", formValues.cvUrl);
        }
        // Don't append cvContent to avoid 413 errors - it's already stored in database
        if (formValues.cvFileName) {
          formData.append("cvFileName", formValues.cvFileName);
        }
        if (formValues.cvFileSize) {
          formData.append("cvFileSize", formValues.cvFileSize.toString());
        }
        
        // Validate socials array
        if (!Array.isArray(processedFields.socials) || processedFields.socials.length === 0) {
          console.error("Invalid or missing socials data:", processedFields.socials);
          throw new Error('Please add at least one professional link');
        }
        
        // Add fields to FormData with proper validation
        formData.append("generalAvailability", processedFields.generalAvailability);
        formData.append("timeCommitment", processedFields.timeCommitment);
        formData.append("engagementType", processedFields.engagementType);
        
        // Safely stringify complex objects
        try {
          formData.append("rateRange", JSON.stringify(processedFields.rateRange));
        } catch (error) {
          console.error("Error stringifying rateRange:", error);
          formData.append("rateRange", JSON.stringify({ min: 0, max: 500, currency: 'INR' }));
        }
        
        formData.append("travelWillingness", processedFields.travelWillingness);
        formData.append("mobileNumber", String(processedFields.mobileNumber || ''));
        formData.append("ndaAccepted", String(processedFields.ndaAccepted));
        formData.append("infoAccuracyAccepted", String(processedFields.infoAccuracyAccepted));
        
        try {
          formData.append("socials", JSON.stringify(processedFields.socials));
        } catch (error) {
          console.error("Error stringifying socials:", error);
          throw new Error('Invalid professional links data');
        }
        
        // Add existing CV data if available
        if (pageData.cvUrl) formData.append("cvUrl", pageData.cvUrl);
        // Don't append cvContent to avoid 413 errors - it's already stored in database
        if (pageData.cvFileName) formData.append("cvFileName", pageData.cvFileName);
        if (pageData.cvFileSize != null) formData.append("cvFileSize", String(pageData.cvFileSize));
        
        console.log("FormData entries:");
        for (let [key, value] of formData.entries()) {
          console.log(`${key}: ${typeof value === 'object' ? '[File]' : value}`);
        }
        

        const response = await fetch(`/api/provider/expert-vetting/page${currentStep + 1}`, {
          method: 'POST',
          body: formData, // No Content-Type header for FormData
        });


        if (!response.ok) {
          console.error('FormData request failed with status:', response.status, response.statusText);
          
          // Try to get error details from response
          let errorData;
          let errorText = '';
          try {
            const responseText = await response.text();
            console.log('Raw error response:', responseText);
            errorText = responseText;
            
            // Try to parse as JSON
            if (responseText.trim().startsWith('{')) {
              errorData = JSON.parse(responseText);
            } else {
              errorData = { error: responseText || 'Unknown server error' };
            }
          } catch (parseError) {
            console.error('Error parsing response:', parseError);
            errorData = { error: `Server error (${response.status}): ${response.statusText}` };
          }
          
          console.error('NextStep save error (FormData):', {
            status: response.status,
            statusText: response.statusText,
            error: errorData,
            rawResponse: errorText,
            currentStep,
            pageDataKeys: Object.keys(pageData),
            formDataEntries: Array.from(formData.entries()).map(([key, value]) => [key, typeof value === 'object' ? '[File]' : value])
          });
          
          throw new Error(errorData.error || errorData.details || `Failed to save page ${currentStep + 1} data: ${response.statusText}`);
        }

        const result = await response.json();
        console.log('Page 3 API response:', result);
      } else {
        // For other pages, use regular JSON
        const response = await fetch(`/api/provider/expert-vetting/page${currentStep + 1}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(pageData),
        });


        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
          console.error('NextStep save error (JSON):', {
            status: response.status,
            statusText: response.statusText,
            error: errorData,
            currentStep,
            formValues,
            pageData
          });
          throw new Error(errorData.error || `Failed to save page data: ${response.statusText}`);
        }
      }

      // Check if this is the final step (page 3)
      if (currentStep === FORM_STEPS.length - 1) {
        // This is the final step - trigger profile submission instead of moving to next step
        console.log("Final step completed, triggering profile submission...");
        setShowErrorSummary(false);
        setFirstErrorField(null);
        
        // Call the submit function to complete the profile
        await handleSubmitApplication();
      } else {
        // Move to next step if save was successful
        updateCurrentStep(currentStep + 1);
        setShowErrorSummary(false);
        setFirstErrorField(null);
        
        // Scroll to top when moving to next step
        setTimeout(() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 100);
        
        // Career journey step removed - no longer needed

        // Show success message
        toast.success(`Moving to ${FORM_STEPS[currentStep + 1]?.title}...`);
      }
    } catch (error: any) {
      console.error('Error in nextStep:', error);
      setShowErrorSummary(true);
      
      // Show user-friendly error message based on error type
      let errorMessage = error.message || 'Failed to save page data. Please try again.';
      
      if (errorMessage.includes('Missing required fields') || errorMessage.includes('Please complete')) {
        // This is a validation error - show it prominently
        toast.error(errorMessage, { duration: 8000 });
        
        // Try to scroll to first error field after a delay
        setTimeout(() => {
          const firstErrorElement = document.querySelector('[data-field]');
          if (firstErrorElement) {
            firstErrorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 100);
      } else if (errorMessage.includes('Server error') || errorMessage.includes('Failed to save page')) {
        // This is a server error
        toast.error('Unable to save your progress. Please check your internet connection and try again.', { 
          duration: 10000 
        });
      } else {
        // Generic error
        toast.error(errorMessage, { duration: 6000 });
      }
    } finally {
      console.log('NextStep finally block - clearing loading state');
      setIsNextStepLoading(false);
      
      // Additional state cleanup to ensure button is not stuck
      setTimeout(() => {
        if (isNextStepLoading) {
          console.warn('Loading state still true after cleanup, forcing false');
          setIsNextStepLoading(false);
        }
      }, 100);
    }
  };

    // Validate data before saving using separate validation functions
  const validateSaveData = (pageData: any, currentStep: number): string | null => {
    try {
      switch (currentStep) {
        case 0: // Page 1
          const page1Result = validatePage1(pageData);
          if (!page1Result.isValid) {
            return page1Result.errors[0]; // Return first error
          }
          break;
        case 1: // Page 2
          const page2Result = validatePage2(pageData);
          if (!page2Result.isValid) {
            return page2Result.errors[0]; // Return first error
          }
          break;
        case 2: // Page 3
          const page3Result = validatePage3(pageData);
          if (!page3Result.isValid) {
            return page3Result.errors[0]; // Return first error
          }
          break;
      }
      return null;
    } catch (error) {
      return "Data validation error";
    }
  };

  // Helper function to save draft data to server (allows partial data)
  const saveDraftToServer = async (formValues: any, currentStep: number) => {
    const pageData = getPageData(currentStep, formValues);
    
    if (currentStep === 2) {
      // For page 3 (step 2), use FormData like nextStep does
      const formData = new FormData();
      
      // Add the CV file if there's a new upload
      if (formValues.resumeUpload?.[0]) {
        console.log("Adding CV file to draft FormData:", formValues.resumeUpload[0].name);
        formData.append("resume", formValues.resumeUpload[0]);
      }
      
      // Add other page 3 data with defaults for missing fields (draft-friendly)
      const processedFields = {
        generalAvailability: pageData.generalAvailability || '',
        timeCommitment: pageData.timeCommitment || '',
        engagementType: pageData.engagementType || '',
        rateRange: pageData.rateRange || { min: 0, max: 500, currency: 'INR' },
        travelWillingness: pageData.travelWillingness || 'remote-only',
        mobileNumber: pageData.mobileNumber || '',
        socials: Array.isArray(pageData.socials) ? pageData.socials : [{ platform: "LinkedIn", url: "", custom: "" }],
        ndaAccepted: !!formValues.ndaAccepted,
        infoAccuracyAccepted: !!formValues.infoAccuracyAccepted
      };
      
      // Add fields to FormData
      formData.append("generalAvailability", processedFields.generalAvailability);
      formData.append("timeCommitment", processedFields.timeCommitment);
      formData.append("engagementType", processedFields.engagementType);
      formData.append("travelWillingness", processedFields.travelWillingness);
      formData.append("mobileNumber", String(processedFields.mobileNumber || ''));
      formData.append("ndaAccepted", String(processedFields.ndaAccepted));
      formData.append("infoAccuracyAccepted", String(processedFields.infoAccuracyAccepted));
      
      // Safely stringify complex objects
      try {
        formData.append("rateRange", JSON.stringify(processedFields.rateRange));
      } catch (error) {
        formData.append("rateRange", JSON.stringify({ min: 0, max: 500, currency: 'INR' }));
      }
      
      try {
        formData.append("socials", JSON.stringify(processedFields.socials));
      } catch (error) {
        formData.append("socials", JSON.stringify([{ platform: "LinkedIn", url: "", custom: "" }]));
      }
      
      // Add CV data if present
      if (pageData.cvUrl) formData.append("cvUrl", pageData.cvUrl);
      // Don't append cvContent to avoid 413 errors - it's already stored in database
      if (pageData.cvFileName) formData.append("cvFileName", pageData.cvFileName);
      if (pageData.cvFileSize) formData.append("cvFileSize", pageData.cvFileSize.toString());
      
      const response = await fetch(`/api/provider/expert-vetting/page${currentStep + 1}`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(`Failed to save draft: ${errorData.error || response.statusText}`);
      }
    } else {
      // For other steps, use JSON
      const response = await fetch(`/api/provider/expert-vetting/page${currentStep + 1}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(pageData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(`Failed to save draft: ${errorData.error || response.statusText}`);
      }
    }
  };

  // Save draft function that saves partial data locally without server validation
  // This allows users to save their progress even if they haven't completed all required fields
  const saveDraft = async () => {
    setIsSaving(true);
    
    try {
      const formValues = form.getValues();
      
      // Debug logging for step 2 (third page) issue
      if (currentStep === 2) {
        console.log('🔍 DEBUG: Saving draft for step 2 (third page)');
        console.log('Current step:', currentStep);
        console.log('Full form values:', formValues);
        console.log('Step 2 specific fields:', {
          generalAvailability: formValues.generalAvailability,
          timeCommitment: formValues.timeCommitment,
          engagementType: formValues.engagementType,
          rateRange: formValues.rateRange,
          travelWillingness: formValues.travelWillingness,
          mobileNumber: formValues.mobileNumber,
          socials: formValues.socials,
        });
        console.log('Current store data before update:', formData);
      }
      
      // Enhanced data processing for step 2 (third page) to handle complex fields
      let processedFormValues = formValues;
      if (currentStep === 2) {
        processedFormValues = {
          ...formValues,
          // Ensure rateRange is properly structured
          rateRange: formValues.rateRange && typeof formValues.rateRange === 'object' 
            ? formValues.rateRange 
            : { min: 0, max: 500, currency: "INR" },
          // Ensure socials array is properly structured and filtered
          socials: Array.isArray(formValues.socials) 
            ? formValues.socials.filter((social: any) => social && typeof social === 'object')
            : [{ platform: "LinkedIn", url: "", custom: "" }],
        };
        
        console.log('🔧 DEBUG: Processed form values for step 2:', processedFormValues);
      }
      
      // Update Zustand store with processed form data (automatically persists to localStorage)
      updateFormData(processedFormValues);
      
      // For draft saves, save both locally AND to server (but allow partial data)
      console.log('Saving draft with partial data (local + server):', processedFormValues);
      
      // Save CV file data to store if present
      if (formValues.resumeUpload?.[0]) {
        setCVFile(formValues.resumeUpload[0]);
      }
      
      // Also save to server database (with partial data support)
      try {
        await saveDraftToServer(processedFormValues, currentStep);
        console.log('✅ Draft saved to both local storage and server database');
      } catch (serverError) {
        console.warn('⚠️ Server save failed, but local save succeeded:', serverError);
        // Don't throw - local save is still valuable
      }
      
      setLastSaveTime(new Date());
      setHasUnsavedChanges(false);
      
      // Debug logging for step 2 after save
      if (currentStep === 2) {
        console.log('✅ DEBUG: Draft saved successfully for step 2');
        console.log('Store data after save:', useExpertVettingStore.getState().formData);
        console.log('Step 2 fields after save:', {
          generalAvailability: useExpertVettingStore.getState().formData.generalAvailability,
          timeCommitment: useExpertVettingStore.getState().formData.timeCommitment,
          engagementType: useExpertVettingStore.getState().formData.engagementType,
          rateRange: useExpertVettingStore.getState().formData.rateRange,
          travelWillingness: useExpertVettingStore.getState().formData.travelWillingness,
          mobileNumber: useExpertVettingStore.getState().formData.mobileNumber,
          socials: useExpertVettingStore.getState().formData.socials,
        });
      }
      
      toast.success('Draft saved successfully! Your progress is preserved.', {
        duration: 4000,
        position: 'top-center'
      });
      
    } catch (error: any) {
      console.error('Error saving draft locally:', error);
      toast.error('Failed to save draft locally. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // Save form function with validation (for completed page saves)
  // This validates all required fields before saving - used by "Save Form" button
  const saveForm = async () => {
    setIsSaving(true);
    
    try {
      const formValues = form.getValues();
      const pageData = getPageData(currentStep, formValues);
      
      // Validate data before saving
      const validationError = validateSaveData(pageData, currentStep);
      if (validationError) {
        throw new Error(validationError);
      }
      
      // For draft saves, we don't validate - just save whatever the user has entered
      console.log('Saving validated form data:', pageData);
      
      // Save to current page API
      if (currentStep === 2 && (formValues.resumeUpload?.[0] || formValues.cvUrl || formValues.cvContent)) {
        const formData = new FormData();
        
        if (formValues.resumeUpload?.[0]) {
          formData.append("resume", formValues.resumeUpload[0]);
        }
        
        Object.entries(pageData).forEach(([key, value]) => {
          if (key !== 'resumeUpload' && value !== undefined && value !== null) {
            if (typeof value === 'object') {
              formData.append(key, JSON.stringify(value));
            } else {
              formData.append(key, value.toString());
            }
          }
        });
        
        const response = await fetch(`/api/provider/expert-vetting/page${currentStep + 1}`, {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
          console.error('Save form error (FormData):', {
            status: response.status,
            statusText: response.statusText,
            error: errorData,
            currentStep,
            pageData
          });
          throw new Error(`Failed to save form data: ${errorData.error || response.statusText}`);
        }
      } else {
        const response = await fetch(`/api/provider/expert-vetting/page${currentStep + 1}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(pageData),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
          console.error('Save form error (JSON):', {
            status: response.status,
            statusText: response.statusText,
            error: errorData,
            currentStep,
            pageData
          });
          throw new Error(`Failed to save form data: ${errorData.error || response.statusText}`);
        }
      }
      
      setLastSaveTime(new Date());
      setHasUnsavedChanges(false);
      toast.success('Form saved successfully!');
      
    } catch (error: any) {
      console.error('Error saving form:', error);
      toast.error('Failed to save form. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const prevStep = async () => {
    if (currentStep > 0) {
      try {
        // Save current page data before moving to previous step
        const formValues = form.getValues();
        updateFormData(formValues);
        
        // Move to previous step
        updateCurrentStep(currentStep - 1);
        setShowErrorSummary(false);
        setFirstErrorField(null);
        
        // Scroll to top when moving to previous step
        setTimeout(() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 100);
        
        // Ensure form is properly synced with stored data for the previous page
        setTimeout(() => {
          // Get the updated form data from store and reset form
          const currentFormData = form.getValues();
          setIsResettingForm(true);
          form.reset(currentFormData);
          setTimeout(() => setIsResettingForm(false), 0);
        }, 150);
        
      } catch (error) {
        console.error('Error during previous step navigation:', error);
        // Still allow navigation even if there's an error
        updateCurrentStep(currentStep - 1);
        setShowErrorSummary(false);
        setFirstErrorField(null);
      }
    }
  };

  const getValidationMessage = (): string => {
    const formValues = form.getValues();
    const errors = form.formState.errors;
    
    // Check for specific form errors from Zod validation only for current page fields
    if (Object.keys(errors).length > 0) {
      // Get current page field names
      const currentPageFields = getCurrentPageFields(currentStep);
      
      // Find the first error that belongs to the current page
      const errorKeys = Object.keys(errors);
      for (const errorKey of errorKeys) {
        if (currentPageFields.includes(errorKey)) {
          const error = (errors as any)[errorKey];
          if (error?.message) {
            return error.message as string;
          }
        }
      }
    }
    

    
    switch (currentStep) {
      case 0: // Domain Expertise
        if (!formValues.coreCapability) {
          return "Please select your core capability";
        }
        if (!Array.isArray(formValues.subSpecialities) || formValues.subSpecialities.length === 0) {
          return "Please select at least one sub-speciality";
        }
        if (!Array.isArray(formValues.industryExpertise) || formValues.industryExpertise.length === 0) {
          return "Please select at least one industry expertise";
        }
        if (!formValues.positioningStatement || formValues.positioningStatement.trim().length < 1) {
          return "Please write a positioning statement";
        }
        if (formValues.positioningStatement && formValues.positioningStatement.trim().length > 200) {
          return "Positioning statement must be 200 characters or less";
        }
        break;
        
      case 1: // Communication Style
        if (!formValues.tonePreference) {
          return "Please select your tone preference";
        }
        if (!Array.isArray(formValues.advisoryTypes) || formValues.advisoryTypes.length === 0) {
          return "Please select at least one preferred advisory style";
        }
        if (!Array.isArray(formValues.languages) || formValues.languages.length === 0) {
          return "Please select at least one language";
        }
        break;
        
      case 2: // Background
        if (!formValues.generalAvailability) {
          return "Please select your general availability";
        }
        if (!formValues.timeCommitment) {
          return "Please select your time commitment";
        }
        if (!formValues.engagementType) {
          return "Please select your preferred engagement type";
        }
        if (!formValues.rateRange) {
          return "Please set your rate range";
        }
        // Check rate range validation
        if (formValues.rateRange) {
          const { min, max } = formValues.rateRange;
          if (min > max) {
            return "Minimum rate cannot be greater than maximum rate";
          }
        }
        if (!formValues.travelWillingness) {
          return "Please select your travel preference";
        }
        if (!formValues.mobileNumber) {
          return "Please enter your mobile number";
        }
        if (!Array.isArray(formValues.socials) || formValues.socials.length === 0) {
          return "Please add at least one professional link";
        }
        const incompleteSocial = formValues.socials.find((social: any) => 
          !social.platform || 
          !social.url || 
          social.url.trim() === ""
        );
        if (incompleteSocial) {
          return "Please complete all social links with valid URLs";
        }
        // Check for specific social media validation errors
        if (errors.socials) {
          // Prefer nested field errors (e.g., socials[1].url) over generic array error
          const socialsError: any = errors.socials;
          if (Array.isArray(socialsError)) {
            for (const item of socialsError) {
              if (item?.url?.message) return item.url.message as string;
              if (item?.platform?.message) return item.platform.message as string;
            }
          }
          return (socialsError.message as string) || "Please add at least one professional link";
        }
        break;
        
      // Career journey step removed - validation moved to Page 3
        
      default:
        return "";
    }
    
    return "";
  };

  const canProceed = () => {
    const formValues = form.getValues();
    const errors = form.formState.errors;

    const hasResume = (vals: any) =>
      (vals.resumeUpload && vals.resumeUpload[0]) ||
      (vals.cvUrl && vals.cvUrl !== "") ||
      (vals.cvContent && vals.cvContent !== "") ||
      (vals.cvFileName && vals.cvFileName !== "");
    
    // For submit button (final step), check ONLY final-page essentials
    if (currentStep === FORM_STEPS.length - 1) {
      const ndaOk = formValues.ndaAccepted !== false;
      const infoOk = formValues.infoAccuracyAccepted !== false;
      const resumeOk = hasResume(formValues);
      return ndaOk && infoOk && resumeOk;
    }
    
    // For other steps, only check current step fields
    const currentStepFields = FORM_STEPS[currentStep]?.fields || [];
    const hasCurrentStepErrors = currentStepFields.some(field => 
      errors[field as any]
    );
    
    if (hasCurrentStepErrors) {
      return false;
    }
    
    // For other steps, check current step validation
    switch (currentStep) {
      case 0: // Domain Expertise
        return (
          formValues.coreCapability &&
          Array.isArray(formValues.subSpecialities) &&
          formValues.subSpecialities.length > 0 &&
          Array.isArray(formValues.industryExpertise) &&
          formValues.industryExpertise.length > 0 &&
          formValues.positioningStatement &&
          formValues.positioningStatement.trim().length > 0 &&
          formValues.positioningStatement.trim().length <= 200
        );
        
      case 1: // Communication Style
        return (
          formValues.tonePreference &&
          Array.isArray(formValues.advisoryTypes) &&
          formValues.advisoryTypes.length > 0 &&
          Array.isArray(formValues.languages) &&
          formValues.languages.length > 0
        );
        
      case 2: // Engagement Preferences
        const rateRangeValid = formValues.rateRange && 
          typeof formValues.rateRange.min === 'number' && 
          typeof formValues.rateRange.max === 'number' && 
          formValues.rateRange.min >= 0 && 
          formValues.rateRange.max >= formValues.rateRange.min &&
          formValues.rateRange.currency;
        
        const hasResumeUpload = (formValues.resumeUpload && formValues.resumeUpload[0]) ||
          (formValues.cvUrl && formValues.cvUrl !== "") ||
          (formValues.cvContent && formValues.cvContent !== "") ||
          (formValues.cvFileName && formValues.cvFileName !== "");
        
        return (
          formValues.generalAvailability &&
          formValues.timeCommitment &&
          formValues.engagementType &&
          formValues.rateRange &&
          rateRangeValid &&
          formValues.travelWillingness &&
          formValues.mobileNumber &&
          Array.isArray(formValues.socials) &&
          formValues.socials.length > 0 &&
          formValues.socials.some((social: any) => 
            social.url && social.url.trim() !== ""
          ) &&
          hasResumeUpload &&
          formValues.ndaAccepted !== false &&
          formValues.infoAccuracyAccepted !== false
        );
        
      default:
        return false;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Static Header Bar */}
      <div className="fixed top-0 left-0 right-0 bg-white border-b border-gray-200 shadow-sm z-[9999]">
        <div className="container mx-auto px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-5">
          <div className="flex items-center justify-between min-w-0">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 mr-2 sm:mr-4">
              <BrandMark className="h-6 w-6 shrink-0" />
                             <h1 className="text-lg sm:text-xl lg:text-2xl font-bold font-inter bg-gradient-to-r from-black to-gray-600 bg-clip-text text-transparent truncate">
                {BRAND.name}
              </h1>
            </div>
            <button
              onClick={async () => {
                try {
                  await signOut({ callbackUrl: "/login" });
                } catch (error) {
                  console.error("Sign out error:", error);
                  // Fallback: redirect manually if signOut fails
                  window.location.href = "/login";
                }
              }}
              className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:border-gray-400 transition-colors duration-200 flex-shrink-0"
            >
              <span className="hidden sm:inline">Sign Out</span>
              <span className="sm:hidden">Out</span>
            </button>
          </div>
        </div>
      </div>
      
      <div className="container mx-auto px-3 sm:px-4 lg:px-6 py-2 sm:py-4 pt-14 sm:pt-16 lg:pt-20">
        {/* Header */}
        <div className="text-center mb-4 sm:mb-6 pt-8 sm:pt-12">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-2">Join Our Expert Network</h1>
          <p className="text-sm sm:text-base lg:text-lg text-gray-600">Share your expertise with startups and growing companies</p>
        </div>

        {/* Step Indicator */}
        <StepIndicator steps={FORM_STEPS} currentStep={currentStep} />

        {/* Form Card */}
        <div className="max-w-4xl mx-auto">
          <Card className="shadow-lg border-0 bg-white">
            <CardHeader className="text-center pb-4 sm:pb-6">
              <div className="mb-4">
                <div className="text-sm sm:text-base font-semibold text-blue-600 mb-2">
                  Step {currentStep + 1} of {FORM_STEPS.length}
                </div>
                <CardTitle className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">
                  {FORM_STEPS[currentStep].title}
                </CardTitle>
                <div className="mt-2 sm:mt-3 text-sm sm:text-base text-gray-600">
                  {currentStep < 3 ? "All fields are required" : "Complete your profile"}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-3 sm:p-4 lg:p-6">

              




              <Form {...form}>
                <form 
                  className="space-y-3 sm:space-y-4 lg:space-y-6"
                >
                  <div className="animate-in fade-in duration-300">
                    {/* Step content will be rendered here */}
                    {renderStepContent()}
                  </div>

                  {/* Error Summary Display - Only show when showErrorSummary is true */}
                  {showErrorSummary && (
                    <div data-testid="error-summary" style={{ minHeight: '50px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '0.5rem', padding: '1rem', margin: '1.5rem 0' }}>
                      <DismissibleAlert
                        id="form-validation-errors"
                        type="error"
                        title="Please fix the following validation errors:"
                        message={(() => {
                          const errors = form.formState.errors;
                          const errorMessages: string[] = [];
                          
                          console.log("Error summary - Current step:", currentStep);
                          console.log("Error summary - Total steps:", FORM_STEPS.length);
                          console.log("Error summary - Is final step?", currentStep === FORM_STEPS.length - 1);
                          console.log("Error summary - All errors:", errors);
                          
                          // Show ALL errors when on submit, not just current page
                          // Show only current page errors, even on final submit
                          const currentPageFields = getCurrentPageFields(currentStep);
                          currentPageFields.forEach(key => {
                            if (errors[key]?.message) {
                              const error = (errors as any)[key];
                              const fieldDisplayName = getFieldDisplayName(key);
                              errorMessages.push(`${fieldDisplayName}: ${error.message}`);
                            }
                          });
                          
                          // Add manual validation errors if any
                          manualValidationErrors.forEach(error => {
                            if (!errorMessages.some(msg => msg.includes(error))) {
                              errorMessages.push(error);
                            }
                          });
                          
                          console.log("Error summary - Generated messages:", errorMessages);
                          console.log("Error summary - Manual validation errors:", manualValidationErrors);
                          
                          // If no specific errors, show general validation message
                          if (errorMessages.length === 0) {
                            const validationMessage = getValidationMessage();
                            if (validationMessage) {
                              errorMessages.push(validationMessage);
                            }
                          }
                          
                          const finalMessage = errorMessages.length > 0 
                            ? errorMessages.map((msg, idx) => `• ${msg}`).join('\n')
                            : "Please complete all required fields before proceeding.";
                          
                          console.log("Error summary - Final message:", finalMessage);
                          return finalMessage;
                        })()}
                        onDismiss={() => {
                          setShowErrorSummary(false);
                          setManualValidationErrors([]);
                        }}
                        autoScroll={true}
                        className="mt-6"
                      />
                    </div>
                  )}

                  {/* Navigation */}
                  <div className="flex flex-col sm:flex-row justify-between items-center pt-4 sm:pt-6 border-t gap-3 sm:gap-4">
                    {currentStep === FORM_STEPS.length - 1 ? (
                      <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
                        {/* Save Draft Button */}
                        <Button
                          type="button"
                          variant="outline"
                          onClick={saveDraft}
                          disabled={isSaving}
                          className="flex items-center gap-2 w-full sm:w-auto order-3 sm:order-1"
                        >
                          {isSaving ? "Saving..." : "Save Draft"}
                          <FileText className="w-4 h-4" />
                        </Button>
                        
                        {currentStep > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={prevStep}
                            className="flex items-center gap-2 w-full sm:w-auto order-2 sm:order-2"
                          >
                            <ArrowLeft className="w-4 h-4" />
                            Previous
                          </Button>
                        )}
                        
                        <Button
                          type="button"
                          onClick={handleSubmitApplication}
                          disabled={isSubmitting || !canProceed()}
                          className={`flex items-center gap-2 w-full sm:w-auto shadow-lg order-1 sm:order-3 sm:ml-auto ${
                            canProceed() 
                              ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                              : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                          }`}
                        >
                          {isSubmitting ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                              Submitting...
                            </>
                          ) : (
                            <>
                              {canProceed() ? 'Submit Application' : 'Complete All Fields'}
                              {canProceed() ? <CheckCircle className="w-4 h-4" /> : <div className="w-4 h-4" />}
                            </>
                          )}
                        </Button>
                        
                        {/* Help message when submit button is disabled */}
                        {!canProceed() && !isSubmitting && (
                          <div className="w-full text-center mt-3">
                            <p className="text-sm text-gray-600">
                              Please complete all required fields across all steps to submit your application
                            </p>
                          </div>
                        )}

                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
                        {/* Save Draft Button */}
                        <Button
                          type="button"
                          variant="outline"
                          onClick={saveDraft}
                          disabled={isSaving}
                          className="flex items-center gap-2 w-full sm:w-auto order-3 sm:order-1"
                        >
                          {isSaving ? "Saving..." : "Save Draft"}
                          <FileText className="w-4 h-4" />
                        </Button>
                        
                        {currentStep > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={prevStep}
                            className="flex items-center gap-2 w-full sm:w-auto order-2 sm:order-2"
                          >
                            <ArrowLeft className="w-4 h-4" />
                            Previous
                          </Button>
                        )}
                        
                        <Button
                          type="button"
                          onClick={nextStep}
                          disabled={isNextStepLoading}
                          className={`flex items-center gap-2 w-full sm:w-auto text-white shadow-lg order-1 sm:order-3 sm:ml-auto ${
                            currentStep === FORM_STEPS.length - 1 
                              ? 'bg-green-600 hover:bg-green-700' 
                              : 'bg-blue-600 hover:bg-blue-700'
                          }`}
                        >
                          {isNextStepLoading ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                              {currentStep === FORM_STEPS.length - 1 ? 'Submitting Profile...' : `Moving to ${FORM_STEPS[currentStep + 1]?.title}...`}
                            </>
                          ) : (
                            <>
                              {currentStep === FORM_STEPS.length - 1 ? 'Submit Profile' : 'Next'}
                              <ArrowRight className="w-4 h-4" />
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );

  function renderStepContent() {
    switch (currentStep) {
      case 0: // Page 1: Domain Expertise
        return (
          <div className="space-y-4 sm:space-y-6 lg:space-y-8">
            {/* Core Capability Selection */}
            <FormField
              control={form.control}
              name="coreCapability"
              render={({ field, fieldState }) => (
                <FormItem className="field-container">
                  <RequiredFieldLabel required={true}>Core Capability</RequiredFieldLabel>
                  <FormDescription className="mb-3 sm:mb-4">
                    Select your primary area of expertise (choose one)
                  </FormDescription>
                  <FormControl>
                    <ErrorTooltip 
                      error={fieldState.error?.message} 
                      fieldName="coreCapability"
                      showErrorSummary={showErrorSummary}
                      currentStep={currentStep}
                    >
                      <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg border-2 transition-all ${
                        fieldState.error && showErrorSummary ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-white'
                      }`} data-field="coreCapability">
                        {[
                          { value: "tech", label: "Technology", description: "Software, AI, Data, Infrastructure" },
                          { value: "strategy", label: "Strategy", description: "Business, Corporate, Growth" },
                          { value: "finances", label: "Finances", description: "Fundraising, Valuation, CFO" },
                          { value: "marketing", label: "Marketing", description: "Digital, Growth, Brand" },
                          { value: "entrepreneurship", label: "Entrepreneurship", description: "Startup, Innovation, GTM" },
                          { value: "creative", label: "Creative", description: "Design, Content, UX/UI" }
                        ].map((option) => (
                          <div
                            key={option.value}
                            className={`relative cursor-pointer rounded-lg border-2 p-3 sm:p-4 transition-all ${
                              field.value === option.value
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-200 bg-white hover:border-gray-300'
                            }`}
                            onClick={() => field.onChange(option.value)}
                          >
                            <div className="flex flex-col">
                              <span className="font-semibold text-gray-900 text-sm sm:text-base">{option.label}</span>
                              <span className="text-xs sm:text-sm text-gray-600 mt-1">{option.description}</span>
                            </div>
                            {field.value === option.value && (
                              <div className="absolute top-2 right-2 w-3 h-3 sm:w-4 sm:h-4 bg-blue-500 rounded-full flex items-center justify-center">
                                <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-white rounded-full"></div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </ErrorTooltip>
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Sub-Specialities */}
            <FormField
              control={form.control}
              name="subSpecialities"
              render={({ field, fieldState }) => (
                <FormItem className="field-container">
                  <RequiredFieldLabel required={true}>Sub-Specialities</RequiredFieldLabel>
                  <FormDescription className="mb-3 sm:mb-4">
                    Select up to 5 specific areas within your core capability
                    <span className="ml-2 text-xs font-medium text-blue-600">
                      ({(Array.isArray(field.value) ? field.value : []).length}/5 selected)
                    </span>
                  </FormDescription>
                  <FormControl>
                    <ErrorTooltip 
                      error={fieldState.error?.message} 
                      fieldName="subSpecialities"
                      showErrorSummary={showErrorSummary}
                      currentStep={currentStep}
                    >
                      <div className={`p-3 sm:p-4 rounded-lg border-2 transition-all ${
                        fieldState.error && showErrorSummary ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-white'
                      }`} data-field="subSpecialities">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
                          {subdomainOptions[capabilityToSubdomainMap[form.watch("coreCapability")] || "TECHNOLOGY"]?.map((option) => {
                            const currentValues = Array.isArray(field.value) ? field.value : [];
                            const isSelected = currentValues.includes(option.value);
                            const maxReached = currentValues.length >= 5;
                            const isDisabled = maxReached && !isSelected;
                            
                            return (
                              <div
                                key={option.value}
                                className={`relative rounded-lg border-2 p-2 sm:p-3 transition-all ${
                                  isSelected
                                    ? 'border-blue-500 bg-blue-50 cursor-pointer'
                                    : isDisabled
                                    ? 'border-gray-300 bg-gray-100 cursor-not-allowed opacity-50'
                                    : 'border-gray-200 bg-white hover:border-gray-300 cursor-pointer'
                                }`}
                                onClick={() => {
                                  if (isDisabled) return;
                                  
                                  if (isSelected) {
                                    field.onChange(currentValues.filter((val: string) => val !== option.value));
                                  } else {
                                    if (currentValues.length < 5) {
                                      field.onChange([...currentValues, option.value]);
                                    }
                                  }
                                }}
                              >
                                <div className="flex items-center justify-between">
                                  <span className={`text-sm font-medium ${isDisabled ? 'text-gray-400' : 'text-gray-700'}`}>{option.label}</span>
                                  {isSelected && (
                                    <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                                      <div className="w-2 h-2 bg-white rounded-full"></div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        
                        {/* Custom sub-specialities */}
                        {(() => {
                          const fieldValue = Array.isArray(field.value) ? field.value : [];
                          const currentOptions = subdomainOptions[capabilityToSubdomainMap[form.watch("coreCapability")] || "TECHNOLOGY"] || [];
                          const customSubSpecialities = fieldValue.filter((subSpeciality: string) => {
                            return !currentOptions.some((option: any) => option.value === subSpeciality);
                          });
                          
                          return customSubSpecialities.map((subSpeciality: string) => (
                            <div
                              key={subSpeciality}
                              className="relative cursor-pointer rounded-lg border-2 p-3 transition-all border-blue-500 bg-blue-50"
                              onClick={() => {
                                const currentValues = Array.isArray(field.value) ? field.value : [];
                                field.onChange(currentValues.filter((val: string) => val !== subSpeciality));
                              }}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-sm text-blue-700 font-medium">{subSpeciality}</span>
                                <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                                  <div className="w-2 h-2 bg-white rounded-full"></div>
                                </div>
                              </div>
                            </div>
                          ));
                        })()}
                        
                        {/* Custom Sub-Speciality Input */}
                        {showSubSpecialityInput ? (
                          <div className="col-span-full">
                            <div className="flex gap-2">
                              <Input
                                type="text"
                                placeholder="Type your sub-speciality and press Enter"
                                value={customSubSpeciality}
                                onChange={(e) => setCustomSubSpeciality(e.target.value)}
                                onKeyPress={(e) => handleKeyPress(e, 'subSpeciality')}
                                className="flex-1"
                                autoFocus
                                disabled={(Array.isArray(field.value) ? field.value : []).length >= 5}
                              />
                              <Button
                                type="button"
                                onClick={handleAddCustomSubSpeciality}
                                size="sm"
                                className="px-4"
                                disabled={(Array.isArray(field.value) ? field.value : []).length >= 5}
                              >
                                Add
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setShowSubSpecialityInput(false);
                                  setCustomSubSpeciality("");
                                }}
                                size="sm"
                                className="px-4"
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          (() => {
                            const currentValues = Array.isArray(field.value) ? field.value : [];
                            const maxReached = currentValues.length >= 5;
                            
                            return (
                              <div
                                className={`relative rounded-lg border-2 p-3 transition-all border-dashed ${
                                  maxReached
                                    ? 'border-gray-200 bg-gray-50 cursor-not-allowed opacity-50'
                                    : 'border-gray-300 bg-gray-50 hover:border-gray-400 hover:bg-gray-100 cursor-pointer'
                                }`}
                                onClick={() => {
                                  if (!maxReached) {
                                    setShowSubSpecialityInput(true);
                                  }
                                }}
                              >
                                <div className="flex items-center justify-center">
                                  <Plus className={`w-4 h-4 mr-2 ${maxReached ? 'text-gray-300' : 'text-gray-500'}`} />
                                  <span className={`text-sm font-medium ${maxReached ? 'text-gray-400' : 'text-gray-600'}`}>
                                    {maxReached ? 'Maximum 5 selected' : 'Add Other'}
                                  </span>
                                </div>
                              </div>
                            );
                          })()
                        )}
                      </div>
                    </div>
                    </ErrorTooltip>
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Industry Expertise */}
            <FormField
              control={form.control}
              name="industryExpertise"
              render={({ field, fieldState }) => (
                <FormItem className="field-container">
                  <RequiredFieldLabel required={true}>Industry Expertise</RequiredFieldLabel>
                  <FormDescription className="mb-4">
                    Select up to 4 industries where you have deep expertise
                  </FormDescription>
                  <FormControl>
                    <ErrorTooltip 
                      error={fieldState.error?.message} 
                      fieldName="industryExpertise"
                      showErrorSummary={showErrorSummary}
                      currentStep={currentStep}
                    >
                      <div data-field="industryExpertise">
                        <SearchableDropdown
                          options={industryOptions}
                          selectedValues={Array.isArray(field.value) ? field.value : []}
                          onChange={(values: string[]) => field.onChange(values)}
                          maxSelections={4}
                          placeholder="Select up to 4 industries"
                          searchPlaceholder="Search industries and press Enter to add..."
                          error={!!(fieldState.error && showErrorSummary)}
                        />
                      </div>
                    </ErrorTooltip>
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Positioning Statement with AI Suggestions */}
            <AIFieldWrapper
              fieldName="positioningStatement"
              value={form.watch("positioningStatement") ?? ""}
              onValueChange={(value) => form.setValue("positioningStatement", value)}
              minLengthForSuggestion={5}
            >
              <FormField
                control={form.control}
                name="positioningStatement"
                render={({ field, fieldState }) => (
                  <FormItem className="field-container">
                    <FormLabel className="text-lg sm:text-xl font-semibold">Positioning Statement</FormLabel>
                    <FormControl>
                                          <ErrorTooltip 
                      error={fieldState.error?.message} 
                      fieldName="positioningStatement"
                      showErrorSummary={showErrorSummary}
                      currentStep={currentStep}
                    >
                        <Textarea
                          placeholder="Describe yourself in one compelling line that captures your unique value proposition..."
                          className={`min-h-[80px] sm:min-h-[100px] resize-none border-2 transition-all ${
                            fieldState.error && showErrorSummary ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-blue-500'
                          }`}
                          data-field="positioningStatement"
                          {...field}
                        />
                      </ErrorTooltip>
                    </FormControl>
                    
                    {/* Character Count Display */}
                    {field.value && (
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-gray-500">
                          Character count: {field.value.length}/200
                        </span>
                        {field.value.length > 180 && field.value.length <= 200 && (
                          <span className="text-orange-600 font-medium">
                            ⚠️ Approaching limit
                          </span>
                        )}
                        {field.value.length > 200 && (
                          <span className="text-red-600 font-medium">
                            ❌ Over limit
                          </span>
                        )}
                      </div>
                    )}
                    
                    <FormDescription>
                      Write a powerful one-liner that positions you uniquely in your field. Maximum 200 characters.
                    </FormDescription>
                  </FormItem>
                )}
              />
            </AIFieldWrapper>
          </div>
        );

      case 1: // Page 2: Communication Style
        return (
          <div className="space-y-4 sm:space-y-6 lg:space-y-8">
            {/* Tone Preference */}
            <FormField
              control={form.control}
              name="tonePreference"
              render={({ field, fieldState }) => (
                <FormItem className="field-container">
                  <FormLabel className="text-lg sm:text-xl font-semibold">Tone Preference</FormLabel>
                  <FormDescription className="mb-3 sm:mb-4">
                    Choose how you prefer to communicate with clients
                  </FormDescription>
                  <FormControl>
                    <ErrorTooltip 
                      error={fieldState.error?.message} 
                      fieldName="tonePreference"
                      showErrorSummary={showErrorSummary}
                      currentStep={currentStep}
                    >
                      <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg border-2 transition-all ${
                        fieldState.error && showErrorSummary ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-white'
                      }`} data-field="tonePreference">
                        {[
                          { value: "executive", label: "Executive", description: "Authoritative and commanding" },
                          { value: "analytical", label: "Analytical", description: "Data-driven and precise" },
                          { value: "bold", label: "Bold", description: "Direct and impactful" },
                          { value: "human-centered", label: "Human-centered", description: "Empathetic and collaborative" }
                        ].map((option) => (
                          <div
                            key={option.value}
                            className={`relative cursor-pointer rounded-lg border-2 p-3 sm:p-4 transition-all ${
                              field.value === option.value
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-200 bg-white hover:border-gray-300'
                            }`}
                            onClick={() => {
                              field.onChange(option.value);
                            }}
                          >
                            <div className="flex flex-col">
                              <span className="font-semibold text-gray-900">{option.label}</span>
                              <span className="text-sm text-gray-600 mt-1">{option.description}</span>
                            </div>
                            {field.value === option.value && (
                              <div className="absolute top-2 right-2 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                                <div className="w-2 h-2 bg-white rounded-full"></div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </ErrorTooltip>
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Advisory Types */}
            <FormField
              control={form.control}
              name="advisoryTypes"
              render={({ field, fieldState }) => (
                <FormItem className="field-container">
                  <FormLabel className="text-xl font-semibold">Preferred Advisory Style</FormLabel>
                  <FormDescription className="mb-4">
                    Select your preferred advisory styles (you can choose multiple)
                  </FormDescription>
                  <FormControl>
                    <ErrorTooltip 
                      error={fieldState.error?.message} 
                      fieldName="advisoryTypes"
                      showErrorSummary={showErrorSummary}
                      currentStep={currentStep}
                    >
                      <div className={`grid grid-cols-1 gap-4 p-4 rounded-lg border-2 transition-all ${
                        fieldState.error && showErrorSummary ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-white'
                      }`} data-field="advisoryTypes">
                        {[
                          { value: "strategic", label: "Strategic Advisory", description: "Long-term strategic planning and transformation guidance" },
                          { value: "interim", label: "Interim CXO", description: "Temporary executive leadership roles during transitions" },
                          { value: "board", label: "Board-level Guidance", description: "Advisory board positions and board meeting participation" },
                          { value: "mentoring", label: "Mentorship", description: "One-on-one coaching for executives and high-potential talent" },
                          { value: "specialist", label: "Specialist Projects", description: "Focused engagements on specific functional areas or challenges" }
                        ].map((option) => (
                          <div
                            key={option.value}
                            className={`relative cursor-pointer rounded-lg border-2 p-4 transition-all ${
                              Array.isArray(field.value) && field.value.includes(option.value)
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-200 bg-white hover:border-gray-300'
                            }`}
                            onClick={() => {
                              const currentValues = Array.isArray(field.value) ? field.value : [];
                              if (currentValues.includes(option.value)) {
                                field.onChange(currentValues.filter((val: string) => val !== option.value));
                              } else {
                                field.onChange([...currentValues, option.value]);
                              }
                            }}
                          >
                            <div className="flex flex-col">
                              <span className="font-semibold text-gray-900">{option.label}</span>
                              <span className="text-sm text-gray-600 mt-1">{option.description}</span>
                            </div>
                            {Array.isArray(field.value) && field.value.includes(option.value) && (
                              <div className="absolute top-2 right-2 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                                <div className="w-2 h-2 bg-white rounded-full"></div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </ErrorTooltip>
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Languages */}
            <FormField
              control={form.control}
              name="languages"
              render={({ field, fieldState }) => (
                <FormItem className="field-container">
                  <FormLabel className="text-xl font-semibold">Languages Spoken</FormLabel>
                  <FormDescription className="mb-4">
                    Select all languages you can communicate in professionally
                  </FormDescription>
                  <FormControl>
                    <ErrorTooltip 
                      error={fieldState.error?.message} 
                      fieldName="languages"
                      showErrorSummary={showErrorSummary}
                      currentStep={currentStep}
                    >
                      <div className={`p-4 rounded-lg border-2 transition-all ${
                        fieldState.error && showErrorSummary ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-white'
                      }`} data-field="languages">
                        <div className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {[
                              "English", "Spanish", "French", "German", "Others"
                            ].map((language) => (
                              <div
                                key={language}
                                className={`relative cursor-pointer rounded-lg border-2 p-3 transition-all ${
                                  Array.isArray(field.value) && field.value.includes(language)
                                    ? 'border-blue-500 bg-blue-50'
                                    : 'border-gray-200 bg-white hover:border-gray-300'
                                }`}
                                onClick={() => {
                                  const currentValues = Array.isArray(field.value) ? field.value : [];
                                  if (currentValues.includes(language)) {
                                    field.onChange(currentValues.filter((val: string) => val !== language));
                                  } else {
                                    field.onChange([...currentValues, language]);
                                  }
                                }}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-sm text-gray-700 font-medium">{language}</span>
                                  {Array.isArray(field.value) && field.value.includes(language) && (
                                    <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                                      <div className="w-2 h-2 bg-white rounded-full"></div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                          
                          {/* Custom language input when "Others" is selected */}
                          {Array.isArray(field.value) && field.value.includes("Others") && (
                            <div className="mt-4 p-4 border-2 border-blue-200 bg-blue-50 rounded-lg">
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Specify other languages:
                              </label>
                              <div className="space-y-2">
                                <div className="flex gap-2">
                                  <Input
                                    type="text"
                                    placeholder="Enter language (e.g., Hindi, Mandarin, Arabic)"
                                    value={customLanguage || ""}
                                    onChange={(e) => setCustomLanguage(e.target.value)}
                                    onKeyPress={(e) => {
                                      if (e.key === 'Enter' && customLanguage.trim()) {
                                        e.preventDefault();
                                        const currentValues = Array.isArray(field.value) ? field.value : [];
                                        const otherLanguages = currentValues.filter(lang => lang !== "Others" && !["English", "Spanish", "French", "German"].includes(lang));
                                        field.onChange([...otherLanguages, "Others", customLanguage.trim()]);
                                        setCustomLanguage("");
                                      }
                                    }}
                                    className="flex-1"
                                  />
                                  <Button
                                    type="button"
                                    onClick={() => {
                                      if (customLanguage.trim()) {
                                        const currentValues = Array.isArray(field.value) ? field.value : [];
                                        const otherLanguages = currentValues.filter(lang => lang !== "Others" && !["English", "Spanish", "French", "German"].includes(lang));
                                        field.onChange([...otherLanguages, "Others", customLanguage.trim()]);
                                        setCustomLanguage("");
                                      }
                                    }}
                                    disabled={!customLanguage.trim()}
                                    className="px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-300"
                                  >
                                    Add
                                  </Button>
                                </div>
                                
                                {/* Display added custom languages */}
                                {Array.isArray(field.value) && field.value.filter(lang => lang !== "Others" && !["English", "Spanish", "French", "German"].includes(lang)).length > 0 && (
                                  <div className="flex flex-wrap gap-2 mt-2">
                                    {field.value.filter(lang => lang !== "Others" && !["English", "Spanish", "French", "German"].includes(lang)).map((lang, index) => (
                                      <div key={index} className="flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                                        <span>{lang}</span>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const currentValues = Array.isArray(field.value) ? field.value : [];
                                            const filteredValues = currentValues.filter(val => val !== lang);
                                            // If no more custom languages, remove "Others" option
                                            const remainingCustom = filteredValues.filter(val => val !== "Others" && !["English", "Spanish", "French", "German"].includes(val));
                                            if (remainingCustom.length === 0) {
                                              field.onChange(filteredValues.filter(val => val !== "Others"));
                                            } else {
                                              field.onChange(filteredValues);
                                            }
                                          }}
                                          className="ml-1 hover:bg-blue-200 rounded-full p-0.5"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </ErrorTooltip>
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
        );

      case 2: // Page 3: Background
        return (
          <div className="space-y-6 sm:space-y-8">
            {/* General Availability */}
            <FormField
              control={form.control}
              name="generalAvailability"
              render={({ field, fieldState }) => (
                <FormItem className="field-container">
                  <FormLabel className="text-xl font-semibold">General Availability</FormLabel>
                  <FormDescription className="mb-4">
                    What's your general availability for consulting?
                  </FormDescription>
                  <FormControl>
                    <ErrorTooltip 
                      error={fieldState.error?.message} 
                      fieldName="generalAvailability"
                      showErrorSummary={showErrorSummary}
                      currentStep={currentStep}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <button
                          type="button"
                          onClick={() => {
                            field.onChange("part-time");
                            // Reset dependent fields when general availability changes
                            form.setValue("timeCommitment", "");
                            form.setValue("engagementType", "");
                          }}
                          className={`p-6 border-2 rounded-lg transition-all text-left hover:shadow-md ${
                            field.value === "part-time"
                              ? "border-blue-500 bg-blue-50 text-blue-900"
                              : "border-gray-300 bg-white hover:border-gray-400"
                          } ${fieldState.error && showErrorSummary ? 'border-red-300' : ''}`}
                          data-field="generalAvailability"
                        >
                          <div className="font-semibold text-lg mb-2">Part-time</div>
                          <div className="text-gray-600">Up to 20 hours/week</div>
                        </button>
                        
                        <button
                          type="button"
                          onClick={() => {
                            field.onChange("full-time");
                            // Reset dependent fields when general availability changes
                            form.setValue("timeCommitment", "");
                            form.setValue("engagementType", "");
                          }}
                          className={`p-6 border-2 rounded-lg transition-all text-left hover:shadow-md ${
                            field.value === "full-time"
                              ? "border-blue-500 bg-blue-50 text-blue-900"
                              : "border-gray-300 bg-white hover:border-gray-400"
                          } ${fieldState.error && showErrorSummary ? 'border-red-300' : ''}`}
                          data-field="generalAvailability"
                        >
                          <div className="font-semibold text-lg mb-2">Full-time</div>
                          <div className="text-gray-600">20+ hours/week</div>
                        </button>
                      </div>
                    </ErrorTooltip>
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Time Commitment - Conditional based on general availability */}
            {form.watch("generalAvailability") && (
              <FormField
                control={form.control}
                name="timeCommitment"
                render={({ field, fieldState }) => (
                  <FormItem className="field-container">
                    <FormLabel className="text-xl font-semibold">Time Commitment</FormLabel>
                    <FormDescription className="mb-4">
                      How many hours per week can you dedicate?
                    </FormDescription>
                    <FormControl>
                                          <ErrorTooltip 
                      error={fieldState.error?.message} 
                      fieldName="timeCommitment"
                      showErrorSummary={showErrorSummary}
                      currentStep={currentStep}
                    >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          {form.watch("generalAvailability") === "part-time" ? (
                            // Part-time options
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  field.onChange("upto-5hrs");
                                  // Reset engagement type when time commitment changes
                                  form.setValue("engagementType", "");
                                }}
                                className={`p-4 border-2 rounded-lg transition-all text-left hover:shadow-md ${
                                  field.value === "upto-5hrs"
                                    ? "border-blue-500 bg-blue-50 text-blue-900"
                                    : "border-gray-300 bg-white hover:border-gray-400"
                                } ${fieldState.error && showErrorSummary ? 'border-red-300' : ''}`}
                                data-field="timeCommitment"
                              >
                                <div className="font-semibold text-base mb-1">Up to 5 hours</div>
                                <div className="text-gray-600 text-sm">per week</div>
                              </button>
                              
                              <button
                                type="button"
                                onClick={() => {
                                  field.onChange("5-10hrs");
                                  // Reset engagement type when time commitment changes
                                  form.setValue("engagementType", "");
                                }}
                                className={`p-4 border-2 rounded-lg transition-all text-left hover:shadow-md ${
                                  field.value === "5-10hrs"
                                    ? "border-blue-500 bg-blue-50 text-blue-900"
                                    : "border-gray-300 bg-white hover:border-gray-400"
                                } ${fieldState.error && showErrorSummary ? 'border-red-300' : ''}`}
                                data-field="timeCommitment"
                              >
                                <div className="font-semibold text-base mb-1">5-10 hours</div>
                                <div className="text-gray-600 text-sm">per week</div>
                              </button>
                              
                              <button
                                type="button"
                                onClick={() => {
                                  field.onChange("10-20hrs");
                                  // Reset engagement type when time commitment changes
                                  form.setValue("engagementType", "");
                                }}
                                className={`p-4 border-2 rounded-lg transition-all text-left hover:shadow-md ${
                                  field.value === "10-20hrs"
                                    ? "border-blue-500 bg-blue-50 text-blue-900"
                                    : "border-gray-300 bg-white hover:border-gray-400"
                                } ${fieldState.error && showErrorSummary ? 'border-red-300' : ''}`}
                                data-field="timeCommitment"
                              >
                                <div className="font-semibold text-base mb-1">10-20 hours</div>
                                <div className="text-gray-600 text-sm">per week</div>
                              </button>
                            </>
                          ) : (
                            // Full-time options
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  field.onChange("20-30hrs");
                                  // Reset engagement type when time commitment changes
                                  form.setValue("engagementType", "");
                                }}
                                className={`p-4 border-2 rounded-lg transition-all text-left hover:shadow-md ${
                                  field.value === "20-30hrs"
                                    ? "border-blue-500 bg-blue-50 text-blue-900"
                                    : "border-gray-300 bg-white hover:border-gray-400"
                                } ${fieldState.error && showErrorSummary ? 'border-red-300' : ''}`}
                                data-field="timeCommitment"
                              >
                                <div className="font-semibold text-base mb-1">20-30 hours</div>
                                <div className="text-gray-600 text-sm">per week</div>
                              </button>
                              
                              <button
                                type="button"
                                onClick={() => {
                                  field.onChange("30-40hrs");
                                  // Reset engagement type when time commitment changes
                                  form.setValue("engagementType", "");
                                }}
                                className={`p-4 border-2 rounded-lg transition-all text-left hover:shadow-md ${
                                  field.value === "30-40hrs"
                                    ? "border-blue-500 bg-blue-50 text-blue-900"
                                    : "border-gray-300 bg-white hover:border-gray-400"
                                } ${fieldState.error && showErrorSummary ? 'border-red-300' : ''}`}
                                data-field="timeCommitment"
                              >
                                <div className="font-semibold text-base mb-1">30-40 hours</div>
                                <div className="text-gray-600 text-sm">per week</div>
                              </button>
                              
                              <button
                                type="button"
                                onClick={() => {
                                  field.onChange("40+hrs");
                                  // Reset engagement type when time commitment changes
                                  form.setValue("engagementType", "");
                                }}
                                className={`p-4 border-2 rounded-lg transition-all text-left hover:shadow-md ${
                                  field.value === "40+hrs"
                                    ? "border-blue-500 bg-blue-50 text-blue-900"
                                    : "border-gray-300 bg-white hover:border-gray-400"
                                } ${fieldState.error && showErrorSummary ? 'border-red-300' : ''}`}
                                data-field="timeCommitment"
                              >
                                <div className="font-semibold text-base mb-1">40+ hours</div>
                                <div className="text-gray-600 text-sm">per week</div>
                              </button>
                            </>
                          )}
                        </div>
                      </ErrorTooltip>
                    </FormControl>
                  </FormItem>
                )}
              />
            )}

            {/* Engagement Type - Conditional based on time commitment */}
            {form.watch("timeCommitment") && form.watch("timeCommitment") !== "" && (
              <FormField
                control={form.control}
                name="engagementType"
                render={({ field, fieldState }) => (
                  <FormItem className="field-container">
                    <FormLabel className="text-xl font-semibold">Engagement Type</FormLabel>
                    <FormDescription className="mb-4">
                      What engagement works best for you?
                    </FormDescription>
                    <FormControl>
                                          <ErrorTooltip 
                      error={fieldState.error?.message} 
                      fieldName="engagementType"
                      showErrorSummary={showErrorSummary}
                      currentStep={currentStep}
                    >
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                          <button
                            type="button"
                            onClick={() => field.onChange("hourly")}
                            className={`p-4 border-2 rounded-lg transition-all text-left hover:shadow-md ${
                              field.value === "hourly"
                                ? "border-blue-500 bg-blue-50 text-blue-900"
                                : "border-gray-300 bg-white hover:border-gray-400"
                            } ${fieldState.error && showErrorSummary ? 'border-red-300' : ''}`}
                            data-field="engagementType"
                          >
                            <div className="font-semibold text-base mb-1">Hourly</div>
                            <div className="text-gray-600 text-sm">Pay per hour</div>
                          </button>
                          
                          <button
                            type="button"
                            onClick={() => field.onChange("weekly")}
                            className={`p-4 border-2 rounded-lg transition-all text-left hover:shadow-md ${
                              field.value === "weekly"
                                ? "border-blue-500 bg-blue-50 text-blue-900"
                                : "border-gray-300 bg-white hover:border-gray-400"
                            } ${fieldState.error && showErrorSummary ? 'border-red-300' : ''}`}
                            data-field="engagementType"
                          >
                            <div className="font-semibold text-base mb-1">Weekly</div>
                            <div className="text-gray-600 text-sm">Fixed weekly rate</div>
                          </button>
                          
                          <button
                            type="button"
                            onClick={() => field.onChange("monthly")}
                            className={`p-4 border-2 rounded-lg transition-all text-left hover:shadow-md ${
                              field.value === "monthly"
                                ? "border-blue-500 bg-blue-50 text-blue-900"
                                : "border-gray-300 bg-white hover:border-gray-400"
                            } ${fieldState.error && showErrorSummary ? 'border-red-300' : ''}`}
                            data-field="engagementType"
                          >
                            <div className="font-semibold text-base mb-1">Monthly</div>
                            <div className="text-gray-600 text-sm">Fixed monthly rate</div>
                          </button>
                          
                          <button
                            type="button"
                            onClick={() => field.onChange("project-based")}
                            className={`p-4 border-2 rounded-lg transition-all text-left hover:shadow-md ${
                              field.value === "project-based"
                                ? "border-blue-500 bg-blue-50 text-blue-900"
                                : "border-gray-300 bg-white hover:border-gray-400"
                            } ${fieldState.error && showErrorSummary ? 'border-red-300' : ''}`}
                            data-field="engagementType"
                          >
                            <div className="font-semibold text-base mb-1">Project-based</div>
                            <div className="text-gray-600 text-sm">Fixed project rate</div>
                          </button>
                        </div>
                      </ErrorTooltip>
                    </FormControl>
                  </FormItem>
                )}
              />
            )}

            {/* Rate Range */}
            <FormField
              control={form.control}
              name="rateRange"
              render={({ field, fieldState }) => {
                // Initialize slider values from field value or defaults
                const initialMin = field.value?.min || 0;
                const initialMax = field.value?.max || 1000;
                
                // Use the imported formatCurrency function from currency-conversion.ts

                const handleSliderChange = (values: number[]) => {
                  // Ensure values are not negative and min <= max
                  const [min, max] = values.map(val => Math.max(0, val));
                  
                  field.onChange({
                    ...field.value,
                    min: min,
                    max: Math.max(min, max) // Ensure max is at least equal to min
                  });
                };

                const handleInputChange = (type: 'min' | 'max', value: string) => {
                  const numValue = parseInt(value) || 0;
                  const currentMin = field.value?.min || 0;
                  const currentMax = field.value?.max || 1000;
                  
                  // Ensure value is not negative
                  const clampedValue = Math.max(0, numValue);
                  
                  let newMin = currentMin;
                  let newMax = currentMax;
                  
                  if (type === 'min') {
                    newMin = clampedValue;
                    // Ensure max is not less than min
                    if (newMax < newMin) {
                      newMax = newMin;
                    }
                  } else {
                    newMax = clampedValue;
                    // Ensure min is not greater than max
                    if (newMin > newMax) {
                      newMin = newMax;
                    }
                  }
                  
                  field.onChange({
                    ...field.value,
                    min: newMin,
                    max: newMax
                  });
                };

                return (
                  <FormItem className="field-container">
                    <FormLabel className="text-lg sm:text-xl font-semibold">Rate Range</FormLabel>
                    <FormDescription className="mb-3 sm:mb-4">
                      Set your hourly rate range and currency. You can adjust the slider or enter values manually.
                    </FormDescription>
                    <FormControl>
                                              <ErrorTooltip 
                          error={fieldState.error?.message} 
                          fieldName="rateRange"
                          showErrorSummary={showErrorSummary}
                          currentStep={currentStep}
                        >
                        <div className="space-y-4 sm:space-y-6" data-field="rateRange">
                          {/* Currency Selection */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Currency:</label>
                            <div className="text-xs text-gray-500 mb-2">
                              💱 Current exchange rates are automatically applied
                            </div>
                            <div className="text-xs text-blue-600 mb-2">
                              💡 Suggested range: {(() => {
                                const currency = field.value?.currency || "INR";
                                const ranges = getSuggestedRateRanges(currency as keyof typeof CURRENCY_INFO);
                                return `${formatCurrency(ranges.min, currency as keyof typeof CURRENCY_INFO)} - ${formatCurrency(ranges.max, currency as keyof typeof CURRENCY_INFO)}`;
                              })()}
                            </div>
                            <Select
                              onValueChange={(value) => {
                                const newCurrency = value as keyof typeof CURRENCY_INFO;
                                const ranges = getSuggestedRateRanges(newCurrency);
                                
                                // Get current values
                                const currentMin = field.value?.min || 0;
                                const currentMax = field.value?.max || 1000;
                                
                                // Adjust rate range to reasonable values for the new currency
                                let newMin = currentMin;
                                let newMax = currentMax;
                                
                                // For all currencies, use suggested ranges but be flexible
                                newMin = Math.max(ranges.min * 0.5, Math.min(currentMin, ranges.max));
                                newMax = Math.max(newMin, Math.min(currentMax, ranges.max * 1.5));
                                
                                field.onChange({
                                  min: newMin,
                                  max: newMax,
                                  currency: newCurrency
                                });
                              }}
                              value={field.value?.currency || "INR"}
                            >
                              <SelectTrigger className="w-full border-2 border-gray-300 bg-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-white">
                                {Object.entries(CURRENCY_INFO).map(([code, info]) => (
                                  <SelectItem key={code} value={code}>
                                    {info.symbol} {info.name} ({info.code})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          {/* Slider */}
                          <div className="space-y-4">
                            {(() => {
                              const currency = field.value?.currency || "INR";
                              const ranges = getSuggestedRateRanges(currency as keyof typeof CURRENCY_INFO);
                              const currentMin = field.value?.min || ranges.min;
                              const currentMax = field.value?.max || ranges.max;
                              
                              return (
                                <>
                                  <Slider
                                    value={[currentMin, currentMax]}
                                    onValueChange={handleSliderChange}
                                    max={currency === "INR" ? ranges.max : ranges.max * 1.5}
                                    min={0}
                                    step={ranges.step}
                                    className={`w-full ${fieldState.error && showErrorSummary ? 'border-red-300' : ''}`}
                                  />
                                  
                                  {/* Min/Max Labels */}
                                  <div className="flex justify-between text-sm text-gray-600">
                                    <span>{formatCurrency(0, currency as keyof typeof CURRENCY_INFO)}</span>
                                    <span>{formatCurrency(currency === "INR" ? ranges.max : ranges.max * 1.5, currency as keyof typeof CURRENCY_INFO)}</span>
                                  </div>
                                </>
                              );
                            })()}
                            
                            {/* Current Range Display */}
                            <div className="text-center">
                              <div className="text-lg font-semibold text-gray-900">
                                {formatCurrency(field.value?.min || 0, field.value?.currency || "INR" as keyof typeof CURRENCY_INFO)} - {formatCurrency(field.value?.max || 1000, field.value?.currency || "INR" as keyof typeof CURRENCY_INFO)} / hour
                              </div>
                            </div>
                          </div>

                          {/* Manual Input Fields */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                            {(() => {
                              const currency = field.value?.currency || "INR";
                              const ranges = getSuggestedRateRanges(currency as keyof typeof CURRENCY_INFO);
                              
                              return (
                                <>
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Rate</label>
                                    <Input
                                      type="number"
                                      placeholder={ranges.min.toString()}
                                      min={0}
                                      value={field.value?.min || ""}
                                      onChange={(e) => handleInputChange('min', e.target.value)}
                                      className={`border-2 ${fieldState.error && showErrorSummary ? 'border-red-300' : 'border-gray-300'}`}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Maximum Rate</label>
                                    <Input
                                      type="number"
                                      placeholder={ranges.max.toString()}
                                      min={0}
                                      value={field.value?.max || ""}
                                      onChange={(e) => handleInputChange('max', e.target.value)}
                                      className={`border-2 ${fieldState.error && showErrorSummary ? 'border-red-300' : 'border-gray-300'}`}
                                    />
                                  </div>
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      </ErrorTooltip>
                    </FormControl>
                  </FormItem>
                );
              }}
            />

            {/* Travel Willingness */}
            <FormField
              control={form.control}
              name="travelWillingness"
              render={({ field, fieldState }) => (
                <FormItem className="field-container">
                  <FormLabel className="text-lg sm:text-xl font-semibold">Travel Preference</FormLabel>
                  <FormDescription className="mb-3 sm:mb-4">
                    Are you willing to travel for client engagements?
                  </FormDescription>
                  <FormControl>
                                                              <ErrorTooltip 
                      error={fieldState.error?.message} 
                      fieldName="travelWillingness"
                      showErrorSummary={showErrorSummary}
                      currentStep={currentStep}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" data-field="travelWillingness">
                        <div
                          className={`relative cursor-pointer rounded-lg border-2 p-4 transition-all ${
                            field.value === "open-to-travel"
                              ? 'border-blue-500 bg-blue-50'
                              : 'border-gray-200 bg-white hover:border-gray-300'
                          }`}
                          onClick={() => field.onChange("open-to-travel")}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-700 font-medium">Open to Travel</span>
                            {field.value === "open-to-travel" && (
                              <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                                <div className="w-2 h-2 bg-white rounded-full"></div>
                              </div>
                            )}
                          </div>
                        </div>
                        <div
                          className={`relative cursor-pointer rounded-lg border-2 p-4 transition-all ${
                            field.value === "remote-only"
                              ? 'border-blue-500 bg-blue-50'
                              : 'border-gray-200 bg-white hover:border-gray-300'
                          }`}
                          onClick={() => field.onChange("remote-only")}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-700 font-medium">Remote Only</span>
                            {field.value === "remote-only" && (
                              <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                                <div className="w-2 h-2 bg-white rounded-full"></div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </ErrorTooltip>
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Mobile Number */}
            <FormField
              control={form.control}
              name="mobileNumber"
              render={({ field, fieldState }) => (
                <FormItem className="field-container">
                  <FormLabel className="text-xl font-semibold">Mobile Number</FormLabel>
                  <FormDescription className="mb-4">
                    Your contact number for client communications
                  </FormDescription>
                  <FormControl>
                                                              <ErrorTooltip 
                      error={fieldState.error?.message} 
                      fieldName="mobileNumber"
                      showErrorSummary={showErrorSummary}
                      currentStep={currentStep}
                    >
                      <Input
                        type="tel"
                        placeholder="+91 9999999999"
                        value={typeof field.value === 'string' ? field.value : ""}
                        onChange={(e) => {
                          console.log('Mobile number changed:', e.target.value, 'Type:', typeof e.target.value);
                          field.onChange(e.target.value);
                        }}
                        onBlur={field.onBlur}
                        name={field.name}
                        className="border-2 border-gray-300"
                        data-field="mobileNumber"
                      />
                    </ErrorTooltip>
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Social Media Links */}
            <FormField
              control={form.control}
              name="socials"
              render={({ field, fieldState }) => (
                <FormItem className="field-container">
                  <FormLabel className="text-xl font-semibold">Professional Links</FormLabel>
                  <FormDescription className="mb-4">
                    Add your professional profiles. You can include LinkedIn, Twitter, GitHub, Portfolio/Website, or YouTube links.
                  </FormDescription>
                  <FormControl>
                                                              <ErrorTooltip 
                      error={fieldState.error?.message} 
                      fieldName="socials"
                      showErrorSummary={showErrorSummary}
                      currentStep={currentStep}
                    >
                      <div className="space-y-4" data-field="socials">
                        {(field.value || []).map((social: any, index: number) => (
                          <div key={index} className="flex flex-col sm:flex-row gap-3">
                            <Select
                              onValueChange={(value) => {
                                const newSocials = [...(field.value || [])];
                                newSocials[index] = { ...newSocials[index], platform: value };
                                field.onChange(newSocials);
                              }}
                              value={typeof social.platform === 'string' ? social.platform : "LinkedIn"}
                              defaultValue="LinkedIn"
                            >
                              <SelectTrigger className="w-full sm:w-48 border-2 border-gray-300 bg-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-white">
                                {socialPlatforms.map((platform) => (
                                  <SelectItem key={platform.value} value={platform.value}>
                                    {platform.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Input
                              type="text"
                              placeholder="Enter your profile URL..."
                              value={social.url || ""}
                              onChange={(e) => {
                                const newSocials = [...(field.value || [])];
                                newSocials[index] = { ...newSocials[index], url: e.target.value };
                                field.onChange(newSocials);
                              }}
                              className="flex-1 border-2 border-gray-300"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const newSocials = (field.value || []).filter((_: any, i: number) => i !== index);
                                field.onChange(newSocials);
                              }}
                              className="w-full sm:w-auto"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            field.onChange([...(field.value || []), { platform: "LinkedIn", url: "", custom: "" }]);
                          }}
                          className="w-full sm:w-auto"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add Link
                        </Button>
                      </div>
                    </ErrorTooltip>
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Resume Upload */}
            <FormField
              control={form.control}
              name="resumeUpload"
              render={({ field, fieldState }) => (
                <FormItem className="field-container">
                  <FormLabel className="text-xl font-semibold">Resume Upload</FormLabel>
                  <FormDescription className="mb-4">
                    Upload your resume for client review upto 5MB size
                  </FormDescription>
                  <FormControl>
                    <ErrorTooltip 
                      error={fieldState.error?.message} 
                      fieldName="resumeUpload"
                      showErrorSummary={showErrorSummary}
                      currentStep={currentStep}
                    >
                      <div 
                        className={`p-6 rounded-lg border-2 border-dashed transition-all ${
                          field.value?.[0] ? 'border-green-300 bg-green-50' : 
                          (form.getValues("cvFileName") && !field.value?.[0]) ? 'border-blue-300 bg-blue-50' :
                          isDragOver ? 'border-blue-400 bg-blue-50' : 'border-gray-300 bg-gray-50'
                        }`} 
                        data-field="resumeUpload"
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsDragOver(true);
                        }}
                        onDragEnter={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsDragOver(true);
                        }}
                        onDragLeave={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          // Only set to false if we're leaving the drop zone entirely
                          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                            setIsDragOver(false);
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsDragOver(false);
                          const files = e.dataTransfer.files;
                          if (files && files.length > 0) {
                            const file = files[0];
                            // Check file type using validation function
                            if (!validateCVFileType(file.name)) {
                              toast.error('Please upload a PDF, DOC, or DOCX file');
                              return;
                            }
                            // Check file size (5MB limit)
                            if (file.size > 5 * 1024 * 1024) {
                              toast.error('File size must be less than 5MB');
                              return;
                            }
                            console.log('CV file size:', file.size, 'bytes');
                            
                            // Preserve checkbox values before clearing CV state
                            const currentNdaAccepted = form.getValues("ndaAccepted");
                            const currentInfoAccuracyAccepted = form.getValues("infoAccuracyAccepted");
                            
                            // Clear CV state without affecting checkboxes
                            form.setValue("cvUrl", "");
                            form.setValue("cvContent", "");
                            form.setValue("cvFileName", "");
                            form.setValue("cvFileSize", 0);
                            
                            // Update the form field
                            field.onChange([file]);
                            
                            // Store CV file in Zustand store (but not in localStorage)
                            setCVFile(file);
                            
                            // Update CV state to uploaded (green)
                            setCurrentCVState('uploaded');
                            setCurrentFileSize(file.size);
                            
                            // Restore checkbox values
                            if (currentNdaAccepted !== undefined) {
                              form.setValue("ndaAccepted", currentNdaAccepted);
                            }
                            if (currentInfoAccuracyAccepted !== undefined) {
                              form.setValue("infoAccuracyAccepted", currentInfoAccuracyAccepted);
                            }
                            
                            // Auto-save CV to database immediately for drag & drop
                            const saveDragDropCV = async () => {
                              try {
                                const autoSaveFormData = new FormData();
                                autoSaveFormData.append("resume", file);
                                
                                // Add all required form fields for page3
                                const currentFormData = form.getValues();
                                autoSaveFormData.append("generalAvailability", currentFormData.generalAvailability || "");
                                autoSaveFormData.append("timeCommitment", currentFormData.timeCommitment || "");
                                autoSaveFormData.append("engagementType", currentFormData.engagementType || "");
                                autoSaveFormData.append("rateRange", JSON.stringify(currentFormData.rateRange || { min: 0, max: 500, currency: "USD" }));
                                autoSaveFormData.append("travelWillingness", currentFormData.travelWillingness || "remote-only");
                                autoSaveFormData.append("mobileNumber", currentFormData.mobileNumber || "");
                                autoSaveFormData.append("socials", JSON.stringify(currentFormData.socials || []));
                                autoSaveFormData.append("ndaAccepted", (currentFormData.ndaAccepted || false).toString());
                                autoSaveFormData.append("infoAccuracyAccepted", (currentFormData.infoAccuracyAccepted || false).toString());
                                
                                console.log('Auto-saving CV to database (drag & drop)...');
                                const response = await fetch('/api/provider/expert-vetting/page3', {
                                  method: 'POST',
                                  body: autoSaveFormData,
                                });
                                
                                if (response.ok) {
                                  console.log('CV auto-saved to database successfully');
                                  toast.success('CV saved to database', { duration: 2000 });
                                } else {
                                  console.error('Failed to auto-save CV to database');
                                  toast.error('CV upload failed - please try again');
                                }
                              } catch (error) {
                                console.error('Error auto-saving CV:', error);
                                toast.error('CV auto-save failed - please save your form');
                              }
                            };
                            
                            // Execute immediately
                            saveDragDropCV();
                          }
                        }}
                      >
                      {currentCVState === 'uploaded' || field.value?.[0] ? (
                        // File uploaded state
                        <div className="text-center relative">
                          <div className="mx-auto h-12 w-12 text-green-500 mb-4">
                            <svg className="h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                          <div className="mb-4">
                            <p className="text-sm font-medium text-green-800 mb-1">
                              ✓ Resume uploaded successfully!
                            </p>
                            <p className="text-sm text-gray-700 mb-2">
                              {field.value?.[0]?.name || 'File uploaded'}
                            </p>
                            <p className="text-xs text-gray-500">
                              {currentFileSize || field.value?.[0]?.size 
                                ? `${((currentFileSize || field.value?.[0]?.size || 0) / 1024 / 1024).toFixed(2)} MB`
                                : 'File size unavailable'
                              }
                            </p>
                          </div>
                                                    <div className="flex justify-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                try {
                                  // Clear CV state completely
                                  clearCVState();
                                  
                                  // Also clear the form field explicitly
                                  field.onChange(undefined);
                                  
                                  // Clear CV data from database by making an API call
                                  const response = await fetch('/api/provider/expert-vetting/clear-cv', {
                                    method: 'POST',
                                    headers: {
                                      'Content-Type': 'application/json',
                                    },
                                  });
                                  
                                  if (response.ok) {
                                    toast.success("Resume removed successfully");
                                  } else {
                                    console.error('Failed to clear CV from database');
                                    toast.error("Failed to remove resume from database");
                                  }
                                } catch (error) {
                                  console.error('Error removing CV:', error);
                                  toast.error("Error removing resume");
                                }
                              }}
                              className="text-sm"
                            >
                              Remove File
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                // Preserve checkbox values before clearing CV
                                const currentNdaAccepted = form.getValues("ndaAccepted");
                                const currentInfoAccuracyAccepted = form.getValues("infoAccuracyAccepted");
                                
                                // Clear current file and CV state first
                                clearCVState();
                                field.onChange(undefined);
                                
                                // Reset the file input and trigger click
                                const fileInput = document.getElementById('resume-upload') as HTMLInputElement;
                                if (fileInput) {
                                  fileInput.value = '';
                                  // Use setTimeout to ensure the input is properly reset before clicking
                                  setTimeout(() => {
                                    fileInput.click();
                                  }, 100);
                                }
                                
                                // Restore checkbox values after clearing CV
                                setTimeout(() => {
                                  if (currentNdaAccepted !== undefined) {
                                    form.setValue("ndaAccepted", currentNdaAccepted);
                                  }
                                  if (currentInfoAccuracyAccepted !== undefined) {
                                    form.setValue("infoAccuracyAccepted", currentInfoAccuracyAccepted);
                                  }
                                }, 200);
                              }}
                              className="text-sm"
                            >
                              Change File
                            </Button>
                          </div>
                        </div>
                      ) : (currentCVState === 'existing' || (form.getValues("cvFileName") && !field.value?.[0])) ? (
                        // CV data exists from database
                        <div className="text-center relative">
                          <div className="mx-auto h-12 w-12 text-blue-500 mb-4">
                            <svg className="h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                          <div className="mb-4">
                            <p className="text-sm font-medium text-blue-800 mb-1">
                              ✓ Resume already uploaded!
                            </p>
                            <p className="text-sm text-gray-700 mb-2">
                              {form.getValues("cvFileName")}
                            </p>
                            <p className="text-xs text-gray-500">
                              Resume data loaded from your previous session
                            </p>
                          </div>
                          <div className="flex justify-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                try {
                                  // Clear CV state completely
                                  clearCVState();
                                  
                                  // Also clear the form field explicitly
                                  field.onChange(undefined);
                                  
                                  // Clear CV data from database by making an API call
                                  const response = await fetch('/api/provider/expert-vetting/clear-cv', {
                                    method: 'POST',
                                    headers: {
                                      'Content-Type': 'application/json',
                                    },
                                  });
                                  
                                  if (response.ok) {
                                    toast.success("Resume removed successfully");
                                  } else {
                                    console.error('Failed to clear CV from database');
                                    toast.error("Failed to remove resume from database");
                                  }
                                } catch (error) {
                                  console.error('Error removing CV:', error);
                                  toast.error("Error removing resume");
                                }
                              }}
                              className="text-sm"
                            >
                              Remove Resume
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                // Clear existing CV data first
                                clearCVState();
                                field.onChange(undefined);
                                
                                // Reset and click the file input
                                const fileInput = document.getElementById('resume-upload') as HTMLInputElement;
                                if (fileInput) {
                                  fileInput.value = '';
                                  // Use setTimeout to ensure the input is properly reset before clicking
                                  setTimeout(() => {
                                    fileInput.click();
                                  }, 100);
                                }
                              }}
                              className="text-sm"
                            >
                              Upload New Resume
                            </Button>
                          </div>
                        </div>
                      ) : (
                        // No file state
                        <div className="text-center relative">
                          <div className="mx-auto h-12 w-12 text-gray-400 mb-4">
                            {isDragOver ? (
                              <svg className="h-12 w-12 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                              </svg>
                            ) : (
                              <svg className="h-12 w-12" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                                <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 mb-2">
                            {isDragOver ? (
                              "Drop your resume here"
                            ) : (
                              <>
                                Drag and drop your resume here, or{" "}
                                <label htmlFor="resume-upload" className="text-blue-600 cursor-pointer hover:text-blue-700">
                                  browse files
                                </label>
                              </>
                            )}
                          </p>
                          <div 
                            className="absolute inset-0 cursor-pointer"
                            onClick={() => {
                              const fileInput = document.getElementById('resume-upload') as HTMLInputElement;
                              if (fileInput) fileInput.click();
                            }}
                          />
                          <p className="text-xs text-gray-500">
                            PDF, DOC, or DOCX (max 5 MB)
                          </p>
                          <input
                            type="file"
                            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                            key={`resume-upload-${fileInputKey}`}
                            onChange={(e) => {
                              const files = e.target.files;
                              if (files && files.length > 0) {
                                const file = files[0];
                                
                                // Mobile-compatible file validation
                                const allowedExtensions = ['.pdf', '.doc', '.docx'];
                                const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
                                
                                // Primary validation: file extension (works on all devices including mobile)
                                if (!allowedExtensions.includes(fileExtension)) {
                                  toast.error("Please upload a PDF, DOC, or DOCX file.");
                                  e.target.value = '';
                                  return;
                                }
                                
                                // Secondary validation: MIME type (fallback for desktop browsers)
                                const allowedTypes = [
                                  'application/pdf',
                                  'application/msword',
                                  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                                ];
                                
                                // Only check MIME type if it's provided and not empty (mobile browsers often have empty MIME types)
                                if (file.type && file.type !== '' && !allowedTypes.includes(file.type)) {
                                  console.warn(`MIME type validation failed for file: ${file.name}, type: ${file.type}, but extension is valid`);
                                  // Don't fail here since extension validation passed - this is just a warning
                                }
                                
                                // Check file size (5MB limit)
                                if (file.size > 5 * 1024 * 1024) {
                                  toast.error('File size must be less than 5MB');
                                  e.target.value = '';
                                  return;
                                }
                                
                                // Preserve checkbox values before clearing CV state
                                const currentNdaAccepted = form.getValues("ndaAccepted");
                                const currentInfoAccuracyAccepted = form.getValues("infoAccuracyAccepted");
                                
                                // Clear CV state without affecting checkboxes
                                setCVFile(null);
                                form.setValue("cvUrl", "");
                                form.setValue("cvContent", "");
                                form.setValue("cvFileName", "");
                                form.setValue("cvFileSize", 0);
                                form.setValue("resumeUpload", undefined);
                                setCurrentFileSize(null);
                                
                                // Update the form field
                                field.onChange(files);
                                
                                // Store CV file in Zustand store (but not in localStorage)
                                setCVFile(file);
                                
                                // Update CV state to uploaded (green)
                                setCurrentCVState('uploaded');
                                setCurrentFileSize(file.size);
                                
                                // Restore checkbox values
                                if (currentNdaAccepted !== undefined) {
                                  form.setValue("ndaAccepted", currentNdaAccepted);
                                }
                                if (currentInfoAccuracyAccepted !== undefined) {
                                  form.setValue("infoAccuracyAccepted", currentInfoAccuracyAccepted);
                                }
                                
                                console.log('File uploaded:', file.name, 'Size:', file.size, 'Type:', file.type);
                                toast.success(`Resume uploaded: ${file.name}`);
                                
                                // Auto-save CV to database immediately to ensure data persistence
                                // Save immediately without setTimeout
                                const saveCVToDatabase = async () => {
                                  try {
                                    const autoSaveFormData = new FormData();
                                    autoSaveFormData.append("resume", file);
                                    
                                    // Add all required form fields for page3
                                    const currentFormData = form.getValues();
                                    autoSaveFormData.append("generalAvailability", currentFormData.generalAvailability || "");
                                    autoSaveFormData.append("timeCommitment", currentFormData.timeCommitment || "");
                                    autoSaveFormData.append("engagementType", currentFormData.engagementType || "");
                                    autoSaveFormData.append("rateRange", JSON.stringify(currentFormData.rateRange || { min: 0, max: 500, currency: "USD" }));
                                    autoSaveFormData.append("travelWillingness", currentFormData.travelWillingness || "remote-only");
                                    autoSaveFormData.append("mobileNumber", currentFormData.mobileNumber || "");
                                    autoSaveFormData.append("socials", JSON.stringify(currentFormData.socials || []));
                                    autoSaveFormData.append("ndaAccepted", (currentFormData.ndaAccepted || false).toString());
                                    autoSaveFormData.append("infoAccuracyAccepted", (currentFormData.infoAccuracyAccepted || false).toString());
                                    
                                    console.log('Auto-saving CV to database with complete form data...');
                                    const response = await fetch('/api/provider/expert-vetting/page3', {
                                      method: 'POST',
                                      body: autoSaveFormData,
                                    });
                                    
                                    if (response.ok) {
                                      console.log('CV auto-saved to database successfully');
                                      toast.success('CV saved to database', { duration: 2000 });
                                      // Keep the state as 'uploaded' to show green
                                    } else {
                                      console.error('Failed to auto-save CV to database');
                                      toast.error('CV auto-save failed - please save your form manually');
                                    }
                                  } catch (error) {
                                    console.error('Error auto-saving CV:', error);
                                    toast.error('CV auto-save failed - please save your form manually');
                                  }
                                };
                                
                                // Execute immediately
                                saveCVToDatabase();
                                                             } else {
                                 // Clear form state when no file is selected
                                 clearCVState();
                               }
                            }}
                            className="hidden"
                            id="resume-upload"
                          />
                        </div>
                      )}
                      </div>
                    </ErrorTooltip>
                  </FormControl>
                </FormItem>
              )}
            />

            {/* NDA and Terms Acceptance */}
            <FormField
              control={form.control}
              name="ndaAccepted"
              render={({ field, fieldState }) => (
                <FormItem className="field-container">
                  <FormLabel className="text-xl font-semibold">NDA and Terms Acceptance *</FormLabel>
                  <FormDescription className="mb-4">
                    Accept the terms and conditions
                  </FormDescription>
                  <FormControl>
                    <ErrorTooltip 
                      error={fieldState.error?.message} 
                      fieldName="ndaAccepted"
                      showErrorSummary={showErrorSummary}
                      currentStep={currentStep}
                    >
                      <div className="flex items-start space-x-3" data-field="ndaAccepted">
                        <Checkbox
                          id="ndaAccepted"
                          checked={field.value === true}
                          onCheckedChange={(checked: boolean | "indeterminate") => {
                             console.log('NDA checkbox changed:', checked, 'Type:', typeof checked);
                             const newValue = checked === true;
                             console.log('Setting NDA value to:', newValue);
                             field.onChange(newValue);
                          }}
                          className="mt-0.5"
                        />
                        <div className="text-sm text-gray-700">
                          I agree to the platform's{" "}
                          <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-blue-600 cursor-pointer hover:underline">Terms of Service</a>{" "}
                          and{" "}
                          <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-blue-600 cursor-pointer hover:underline">Privacy Policy</a>
                          , and understand that client information shared during engagements is confidential.
                        </div>
                      </div>
                    </ErrorTooltip>
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Information Accuracy Acceptance */}
            <FormField
              control={form.control}
              name="infoAccuracyAccepted"
              render={({ field, fieldState }) => (
                <FormItem className="field-container">
                  <FormLabel className="text-xl font-semibold">Information Accuracy *</FormLabel>
                  <FormDescription className="mb-4">
                    Confirm the accuracy of your information
                  </FormDescription>
                  <FormControl>
                    <ErrorTooltip 
                      error={fieldState.error?.message} 
                      fieldName="infoAccuracyAccepted"
                      showErrorSummary={showErrorSummary}
                      currentStep={currentStep}
                    >
                      <div className="flex items-start space-x-3" data-field="infoAccuracyAccepted">
                        <Checkbox
                          id="infoAccuracyAccepted"
                          checked={field.value === true}
                          onCheckedChange={(checked: boolean | "indeterminate") => {
                             console.log('Info Accuracy checkbox changed:', checked, 'Type:', typeof checked);
                             const newValue = checked === true;
                             console.log('Setting Info Accuracy value to:', newValue);
                             field.onChange(newValue);
                          }}
                          className="mt-0.5"
                        />
                        <div className="text-sm text-gray-700">
                          I confirm that all information provided in this application is accurate to the best of my knowledge and belief. I understand that providing false or misleading information may result in the termination of my account.
                        </div>
                      </div>
                    </ErrorTooltip>
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
        );

      // Career journey step removed - form is now 3 steps
      default:
        return null;
    }
  }
}