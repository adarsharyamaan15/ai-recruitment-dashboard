"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { motion, AnimatePresence } from "framer-motion";
import { 
  User, 
  Bell, 
  Shield, 
  CreditCard, 
 
  Mail, 
  Phone,
  Settings,
  CheckCircle,
  AlertCircle,
  Clock,
  Save,
  Edit,
  Eye,
  EyeOff,
  Lock,
  Key,
  Smartphone,
  Globe,
  Building,
  Home,
  Calendar,
  DollarSign,
  FileText,
  CreditCard as CreditCardIcon,
  Banknote,
  ShieldCheck,
  UserCheck,
  MailCheck,
  MessageSquare,
  Zap,
  Star,
  Award,
  TrendingUp,
  Users,
  Briefcase,
  Target,
  Lightbulb,
  Sparkles,
  ChevronRight,
  Plus,
  Trash2,
  Copy,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
  Camera,
  Upload,
  X,
  RotateCcw
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ProfileData {
  id: string;
  name: string;
  email: string;
  image?: string;
  phone?: string;
  providerProfile?: {
    id: string;
    bio?: string;
    location?: string;
    expertise?: string;
    videoUrl?: string;
    socials?: any[];
    coreCapability?: string;
    positioningStatement?: string;
    tonePreference?: string;
    subSpecialities?: string[];
    topExperiences?: string[];
    industryExpertise?: string[];
    advisoryTypes?: string[];
    engagementModels?: string[];
    timeCommitment?: string;
    rateRange?: any;
    languages?: string[];
    travelWillingness?: string;
    mobileNumber?: string;
    ndaAccepted?: boolean;
    isApproved?: boolean;
    status?: string;
    vettingStep?: number;
    cvUrl?: string;
    industry?: string;
    yearsOfExperience?: number;
    subdomains?: string[];
    subdomainLevels?: string[];
    experience?: any;
    cvData?: any;
    careerHighlights?: any[];
    projectDetails?: any[];
    certifications?: any[];
    profileImageUrl?: string;
  };
}

interface ProfileCompletion {
  percentage: number;
  missingFields: string[];
  totalRequired: number;
  completed: number;
}

interface NotificationSettings {
  emailNotifications: boolean;
  smsNotifications: boolean;
  pushNotifications: boolean;
  marketingEmails: boolean;
  projectUpdates: boolean;
  clientMessages: boolean;
  paymentNotifications: boolean;
  systemAlerts: boolean;
}

interface SecuritySettings {
  twoFactorEnabled: boolean;
  sessionTimeout: number;
  loginAlerts: boolean;
  deviceManagement: boolean;
  passwordLastChanged?: Date;
  lastLogin?: Date;
  activeSessions: number;
}

interface BillingData {
  billingAddress: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  bankInfo: {
    accountHolder: string;
    bankName: string;
    accountNumber: string;
    ifscCode: string;
    routingNumber: string;
    accountType: string;
    currency: string;
  };
  taxInfo: {
    pan?: string;
    gstin?: string;
    taxId: string;
    businessName: string;
    businessType: string;
  };
  paymentMethods: Array<{
    id: string;
    type: 'card' | 'bank';
    last4: string;
    isDefault: boolean;
    expiryDate?: string;
  }>;
}

export default function SettingsPage() {
  const { data: session, update } = useSession();
  const router = useRouter();
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [profileCompletion, setProfileCompletion] = useState<ProfileCompletion | null>(null);
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>({
    emailNotifications: true,
    smsNotifications: false,
    pushNotifications: true,
    marketingEmails: false,
    projectUpdates: true,
    clientMessages: true,
    paymentNotifications: true,
    systemAlerts: true,
  });
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings>({
    twoFactorEnabled: false,
    sessionTimeout: 30,
    loginAlerts: true,
    deviceManagement: true,
    activeSessions: 1,
  });
  const [billingData, setBillingData] = useState<BillingData>({
    billingAddress: {
      street: "",
      city: "",
      state: "",
      zipCode: "",
      country: "",
    },
    bankInfo: {
      accountHolder: "",
      bankName: "",
      accountNumber: "",
      ifscCode: "",
      routingNumber: "",
      accountType: "",
      currency: "USD",
    },
    taxInfo: {
      pan: "",
      gstin: "",
      taxId: "",
      businessName: "",
      businessType: "",
    },
    paymentMethods: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [accountNumberConfirm, setAccountNumberConfirm] = useState("");
  const [showReAddDialog, setShowReAddDialog] = useState(false);
  const [ifscValidationError, setIfscValidationError] = useState<string | null>(null);
  const [showCustomBankInput, setShowCustomBankInput] = useState(false);
  
  const validateBillingForm = (): boolean => {
    const bankInfo = editFormData.billing.bankInfo;
    const taxInfo = billingData.taxInfo || {};
    const billingAddress = editFormData.billing.billingAddress;

    const rawAccountNumber = (bankInfo.accountNumber || "").trim();
    const rawIfsc = (bankInfo.ifscCode || "").trim();
    const rawAccountHolder = (bankInfo.accountHolder || "").trim();
    const rawPan = (taxInfo.pan || "").trim();
    const rawGstin = (taxInfo.gstin || "").trim();
    const rawBusinessType = (taxInfo.businessType || "").trim();

    const isMaskedAccountNumber = rawAccountNumber.includes("*");
    const isMaskedIfsc = rawIfsc.includes("*");
    const isMaskedPan = rawPan.includes("*");
    const isMaskedGstin = rawGstin.includes("*");

    const normalizedAccountNumber = rawAccountNumber.replace(/\s+/g, "");
    const normalizedIfsc = rawIfsc.toUpperCase();
    const normalizedAccountHolder = rawAccountHolder.replace(/\s+/g, " ").trim();
    const normalizedPan = rawPan.toUpperCase();
    const normalizedGstin = rawGstin.toUpperCase();
    const normalizedBusinessType = rawBusinessType.toLowerCase();

    if (!billingAddress.street || !billingAddress.city || !billingAddress.state || !billingAddress.zipCode) {
      toast.error("Please fill in all required address fields.");
      return false;
    }

    if (!/^\d{6}$/.test(billingAddress.zipCode)) {
      toast.error("Please enter a valid 6-digit PIN code.");
      return false;
    }

    const isAttemptingBankUpdate =
      (normalizedAccountNumber && !isMaskedAccountNumber) ||
      (normalizedIfsc && !isMaskedIfsc);

    if (isAttemptingBankUpdate) {
      if (!normalizedAccountHolder || !normalizedAccountNumber || !normalizedIfsc) {
        toast.error("Please enter your account holder name, account number, and IFSC code.");
        return false;
      }

      if (!bankInfo.bankName) {
        toast.error("Please select your bank name.");
        return false;
      }

      if (!bankInfo.accountType) {
        toast.error("Please select your account type.");
        return false;
      }

      if (!/^\d{9,18}$/.test(normalizedAccountNumber)) {
        toast.error("Account number must be 9-18 digits.");
        return false;
      }

      const ifscPattern = /^[A-Z]{4}0[A-Z0-9]{6}$/;
      if (!ifscPattern.test(normalizedIfsc)) {
        setIfscValidationError("Please enter a valid 11-character IFSC code.");
        toast.error("Invalid IFSC code.");
        return false;
      }

      if (!/^[A-Za-z][A-Za-z\s.'-]{1,98}[A-Za-z.]$/.test(normalizedAccountHolder)) {
        toast.error("Please enter a valid account holder name.");
        return false;
      }

      if (!accountNumberConfirm) {
        toast.error("Please confirm your account number.");
        return false;
      }

      if (accountNumberConfirm !== rawAccountNumber) {
        toast.error("Account numbers do not match. Please confirm your account number.");
        return false;
      }

      const isIndividualBusiness =
        !normalizedBusinessType || normalizedBusinessType === "individual";
      if (isIndividualBusiness && (!normalizedPan || isMaskedPan)) {
        toast.error("PAN is required for individual accounts.");
        return false;
      }
    }

    if (normalizedPan && !isMaskedPan) {
      const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
      if (!panRegex.test(normalizedPan)) {
        toast.error("Please enter a valid PAN (e.g., ABCDE1234F).");
        return false;
      }

      const isIndividualBusiness =
        !normalizedBusinessType || normalizedBusinessType === "individual";
      if (isIndividualBusiness && normalizedPan[3] !== "P") {
        toast.error("For individual PAN, the 4th character must be 'P'.");
        return false;
      }
    }

    if (normalizedGstin && !isMaskedGstin) {
      const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
      if (!gstinRegex.test(normalizedGstin)) {
        toast.error("Please enter a valid GSTIN (e.g., 27ABCDE1234F1Z5).");
        return false;
      }
    }

    setIfscValidationError(null);
    return true;
  };
  
  // Edit mode states
  const [editMode, setEditMode] = useState<{
    profile: boolean;
    bio: boolean;
    workExperience: boolean;
    projects: boolean;
    certifications: boolean;
    socials: boolean;
    additional: boolean;
    billing: boolean;
  }>({
    profile: false,
    bio: false,
    workExperience: false,
    projects: false,
    certifications: false,
    socials: false,
    additional: false,
    billing: false,
  });
  

  
  // Form data states for editing
  const [editFormData, setEditFormData] = useState({
    profile: {
      name: "",
      phone: "",
      coreCapability: "",
      positioningStatement: "",
      rateRange: { min: 0, max: 0, currency: "USD" },
      subSpecialities: [] as string[],
      industryExpertise: [] as string[],
      languages: [] as string[],
    },
    additional: {
      bio: "",
      expertise: "",
      yearsOfExperience: 0,
      videoUrl: "",
      linkedinUrl: "",
      githubUrl: "",
      portfolioUrl: "",
      skills: [] as string[],
                careerHighlights: [] as any[],
          projectDetails: [] as any[],
          certifications: [] as any[],
    },
    billing: {
      billingAddress: {
        street: "",
        city: "",
        state: "",
        zipCode: "",
        country: "",
      },
      bankInfo: {
        accountHolder: "",
        bankName: "",
        accountNumber: "",
        ifscCode: "",
        routingNumber: "",
        accountType: "",
        currency: "INR",
      },
    },
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch("/api/provider/settings");
        if (response.ok) {
          const data = await response.json();
          setProfileData(data.profile);
          setProfileCompletion(data.profileCompletion);
          setNotificationSettings(data.notifications);
          setSecuritySettings(data.security);
          setBillingData(data.billing);
          
          // Check if bank name is in common banks list
          const bankName = data.billing.bankInfo?.bankName || "";
          if (bankName && !COMMON_BANKS.includes(bankName)) {
            setShowCustomBankInput(true);
          }
          
          // Sync editFormData.billing with fetched billing data
          setEditFormData(prev => ({
            ...prev,
            billing: {
              billingAddress: data.billing.billingAddress || prev.billing.billingAddress,
              bankInfo: {
                accountHolder: data.billing.bankInfo?.accountHolder || prev.billing.bankInfo.accountHolder || "",
                bankName: data.billing.bankInfo?.bankName || prev.billing.bankInfo.bankName || "",
                accountNumber: data.billing.bankInfo?.accountNumber || prev.billing.bankInfo.accountNumber || "",
                ifscCode: data.billing.bankInfo?.ifscCode || prev.billing.bankInfo.ifscCode || "",
                routingNumber: data.billing.bankInfo?.routingNumber || prev.billing.bankInfo.routingNumber || "",
                accountType: data.billing.bankInfo?.accountType || prev.billing.bankInfo.accountType || "",
                currency: data.billing.bankInfo?.currency || prev.billing.bankInfo.currency || "INR",
              },
            },
          }));
        } else {
          toast.error("Failed to fetch profile data");
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
        toast.error("Failed to fetch profile data");
      } finally {
        setIsLoading(false);
      }
    };

    const fetchAdditionalProfile = async () => {
      try {
        const response = await fetch("/api/provider/profile/additional");
        if (response.ok) {
          const data = await response.json();
          
          // Extract social links from socials array
          const socials = Array.isArray(data.socials) ? data.socials : [];
          const linkedinUrl = socials.find((social: any) => social.platform === "linkedin")?.url || "";
          const githubUrl = socials.find((social: any) => social.platform === "github")?.url || "";
          const portfolioUrl = socials.find((social: any) => social.platform === "portfolio")?.url || "";
          
          setEditFormData(prev => ({
            ...prev,
            additional: {
              ...prev.additional,
              bio: data.bio || "",
              expertise: data.expertise || "",
              yearsOfExperience: data.yearsOfExperience || 0,
              videoUrl: data.videoUrl || "",
              linkedinUrl: linkedinUrl,
              githubUrl: githubUrl,
              portfolioUrl: portfolioUrl,
              skills: Array.isArray(data.skills) ? data.skills : [],
              careerHighlights: Array.isArray(data.experience) ? data.experience : [],
              projectDetails: Array.isArray(data.projectDetails) ? data.projectDetails : [],
              certifications: Array.isArray(data.certifications) ? data.certifications : [],
            }
          }));
        }
      } catch (error) {
        console.error("Error fetching additional profile:", error);
      }
    };

    if (session?.user) {
      fetchProfile();
      fetchAdditionalProfile();
    }
  }, [session]);

  const handleSaveSettings = async (section: string) => {
    setIsSaving(true);
    try {
      let endpoint = "/api/provider/settings";
      let data = {};

      switch (section) {
        case "Profile & Notification":
          data = {
            type: "profile",
            data: {
              name: editFormData.profile.name,
              phone: editFormData.profile.phone,
              coreCapability: editFormData.profile.coreCapability,
              positioningStatement: editFormData.profile.positioningStatement,
              rateRange: editFormData.profile.rateRange,
              subSpecialities: editFormData.profile.subSpecialities,
              industryExpertise: editFormData.profile.industryExpertise,
              languages: editFormData.profile.languages,
            }
          };
          break;
        case "Bio":
          endpoint = "/api/provider/profile/additional";
          data = {
            bio: editFormData.additional.bio,
            expertise: editFormData.additional.expertise,
            yearsOfExperience: editFormData.additional.yearsOfExperience,
            socials: profileData?.providerProfile?.socials || [],
            experience: profileData?.providerProfile?.experience || [],
            certifications: profileData?.providerProfile?.certifications || [],
            videoUrl: profileData?.providerProfile?.videoUrl || ""
          };
          break;
        case "Work Experience":
          endpoint = "/api/provider/profile/additional";
          data = {
            bio: profileData?.providerProfile?.bio || "",
            expertise: profileData?.providerProfile?.expertise || "",
            yearsOfExperience: profileData?.providerProfile?.yearsOfExperience || 0,
            socials: profileData?.providerProfile?.socials || [],
            experience: editFormData.additional.careerHighlights,
            certifications: profileData?.providerProfile?.certifications || [],
            videoUrl: profileData?.providerProfile?.videoUrl || ""
          };
          break;
        case "Projects":
          endpoint = "/api/provider/profile/additional";
          data = {
            bio: profileData?.providerProfile?.bio || "",
            expertise: profileData?.providerProfile?.expertise || "",
            yearsOfExperience: profileData?.providerProfile?.yearsOfExperience || 0,
            socials: profileData?.providerProfile?.socials || [],
            experience: profileData?.providerProfile?.experience || [],
            projectDetails: editFormData.additional.projectDetails,
            certifications: profileData?.providerProfile?.certifications || [],
            videoUrl: profileData?.providerProfile?.videoUrl || ""
          };
          console.log("Saving Projects - Data being sent:", {
            projectDetails: (data as any).projectDetails,
            projectDetailsLength: (data as any).projectDetails?.length,
            editFormData: editFormData.additional.projectDetails
          });
          break;
        case "Social Links":
          endpoint = "/api/provider/profile/additional";
          data = {
            bio: profileData?.providerProfile?.bio || "",
            expertise: profileData?.providerProfile?.expertise || "",
            yearsOfExperience: profileData?.providerProfile?.yearsOfExperience || 0,
            socials: [
              { platform: "linkedin", url: editFormData.additional.linkedinUrl },
              { platform: "github", url: editFormData.additional.githubUrl },
              { platform: "portfolio", url: editFormData.additional.portfolioUrl }
            ].filter(social => social.url && social.url.trim() !== ""),
            experience: profileData?.providerProfile?.experience || [],
            certifications: profileData?.providerProfile?.certifications || [],
            videoUrl: editFormData.additional.videoUrl
          };
          break;
        case "Certifications":
          endpoint = "/api/provider/profile/additional";
          data = {
            bio: profileData?.providerProfile?.bio || "",
            expertise: profileData?.providerProfile?.expertise || "",
            yearsOfExperience: profileData?.providerProfile?.yearsOfExperience || 0,
            socials: profileData?.providerProfile?.socials || [],
            experience: profileData?.providerProfile?.experience || [],
            certifications: editFormData.additional.certifications,
            videoUrl: profileData?.providerProfile?.videoUrl || "",
            skills: editFormData.additional.skills.filter(skill => skill.trim() !== "")
          };
          console.log("Saving Certifications - Data being sent:", {
            certifications: editFormData.additional.certifications,
            certificationsLength: editFormData.additional.certifications?.length,
            editFormData: editFormData.additional.certifications
          });
          break;
        case "Additional Profile":
          endpoint = "/api/provider/profile/additional";
          data = {
            bio: editFormData.additional.bio,
            expertise: editFormData.additional.expertise,
            yearsOfExperience: editFormData.additional.yearsOfExperience,
            socials: profileData?.providerProfile?.socials || [],
            experience: profileData?.providerProfile?.experience || [],
            careerHighlights: editFormData.additional.careerHighlights,
            projectDetails: editFormData.additional.projectDetails,
            certifications: editFormData.additional.certifications,
            videoUrl: editFormData.additional.videoUrl
          };
          break;
        case "Security & Privacy":
          data = {
            type: "security",
            data: securitySettings
          };
          break;
        case "Billing & Addresses":
          // Combine editFormData.billing with billingData.taxInfo for complete billing info
          // Ensure country defaults to India if not provided to avoid empty display state
          const normalizedBillingAddress = {
            ...editFormData.billing.billingAddress,
            country: editFormData.billing.billingAddress.country || "India",
          };
          data = {
            type: "billing",
            data: {
              billingAddress: normalizedBillingAddress,
              bankInfo: {
                accountHolder: editFormData.billing.bankInfo.accountHolder || "",
                accountNumber: editFormData.billing.bankInfo.accountNumber || "",
                ifscCode: editFormData.billing.bankInfo.ifscCode || "",
                routingNumber: editFormData.billing.bankInfo.routingNumber || "", // Fallback for non-Indian banks
                bankName: editFormData.billing.bankInfo.bankName || "",
                accountType: editFormData.billing.bankInfo.accountType || "",
                currency: editFormData.billing.bankInfo.currency || "INR",
              },
              taxInfo: {
                pan: billingData.taxInfo?.pan || "",
                gstin: billingData.taxInfo?.gstin || "",
                businessName: billingData.taxInfo?.businessName || "",
                businessType: billingData.taxInfo?.businessType || "",
              },
            }
          };
          break;
        default:
          data = {
            type: "notifications",
            data: notificationSettings
          };
      }

      const response = await fetch(endpoint, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to save settings");
      }

      // Optimistically update billing UI state to reflect saved values immediately
      if (section === "Billing & Addresses") {
        const normalizedCountry = editFormData.billing.billingAddress.country || "India";
        const accountLast4 = (editFormData.billing.bankInfo.accountNumber || "").slice(-4);
        const maskedAccount = accountLast4 && accountLast4.length === 4 ? `****${accountLast4}` : "";
        
        // Update the display model (billingData) with safe/masked values
        setBillingData(prev => ({
          ...prev,
          billingAddress: {
            ...prev.billingAddress,
            ...editFormData.billing.billingAddress,
            country: normalizedCountry,
          },
          bankInfo: {
            accountHolder: editFormData.billing.bankInfo.accountHolder || "",
            bankName: editFormData.billing.bankInfo.bankName || "",
            // store masked locally for display; backend stores only last4
            accountNumber: maskedAccount,
            ifscCode: editFormData.billing.bankInfo.ifscCode || "",
            routingNumber: editFormData.billing.bankInfo.routingNumber || "",
            accountType: editFormData.billing.bankInfo.accountType || "",
            currency: editFormData.billing.bankInfo.currency || "INR",
          },
          taxInfo: {
            ...prev.taxInfo,
            pan: (prev.taxInfo?.pan || "").toString(),
            gstin: (prev.taxInfo?.gstin || "").toString(),
            businessName: (prev.taxInfo?.businessName || "").toString(),
            businessType: (prev.taxInfo?.businessType || "").toString(),
          },
        }));
      }

      toast.success(`${section} settings saved successfully!`);
      
      // Refresh profile data after successful save
      const fetchProfile = async () => {
        try {
          const response = await fetch("/api/provider/settings");
          if (response.ok) {
            const data = await response.json();
            setProfileData(data.profile);
            setProfileCompletion(data.profileCompletion);
            // Also refresh billing immediately so saved country and other fields reflect
            if (section === "Billing & Addresses" && data.billing) {
              setBillingData(data.billing);
              // Keep edit form in sync with what backend returns (partial fills allowed)
              setEditFormData(prev => ({
                ...prev,
                billing: {
                  billingAddress: data.billing.billingAddress || prev.billing.billingAddress,
                  bankInfo: {
                    accountHolder: data.billing.bankInfo?.accountHolder || prev.billing.bankInfo.accountHolder || "",
                    bankName: data.billing.bankInfo?.bankName || prev.billing.bankInfo.bankName || "",
                    accountNumber: data.billing.bankInfo?.accountNumber || prev.billing.bankInfo.accountNumber || "",
                    ifscCode: data.billing.bankInfo?.ifscCode || prev.billing.bankInfo.ifscCode || "",
                    routingNumber: data.billing.bankInfo?.routingNumber || prev.billing.bankInfo.routingNumber || "",
                    accountType: data.billing.bankInfo?.accountType || prev.billing.bankInfo.accountType || "",
                    currency: data.billing.bankInfo?.currency || prev.billing.bankInfo.currency || "INR",
                  },
                },
              }));
            }
          }
        } catch (error) {
          console.error("Error refreshing profile:", error);
        }
      };

      const fetchAdditionalProfile = async () => {
        try {
          const response = await fetch("/api/provider/profile/additional");
          if (response.ok) {
            const data = await response.json();
            
            // Extract social links from socials array
            const socials = Array.isArray(data.socials) ? data.socials : [];
            const linkedinUrl = socials.find((social: any) => social.platform === "linkedin")?.url || "";
            const githubUrl = socials.find((social: any) => social.platform === "github")?.url || "";
            const portfolioUrl = socials.find((social: any) => social.platform === "portfolio")?.url || "";
            
            setEditFormData(prev => ({
              ...prev,
              additional: {
                ...prev.additional,
                bio: data.bio || "",
                expertise: data.expertise || "",
                yearsOfExperience: data.yearsOfExperience || 0,
                videoUrl: data.videoUrl || "",
                linkedinUrl: linkedinUrl,
                githubUrl: githubUrl,
                portfolioUrl: portfolioUrl,
                skills: Array.isArray(data.skills) ? data.skills : [],
                careerHighlights: Array.isArray(data.experience) ? data.experience : [],
                projectDetails: Array.isArray(data.projectDetails) ? data.projectDetails : [],
                certifications: Array.isArray(data.certifications) ? data.certifications : [],
              }
            }));

            // Also update the profileData state to reflect the changes in the UI
            console.log("Frontend - Updating profileData with:", {
              projectDetails: data.projectDetails,
              projectDetailsLength: data.projectDetails?.length,
              certifications: data.certifications,
              certificationsLength: data.certifications?.length,
              rawData: data
            });
            
            setProfileData(prev => {
              if (!prev) return null;
              return {
                ...prev,
                providerProfile: {
                  ...prev.providerProfile,
                  bio: data.bio || "",
                  expertise: data.expertise || "",
                  yearsOfExperience: data.yearsOfExperience || 0,
                  experience: Array.isArray(data.experience) ? data.experience : [],
                  projectDetails: Array.isArray(data.projectDetails) ? data.projectDetails : [],
                  socials: Array.isArray(data.socials) ? data.socials : [],
                  certifications: Array.isArray(data.certifications) ? data.certifications : [],
                  skills: Array.isArray(data.skills) ? data.skills : [],
                  videoUrl: data.videoUrl || "",
                }
              } as ProfileData;
            });
          }
        } catch (error) {
          console.error("Error refreshing additional profile:", error);
        }
      };

      // Refresh the appropriate data based on which section was saved
      if (section === "Profile & Notification") {
        fetchProfile();
      } else if (["Bio", "Work Experience", "Projects", "Social Links", "Certifications", "Additional Profile"].includes(section)) {
        fetchAdditionalProfile();
        fetchProfile(); // Also refresh main profile to update completion status
      } else {
        fetchProfile();
      }
      
      // Exit edit mode for the saved section
      if (section === "Profile & Notification") {
        setEditMode(prev => ({ ...prev, profile: false }));
      } else if (section === "Bio") {
        setEditMode(prev => ({ ...prev, bio: false }));
      } else if (section === "Work Experience") {
        setEditMode(prev => ({ ...prev, workExperience: false }));
      } else if (section === "Projects") {
        setEditMode(prev => ({ ...prev, projects: false }));
      } else if (section === "Social Links") {
        setEditMode(prev => ({ ...prev, socials: false }));
      } else if (section === "Certifications") {
        setEditMode(prev => ({ ...prev, certifications: false }));
      } else if (section === "Additional Profile") {
        setEditMode(prev => ({ ...prev, additional: false }));
      } else if (section === "Billing & Addresses") {
        setEditMode(prev => ({ ...prev, billing: false }));
      } else {
        setEditMode(prev => ({
          ...prev,
          [section.toLowerCase().replace(/\s+/g, '')]: false
        }));
      }
    } catch (error) {
      console.error("Error saving settings:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to save settings";
      toast.error(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleNotificationSetting = (key: keyof NotificationSettings) => {
    setNotificationSettings(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const toggleSecuritySetting = (key: keyof SecuritySettings) => {
    setSecuritySettings(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  // Edit mode handlers
  const toggleEditMode = (section: 'profile' | 'bio' | 'workExperience' | 'projects' | 'certifications' | 'socials' | 'additional' | 'billing') => {
    if (section === 'billing' && !editMode.billing) {
      // When entering edit mode, check if bank name is in common banks list
      const currentBankName = editFormData.billing.bankInfo.bankName;
      setShowCustomBankInput(currentBankName ? !COMMON_BANKS.includes(currentBankName) : false);
    }
    setEditMode(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
    
    // Initialize form data when entering edit mode
    if (!editMode[section]) {
      if (section === 'profile' && profileData) {
        setEditFormData(prev => ({
          ...prev,
          profile: {
            name: profileData.name || "",
            phone: profileData.phone || profileData.providerProfile?.mobileNumber || "",
            coreCapability: profileData.providerProfile?.coreCapability || "",
            positioningStatement: profileData.providerProfile?.positioningStatement || "",
            rateRange: profileData.providerProfile?.rateRange || { min: 0, max: 0, currency: "USD" },
            subSpecialities: profileData.providerProfile?.subSpecialities || [],
            industryExpertise: profileData.providerProfile?.industryExpertise || [],
            languages: profileData.providerProfile?.languages || [],
          }
        }));
      } else if (section === 'additional' && profileData) {
        setEditFormData(prev => ({
          ...prev,
          additional: {
            bio: profileData.providerProfile?.bio || "",
            location: profileData.providerProfile?.location || "",
            expertise: profileData.providerProfile?.expertise || "",
            yearsOfExperience: profileData.providerProfile?.yearsOfExperience || 0,
            videoUrl: profileData.providerProfile?.videoUrl || "",
            linkedinUrl: "",
            githubUrl: "",
            portfolioUrl: "",
            skills: [],
                    careerHighlights: Array.isArray(profileData.providerProfile?.experience) ? profileData.providerProfile.experience : [],
        projectDetails: Array.isArray(profileData.providerProfile?.projectDetails) ? profileData.providerProfile.projectDetails : [],
        certifications: Array.isArray(profileData.providerProfile?.certifications) ? profileData.providerProfile.certifications : [],
          }
        }));
      } else if (section === 'billing') {
        setEditFormData(prev => ({
          ...prev,
          billing: {
            billingAddress: { ...billingData.billingAddress },
            bankInfo: { ...billingData.bankInfo },
          }
        }));
      }
    }
  };

  const cancelEdit = (section: 'profile' | 'additional' | 'billing') => {
    if (section === 'billing') {
      setAccountNumberConfirm("");
      setIfscValidationError(null);
      // Check if current bank name is in the common banks list
      const currentBankName = editFormData.billing.bankInfo.bankName;
      setShowCustomBankInput(currentBankName ? !COMMON_BANKS.includes(currentBankName) : false);
    }
    setEditMode(prev => ({
      ...prev,
      [section]: false
    }));
  };

  // Form update handlers
  const updateProfileFormData = (field: string, value: any) => {
    setEditFormData(prev => ({
      ...prev,
      profile: {
        ...prev.profile,
        [field]: value
      }
    }));
  };

  const updateAdditionalFormData = (field: string, value: any) => {
    setEditFormData(prev => ({
      ...prev,
      additional: {
        ...prev.additional,
        [field]: value
      }
    }));
  };

  const updateBillingAddressFormData = (field: string, value: any) => {
    setEditFormData(prev => ({
      ...prev,
      billing: {
        ...prev.billing,
        billingAddress: {
          ...prev.billing.billingAddress,
          [field]: value
        }
      }
    }));
  };

  // Common Indian banks list
  const COMMON_BANKS = [
    'State Bank of India',
    'HDFC Bank',
    'ICICI Bank',
    'Axis Bank',
    'Kotak Mahindra Bank',
    'Punjab National Bank',
    'Bank of Baroda',
    'IndusInd Bank',
    'Yes Bank',
    'Union Bank of India',
    'Canara Bank',
    'Indian Bank',
    'Bank of India',
    'Central Bank of India',
    'Indian Overseas Bank',
    'IDFC First Bank',
    'Federal Bank',
    'South Indian Bank',
    'Karur Vysya Bank',
    'City Union Bank',
    'Dhanlaxmi Bank',
    'DCB Bank',
    'RBL Bank',
    'Bandhan Bank',
    'AU Small Finance Bank',
    'Other'
  ];

  // IFSC to Bank Name mapping (common banks)
  const getBankNameFromIFSC = (ifsc: string): string | null => {
    if (!ifsc || ifsc.length < 4) return null;
    const bankCode = ifsc.substring(0, 4).toUpperCase();
    const bankMap: Record<string, string> = {
      'HDFC': 'HDFC Bank',
      'ICIC': 'ICICI Bank',
      'SBIN': 'State Bank of India',
      'AXIS': 'Axis Bank',
      'KOTK': 'Kotak Mahindra Bank',
      'YESB': 'Yes Bank',
      'INDB': 'IndusInd Bank',
      'IDIB': 'Indian Bank',
      'BARC': 'Bank of Baroda',
      'CNRB': 'Canara Bank',
      'PUNB': 'Punjab National Bank',
      'UBIN': 'Union Bank of India',
      'BKID': 'Bank of India',
      'IOBA': 'Indian Overseas Bank',
      'CBIN': 'Central Bank of India',
    };
    return bankMap[bankCode] || null;
  };

  const validateIFSCAndBank = (ifsc: string, bankName: string) => {
    if (!ifsc || ifsc.length !== 11) {
      setIfscValidationError(null);
      return;
    }
    
    const expectedBankName = getBankNameFromIFSC(ifsc);
    if (expectedBankName && bankName) {
      // Check if the entered bank name matches or contains the expected bank name
      const bankNameLower = bankName.toLowerCase();
      const expectedLower = expectedBankName.toLowerCase();
      
      if (!bankNameLower.includes(expectedLower) && !expectedLower.includes(bankNameLower)) {
        setIfscValidationError(`IFSC code suggests bank: ${expectedBankName}. Please verify your bank name matches.`);
      } else {
        setIfscValidationError(null);
      }
    } else {
      setIfscValidationError(null);
    }
  };

  const updateBankInfoFormData = (field: string, value: any) => {
    setEditFormData(prev => {
      const updated = {
      ...prev,
      billing: {
        ...prev.billing,
        bankInfo: {
          ...prev.billing.bankInfo,
          [field]: value
          }
        }
      };
      
      // Validate IFSC when it or bank name changes
      if (field === 'ifscCode' || field === 'bankName') {
        const ifsc = field === 'ifscCode' ? value : updated.billing.bankInfo.ifscCode;
        const bankName = field === 'bankName' ? value : updated.billing.bankInfo.bankName;
        validateIFSCAndBank(ifsc, bankName);
      }
      
      return updated;
    });
  };

  const handleReAddBanking = () => {
    setShowReAddDialog(true);
  };

  const confirmReAddBanking = () => {
    // Clear all banking and address fields
    setEditFormData(prev => ({
      ...prev,
      billing: {
        billingAddress: {
          street: "",
          city: "",
          state: "",
          zipCode: "",
          country: "India",
        },
        bankInfo: {
          accountHolder: "",
          bankName: "",
          accountNumber: "",
          ifscCode: "",
          routingNumber: "",
          accountType: "",
          currency: "INR",
        }
      }
    }));
    setAccountNumberConfirm("");
    setIfscValidationError(null);
    setShowCustomBankInput(false);
    setBillingData(prev => ({
      ...prev,
      billingAddress: {
        street: "",
        city: "",
        state: "",
        zipCode: "",
        country: "India",
      },
      taxInfo: {
        ...prev.taxInfo,
        pan: "",
        gstin: "",
        businessName: "",
        businessType: "",
      }
    }));
    setShowReAddDialog(false);
    // Open edit mode after clearing
    toggleEditMode('billing');
    toast.info("All banking and address details cleared. Please fill in all information again.");
  };

  // Profile image upload handler
  const handleImageUpload = async (file: File) => {
    // Validate file type FIRST
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.');
      return;
    }

    // Validate file size BEFORE upload - this prevents unnecessary processing
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      toast.error('Image is too large. Maximum size is 5MB.');
      // Clear any preview that might have been set
      setImagePreview(null);
      return;
    }

    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await fetch('/api/provider/image', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const result = await response.json();
        toast.success('Profile image uploaded successfully');
        
        // Refresh profile data from server to ensure consistency
        const refreshResponse = await fetch("/api/provider/settings");
        if (refreshResponse.ok) {
          const refreshData = await refreshResponse.json();
          setProfileData(refreshData.profile);
        } else {
          // Fallback: update local state if refresh fails
          const imageUrl = result.imageUrl || result.profile?.profileImageUrl || undefined;
          setProfileData(prev => {
            if (!prev) return null;
            if (!prev.providerProfile) return prev;
            return {
              ...prev,
              image: imageUrl,
              providerProfile: {
                ...prev.providerProfile,
                profileImageUrl: imageUrl
              }
            };
          });
        }
        
        // Clear preview
        setImagePreview(null);
        
        // Refresh session to update user image
        await update();
      } else {
        let errorMessage = 'Failed to upload image';
        try {
          const error = await response.json();
          errorMessage = error.error || errorMessage;
        } catch (parseError) {
          // If response is not JSON, try to get text
          try {
            const text = await response.text();
            if (text) errorMessage = text.substring(0, 200);
          } catch (textError) {
            // Use default message
          }
        }
        toast.error(errorMessage);
        // Clear preview if upload failed
        setImagePreview(null);
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      const errorMessage = error instanceof Error 
        ? `Failed to upload image: ${error.message}`
        : 'Failed to upload image. Please check your connection and try again.';
      toast.error(errorMessage);
      // Clear preview if upload failed
      setImagePreview(null);
    } finally {
      setUploadingImage(false);
    }
  };

  // Profile image delete handler
  const handleImageDelete = async () => {
    if (!confirm('Are you sure you want to delete your profile picture?')) {
      return;
    }

    setUploadingImage(true);
    try {
      const response = await fetch('/api/provider/image', {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Profile image deleted successfully');
        
        // Refresh profile data from server to ensure consistency
        const refreshResponse = await fetch("/api/provider/settings");
        if (refreshResponse.ok) {
          const refreshData = await refreshResponse.json();
          setProfileData(refreshData.profile);
        } else {
          // Fallback: update local state if refresh fails
          setProfileData(prev => {
            if (!prev) return null;
            if (!prev.providerProfile) return prev;
            return {
              ...prev,
              image: undefined,
              providerProfile: {
                ...prev.providerProfile,
                profileImageUrl: undefined
              }
            };
          });
        }
        
        // Clear preview
        setImagePreview(null);
        
        // Refresh session to update user image
        await update();
      } else {
        let errorMessage = 'Failed to delete image';
        try {
          const error = await response.json();
          errorMessage = error.error || errorMessage;
        } catch (parseError) {
          // Use default message
        }
        toast.error(errorMessage);
      }
    } catch (error) {
      console.error('Error deleting image:', error);
      toast.error('Failed to delete image. Please try again.');
    } finally {
      setUploadingImage(false);
    }
  };

  // Handle file input change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    // Validate file type FIRST
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.');
      e.target.value = '';
      return;
    }

    // Validate file size BEFORE creating preview
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      toast.error('Image is too large. Maximum size is 5MB.');
      e.target.value = '';
      return;
    }

    // Create preview only if validation passes
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
    
    // Upload the file
    handleImageUpload(file);
    
    // Reset input after processing
    e.target.value = '';
  };

  // Helper functions for managing arrays
  const addCareerHighlight = () => {
    setEditFormData(prev => ({
      ...prev,
      additional: {
        ...prev.additional,
        careerHighlights: [...prev.additional.careerHighlights, {
          company: "",
          position: "",
          startDate: "",
          endDate: "",
          description: ""
        }]
      }
    }));
  };

  const updateCareerHighlight = (index: number, field: string, value: string) => {
    setEditFormData(prev => ({
      ...prev,
      additional: {
        ...prev.additional,
        careerHighlights: prev.additional.careerHighlights.map((highlight, i) => 
          i === index ? { ...highlight, [field]: value } : highlight
        )
      }
    }));
  };

  const removeCareerHighlight = (index: number) => {
    setEditFormData(prev => ({
      ...prev,
      additional: {
        ...prev.additional,
        careerHighlights: prev.additional.careerHighlights.filter((_, i) => i !== index)
      }
    }));
  };

  const addProjectDetail = () => {
    setEditFormData(prev => ({
      ...prev,
      additional: {
        ...prev.additional,
        projectDetails: [...prev.additional.projectDetails, {
          projectName: "",
          client: "",
          startDate: "",
          endDate: "",
          description: "",
          technologies: "",
          outcomes: ""
        }]
      }
    }));
  };

  const updateProjectDetail = (index: number, field: string, value: string) => {
    setEditFormData(prev => ({
      ...prev,
      additional: {
        ...prev.additional,
        projectDetails: prev.additional.projectDetails.map((project, i) => 
          i === index ? { ...project, [field]: value } : project
        )
      }
    }));
  };

  const removeProjectDetail = (index: number) => {
    setEditFormData(prev => ({
      ...prev,
      additional: {
        ...prev.additional,
        projectDetails: prev.additional.projectDetails.filter((_, i) => i !== index)
      }
    }));
  };

  const addCertification = () => {
    setEditFormData(prev => ({
      ...prev,
      additional: {
        ...prev.additional,
        certifications: [...prev.additional.certifications, {
          name: "",
          issuer: "",
          dateObtained: "",
          expiryDate: "",
          credentialId: "",
          description: ""
        }]
      }
    }));
  };

  const updateCertification = (index: number, field: string, value: string | File) => {
    setEditFormData(prev => ({
      ...prev,
      additional: {
        ...prev.additional,
        certifications: prev.additional.certifications.map((cert, i) =>
          i === index ? { ...cert, [field]: value } : cert
        )
      }
    }));
  };

  const removeCertification = (index: number) => {
    setEditFormData(prev => ({
      ...prev,
      additional: {
        ...prev.additional,
        certifications: prev.additional.certifications.filter((_, i) => i !== index)
      }
    }));
  };

  const addSkill = () => {
    setEditFormData(prev => ({
      ...prev,
      additional: {
        ...prev.additional,
        skills: [...prev.additional.skills, ""]
      }
    }));
  };

  const updateSkill = (index: number, value: string) => {
    setEditFormData(prev => ({
      ...prev,
      additional: {
        ...prev.additional,
        skills: prev.additional.skills.map((skill, i) =>
          i === index ? value : skill
        )
      }
    }));
  };

  const removeSkill = (index: number) => {
    setEditFormData(prev => ({
      ...prev,
      additional: {
        ...prev.additional,
        skills: prev.additional.skills.filter((_, i) => i !== index)
      }
    }));
  };



  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-white"></div>
      </div>
    );
  }

  return (
    <div className="bg-black min-h-screen">
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-8 max-w-7xl 2xl:max-w-[1600px] 2xl:px-16">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-4 sm:space-y-8"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white font-[var(--font-space-grotesk)]">Account Settings</h1>
            <p className="text-zinc-400 mt-1 sm:mt-2 text-sm sm:text-base">
              Manage your profile, security, and billing preferences
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 sm:h-12 sm:w-12">
              <AvatarImage src={session?.user?.image || ""} />
              <AvatarFallback className="bg-white/10 text-white border border-white/10 text-sm sm:text-base">
                {session?.user?.name?.charAt(0) || "P"}
              </AvatarFallback>
            </Avatar>
          </div>
        </div>

        {/* Profile Completion Alert */}
        {profileCompletion && profileCompletion.percentage < 100 && (
          <Alert className="border-amber-500/30 bg-amber-500/20">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            <AlertDescription className="text-amber-300">
              <div className="flex items-center justify-between">
                <div>
                  <strong className="text-white">Complete your profile to get more client matches!</strong>
                  <p className="text-sm mt-1 text-amber-300">
                    {profileCompletion.completed} of {profileCompletion.totalRequired} required fields completed
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-amber-400">{profileCompletion.percentage}%</div>
                  <Progress value={profileCompletion.percentage} className="w-24 h-2 mt-1" />
                </div>
              </div>
              {profileCompletion.missingFields.length > 0 && (
                <div className="mt-3">
                  <p className="text-sm font-medium mb-2 text-white">Missing fields:</p>
                  <div className="flex flex-wrap gap-2">
                    {profileCompletion.missingFields.map((field, index) => (
                      <Badge key={index} variant="outline" className="text-amber-300 border-amber-500/30 bg-amber-500/10">
                        {field}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}

        {/* Settings Tabs */}
        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 bg-zinc-900/50 backdrop-blur-md border border-white/10 p-1 rounded-lg gap-1 h-auto">
            <TabsTrigger 
              value="profile" 
              className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 data-[state=active]:bg-white data-[state=active]:text-black data-[state=active]:shadow-md transition-all duration-200 py-2 sm:py-3 px-2 sm:px-4 min-h-[60px] sm:min-h-[44px] text-xs sm:text-sm text-zinc-400 hover:text-white"
            >
              <User className="h-4 w-4 sm:h-4 sm:w-4 flex-shrink-0" />
              <span className="text-center leading-tight settings-tab-text">
                <span className="block sm:hidden">Profile</span>
                <span className="hidden sm:block">Profile & Notifications</span>
              </span>
            </TabsTrigger>
            <TabsTrigger 
              value="additional" 
              className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 data-[state=active]:bg-white data-[state=active]:text-black data-[state=active]:shadow-md transition-all duration-200 py-2 sm:py-3 px-2 sm:px-4 min-h-[60px] sm:min-h-[44px] text-xs sm:text-sm text-zinc-400 hover:text-white"
            >
              <FileText className="h-4 w-4 sm:h-4 sm:w-4 flex-shrink-0" />
              <span className="text-center leading-tight settings-tab-text">
                <span className="block sm:hidden">Additional</span>
                <span className="hidden sm:block">Additional Profile</span>
              </span>
            </TabsTrigger>
            <TabsTrigger 
              value="security" 
              className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 data-[state=active]:bg-white data-[state=active]:text-black data-[state=active]:shadow-md transition-all duration-200 py-2 sm:py-3 px-2 sm:px-4 min-h-[60px] sm:min-h-[44px] text-xs sm:text-sm text-zinc-400 hover:text-white"
            >
              <Shield className="h-4 w-4 sm:h-4 sm:w-4 flex-shrink-0" />
              <span className="text-center leading-tight settings-tab-text">
                <span className="block sm:hidden">Security</span>
                <span className="hidden sm:block">Security & Privacy</span>
              </span>
            </TabsTrigger>
            <TabsTrigger 
              value="billing" 
              className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 data-[state=active]:bg-white data-[state=active]:text-black data-[state=active]:shadow-md transition-all duration-200 py-2 sm:py-3 px-2 sm:px-4 min-h-[60px] sm:min-h-[44px] text-xs sm:text-sm text-zinc-400 hover:text-white"
            >
              <CreditCard className="h-4 w-4 sm:h-4 sm:w-4 flex-shrink-0" />
              <span className="text-center leading-tight settings-tab-text">
                <span className="block sm:hidden">Billing</span>
                <span className="hidden sm:block">Billing & Addresses</span>
              </span>
            </TabsTrigger>
          </TabsList>

          {/* Profile & Notifications Tab */}
          <TabsContent value="profile" className="space-y-6">
            {/* View Profile Preview Button */}
            <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-1">Preview Your Profile</h3>
                    <p className="text-sm text-zinc-400">
                      See how your profile appears to clients and edit it directly
                    </p>
                  </div>
                  <Button
                    onClick={() => router.push('/provider-dashboard/profile-preview')}
                    className="bg-white text-black hover:bg-zinc-200 rounded-2xl"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Profile Preview
                  </Button>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Profile Information */}
              <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                  <div>
                    <CardTitle className="text-xl font-semibold text-white">Profile Information</CardTitle>
                    <CardDescription className="text-zinc-400">
                      Your professional profile and contact details
                    </CardDescription>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex items-center gap-2 border-white/10 text-white hover:bg-white/10"
                    onClick={() => toggleEditMode('profile')}
                  >
                    {editMode.profile ? (
                      <>
                        <XCircle className="h-4 w-4" />
                        Cancel
                      </>
                    ) : (
                      <>
                        <Edit className="h-4 w-4" />
                        Edit Profile
                      </>
                    )}
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Profile Picture */}
                  <div className="flex flex-col items-center gap-4 pb-4 border-b border-white/10">
                    <div className="relative">
                      <Avatar className="h-32 w-32 border-4 border-white/20 shadow-lg">
                        <AvatarImage 
                          src={imagePreview || profileData?.image || profileData?.providerProfile?.profileImageUrl || session?.user?.image || ""} 
                          alt={profileData?.name || "Profile"} 
                        />
                        <AvatarFallback className="bg-white/10 text-white border border-white/10 text-3xl font-semibold">
                          {profileData?.name?.charAt(0)?.toUpperCase() || session?.user?.name?.charAt(0)?.toUpperCase() || "P"}
                        </AvatarFallback>
                      </Avatar>
                      {uploadingImage && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full">
                          <Loader2 className="h-8 w-8 animate-spin text-white" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 w-full max-w-xs">
                      <label className="flex-1 cursor-pointer">
                        <input
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/webp"
                          onChange={handleFileChange}
                          className="hidden"
                          disabled={uploadingImage}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full flex items-center justify-center gap-2 border-white/10 text-white hover:bg-white/10"
                          disabled={uploadingImage}
                          asChild
                        >
                          <span>
                            <Upload className="h-4 w-4" />
                            {profileData?.image || profileData?.providerProfile?.profileImageUrl ? 'Change Photo' : 'Upload Photo'}
                          </span>
                        </Button>
                      </label>
                      {(profileData?.image || profileData?.providerProfile?.profileImageUrl) && (
                        <Button
                          type="button"
                          variant="outline"
                          className="flex items-center justify-center gap-2 text-red-400 hover:text-red-300 hover:bg-red-500/20 border-red-500/30"
                          onClick={handleImageDelete}
                          disabled={uploadingImage}
                        >
                          <Trash2 className="h-4 w-4" />
                          Remove
                        </Button>
                      )}
                    </div>
                    <p className="text-xs text-zinc-500 text-center">
                      Recommended: Square image, at least 400x400px. Max size: 5MB
                    </p>
                  </div>

                  {/* Basic Information */}
                  <div className="space-y-3">
                    {editMode.profile ? (
                      <>
                        <div>
                          <label className="text-sm font-medium text-white">Full Name</label>
                          <input
                            type="text"
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                            value={editFormData.profile.name}
                            onChange={(e) => updateProfileFormData('name', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium text-white">Phone Number</label>
                          <input
                            type="tel"
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                            value={editFormData.profile.phone}
                            onChange={(e) => updateProfileFormData('phone', e.target.value)}
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex justify-between items-center p-3 bg-white/5 border border-white/10 rounded-lg">
                          <span className="text-sm text-zinc-400">Full Name</span>
                          <span className="font-medium text-white">
                            {profileData?.name || (
                              <span className="text-red-400 flex items-center gap-1">
                                <XCircle className="h-4 w-4" />
                                Required
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white/5 border border-white/10 rounded-lg">
                          <span className="text-sm text-zinc-400">Email Address</span>
                          <span className="font-medium text-white">
                            {profileData?.email || (
                              <span className="text-red-400 flex items-center gap-1">
                                <XCircle className="h-4 w-4" />
                                Required
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                          <span className="text-sm text-zinc-400">Phone Number</span>
                          <span className="font-medium text-white">
                            {profileData?.phone || profileData?.providerProfile?.mobileNumber || (
                              <span className="text-red-400 flex items-center gap-1">
                                <XCircle className="h-4 w-4" />
                                Required
                              </span>
                            )}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Professional Information */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-medium text-zinc-400">Professional Information</h4>
                    {editMode.profile ? (
                      <>
                        <div>
                          <label className="text-sm font-medium text-white">Core Capability</label>
                          <input
                            type="text"
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                            value={editFormData.profile.coreCapability}
                            onChange={(e) => updateProfileFormData('coreCapability', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium text-white">Positioning Statement</label>
                          <textarea
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                            rows={3}
                            value={editFormData.profile.positioningStatement}
                            onChange={(e) => updateProfileFormData('positioningStatement', e.target.value)}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-sm font-medium text-white">Min Rate ($/hr)</label>
                            <input
                              type="number"
                              className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                              value={editFormData.profile.rateRange.min}
                              onChange={(e) => updateProfileFormData('rateRange', { ...editFormData.profile.rateRange, min: parseInt(e.target.value) || 0 })}
                            />
                          </div>
                          <div>
                            <label className="text-sm font-medium text-white">Max Rate ($/hr)</label>
                            <input
                              type="number"
                              className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                              value={editFormData.profile.rateRange.max}
                              onChange={(e) => updateProfileFormData('rateRange', { ...editFormData.profile.rateRange, max: parseInt(e.target.value) || 0 })}
                            />
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                          <span className="text-sm text-zinc-400">Core Capability</span>
                          <span className="font-medium text-white">
                            {profileData?.providerProfile?.coreCapability || (
                              <span className="text-red-400 flex items-center gap-1">
                                <XCircle className="h-4 w-4" />
                                Required
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                          <span className="text-sm text-zinc-400">Positioning Statement</span>
                          <span className="font-medium text-white max-w-xs truncate">
                            {profileData?.providerProfile?.positioningStatement || (
                              <span className="text-red-400 flex items-center gap-1">
                                <XCircle className="h-4 w-4" />
                                Required
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                          <span className="text-sm text-zinc-400">Rate Range</span>
                          <span className="font-medium text-white">
                            {(() => {
                              const rateRange = profileData?.providerProfile?.rateRange;
                              if (!rateRange) return (
                                <span className="text-red-400 flex items-center gap-1">
                                  <XCircle className="h-4 w-4" />
                                  Required
                                </span>
                              );
                              
                              let rateData;
                              if (typeof rateRange === 'string') {
                                try {
                                  rateData = JSON.parse(rateRange);
                                } catch {
                                  return "Invalid format";
                                }
                              } else {
                                rateData = rateRange;
                              }
                              
                              if (rateData && typeof rateData === 'object' && 'min' in rateData && 'max' in rateData && 'currency' in rateData) {
                                const currency = rateData.currency || 'USD';
                                const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : currency;
                                return `${symbol}${rateData.min}-${symbol}${rateData.max}/hour`;
                              }
                              
                              return "Invalid format";
                            })()}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Specialities and Expertise */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-medium text-zinc-400">Sub-Specialities</h4>
                    <div className="flex flex-wrap gap-2">
                      {(() => {
                        const specialities = profileData?.providerProfile?.subSpecialities;
                        if (!specialities || specialities.length === 0) {
                          return (
                            <span className="text-red-400 flex items-center gap-1">
                              <XCircle className="h-4 w-4" />
                              Required
                            </span>
                          );
                        }
                        
                        return specialities.map((speciality, index) => (
                          <Badge key={index} variant="secondary" className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                            {speciality}
                          </Badge>
                        ));
                      })()}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-sm font-medium text-zinc-400">Industry Expertise</h4>
                    <div className="flex flex-wrap gap-2">
                      {(() => {
                        const industries = profileData?.providerProfile?.industryExpertise;
                        if (!industries || industries.length === 0) {
                          return (
                            <span className="text-red-400 flex items-center gap-1">
                              <XCircle className="h-4 w-4" />
                              Required
                            </span>
                          );
                        }
                        
                        return industries.map((industry, index) => (
                          <Badge key={index} variant="secondary" className="bg-purple-500/20 text-purple-300 border-purple-500/30">
                            {industry}
                          </Badge>
                        ));
                      })()}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-sm font-medium text-zinc-400">Languages</h4>
                    <div className="flex flex-wrap gap-2">
                      {(() => {
                        const languages = profileData?.providerProfile?.languages;
                        if (!languages || languages.length === 0) {
                          return (
                            <span className="text-red-400 flex items-center gap-1">
                              <XCircle className="h-4 w-4" />
                              Required
                            </span>
                          );
                        }
                        
                        return languages.map((language, index) => (
                          <Badge key={index} variant="outline" className="border-green-500/30 text-green-300 bg-green-500/10">
                            {language}
                          </Badge>
                        ));
                      })()}
                    </div>
                  </div>
                  
                  {/* Save Button for Profile */}
                  {editMode.profile && (
                    <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                      <Button 
                        variant="outline" 
                        className="border-white/10 text-white hover:bg-white/10"
                        onClick={() => cancelEdit('profile')}
                      >
                        Cancel
                      </Button>
                      <Button 
                        className="bg-white text-black hover:bg-zinc-200 rounded-2xl"
                        onClick={() => handleSaveSettings("Profile & Notification")}
                        disabled={isSaving}
                      >
                        {isSaving ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="h-4 w-4 mr-2" />
                            Save Changes
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Notification Settings */}
              <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl opacity-60">
                <CardHeader>
                  <CardTitle className="text-xl font-semibold flex items-center gap-2">
                    <Bell className="h-5 w-5 text-gray-400" />
                    Notification Preferences
                    <Badge variant="secondary" className="ml-2 bg-zinc-900/50 text-zinc-400">
                      Coming Soon
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    Push notification preferences will be available soon
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    <h3 className="font-semibold text-zinc-500 flex items-center gap-2">
                      <Mail className="h-4 w-4 text-gray-400" />
                      Email Notifications
                    </h3>
                    <div className="space-y-3">
                      {Object.entries(notificationSettings).map(([key, value]) => (
                        <div key={key} className="flex items-center justify-between p-3 bg-zinc-900/50 rounded-lg">
                          <div>
                            <p className="font-medium text-zinc-500">
                              {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                            </p>
                            <p className="text-sm text-gray-400">
                              {key.includes('email') ? 'Receive email notifications' : 
                               key.includes('sms') ? 'Receive SMS notifications' : 
                               key.includes('push') ? 'Receive push notifications' : 
                               'Get notified about updates'}
                            </p>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled
                            className="bg-zinc-800/50 text-zinc-400 border-white/10 cursor-not-allowed"
                          >
                            {value ? "Enabled" : "Disabled"}
                          </Button>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 p-4 bg-blue-500/20 border border-blue-500/30 rounded-lg">
                      <div className="flex items-center gap-2 text-blue-300">
                        <Clock className="h-4 w-4" />
                        <span className="text-sm font-medium text-white">Feature in Development</span>
                      </div>
                      <p className="text-sm text-blue-300 mt-1">
                        We're working on implementing push notifications and advanced notification preferences. 
                        This feature will be available in a future update.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Additional Profile Tab */}
          <TabsContent value="additional" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Bio & Basic Information */}
              <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="text-xl font-semibold text-white flex items-center gap-2">
              <User className="h-5 w-5 text-blue-400" />
              Bio & Basic Information
            </CardTitle>
            <CardDescription className="text-zinc-400">
              Tell clients about yourself and your professional background
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="flex items-center gap-2 border-white/10 text-white hover:bg-white/10"
            onClick={() => toggleEditMode('bio')}
          >
            {editMode.bio ? (
              <>
                <XCircle className="h-4 w-4" />
                Cancel
              </>
            ) : (
              <>
                <Edit className="h-4 w-4" />
                Edit
              </>
            )}
          </Button>
        </CardHeader>
                <CardContent className="space-y-4">
                  {editMode.bio ? (
                    <div className="space-y-3">
                      <div>
                        <label className="text-sm font-medium text-white">Professional Bio</label>
                        <textarea
                          className="mt-1 w-full p-3 bg-zinc-800/50 text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                          rows={4}
                          placeholder="Tell clients about your professional background, expertise, and what makes you unique..."
                          value={editFormData.additional.bio}
                          onChange={(e) => updateAdditionalFormData('bio', e.target.value)}
                        />
                        <p className="text-xs text-zinc-500 mt-1">This will be displayed on your public profile</p>
                      </div>
                      

                      
                      <div>
                        <label className="text-sm font-medium text-white">Primary Expertise</label>
                        <input
                          type="text"
                          className="mt-1 w-full p-3 bg-zinc-800/50 text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                          placeholder="e.g., Digital Marketing, Software Development, Business Strategy"
                          value={editFormData.additional.expertise}
                          onChange={(e) => updateAdditionalFormData('expertise', e.target.value)}
                        />
                      </div>
                      
                      <div>
                        <label className="text-sm font-medium text-white">Years of Experience</label>
                        <input
                          type="number"
                          min="0"
                          className="mt-1 w-full p-3 bg-zinc-800/50 text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                          placeholder="5"
                          value={editFormData.additional.yearsOfExperience}
                          onChange={(e) => updateAdditionalFormData('yearsOfExperience', parseInt(e.target.value) || 0)}
                        />
                      </div>
                      
                      <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                        <Button
                          variant="outline"
                          className="border-white/10 text-white hover:bg-white/10"
                          onClick={() => setEditMode(prev => ({ ...prev, bio: false }))}
                        >
                          Cancel
                        </Button>
                        <Button
                          className="bg-white text-black hover:bg-zinc-200 rounded-2xl"
                          onClick={() => handleSaveSettings("Bio")}
                          disabled={isSaving}
                        >
                          {isSaving ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Save className="h-4 w-4 mr-2" />
                              Save Changes
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                        <span className="text-sm text-zinc-400">Professional Bio</span>
                        <span className="font-medium text-white">
                          {profileData?.providerProfile?.bio ? (
                            <span className="text-green-400 flex items-center gap-1">
                              <CheckCircle className="h-4 w-4" />
                              Added
                            </span>
                          ) : (
                            <span className="text-red-400 flex items-center gap-1">
                              <XCircle className="h-4 w-4" />
                              Required
                            </span>
                          )}
                        </span>
                      </div>

                      <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                        <span className="text-sm text-zinc-400">Primary Expertise</span>
                        <span className="font-medium text-white">
                          {profileData?.providerProfile?.expertise ? (
                            <span className="text-green-400 flex items-center gap-1">
                              <CheckCircle className="h-4 w-4" />
                              {profileData.providerProfile.expertise}
                            </span>
                          ) : (
                            <span className="text-red-400 flex items-center gap-1">
                              <XCircle className="h-4 w-4" />
                              Required
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                        <span className="text-sm text-zinc-400">Years of Experience</span>
                        <span className="font-medium text-white">
                          {profileData?.providerProfile?.yearsOfExperience ? (
                            <span className="text-green-400 flex items-center gap-1">
                              <CheckCircle className="h-4 w-4" />
                              {profileData.providerProfile.yearsOfExperience} years
                            </span>
                          ) : (
                            <span className="text-red-400 flex items-center gap-1">
                              <XCircle className="h-4 w-4" />
                              Required
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Work Experience */}
              <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                  <div>
                    <CardTitle className="text-xl font-semibold text-white flex items-center gap-2">
                      <Briefcase className="h-5 w-5 text-green-400" />
                      Work Experience
                    </CardTitle>
                    <CardDescription className="text-zinc-400">
                      Add your relevant work experience and achievements
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2 border-white/10 text-white hover:bg-white/10"
                    onClick={() => toggleEditMode('workExperience')}
                  >
                    {editMode.workExperience ? (
                      <>
                        <XCircle className="h-4 w-4" />
                        Cancel
                      </>
                    ) : (
                      <>
                        <Edit className="h-4 w-4" />
                        Edit
                      </>
                    )}
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {editMode.workExperience ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-medium text-white">Experience Entries</h4>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex items-center gap-2 border-white/10 text-white hover:bg-white/10"
                          onClick={addCareerHighlight}
                        >
                          <Plus className="h-4 w-4" />
                          Add Experience
                        </Button>
                      </div>
                      
                      <div className="space-y-3">
                        {(() => {
                          const experience = editFormData.additional.careerHighlights;
                          if (!experience || experience.length === 0) {
                            return (
                              <div className="text-center py-8 text-zinc-500">
                                <Briefcase className="h-12 w-12 mx-auto mb-3 text-zinc-500" />
                                <p className="text-white">No work experience added yet</p>
                                <p className="text-sm text-zinc-400">Add your professional experience to showcase your expertise</p>
                              </div>
                            );
                          }
                          
                          return experience.map((exp, index) => (
                            <div key={index} className="p-4 border border-white/10 rounded-lg">
                              <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="text-xs font-medium text-zinc-400">Company</label>
                                    <input
                                      type="text"
                                      className="mt-1 w-full p-2 bg-zinc-800/50 text-white border border-white/10 rounded-md text-sm"
                                      placeholder="Company Name"
                                      value={exp.company}
                                      onChange={(e) => updateCareerHighlight(index, 'company', e.target.value)}
                                    />
                                  </div>
                                  <div>
                                    <label className="text-xs font-medium text-zinc-400">Position</label>
                                    <input
                                      type="text"
                                      className="mt-1 w-full p-2 bg-zinc-800/50 text-white border border-white/10 rounded-md text-sm"
                                      placeholder="Position"
                                      value={exp.position}
                                      onChange={(e) => updateCareerHighlight(index, 'position', e.target.value)}
                                    />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="text-xs font-medium text-zinc-400">Start Date</label>
                                    <input
                                      type="month"
                                      className="mt-1 w-full p-2 bg-zinc-800/50 text-white border border-white/10 rounded-md text-sm"
                                      value={exp.startDate}
                                      max={new Date().toISOString().slice(0, 7)}
                                      onChange={(e) => updateCareerHighlight(index, 'startDate', e.target.value)}
                                    />
                                    {exp.startDate && exp.startDate > new Date().toISOString().slice(0, 7) && (
                                      <p className="text-xs text-red-400 mt-1">Start date cannot be in the future</p>
                                    )}
                                  </div>
                                  <div>
                                    <label className="text-xs font-medium text-zinc-400">End Date</label>
                                    <input
                                      type="month"
                                      className="mt-1 w-full p-2 bg-zinc-800/50 text-white border border-white/10 rounded-md text-sm"
                                      placeholder="Present"
                                      value={exp.endDate}
                                      min={exp.startDate}
                                      max={new Date().toISOString().slice(0, 7)}
                                      onChange={(e) => updateCareerHighlight(index, 'endDate', e.target.value)}
                                    />
                                    {exp.endDate && exp.startDate && exp.endDate < exp.startDate && (
                                      <p className="text-xs text-red-400 mt-1">End date cannot be before start date</p>
                                    )}
                                    {exp.endDate && exp.endDate > new Date().toISOString().slice(0, 7) && (
                                      <p className="text-xs text-red-400 mt-1">End date cannot be in the future</p>
                                    )}
                                  </div>
                                </div>
                                <div>
                                  <label className="text-xs font-medium text-zinc-400">Description</label>
                                  <textarea
                                    className="mt-1 w-full p-2 border border-white/10 rounded-md text-sm"
                                    rows={3}
                                    placeholder="Describe your role and achievements..."
                                    value={exp.description}
                                    onChange={(e) => updateCareerHighlight(index, 'description', e.target.value)}
                                  />
                                </div>
                                <div className="flex justify-end">
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="text-red-400 hover:text-red-700"
                                    onClick={() => removeCareerHighlight(index)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                      
                      <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                        <Button
                          variant="outline"
                          className="border-white/10 text-white hover:bg-white/10"
                          onClick={() => setEditMode(prev => ({ ...prev, workExperience: false }))}
                        >
                          Cancel
                        </Button>
                        <Button
                          className="bg-white text-black hover:bg-zinc-200 rounded-2xl"
                          onClick={() => handleSaveSettings("Work Experience")}
                          disabled={isSaving}
                        >
                          {isSaving ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Save className="h-4 w-4 mr-2" />
                              Save Changes
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                        <span className="text-sm text-zinc-400">Work Experience</span>
                        <span className="font-medium">
                          {(() => {
                            const experience = profileData?.providerProfile?.experience;
                            if (!experience || !Array.isArray(experience) || experience.length === 0) {
                              return (
                                <span className="text-red-400 flex items-center gap-1">
                                  <XCircle className="h-4 w-4" />
                                  Required
                                </span>
                              );
                            }
                            const companyNames = experience.map((exp: any, index: number) => 
                              exp.company || `Experience ${index + 1}`
                            );
                            
                            // Show up to 2 company names, then show count if more
                            const displayText = companyNames.length <= 2 
                              ? companyNames.join(", ")
                              : `${companyNames.slice(0, 2).join(", ")} +${companyNames.length - 2} more`;
                            
                            return (
                              <span className="text-green-600 flex items-center gap-1">
                                <CheckCircle className="h-4 w-4" />
                                <span className="max-w-xs truncate" title={companyNames.join(", ")}>
                                  {displayText}
                                </span>
                              </span>
                            );
                          })()}
                        </span>
                      </div>
                      {(() => {
                        const experience = profileData?.providerProfile?.experience;
                        if (!experience || !Array.isArray(experience) || experience.length === 0) {
                          return (
                            <div className="text-center py-6 text-zinc-500">
                              <Briefcase className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                              <p className="text-sm text-white">No work experience added yet</p>
                              <p className="text-xs text-zinc-400">Add your professional experience to showcase your expertise</p>
                            </div>
                          );
                        }
                        
                        return experience.slice(0, 2).map((exp, index) => (
                          <div key={index} className="p-3 border border-white/10 rounded-lg">
                            <div className="flex-1">
                              <h5 className="font-medium text-white text-sm">{exp.company || "Company Name"}</h5>
                              <p className="text-xs text-zinc-400">{exp.position || "Position"}</p>
                              <p className="text-xs text-zinc-500">{exp.startDate} - {exp.endDate || "Present"}</p>
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Projects */}
              <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                  <div>
                    <CardTitle className="text-xl font-semibold text-white flex items-center gap-2">
                      <Target className="h-5 w-5 text-indigo-400" />
                      Projects & Portfolio
                    </CardTitle>
                    <CardDescription className="text-zinc-400">
                      Showcase your key projects and their outcomes
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2 border-white/10 text-white hover:bg-white/10"
                    onClick={() => toggleEditMode('projects')}
                  >
                    {editMode.projects ? (
                      <>
                        <XCircle className="h-4 w-4" />
                        Cancel
                      </>
                    ) : (
                      <>
                        <Edit className="h-4 w-4" />
                        Edit
                      </>
                    )}
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {editMode.projects ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-medium text-white">Project Entries</h4>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex items-center gap-2 border-white/10 text-white hover:bg-white/10"
                          onClick={addProjectDetail}
                        >
                          <Plus className="h-4 w-4" />
                          Add Project
                        </Button>
                      </div>
                      
                      <div className="space-y-3">
                        {(() => {
                          const projects = editFormData.additional.projectDetails;
                          if (!projects || projects.length === 0) {
                            return (
                              <div className="text-center py-8 text-zinc-500">
                                <Target className="h-12 w-12 mx-auto mb-3 text-zinc-500" />
                                <p className="text-white">No projects added yet</p>
                                <p className="text-sm text-zinc-400">Add your key projects to showcase your expertise</p>
                              </div>
                            );
                          }
                          
                          return projects.map((project, index) => (
                            <div key={index} className="p-4 border border-white/10 rounded-lg">
                              <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="text-xs font-medium text-zinc-400">Project Name</label>
                                    <input
                                      type="text"
                                      className="mt-1 w-full p-2 bg-zinc-800/50 text-white border border-white/10 rounded-md text-sm"
                                      placeholder="Project Name"
                                      value={project.projectName}
                                      onChange={(e) => updateProjectDetail(index, 'projectName', e.target.value)}
                                    />
                                  </div>
                                  <div>
                                    <label className="text-xs font-medium text-zinc-400">Client</label>
                                    <input
                                      type="text"
                                      className="mt-1 w-full p-2 bg-zinc-800/50 text-white border border-white/10 rounded-md text-sm"
                                      placeholder="Client Name"
                                      value={project.client}
                                      onChange={(e) => updateProjectDetail(index, 'client', e.target.value)}
                                    />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="text-xs font-medium text-zinc-400">Start Date</label>
                                    <input
                                      type="month"
                                      className="mt-1 w-full p-2 bg-zinc-800/50 text-white border border-white/10 rounded-md text-sm"
                                      value={project.startDate}
                                      max={new Date().toISOString().slice(0, 7)}
                                      onChange={(e) => updateProjectDetail(index, 'startDate', e.target.value)}
                                    />
                                    {project.startDate && project.startDate > new Date().toISOString().slice(0, 7) && (
                                      <p className="text-xs text-red-400 mt-1">Start date cannot be in the future</p>
                                    )}
                                  </div>
                                  <div>
                                    <label className="text-xs font-medium text-zinc-400">End Date</label>
                                    <input
                                      type="month"
                                      className="mt-1 w-full p-2 bg-zinc-800/50 text-white border border-white/10 rounded-md text-sm"
                                      placeholder="Present"
                                      value={project.endDate}
                                      min={project.startDate}
                                      max={new Date().toISOString().slice(0, 7)}
                                      onChange={(e) => updateProjectDetail(index, 'endDate', e.target.value)}
                                    />
                                    {project.endDate && project.startDate && project.endDate < project.startDate && (
                                      <p className="text-xs text-red-400 mt-1">End date cannot be before start date</p>
                                    )}
                                    {project.endDate && project.endDate > new Date().toISOString().slice(0, 7) && (
                                      <p className="text-xs text-red-400 mt-1">End date cannot be in the future</p>
                                    )}
                                  </div>
                                </div>
                                <div>
                                  <label className="text-xs font-medium text-zinc-400">Description</label>
                                  <textarea
                                    className="mt-1 w-full p-2 border border-white/10 rounded-md text-sm"
                                    rows={3}
                                    placeholder="Describe the project and your role..."
                                    value={project.description}
                                    onChange={(e) => updateProjectDetail(index, 'description', e.target.value)}
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="text-xs font-medium text-zinc-400">Technologies</label>
                                    <input
                                      type="text"
                                      className="mt-1 w-full p-2 bg-zinc-800/50 text-white border border-white/10 rounded-md text-sm"
                                      placeholder="e.g., React, Node.js, AWS"
                                      value={project.technologies}
                                      onChange={(e) => updateProjectDetail(index, 'technologies', e.target.value)}
                                    />
                                  </div>
                                  <div>
                                    <label className="text-xs font-medium text-zinc-400">Outcomes</label>
                                    <input
                                      type="text"
                                      className="mt-1 w-full p-2 bg-zinc-800/50 text-white border border-white/10 rounded-md text-sm"
                                      placeholder="e.g., 50% increase in efficiency"
                                      value={project.outcomes}
                                      onChange={(e) => updateProjectDetail(index, 'outcomes', e.target.value)}
                                    />
                                  </div>
                                </div>
                                <div className="flex justify-end">
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="text-red-400 hover:text-red-700"
                                    onClick={() => removeProjectDetail(index)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                      
                      <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                        <Button
                          variant="outline"
                          className="border-white/10 text-white hover:bg-white/10"
                          onClick={() => setEditMode(prev => ({ ...prev, projects: false }))}
                        >
                          Cancel
                        </Button>
                        <Button
                          className="bg-white text-black hover:bg-zinc-200 rounded-2xl"
                          onClick={() => handleSaveSettings("Projects")}
                          disabled={isSaving}
                        >
                          {isSaving ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Save className="h-4 w-4 mr-2" />
                              Save Changes
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                        <span className="text-sm text-zinc-400">Projects & Portfolio</span>
                        <span className="font-medium">
                          {(() => {
                            const projects = profileData?.providerProfile?.projectDetails;
                            console.log("Projects Display - Current data:", {
                              projects,
                              isArray: Array.isArray(projects),
                              length: projects?.length,
                              profileData: profileData?.providerProfile
                            });
                            
                            if (!projects || !Array.isArray(projects) || projects.length === 0) {
                              return (
                                <span className="text-red-400 flex items-center gap-1">
                                  <XCircle className="h-4 w-4" />
                                  Required
                                </span>
                              );
                            }
                            const projectNames = projects.map((project: any, index: number) => 
                              project.projectName || `Project ${index + 1}`
                            );
                            
                            // Show up to 2 project names, then show count if more
                            const displayText = projectNames.length <= 2 
                              ? projectNames.join(", ")
                              : `${projectNames.slice(0, 2).join(", ")} +${projectNames.length - 2} more`;
                            
                            return (
                              <span className="text-green-600 flex items-center gap-1">
                                <CheckCircle className="h-4 w-4" />
                                <span className="max-w-xs truncate" title={projectNames.join(", ")}>
                                  {displayText}
                                </span>
                              </span>
                            );
                          })()}
                        </span>
                      </div>
                      {(() => {
                        const projects = profileData?.providerProfile?.projectDetails;
                        if (!projects || !Array.isArray(projects) || projects.length === 0) {
                          return (
                            <div className="text-center py-6 text-zinc-500">
                              <Target className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                              <p className="text-sm">No projects added yet</p>
                              <p className="text-xs">Add your key projects to showcase your expertise</p>
                            </div>
                          );
                        }
                        
                        return projects.slice(0, 2).map((project, index) => (
                          <div key={index} className="p-3 border border-white/10 rounded-lg">
                            <div className="flex-1">
                              <h5 className="font-medium text-white text-sm">{project.projectName || "Project Name"}</h5>
                              <p className="text-xs text-zinc-400">Client: {project.client || "Client Name"}</p>
                              <p className="text-xs text-zinc-500">{project.startDate} - {project.endDate || "Present"}</p>
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Social Links & Media */}
              <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                  <div>
                    <CardTitle className="text-xl font-semibold text-white flex items-center gap-2">
                      <Globe className="h-5 w-5 text-purple-400" />
                      Social Links & Media
                    </CardTitle>
                    <CardDescription className="text-zinc-400">
                      Add your professional social media profiles and portfolio links
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2 border-white/10 text-white hover:bg-white/10"
                    onClick={() => toggleEditMode('socials')}
                  >
                    {editMode.socials ? (
                      <>
                        <XCircle className="h-4 w-4" />
                        Cancel
                      </>
                    ) : (
                      <>
                        <Edit className="h-4 w-4" />
                        Edit
                      </>
                    )}
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {editMode.socials ? (
                    <div className="space-y-3">
                      <div>
                        <label className="text-sm font-medium text-white">LinkedIn Profile</label>
                      <input
                        type="url"
                        className="mt-1 w-full p-3 bg-zinc-800/50 text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                        placeholder="https://linkedin.com/in/yourprofile"
                        value={editFormData.additional.linkedinUrl}
                        onChange={(e) => updateAdditionalFormData('linkedinUrl', e.target.value)}
                      />
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium text-white">GitHub Profile</label>
                      <input
                        type="url"
                        className="mt-1 w-full p-3 bg-zinc-800/50 text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                        placeholder="https://github.com/yourusername"
                        value={editFormData.additional.githubUrl}
                        onChange={(e) => updateAdditionalFormData('githubUrl', e.target.value)}
                      />
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium text-white">Portfolio Website</label>
                      <input
                        type="url"
                        className="mt-1 w-full p-3 bg-zinc-800/50 text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                        placeholder="https://yourportfolio.com"
                        value={editFormData.additional.portfolioUrl}
                        onChange={(e) => updateAdditionalFormData('portfolioUrl', e.target.value)}
                      />
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium text-white">Introduction Video</label>
                      <input
                        type="url"
                        className="mt-1 w-full p-3 bg-zinc-800/50 text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                        placeholder="https://youtube.com/watch?v=..."
                        value={editFormData.additional.videoUrl}
                        onChange={(e) => updateAdditionalFormData('videoUrl', e.target.value)}
                      />
                      <p className="text-xs text-zinc-500 mt-1">YouTube, Vimeo, or other video platform URL</p>
                    </div>
                    
                    <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                      <Button
                        variant="outline"
                        className="border-white/10 text-white hover:bg-white/10"
                        onClick={() => setEditMode(prev => ({ ...prev, socials: false }))}
                      >
                        Cancel
                      </Button>
                      <Button
                        className="bg-white text-black hover:bg-zinc-200 rounded-2xl"
                        onClick={() => handleSaveSettings("Social Links")}
                        disabled={isSaving}
                      >
                        {isSaving ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="h-4 w-4 mr-2" />
                            Save Changes
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                      <span className="text-sm text-zinc-400">LinkedIn Profile</span>
                      <span className="font-medium">
                        {editFormData.additional.linkedinUrl ? (
                          <span className="text-green-600 flex items-center gap-1">
                            <CheckCircle className="h-4 w-4" />
                            Added
                          </span>
                        ) : (
                          <span className="text-red-400 flex items-center gap-1">
                            <XCircle className="h-4 w-4" />
                            Not Added
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                      <span className="text-sm text-zinc-400">GitHub Profile</span>
                      <span className="font-medium">
                        {editFormData.additional.githubUrl ? (
                          <span className="text-green-600 flex items-center gap-1">
                            <CheckCircle className="h-4 w-4" />
                            Added
                          </span>
                        ) : (
                          <span className="text-red-400 flex items-center gap-1">
                            <XCircle className="h-4 w-4" />
                            Not Added
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                      <span className="text-sm text-zinc-400">Portfolio Website</span>
                      <span className="font-medium">
                        {editFormData.additional.portfolioUrl ? (
                          <span className="text-green-600 flex items-center gap-1">
                            <CheckCircle className="h-4 w-4" />
                            Added
                          </span>
                        ) : (
                          <span className="text-red-400 flex items-center gap-1">
                            <XCircle className="h-4 w-4" />
                            Not Added
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                      <span className="text-sm text-zinc-400">Introduction Video</span>
                      <span className="font-medium">
                        {editFormData.additional.videoUrl ? (
                          <span className="text-green-600 flex items-center gap-1">
                            <CheckCircle className="h-4 w-4" />
                            Added
                          </span>
                        ) : (
                          <span className="text-red-400 flex items-center gap-1">
                            <XCircle className="h-4 w-4" />
                            Not Added
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                )}
                </CardContent>
              </Card>

              {/* Skills & Certifications */}
              <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                  <div>
                    <CardTitle className="text-xl font-semibold text-white flex items-center gap-2">
                      <Award className="h-5 w-5 text-orange-400" />
                      Skills & Certifications
                    </CardTitle>
                    <CardDescription className="text-zinc-400">
                      Highlight your key skills and professional certifications
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2 border-white/10 text-white hover:bg-white/10"
                    onClick={() => toggleEditMode('certifications')}
                  >
                    {editMode.certifications ? (
                      <>
                        <XCircle className="h-4 w-4" />
                        Cancel
                      </>
                    ) : (
                      <>
                        <Edit className="h-4 w-4" />
                        Edit
                      </>
                    )}
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {editMode.certifications ? (
                    <div className="space-y-3">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-medium text-white">Key Skills</h4>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="flex items-center gap-2 border-white/10 text-white hover:bg-white/10"
                            onClick={addSkill}
                          >
                            <Plus className="h-4 w-4" />
                            Add Skill
                          </Button>
                        </div>
                        
                        {(() => {
                          const skills = editFormData.additional.skills;
                          if (!skills || skills.length === 0) {
                            return (
                              <div className="text-center py-6 text-zinc-500">
                                <Award className="h-8 w-8 mx-auto mb-2 text-zinc-500" />
                                <p className="text-sm text-white">No skills added yet</p>
                                <p className="text-xs text-zinc-400">Add your key skills and expertise</p>
                              </div>
                            );
                          }

                          return skills.map((skill, index) => (
                            <div key={index} className="flex items-center gap-3 p-3 border border-white/10 rounded-lg">
                              <input
                                type="text"
                                className="flex-1 p-2 bg-zinc-800/50 text-white border border-white/10 rounded-md text-sm"
                                placeholder="e.g., React, Python, Project Management"
                                value={skill}
                                onChange={(e) => updateSkill(index, e.target.value)}
                              />
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-red-400 hover:text-red-700"
                                onClick={() => removeSkill(index)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ));
                        })()}
                      </div>
                    
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-medium text-white">Certifications</h4>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex items-center gap-2 border-white/10 text-white hover:bg-white/10"
                          onClick={addCertification}
                        >
                          <Plus className="h-4 w-4" />
                          Add Certification
                        </Button>
                      </div>
                      
                      {(() => {
                        const certifications = editFormData.additional.certifications;
                        if (!certifications || certifications.length === 0) {
                          return (
                            <div className="text-center py-6 text-zinc-500">
                              <Award className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                              <p className="text-sm">No certifications added yet</p>
                              <p className="text-xs">Add your professional certifications</p>
                            </div>
                          );
                        }

                        return certifications.map((cert, index) => (
                          <div key={index} className="p-4 bg-black border border-white/10 rounded-lg">
                            <div className="space-y-3">
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="text-xs font-medium text-zinc-400">Certification Name</label>
                                  <input
                                    type="text"
                                    className="mt-1 w-full p-2 border border-white/10 rounded-md text-sm"
                                    placeholder="e.g., AWS Certified Solutions Architect"
                                    value={cert.name}
                                    onChange={(e) => updateCertification(index, 'name', e.target.value)}
                                  />
                                </div>
                                <div>
                                  <label className="text-xs font-medium text-zinc-400">Issuing Organization</label>
                                  <input
                                    type="text"
                                    className="mt-1 w-full p-2 border border-white/10 rounded-md text-sm"
                                    placeholder="e.g., Amazon Web Services"
                                    value={cert.issuer}
                                    onChange={(e) => updateCertification(index, 'issuer', e.target.value)}
                                  />
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="text-xs font-medium text-zinc-400">Date Obtained</label>
                                  <input
                                    type="date"
                                    className="mt-1 w-full p-2 border border-white/10 rounded-md text-sm"
                                    value={cert.dateObtained}
                                    max={new Date().toISOString().split('T')[0]}
                                    onChange={(e) => updateCertification(index, 'dateObtained', e.target.value)}
                                  />
                                  {cert.dateObtained && cert.dateObtained > new Date().toISOString().split('T')[0] && (
                                    <p className="text-xs text-red-400 mt-1">Date obtained cannot be in the future</p>
                                  )}
                                </div>
                                <div>
                                  <label className="text-xs font-medium text-zinc-400">Expiry Date (Optional)</label>
                                  <input
                                    type="date"
                                    className="mt-1 w-full p-2 border border-white/10 rounded-md text-sm"
                                    placeholder="Leave empty if no expiry"
                                    value={cert.expiryDate}
                                    min={cert.dateObtained}
                                    onChange={(e) => updateCertification(index, 'expiryDate', e.target.value)}
                                  />
                                  {cert.expiryDate && cert.dateObtained && cert.expiryDate < cert.dateObtained && (
                                    <p className="text-xs text-red-400 mt-1">Expiry date cannot be before date obtained</p>
                                  )}
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="text-xs font-medium text-zinc-400">Credential ID (Optional)</label>
                                  <input
                                    type="text"
                                    className="mt-1 w-full p-2 border border-white/10 rounded-md text-sm"
                                    placeholder="e.g., AWS-123456"
                                    value={cert.credentialId}
                                    onChange={(e) => updateCertification(index, 'credentialId', e.target.value)}
                                  />
                                </div>
                                <div>
                                  <label className="text-xs font-medium text-zinc-400">Description (Optional)</label>
                                  <input
                                    type="text"
                                    className="mt-1 w-full p-2 border border-white/10 rounded-md text-sm"
                                    placeholder="Brief description of the certification"
                                    value={cert.description}
                                    onChange={(e) => updateCertification(index, 'description', e.target.value)}
                                  />
                                </div>
                              </div>
                              <div>
                                <label className="text-xs font-medium text-zinc-400">Certification File (Optional)</label>
                                <input
                                  type="file"
                                  className="mt-1 w-full p-2 border border-white/10 rounded-md text-sm"
                                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      updateCertification(index, 'file', file);
                                    }
                                  }}
                                />
                                <p className="text-xs text-zinc-500 mt-1">Upload PDF, DOC, DOCX, JPG, PNG (max 5MB)</p>
                              </div>
                              <div className="flex justify-end">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-red-400 hover:text-red-700"
                                  onClick={() => removeCertification(index)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                    
                    <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                      <Button
                        variant="outline"
                        className="border-white/10 text-white hover:bg-white/10"
                        onClick={() => setEditMode(prev => ({ ...prev, certifications: false }))}
                      >
                        Cancel
                      </Button>
                      <Button
                        className="bg-white text-black hover:bg-zinc-200 rounded-2xl"
                        onClick={() => handleSaveSettings("Certifications")}
                        disabled={isSaving}
                      >
                        {isSaving ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="h-4 w-4 mr-2" />
                            Save Changes
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                      <span className="text-sm text-zinc-400">Key Skills</span>
                      <span className="font-medium">
                        {editFormData.additional.skills && editFormData.additional.skills.length > 0 ? (
                          <span className="text-green-600 flex items-center gap-1">
                            <CheckCircle className="h-4 w-4" />
                            {editFormData.additional.skills.length} skills
                          </span>
                        ) : (
                          <span className="text-red-400 flex items-center gap-1">
                            <XCircle className="h-4 w-4" />
                            Not Added
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                        <span className="text-sm text-zinc-400">Certifications</span>
                        <span className="font-medium">
                          {editFormData.additional.certifications && editFormData.additional.certifications.length > 0 ? (
                            <span className="text-green-600 flex items-center gap-1">
                              <CheckCircle className="h-4 w-4" />
                              {editFormData.additional.certifications.length} certifications
                            </span>
                          ) : (
                            <span className="text-red-400 flex items-center gap-1">
                              <XCircle className="h-4 w-4" />
                              Not Added
                            </span>
                          )}
                        </span>
                      </div>
                      
                      {/* Display actual certifications */}
                      {editFormData.additional.certifications && editFormData.additional.certifications.length > 0 && (
                        <div className="space-y-2">
                          {editFormData.additional.certifications.map((cert: any, index: number) => (
                            <div key={index} className="p-3 border border-white/10 rounded-lg bg-white">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <h4 className="font-medium text-white">{cert.name}</h4>
                                  <p className="text-sm text-zinc-400">{cert.issuer}</p>
                                  <div className="flex items-center gap-4 mt-1 text-xs text-zinc-500">
                                    <span>Obtained: {cert.dateObtained}</span>
                                    {cert.expiryDate && <span>Expires: {cert.expiryDate}</span>}
                                    {cert.credentialId && <span>ID: {cert.credentialId}</span>}
                                  </div>
                                  {cert.description && (
                                    <p className="text-xs text-zinc-500 mt-1">{cert.description}</p>
                                  )}
                                </div>
                                <Award className="h-5 w-5 text-orange-500 flex-shrink-0" />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
                </CardContent>
              </Card>
            </div>

                        {/* Save Button */}
            {editMode.additional && (
              <div className="flex justify-end pt-4 border-t border-white/10">
                <Button
                  className="bg-white text-black hover:bg-zinc-200 rounded-2xl"
                  onClick={() => handleSaveSettings("Additional Profile")}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            )}
          </TabsContent>

          {/* Security & Privacy Tab */}
          <TabsContent value="security" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Security Settings */}
              <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
                <CardHeader>
                  <CardTitle className="text-xl font-semibold text-white flex items-center gap-2">
                    <Shield className="h-5 w-5 text-green-400" />
                    Security Settings
                  </CardTitle>
                  <CardDescription className="text-zinc-400">
                    Manage your account security and privacy preferences
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    <h3 className="font-semibold text-white flex items-center gap-2">
                      <Shield className="h-4 w-4 text-green-400" />
                      Security Settings
                    </h3>
                    <div className="space-y-3">
                      {Object.entries(securitySettings).map(([key, value]) => {
                        if (key === 'sessionTimeout' || key === 'activeSessions') return null;
                        return (
                          <div key={key} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                            <div>
                              <p className="font-medium text-white">
                                {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                              </p>
                              <p className="text-sm text-zinc-400">
                                {key === 'twoFactorEnabled' ? 'Add an extra layer of security' :
                                 key === 'loginAlerts' ? 'Get notified of new login attempts' :
                                 key === 'deviceManagement' ? 'Manage your active devices' :
                                 'Security feature'}
                              </p>
                            </div>
                            <Button
                              variant={value ? "default" : "outline"}
                              size="sm"
                              onClick={() => toggleSecuritySetting(key as keyof SecuritySettings)}
                              className={value ? "bg-white text-black hover:bg-zinc-200 rounded-2xl" : "border-white/10 text-white hover:bg-white/10"}
                            >
                              {value ? "Enabled" : "Disabled"}
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Privacy Settings */}
              <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
                <CardHeader>
                  <CardTitle className="text-xl font-semibold text-white flex items-center gap-2">
                    <Shield className="h-4 w-4 text-green-400" />
                    Privacy Settings
                  </CardTitle>
                  <CardDescription className="text-zinc-400">
                    Control your privacy and data sharing preferences
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                      <div>
                        <p className="font-medium text-white">Profile Visibility</p>
                        <p className="text-sm text-zinc-400">Control who can see your profile</p>
                      </div>
                      <Badge variant="secondary" className="bg-green-500/20 text-green-300 border-green-500/30">
                        Public
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                      <div>
                        <p className="font-medium text-white">Contact Information</p>
                        <p className="text-sm text-zinc-400">Manage contact info visibility</p>
                      </div>
                      <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                        Clients Only
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                      <div>
                        <p className="font-medium text-white">Analytics Sharing</p>
                        <p className="text-sm text-zinc-400">Share usage data for improvements</p>
                      </div>
                      <Badge variant="secondary" className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                        Enabled
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Billing & Addresses Tab */}
          <TabsContent value="billing" className="space-y-6">
              <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                  <div>
                  <CardTitle className="text-xl font-semibold text-white">Banking & Billing Details</CardTitle>
                    <CardDescription className="text-zinc-400">
                    Update your personal information, address, and bank details for receiving payments
                    </CardDescription>
                  </div>
                <div className="flex gap-2">
                  {!editMode.billing ? (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex items-center gap-2 border-red-500/50 text-red-400 hover:bg-red-500/10 hover:text-red-300"
                      onClick={() => {
                        if (billingData.bankInfo.accountNumber) {
                          handleReAddBanking();
                        } else {
                          toggleEditMode('billing');
                        }
                      }}
                    >
                      <RotateCcw className="h-4 w-4" />
                      {billingData.bankInfo.accountNumber ? "Re-add Details" : "Add Banking Details"}
                    </Button>
                  ) : (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex items-center gap-2 border-white/10 text-white hover:bg-white/10"
                      onClick={() => {
                        cancelEdit('billing');
                      }}
                    >
                      <XCircle className="h-4 w-4" />
                      Cancel
                    </Button>
                  )}
                </div>
                </CardHeader>
              <CardContent className="space-y-6">
                    {editMode.billing ? (
                  <div className="space-y-6">
                    {/* Section 1: Personal Information First */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-white border-b border-white/10 pb-2">Personal Information</h3>
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label className="text-sm font-medium text-white">Account Holder Name *</label>
                          <input
                            type="text"
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                            value={editFormData.billing.bankInfo.accountHolder || ""}
                            onChange={(e) => updateBankInfoFormData('accountHolder', e.target.value)}
                            placeholder="Enter account holder name as per bank records"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium text-white">PAN Number *</label>
                          <input
                            type="text"
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20 uppercase"
                            value={billingData.taxInfo?.pan || ""}
                            onChange={(e) => {
                              const pan = e.target.value.toUpperCase().slice(0, 10);
                              setBillingData(prev => ({
                                ...prev,
                                taxInfo: { ...prev.taxInfo, pan }
                              }));
                            }}
                            placeholder="ABCDE1234F"
                            maxLength={10}
                          />
                          <p className="text-xs text-zinc-500 mt-1">10-character PAN (e.g., ABCDE1234F). Required for TDS compliance.</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-white">Business Name</label>
                          <input
                            type="text"
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                            value={billingData.taxInfo?.businessName || ""}
                            onChange={(e) => {
                              setBillingData(prev => ({
                                ...prev,
                                taxInfo: { ...prev.taxInfo, businessName: e.target.value }
                              }));
                            }}
                            placeholder="Enter business name (if applicable)"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium text-white">Business Type</label>
                          <select
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                            value={billingData.taxInfo?.businessType || ""}
                            onChange={(e) => {
                              setBillingData(prev => ({
                                ...prev,
                                taxInfo: { ...prev.taxInfo, businessType: e.target.value }
                              }));
                            }}
                          >
                            <option value="" className="bg-zinc-800 text-white">Select Business Type</option>
                            {["Individual", "Sole Proprietorship", "Partnership", "LLP (Limited Liability Partnership)", "Private Limited", "Public Limited", "HUF (Hindu Undivided Family)", "Other"].map((type) => (
                              <option key={type} value={type} className="bg-zinc-800 text-white">{type}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-white">GSTIN (Optional)</label>
                          <input
                            type="text"
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20 uppercase"
                            value={billingData.taxInfo?.gstin || ""}
                            onChange={(e) => {
                              const gstin = e.target.value.toUpperCase().slice(0, 15);
                              setBillingData(prev => ({
                                ...prev,
                                taxInfo: { ...prev.taxInfo, gstin }
                              }));
                            }}
                            placeholder="22AAAAA0000A1Z5"
                            maxLength={15}
                          />
                          <p className="text-xs text-zinc-500 mt-1">15-character GSTIN (required only if registered for GST)</p>
                        </div>
                      </div>
                    </div>

                    {/* Section 2: Address and Billing Details Together */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-white border-b border-white/10 pb-2">Address & Bank Details</h3>
                      <div className="grid gap-4 md:grid-cols-2">
                        {/* Billing Address Fields */}
                        <div>
                          <label className="text-sm font-medium text-white">Street Address *</label>
                          <input
                            type="text"
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                            value={editFormData.billing.billingAddress.street}
                            onChange={(e) => updateBillingAddressFormData('street', e.target.value)}
                            placeholder="Enter street address"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium text-white">City *</label>
                          <input
                            type="text"
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                            value={editFormData.billing.billingAddress.city}
                            onChange={(e) => updateBillingAddressFormData('city', e.target.value)}
                            placeholder="Enter city"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium text-white">State/Province *</label>
                          <select
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                            value={editFormData.billing.billingAddress.state}
                            onChange={(e) => updateBillingAddressFormData('state', e.target.value)}
                          >
                            <option value="" className="bg-zinc-800 text-white">Select state</option>
                            {[
                              "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
                              "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
                              "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
                              "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
                              "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
                              "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu",
                              "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"
                            ].map((state) => (
                              <option key={state} value={state} className="bg-zinc-800 text-white">{state}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-white">PIN Code *</label>
                          <input
                            type="text"
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                            value={editFormData.billing.billingAddress.zipCode}
                            onChange={(e) => updateBillingAddressFormData('zipCode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                            placeholder="Enter 6-digit PIN code"
                            maxLength={6}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium text-white">Country *</label>
                          <input
                            type="text"
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                            value={editFormData.billing.billingAddress.country || "India"}
                            onChange={(e) => updateBillingAddressFormData('country', e.target.value)}
                            readOnly
                          />
                  </div>
                  
                        {/* Bank Details Fields */}
                  <div>
                          <label className="text-sm font-medium text-white">Bank Name *</label>
                          <select
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                            value={editFormData.billing.bankInfo.bankName || ""}
                            onChange={(e) => {
                              const selectedBank = e.target.value;
                              if (selectedBank === "Other") {
                                setShowCustomBankInput(true);
                                updateBankInfoFormData('bankName', "");
                              } else {
                                setShowCustomBankInput(false);
                                updateBankInfoFormData('bankName', selectedBank);
                              }
                            }}
                          >
                            <option value="" className="bg-zinc-800 text-white">Select Bank</option>
                            {COMMON_BANKS.map((bank) => (
                              <option key={bank} value={bank === "Other" ? "Other" : bank} className="bg-zinc-800 text-white">
                                {bank}
                              </option>
                            ))}
                          </select>
                          {showCustomBankInput && (
                          <input
                            type="text"
                              className="mt-2 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                              value={editFormData.billing.bankInfo.bankName}
                              onChange={(e) => updateBankInfoFormData('bankName', e.target.value)}
                              placeholder="Enter bank name"
                              autoFocus
                            />
                          )}
                          {ifscValidationError && (
                            <p className="text-xs text-amber-400 mt-1 flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3" />
                              {ifscValidationError}
                            </p>
                          )}
                        </div>
                        <div>
                          <label className="text-sm font-medium text-white">IFSC Code *</label>
                          <input
                            type="text"
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20 uppercase"
                            value={editFormData.billing.bankInfo.ifscCode || ""}
                            onChange={(e) => {
                              setIfscValidationError(null);
                              updateBankInfoFormData('ifscCode', e.target.value.toUpperCase().slice(0, 11));
                            }}
                            placeholder="HDFC0001234"
                            maxLength={11}
                          />
                          <p className="text-xs text-zinc-500 mt-1">11-character IFSC code (e.g., HDFC0001234)</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-white">Account Number *</label>
                          <input
                            type="password"
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                            value={editFormData.billing.bankInfo.accountNumber}
                            onChange={(e) => updateBankInfoFormData('accountNumber', e.target.value)}
                            placeholder="Enter account number"
                          />
                          <p className="text-xs text-zinc-500 mt-1">Account number is encrypted and stored securely with Razorpay</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-white">Confirm Account Number *</label>
                          <input
                            type="password"
                            className={`mt-1 w-full p-3 bg-black text-white border rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20 ${
                              accountNumberConfirm && accountNumberConfirm !== editFormData.billing.bankInfo.accountNumber
                                ? 'border-red-500' 
                                : 'border-white/10'
                            }`}
                            value={accountNumberConfirm}
                            onChange={(e) => setAccountNumberConfirm(e.target.value)}
                            placeholder="Re-enter account number to confirm"
                          />
                          {accountNumberConfirm && accountNumberConfirm !== editFormData.billing.bankInfo.accountNumber && (
                            <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                              <XCircle className="h-3 w-3" />
                              Account numbers do not match
                            </p>
                          )}
                          {accountNumberConfirm && accountNumberConfirm === editFormData.billing.bankInfo.accountNumber && (
                            <p className="text-xs text-green-400 mt-1 flex items-center gap-1">
                              <CheckCircle className="h-3 w-3" />
                              Account numbers match
                            </p>
                          )}
                        </div>
                        <div>
                          <label className="text-sm font-medium text-white">Account Type *</label>
                          <select
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                            value={editFormData.billing.bankInfo.accountType}
                            onChange={(e) => updateBankInfoFormData('accountType', e.target.value)}
                          >
                            <option value="" className="bg-zinc-800 text-white">Select Account Type</option>
                            <option value="Savings" className="bg-zinc-800 text-white">Savings</option>
                            <option value="Current" className="bg-zinc-800 text-white">Current</option>
                            <option value="NRI Savings" className="bg-zinc-800 text-white">NRI Savings</option>
                            <option value="NRI Current" className="bg-zinc-800 text-white">NRI Current</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-white">Currency *</label>
                          <select
                            className="mt-1 w-full p-3 bg-black text-white border border-white/10 rounded-lg focus:ring-2 focus:ring-white/20 focus:border-white/20"
                            value={editFormData.billing.bankInfo.currency}
                            onChange={(e) => updateBankInfoFormData('currency', e.target.value)}
                          >
                            <option value="INR" className="bg-zinc-800 text-white">INR - Indian Rupee</option>
                            <option value="USD" className="bg-zinc-800 text-white">USD - US Dollar</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Save Button */}
                    <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                      <Button 
                        variant="outline" 
                        className="border-white/10 text-white hover:bg-white/10"
                        onClick={() => {
                          cancelEdit('billing');
                          setAccountNumberConfirm("");
                          setIfscValidationError(null);
                        }}
                      >
                        Cancel
                      </Button>
                          <Button
                            className="bg-white text-black hover:bg-zinc-200 rounded-2xl"
                        onClick={() => {
                          if (!validateBillingForm()) {
                            return;
                          }
                          handleSaveSettings("Billing & Addresses");
                        }}
                            disabled={isSaving}
                          >
                            {isSaving ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                Saving...
                              </>
                            ) : (
                              <>
                                <Save className="h-4 w-4 mr-2" />
                                Save Changes
                              </>
                            )}
                          </Button>
                        </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Display Mode - Show all information in a clean layout */}
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-3">
                        <h4 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide">Personal Information</h4>
                        <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                          <span className="text-sm text-zinc-400">Account Holder</span>
                          <span className="font-medium text-white">
                            {billingData.bankInfo.accountHolder || (
                              <span className="text-red-400 flex items-center gap-1">
                                <XCircle className="h-4 w-4" />
                                Required
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                          <span className="text-sm text-zinc-400">PAN Number</span>
                          <span className="font-medium text-white">
                            {billingData.taxInfo?.pan || (
                              <span className="text-red-400 flex items-center gap-1">
                                <XCircle className="h-4 w-4" />
                                Required
                              </span>
                            )}
                          </span>
                        </div>
                        {billingData.taxInfo?.businessName && (
                          <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                            <span className="text-sm text-zinc-400">Business Name</span>
                            <span className="font-medium text-white">{billingData.taxInfo.businessName}</span>
                          </div>
                        )}
                        {billingData.taxInfo?.businessType && (
                          <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                            <span className="text-sm text-zinc-400">Business Type</span>
                            <span className="font-medium text-white">{billingData.taxInfo.businessType}</span>
                          </div>
                        )}
                      </div>
                      <div className="space-y-3">
                        <h4 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide">Address & Bank Details</h4>
                        <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                          <span className="text-sm text-zinc-400">Address</span>
                          <span className="font-medium text-white text-right">
                            {billingData.billingAddress.street ? (
                              `${billingData.billingAddress.street}, ${billingData.billingAddress.city}, ${billingData.billingAddress.state} ${billingData.billingAddress.zipCode}`
                            ) : (
                              <span className="text-red-400 flex items-center gap-1">
                                <XCircle className="h-4 w-4" />
                                Required
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                          <span className="text-sm text-zinc-400">Bank Name</span>
                          <span className="font-medium text-white">
                            {billingData.bankInfo.bankName || (
                              <span className="text-red-400 flex items-center gap-1">
                                <XCircle className="h-4 w-4" />
                                Required
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                          <span className="text-sm text-zinc-400">Account Number</span>
                          <span className="font-medium text-white">
                            {billingData.bankInfo.accountNumber ? `****${billingData.bankInfo.accountNumber.slice(-4)}` : (
                              <span className="text-red-400 flex items-center gap-1">
                                <XCircle className="h-4 w-4" />
                                Required
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                          <span className="text-sm text-zinc-400">IFSC Code</span>
                          <span className="font-medium text-white">
                            {billingData.bankInfo.ifscCode || billingData.bankInfo.routingNumber ? (
                              billingData.bankInfo.ifscCode || `****${billingData.bankInfo.routingNumber.slice(-4)}`
                            ) : (
                              <span className="text-red-400 flex items-center gap-1">
                                <XCircle className="h-4 w-4" />
                                Required
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                          <span className="text-sm text-zinc-400">Account Type</span>
                          <span className="font-medium text-white">
                            {billingData.bankInfo.accountType || (
                              <span className="text-red-400 flex items-center gap-1">
                                <XCircle className="h-4 w-4" />
                                Required
                              </span>
                            )}
                          </span>
                        </div>
                          </div>
                  </div>
                  </div>
                )}
                </CardContent>
              </Card>

            {/* Re-add Confirmation Dialog */}
            <Dialog open={showReAddDialog} onOpenChange={setShowReAddDialog}>
              <DialogContent className="bg-zinc-900 border-white/10">
                <DialogHeader>
                  <DialogTitle className="text-white">Confirm Re-add Banking Details</DialogTitle>
                  <DialogDescription className="text-zinc-400">
                    Are you sure you want to re-add your banking details? All previous billing address and banking information will be deleted and you will need to fill in all details again.
                  </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
                      <div className="text-sm text-amber-200">
                        <p className="font-medium mb-1">This action will:</p>
                        <ul className="list-disc list-inside space-y-1 text-amber-300/80">
                          <li>Delete all current billing address information</li>
                          <li>Delete all current banking information</li>
                          <li>Clear your PAN, GSTIN, and business details</li>
                          <li>Require you to fill in all information from scratch</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setShowReAddDialog(false)}
                    className="border-white/10 text-white hover:bg-white/10"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={confirmReAddBanking}
                    className="bg-red-600 hover:bg-red-700 text-white"
                  >
                    Yes, Re-add Details
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </TabsContent>
        </Tabs>
      </motion.div>
      </div>
    </div>
  );
} 