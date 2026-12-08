"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { z as zod } from "zod";
import { Plus, Trash2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { getCountriesList, getStatesList, getCitiesList } from '@/lib/location-data';

const expertiseOptions = [
  { value: "Technology", label: "Technology" },
  { value: "Strategy", label: "Strategy" },
  { value: "Financial", label: "Financial" },
  { value: "Marketing", label: "Marketing" },
  { value: "Data and Analytics", label: "Data and Analytics" },
];

// Define subdomains for each main domain
const subdomainOptions: Record<string, { value: string; label: string }[]> = {
  Technology: [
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
  Strategy: [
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
  Financial: [
    { value: "Fundraising Strategy ( Pitch deck, Term Sheet Review )", label: "Fundraising Strategy ( Pitch deck, Term Sheet Review )" },
    { value: "Valuation & Financial Modeling", label: "Valuation & Financial Modeling" },
    { value: "Due Diligence ( for investment or Acquisition)", label: "Due Diligence ( for investment or Acquisition)" },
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
  Marketing: [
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
  "Data and Analytics": [
    { value: "Data Engineering [ETL, pipelines, warehouse]", label: "Data Engineering [ETL, pipelines, warehouse]" },
    { value: "Business Intelligence [Dashboard & KPIs]", label: "Business Intelligence [Dashboard & KPIs]" },
    { value: "Advanced Analytics [Forecasting, Optimization]", label: "Advanced Analytics [Forecasting, Optimization]" },
    { value: "Machine Learning [Model Learning]", label: "Machine Learning [Model Learning]" },
    { value: "Customer Insight & Segmentation", label: "Customer Insight & Segmentation" },
    { value: "Data Governance & Quality Audits", label: "Data Governance & Quality Audits" },
    { value: "AWS Consulting", label: "AWS Consulting" },
    { value: "Cybersecurity Consulting Services", label: "Cybersecurity Consulting Services" },
  ],
};

const industryOptions = [
  "AI & Machine Learning",
  "Fintech",
  "HealthTech & Pharma",
  "E-Commerce & D2C",
  "Manufacturing & MSME Automation",
  "Logistics & Supply Chain",
  "Green Energy / EV / Solar",
  "Cybersecurity & Infra Risk",
  "EdTech & Skilling",
  "Gaming / Web3 / AR-VR",
  "AgriTech",
  "Real Estate & ConstructionTech",
  "Enterprise SaaS",
  "Insurance Tech",
  "B2B Marketplaces",
  "Content & Creator Economy",
  "Fashion & Beauty D2C",
  "Hospitality & Luxury",
  "LegalTech & Compliance",
  "Sustainability & ESG",
  // Legacy industries for backward compatibility
  "Agriculture",
  "Automotive & Transportation",
  "Banking & Financial Services",
  "Energy",
  "Government & Defence",
  "Healthcare & Pharmaceuticals",
  "Insurance",
  "Logistics",
  "Manufacturing & Industrial",
  "Media & Entertainment",
  "Mining & Natural Resources",
  "Non-Profit & Community Services",
  "Real Estate & Construction",
  "Retail",
  "Social and Public Sector",
  "Technology",
  "Telecommunications",
  "Tourism & Hospitality",
];

// Add at the top, after industryOptions
const socialPlatforms = [
  { value: "LinkedIn", label: "LinkedIn" },
  { value: "Twitter", label: "Twitter" },
  { value: "GitHub", label: "GitHub" },
  { value: "Portfolio", label: "Portfolio/Website" },
  { value: "Facebook", label: "Facebook" },
  { value: "Instagram", label: "Instagram" },
  { value: "YouTube", label: "YouTube" },
  { value: "Medium", label: "Medium" },
  { value: "Other", label: "Other" },
];

// Helper: get platform label (handles custom for 'Other')
function getPlatformLabel(platform: string, custom?: string) {
  return platform === 'Other' ? (custom || 'Other') : platform;
}

// Update the socials zod validation to check URL patterns for all major platforms
const platformUrlPatterns: Record<string, RegExp> = {
  LinkedIn: /^https?:\/\/(www\.)?linkedin\.com\/in\//,
  Twitter: /^https?:\/\/(www\.)?twitter\.com\//,
  GitHub: /^https?:\/\/(www\.)?github\.com\//,
  Facebook: /^https?:\/\/(www\.)?facebook\.com\//,
  Instagram: /^https?:\/\/(www\.)?instagram\.com\//,
};

const profileFormSchema = z.object({
  bio: z.string().min(100, "Please write at least 100 characters about yourself in your professional bio."),
  experience: z.array(z.object({
    company: z.string().min(1, "Please enter the company name for your experience."),
    years: z.string().min(1, "Please enter how many years you worked at this company."),
    description: z.string().min(1, "Please describe your role and work at this company."),
  })).min(1, "Add at least one professional experience. If you have no experience, add a short internship or project."),
  industry: z.array(z.string()).min(1, "Please select at least one industry you have worked in.").max(4, "You can select up to 4 industries."),
  yearsOfExperience: z.coerce.number({
    invalid_type_error: "Please enter your total years of experience (e.g., 5)",
    required_error: "Please enter your total years of experience (e.g., 5)",
  }).min(0, "Total years of experience must be 0 or more.").max(50, "Total years of experience must be 50 or less.")
    .refine(val => !isNaN(val), { message: "Please enter your total years of experience (e.g., 5)" }),
  expertise: z.array(z.string()).min(1, "Please select at least one area of expertise.").max(2, "You can select up to 2 areas of expertise."),
  subdomains: z.record(z.string(), z.array(z.string())),
  subdomainLevels: z.record(z.string(), z.record(z.string(), z.enum(["beginner", "intermediate", "advanced", ""]))),
  location: z.string().min(1, "Please select your country and state/province."),
  socials: z.array(z.object({
    platform: z.string().min(1, "Please select a social media platform."),
    url: z.string().url("Please enter a valid link (starting with https://)").or(z.literal("")),
    custom: z.string().optional(),
  })).min(1, "Add at least one social media link (LinkedIn preferred).")
    .superRefine((socials, ctx) => {
      socials.forEach((social, idx) => {
        const pattern = platformUrlPatterns[social.platform];
        if (pattern && social.url && social.url !== "") {
          if (!pattern.test(social.url)) {
            const specificMessage = social.platform === "LinkedIn" 
              ? "Please enter a valid LinkedIn profile URL (must include /in/your-profile)"
              : `Please enter a valid ${social.platform} URL (must start with https://www.${social.platform.toLowerCase()}.com/)`;
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: specificMessage,
              path: [idx, 'url'],
            });
          }
        }
      });
    }),
  videoUrl: z.string().url("Please enter a valid video link (starting with https://)").optional().or(z.literal("")),
  resume: z
    .any()
    .refine((file) => file && file.length > 0, {
      message: "Please upload your CV as a PDF file.",
    }),
  ndaAccepted: z.boolean().refine((val) => val === true, {
    message: "You must accept the NDA and Terms of Service.",
  }),
  infoAccuracyAccepted: z.boolean().refine((val) => val === true, {
    message: "You must confirm that all information provided is accurate.",
  }),
}).superRefine((data, ctx) => {
  // Layman validation: experience years cannot exceed total yearsOfExperience
  if (data.yearsOfExperience !== undefined && Array.isArray(data.experience)) {
    const totalExpYears = data.experience.reduce((sum, exp) => {
      const years = parseFloat(exp.years);
      return sum + (isNaN(years) ? 0 : years);
    }, 0);
    if (data.yearsOfExperience < totalExpYears) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Total years of experience cannot be less than the sum of your professional experience (${totalExpYears}).`,
        path: ['yearsOfExperience'],
      });
    }
  }
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

const LOCAL_STORAGE_KEY_BASE = "providerVettingDraft";

export default function CompleteProfilePage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showErrorSummary, setShowErrorSummary] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'processing' | 'complete' | 'error'>('idle');
  const errorSummaryRef = useRef<HTMLDivElement>(null);

  // Add state for country/city
  const [selectedCountry, setSelectedCountry] = useState<string>("");
  const [selectedState, setSelectedState] = useState<string>("");
  const [stateOptions, setStateOptions] = useState<string[]>([]);

  // Initialize form hook at the top, before any conditional returns
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      bio: "",
      experience: [{ company: "", years: "", description: "" }],
      industry: [],
      yearsOfExperience: undefined,
      expertise: [],
      subdomains: {},
      subdomainLevels: {},
      location: "",
      socials: [{ platform: "LinkedIn", url: "", custom: "" }],
      videoUrl: "",
      resume: undefined,
      ndaAccepted: false, // Not pre-selected
      infoAccuracyAccepted: false, // Not pre-selected
    },
    mode: "onChange",
  });

  // Helper: get all countries
  const countryOptions = getCountriesList().map((c: { code: string; name: string }) => ({ code: c.code, name: c.name }));

  // All useEffect hooks should be at the top level
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login/provider");
    } else if (status === "authenticated" && (session?.user as any)?.role !== "PROVIDER") {
      router.push("/select-role");
    }
  }, [status, session, router]);

  // When country changes, update state options
  useEffect(() => {
    if (selectedCountry) {
      const stateObjs = getStatesList(selectedCountry);
      setStateOptions(stateObjs.map((s: { code: string; name: string }) => s.name));
      setSelectedState("");
    }
  }, [selectedCountry]);

  // When state changes, update form value
  useEffect(() => {
    if (selectedCountry && selectedState) {
      const countryName = countryOptions.find((c: { code: string; name: string }) => c.code === selectedCountry)?.name || selectedCountry;
      form.setValue('location', `${selectedState}, ${countryName}`);
    }
  }, [selectedCountry, selectedState, form, countryOptions]);

  // Compute user-scoped key
  const userEmail = (session?.user?.email || "").toLowerCase();
  const LOCAL_STORAGE_KEY = userEmail ? `${LOCAL_STORAGE_KEY_BASE}:${userEmail}` : `${LOCAL_STORAGE_KEY_BASE}:guest`;

  // On mount, check for saved draft and prefill form
  useEffect(() => {
    if (typeof window !== "undefined") {
      const draft = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (draft) {
        try {
          const parsed = JSON.parse(draft);
          // Only prefill if not already filled (avoid overwriting after submit)
          Object.entries(parsed).forEach(([key, value]) => {
            if (key === "resume") return; // Don't prefill file input
            form.setValue(key as any, value);
          });
          setHasDraft(true);
        } catch {}
      }
    }
  }, [form, LOCAL_STORAGE_KEY]);

  // On every form change, save to localStorage
  useEffect(() => {
    const subscription = form.watch((values) => {
      // Don't save file input (resume)
      const { resume, ...rest } = values;
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(rest));
        setHasDraft(true);
      } catch {}
    });
    return () => subscription.unsubscribe();
  }, [form, LOCAL_STORAGE_KEY]);

  // Early return for loading state - moved after all hooks
  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  async function onSubmit(data: ProfileFormValues) {
    setShowErrorSummary(false);
    setIsSubmitting(true);
    setUploadStatus('uploading');
    setUploadProgress(0);
    
    try {
      const formData = new FormData();
      
      // Add all text fields
      formData.append("bio", data.bio);
      formData.append("experience", JSON.stringify(data.experience));
      formData.append("industry", JSON.stringify(data.industry));
      if (data.yearsOfExperience) {
        formData.append("yearsOfExperience", data.yearsOfExperience.toString());
      }
      formData.append("expertise", data.expertise.join(", "));
      formData.append("location", data.location.trim());
      formData.append("socials", JSON.stringify(data.socials));
      if (data.videoUrl) {
        formData.append("videoUrl", data.videoUrl.trim());
      }
      
      // Add subdomains and levels if they exist
      if (data.subdomains) {
        formData.append("subdomains", JSON.stringify(data.subdomains));
      }
      if (data.subdomainLevels) {
        formData.append("subdomainLevels", JSON.stringify(data.subdomainLevels));
      }
      
      // Add CV file if it exists (using the correct field name)
      if (data.resume?.[0]) {
        formData.append("resume", data.resume[0]);
        const fileSize = data.resume[0].size / 1024 / 1024; // MB
        if (fileSize > 5) {
          toast.info("Uploading large file, please wait...");
        }
      }

      // Add required acceptance fields
      formData.append("ndaAccepted", data.ndaAccepted.toString());
      formData.append("infoAccuracyAccepted", data.infoAccuracyAccepted.toString());

      setUploadProgress(30);
      setUploadStatus('processing');

      const response = await fetch("/api/provider/profile", {
        method: "POST",
        body: formData,
      });

      setUploadProgress(80);

      if (!response.ok) {
        setUploadStatus('error');
        const responseData = await response.json();
        
        // Enhanced error handling for mobile users
        let errorMessage = "Failed to update profile. Please try again.";
        
        if (responseData.errors) {
          errorMessage = responseData.errors
            .map((err: any) => {
              // More user-friendly error messages
              if (err.path === 'resume' || err.message.includes('CV') || err.message.includes('resume')) {
                return "Please check your CV/Resume file and try again.";
              }
              if (err.path === 'ndaAccepted') {
                return "Please accept the NDA and Terms of Service.";
              }
              if (err.path === 'infoAccuracyAccepted') {
                return "Please confirm the accuracy of your information.";
              }
              return err.message || "Please check your form and try again.";
            })
            .join(" ");
        } else if (responseData.error) {
          errorMessage = responseData.error;
        }
        
        throw new Error(errorMessage);
      }

      setUploadProgress(100);
      setUploadStatus('complete');

      // If we get here, the submission was successful
      toast.success("Profile submitted successfully! Your profile is now under review.", {
        duration: 5000,
      });
      
      // Clear draft
      if (typeof window !== "undefined") {
        localStorage.removeItem(LOCAL_STORAGE_KEY);
        setHasDraft(false);
      }
      
      // Redirect to the dashboard after a short delay
      setTimeout(() => {
        window.location.href = "/provider-dashboard";
      }, 2000);
      
    } catch (error) {
      setUploadStatus('error');
      setUploadProgress(0);
      setShowErrorSummary(true);
      console.error("Error updating profile:", error);
      
      // Enhanced error messaging for mobile users
      const errorMessage = error instanceof Error ? error.message : "Failed to update profile. Please check your internet connection and try again.";
      toast.error(errorMessage, {
        duration: 8000, // Longer duration for mobile users to read
      });
      
      // Haptic feedback for mobile users (if supported)
      if ('vibrate' in navigator) {
        navigator.vibrate(200);
      }
      
    } finally {
      setIsSubmitting(false);
      
      if (Object.keys(form.formState.errors).length > 0) {
        setShowErrorSummary(true);
        // Always scroll error summary into view with smooth animation
        setTimeout(() => {
          if (errorSummaryRef.current) {
            errorSummaryRef.current.scrollIntoView({ 
              behavior: 'smooth', 
              block: 'center' 
            });
            errorSummaryRef.current.focus?.();
          }
        }, 100);
        
        // Scroll to first error field for mobile users
        const firstErrorField = Object.keys(form.formState.errors)[0];
        const el = document.querySelector(`[name="${firstErrorField}"]`) as HTMLElement;
        if (el) {
          setTimeout(() => {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            // Focus with delay for mobile keyboard
            setTimeout(() => {
              if (typeof el.focus === 'function') {
                el.focus();
              }
            }, 300);
          }, 200);
        }
      }
    }
  }

  // Add this onError handler
  function handleFormError() {
    setShowErrorSummary(true);
    setTimeout(() => {
      if (errorSummaryRef.current) {
        errorSummaryRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        errorSummaryRef.current.focus?.();
      }
    }, 0);
  }

  // Add a clear draft button
  function handleClearDraft() {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    setHasDraft(false);
    form.reset();
  }

  return (
    <div className="w-full">
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Complete Your Profile</CardTitle>
          <CardDescription>
            Please provide the following information to complete your provider profile.
            Your profile will be reviewed by our admin team before approval.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Show clear draft button if draft exists */}
          {hasDraft && (
            <Button variant="outline" size="sm" className="mb-4" onClick={handleClearDraft}>
              Clear saved progress
            </Button>
          )}
          {/* Error summary at the top */}
          {showErrorSummary && Object.keys(form.formState.errors).length > 0 && (
            <div ref={errorSummaryRef} tabIndex={-1}>
              <Alert className="mb-6 border-red-500 bg-red-50">
                <AlertDescription className="text-red-700">
                  <div className="font-semibold mb-2">Please fix the following errors:</div>
                  <ul className="list-disc list-inside text-sm">
                    {Object.entries(form.formState.errors).map(([field, err]: any) => (
                      <li key={field}>{err.message || (err[0]?.message ?? field + ' is invalid')}</li>
                    ))}
                  </ul>
                  <Button variant="ghost" size="sm" className="mt-2" onClick={() => setShowErrorSummary(false)}>
                    Dismiss
                  </Button>
                </AlertDescription>
              </Alert>
            </div>
          )}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit, handleFormError)} className="space-y-6">
              <FormField
                control={form.control}
                name="bio"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Professional Bio</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Tell us about yourself, your expertise, and what makes you unique..."
                        className="min-h-[100px]"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Write a compelling bio that highlights your expertise and experience. Minimum 100 characters.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="yearsOfExperience"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Years of Experience</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        max={50}
                        step={1}
                        placeholder="Enter your total years of professional experience"
                        value={field.value ?? ""}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormDescription>
                      Please enter your total years of professional experience (0-50).
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="experience"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Professional Experience</FormLabel>
                    <FormDescription>
                      Add your professional experience. You can add multiple companies/roles.
                    </FormDescription>
                    <div className="space-y-2">
                      {field.value.map((exp, idx) => (
                        <div key={idx} className="flex flex-col sm:flex-row gap-4 w-full">
                          <div className="flex-1">
                            <FormLabel className="sr-only">Company</FormLabel>
                            <Input
                              type="text"
                              placeholder="Company"
                              value={exp.company}
                              onChange={e => {
                                const updated = [...field.value];
                                updated[idx].company = e.target.value;
                                field.onChange(updated);
                              }}
                            />
                          </div>
                          <div className="flex-1">
                            <FormLabel className="sr-only">Years</FormLabel>
                            <Input
                              type="number"
                              min={0}
                              max={50}
                              placeholder="Years"
                              value={exp.years}
                              onChange={e => {
                                const updated = [...field.value];
                                updated[idx].years = e.target.value;
                                field.onChange(updated);
                              }}
                            />
                          </div>
                          <div className="flex-1">
                            <FormLabel className="sr-only">Description</FormLabel>
                            <Input
                              type="text"
                              placeholder="Describe your experience"
                              value={exp.description}
                              onChange={e => {
                                const updated = [...field.value];
                                updated[idx].description = e.target.value;
                                field.onChange(updated);
                              }}
                            />
                          </div>
                          <Button type="button" variant="ghost" size="icon" onClick={() => {
                            const updated = field.value.filter((_, i) => i !== idx);
                            field.onChange(updated);
                          }}>
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-2"
                        onClick={() => {
                          field.onChange([
                            ...field.value,
                            { company: "", years: "", description: "" },
                          ]);
                        }}
                      >
                        <Plus className="w-4 h-4 mr-1" /> Add Experience
                      </Button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="expertise"
                render={() => (
                  <FormItem>
                    <div className="mb-4">
                      <FormLabel>Areas of Expertise</FormLabel>
                      <FormDescription>
                        Select up to 2 areas of expertise that best describe your skills.
                      </FormDescription>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      {expertiseOptions.map((option) => (
                        <FormField
                          key={option.value}
                          control={form.control}
                          name="expertise"
                          render={({ field }) => {
                            return (
                              <FormItem
                                key={option.value}
                                className="flex flex-row items-start space-x-3 space-y-0"
                              >
                                <FormControl>
                                  <Checkbox
                                    checked={Array.isArray(field.value) && field.value.includes(option.value)}
                                    onCheckedChange={(checked) => {
                                      const currentValue = Array.isArray(field.value) ? field.value : [];
                                      if (checked) {
                                        if (currentValue.length < 2) {
                                          field.onChange([...currentValue, option.value]);
                                        }
                                      } else {
                                        field.onChange(currentValue.filter((value) => value !== option.value));
                                        // Also clear subdomains for this main domain
                                        form.setValue(`subdomains.${option.value}`, []);
                                      }
                                    }}
                                  />
                                </FormControl>
                                <FormLabel className="font-normal">
                                  {option.label}
                                </FormLabel>
                              </FormItem>
                            );
                          }}
                        />
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* After Area of Expertise field, render subdomain checkboxes for each selected main domain */}
              {form.watch("expertise").map((mainDomain) => (
                <div key={mainDomain} className="mt-6">
                  <div className="font-semibold mb-2 text-lg">{mainDomain}</div>
                  <div className="flex flex-col gap-2">
                    {subdomainOptions[mainDomain]?.map((sub) => (
                      <FormField
                        key={sub.value}
                        control={form.control}
                        name={`subdomains.${mainDomain}`}
                        render={({ field }) => {
                          const checked = Array.isArray(field.value) && field.value.includes(sub.value);
                          const level = form.watch(`subdomainLevels.${mainDomain}.${sub.value}`) || "";
                          return (
                            <FormItem className="flex flex-col items-start w-full">
                              <div className="flex flex-row items-center gap-2 min-w-[220px]">
                                <FormControl>
                                  <Checkbox
                                    checked={checked}
                                    onCheckedChange={(checkedBox) => {
                                      const currentValue = Array.isArray(field.value) ? field.value : [];
                                      if (checkedBox) {
                                        field.onChange([...currentValue, sub.value]);
                                      } else {
                                        field.onChange(currentValue.filter((v) => v !== sub.value));
                                        form.setValue(`subdomainLevels.${mainDomain}.${sub.value}`, "");
                                      }
                                    }}
                                  />
                                </FormControl>
                                <FormLabel className="font-normal mb-0 whitespace-nowrap">{sub.label}</FormLabel>
                              </div>
                              {checked && (
                                <>
                                  <RadioGroup
                                    className="flex flex-row gap-4 flex-wrap ml-8 mt-2 mb-4"
                                    value={level}
                                    onValueChange={(val) => form.setValue(`subdomainLevels.${mainDomain}.${sub.value}`, val as "beginner" | "intermediate" | "advanced" | "")}
                                  >
                                    <FormItem className="flex flex-row items-center space-x-1">
                                      <FormControl>
                                        <RadioGroupItem value="beginner" />
                                      </FormControl>
                                      <FormLabel className="font-normal mb-0">Beginner</FormLabel>
                                    </FormItem>
                                    <FormItem className="flex flex-row items-center space-x-1">
                                      <FormControl>
                                        <RadioGroupItem value="intermediate" />
                                      </FormControl>
                                      <FormLabel className="font-normal mb-0">Intermediate</FormLabel>
                                    </FormItem>
                                    <FormItem className="flex flex-row items-center space-x-1">
                                      <FormControl>
                                        <RadioGroupItem value="advanced" />
                                      </FormControl>
                                      <FormLabel className="font-normal mb-0">Advanced</FormLabel>
                                    </FormItem>
                                  </RadioGroup>
                                </>
                              )}
                            </FormItem>
                          );
                        }}
                      />
                    ))}
                  </div>
                </div>
              ))}

              <FormField
                control={form.control}
                name="industry"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-semibold mb-1">Pick Your Industries</FormLabel>
                    <FormDescription>
                      You can select up to 4 of the most relevant industries you have worked with.
                    </FormDescription>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {industryOptions.map((option) => {
                        const selected = Array.isArray(field.value) && field.value.includes(option);
                        return (
                          <button
                            type="button"
                            key={option}
                            className={`px-3 py-1 rounded-full border text-xs font-medium transition-colors
                              ${selected
                                ? 'bg-gray-100 border-gray-400 text-gray-600'
                                : 'bg-gray-50 border-gray-200 text-gray-400 hover:bg-gray-100'}
                            `}
                            onClick={() => {
                              let newValue = Array.isArray(field.value) ? [...field.value] : [];
                              if (selected) {
                                newValue = newValue.filter((v) => v !== option);
                              } else if (newValue.length < 4) {
                                newValue.push(option);
                              }
                              field.onChange(newValue);
                            }}
                            disabled={!selected && Array.isArray(field.value) && field.value.length >= 4}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="location"
                render={() => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <div className="flex flex-col sm:flex-row gap-2 w-full">
                      <Select
                        value={selectedCountry}
                        onValueChange={(val) => setSelectedCountry(val)}
                      >
                        <SelectTrigger className="w-full sm:w-1/2 bg-white !bg-white">
                          <SelectValue placeholder="Select Country" />
                        </SelectTrigger>
                        <SelectContent className="max-h-64 overflow-auto bg-white !bg-white">
                          {countryOptions.map((country: { code: string; name: string }) => (
                            <SelectItem key={country.code} value={country.code}>
                              {country.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select
                        value={selectedState}
                        onValueChange={(val) => setSelectedState(val)}
                        disabled={!selectedCountry}
                      >
                        <SelectTrigger className="w-full sm:w-1/2 bg-white !bg-white">
                          <SelectValue placeholder="Select State/Province" />
                        </SelectTrigger>
                        <SelectContent className="max-h-64 overflow-auto bg-white !bg-white">
                          {stateOptions.map((state) => (
                            <SelectItem key={state} value={state}>
                              {state}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <FormDescription>
                      Please select your country and city. This helps clients find you more easily.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="socials"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Social Media Links</FormLabel>
                    <FormDescription>
                      Add links to your professional social media profiles. Select a platform and enter the URL. You can add multiple platforms.
                    </FormDescription>
                    <div className="space-y-2">
                      {field.value.map((social, idx) => (
                        <div key={idx} className="flex flex-col sm:flex-row gap-4 w-full items-stretch">
                          <div className="flex-1">
                            <select
                              className="w-full border rounded px-2 py-1"
                              value={social.platform}
                              onChange={e => {
                                const updated = [...field.value];
                                updated[idx].platform = e.target.value;
                                // Reset custom if not 'Other'
                                if (e.target.value !== 'Other') updated[idx].custom = '';
                                field.onChange(updated);
                              }}
                            >
                              {socialPlatforms.map(opt => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                              ))}
                            </select>
                          </div>
                          {social.platform === 'Other' && (
                            <div className="flex-1">
                              <Input
                                type="text"
                                placeholder="Platform name"
                                value={social.custom || ''}
                                onChange={e => {
                                  const updated = [...field.value];
                                  updated[idx].custom = e.target.value;
                                  field.onChange(updated);
                                }}
                              />
                            </div>
                          )}
                          <div className="flex-1">
                            <Input
                              type="url"
                              placeholder={social.platform === "LinkedIn" ? "https://www.linkedin.com/in/your-profile" : "https://..."}
                              value={social.url}
                              onChange={e => {
                                const updated = [...field.value];
                                updated[idx].url = e.target.value;
                                field.onChange(updated);
                              }}
                            />
                          </div>
                          <Button type="button" variant="ghost" size="icon" onClick={() => {
                            const updated = field.value.filter((_, i) => i !== idx);
                            field.onChange(updated);
                          }}>
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-2"
                        onClick={() => {
                          field.onChange([
                            ...field.value,
                            { platform: "LinkedIn", url: "", custom: "" },
                          ]);
                        }}
                      >
                        <Plus className="w-4 h-4 mr-1" /> Add Social Link
                      </Button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="videoUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Introduction Video (Optional)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="YouTube or Vimeo URL"
                        value={field.value ?? ""}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormDescription>
                      Add a link to your introduction video.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="resume"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Upload your CV/Resume <span className="text-red-500">*</span></FormLabel>
                    <FormDescription>
                      Upload your CV or Resume as PDF, DOC, or DOCX file (up to 5MB)
                    </FormDescription>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type="file"
                          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                          onChange={(e) => {
                            const files = e.target.files;
                            if (files && files.length > 0) {
                              const file = files[0];
                              // Validate file type
                              const allowedTypes = [
                                'application/pdf',
                                'application/msword',
                                'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                              ];
                              const allowedExtensions = ['.pdf', '.doc', '.docx'];
                              const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
                              
                              if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(fileExtension)) {
                                alert('Please upload a PDF, DOC, or DOCX file.');
                                e.target.value = '';
                                return;
                              }
                              
                              // Check file size (5MB limit)
                              if (file.size > 5 * 1024 * 1024) {
                                alert('File size must be less than 5MB.');
                                e.target.value = '';
                                return;
                              }
                            }
                            field.onChange(e.target.files);
                          }}
                          className="cursor-pointer file:cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                          required
                        />
                        {field.value && field.value.length > 0 && (
                          <div className="mt-2 text-sm text-green-600">
                            ✓ File selected: {field.value[0].name} ({(field.value[0].size / 1024 / 1024).toFixed(2)} MB)
                          </div>
                        )}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* NDA Acceptance */}
              <FormField
                control={form.control}
                name="ndaAccepted"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <div className="flex items-start space-x-4 p-4 border border-green-200 bg-green-50 rounded-lg">
                      <FormControl>
                        <div className="relative">
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            className="h-5 w-5 data-[state=checked]:bg-green-600 data-[state=checked]:border-green-600"
                          />
                          {/* Larger touch target for mobile */}
                          <div className="absolute -inset-2 md:hidden" onClick={() => field.onChange(!field.value)} />
                        </div>
                      </FormControl>
                      <div className="flex-1 space-y-2">
                        <FormLabel className="text-base font-medium text-green-800 leading-relaxed">
                          NDA and Terms Acceptance <span className="text-red-500">*</span>
                          <span className="ml-2 text-sm text-green-600">✓ Auto-accepted</span>
                        </FormLabel>
                        <FormDescription className="text-sm text-green-700 leading-relaxed">
                          I agree to the platform's{" "}
                          <span className="text-blue-600 underline cursor-pointer hover:text-blue-800">Non-Disclosure Agreement</span>{" "}
                          and{" "}
                          <span className="text-blue-600 underline cursor-pointer hover:text-blue-800">Terms of Service</span>
                          , and understand that client information shared during engagements is confidential.
                        </FormDescription>
                      </div>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Information Accuracy Acceptance */}
              <FormField
                control={form.control}
                name="infoAccuracyAccepted"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <div className="flex items-start space-x-4 p-4 border border-blue-200 bg-blue-50 rounded-lg">
                      <FormControl>
                        <div className="relative">
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            className="h-5 w-5 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                          />
                          {/* Larger touch target for mobile */}
                          <div className="absolute -inset-2 md:hidden" onClick={() => field.onChange(!field.value)} />
                        </div>
                      </FormControl>
                      <div className="flex-1 space-y-2">
                        <FormLabel className="text-base font-medium text-blue-800 leading-relaxed">
                          Information Accuracy <span className="text-red-500">*</span>
                          <span className="ml-2 text-sm text-blue-600">✓ Auto-confirmed</span>
                        </FormLabel>
                        <FormDescription className="text-sm text-blue-700 leading-relaxed">
                          I confirm that all information provided in this application is accurate to the best of my knowledge and belief. I understand that providing false or misleading information may result in the termination of my account.
                        </FormDescription>
                      </div>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Upload Progress */}
              {uploadStatus !== 'idle' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">
                      {uploadStatus === 'uploading' && "Uploading..."}
                      {uploadStatus === 'processing' && "Processing..."}
                      {uploadStatus === 'complete' && "Complete!"}
                      {uploadStatus === 'error' && "Upload Failed"}
                    </span>
                    <span className="text-gray-600">{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${
                        uploadStatus === 'error' ? 'bg-red-500' : 
                        uploadStatus === 'complete' ? 'bg-green-500' : 'bg-blue-500'
                      }`}
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <Button
                type="submit"
                className="w-full h-12 text-lg font-medium"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    {uploadStatus === 'uploading' && "Uploading CV..."}
                    {uploadStatus === 'processing' && "Processing Profile..."}
                    {uploadStatus === 'complete' && "Redirecting..."}
                    {!uploadStatus || uploadStatus === 'idle' ? "Submitting..." : ""}
                  </div>
                ) : (
                  "Submit Profile"
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
} 