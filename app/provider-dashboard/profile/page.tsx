"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { X, Loader2, FileText, Plus, Trash2, ChevronDown, Eye, EyeOff, Camera, User, Mail, Phone, Lock, Globe, Bell, Calendar, Briefcase, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";

import { toast } from "sonner";

const sectors = [
  "Web Development",
  "Mobile Development",
  "UI/UX Design",
  "Data Science",
  "Machine Learning",
  "DevOps",
  "Cloud Computing",
  "Cybersecurity",
  "Blockchain",
  "Game Development",
  "AI/ML",
  "Product Management",
];

interface ProviderProfile {
  id: string;
  bio: string;
  socials: string;
  experience: Array<{ company: string; years: string; description: string }>;
  expertise: string;
  industry: string;
  yearsOfExperience: number;
  subdomains: Record<string, string[]>;
  subdomainLevels: Record<string, Record<string, string>>;
  location: string;
  videoUrl: string | null;
  cvUrl: string | null;
  cvFileName: string | null;
  cvFileSize: number | null;
  cvUploadedAt: string | null;
  cvContent: string | null;
  avatarUrl: string | null;
  email: string | null;
  phone: string | null;
  linkedin: string | null;
  portfolio: string | null;
}

const expertiseOptions = [
  { value: "Technology", label: "Technology" },
  { value: "Strategy", label: "Strategy" },
  { value: "Financial", label: "Financial" },
  { value: "Marketing", label: "Marketing" },
  { value: "Data and Analytics", label: "Data and Analytics" },
];

const subdomainOptions: Record<string, { value: string; label: string }[]> = {
  Technology: [
    { value: "Web Development", label: "Web Development" },
    { value: "Mobile Development", label: "Mobile Development" },
    { value: "Cloud Computing", label: "Cloud Computing" },
    { value: "DevOps", label: "DevOps" },
    { value: "Cybersecurity", label: "Cybersecurity" },
    { value: "AI/ML", label: "AI/ML" },
  ],
  Strategy: [
    { value: "Business Strategy", label: "Business Strategy" },
    { value: "Digital Transformation", label: "Digital Transformation" },
    { value: "Market Entry", label: "Market Entry" },
    { value: "Growth Strategy", label: "Growth Strategy" },
  ],
  Financial: [
    { value: "Financial Planning", label: "Financial Planning" },
    { value: "Investment Strategy", label: "Investment Strategy" },
    { value: "Risk Management", label: "Risk Management" },
    { value: "M&A Advisory", label: "M&A Advisory" },
  ],
  Marketing: [
    { value: "Digital Marketing", label: "Digital Marketing" },
    { value: "Brand Strategy", label: "Brand Strategy" },
    { value: "Content Strategy", label: "Content Strategy" },
    { value: "Social Media", label: "Social Media" },
  ],
  "Data and Analytics": [
    { value: "Business Intelligence", label: "Business Intelligence" },
    { value: "Data Science", label: "Data Science" },
    { value: "Predictive Analytics", label: "Predictive Analytics" },
    { value: "Data Strategy", label: "Data Strategy" },
  ],
};

const industryOptions = [
  "Technology",
  "Finance",
  "Healthcare",
  "Manufacturing",
  "Retail",
  "Real Estate",
  "Media & Entertainment",
  "Energy",
  "Transportation",
  "Government",
  "Non-Profit",
];

const MAX_INDUSTRIES = 4;

export default function ProfilePage() {
  const { data: session, status: sessionStatus, update } = useSession();
  const [profile, setProfile] = useState<ProviderProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [hasFetched, setHasFetched] = useState(false);
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>([]);

  // New state for profile picture upload
  const [profilePhotoFile, setProfilePhotoFile] = useState<File | null>(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState<string | null>(null);
  const [profilePhotoError, setProfilePhotoError] = useState<string | null>(null);

  // New state for contact info
  const [phone, setPhone] = useState(session?.user?.phone || "");
  const [isSavingPhone, setIsSavingPhone] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  // New state for experience
  const [experience, setExperience] = useState<Array<{ company: string; years: string; description: string }>>(profile?.experience || []);
  const [newExperience, setNewExperience] = useState({ company: "", years: "", description: "" });

  // New state for password change
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // New state for social links
  const [linkedin, setLinkedin] = useState(profile?.linkedin || "");
  const [linkedinError, setLinkedinError] = useState<string | null>(null);
  const [portfolio, setPortfolio] = useState(profile?.portfolio || "");
  const [portfolioError, setPortfolioError] = useState<string | null>(null);

  // New state for notification preferences
  const [emailNotif, setEmailNotif] = useState(false);
  const [smsNotif, setSmsNotif] = useState(false);

  useEffect(() => {
    console.log("Profile Page - Session Status:", sessionStatus);
    console.log("Profile Page - Session Data:", session);
  }, [sessionStatus, session]);

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      if (sessionStatus !== "authenticated" || hasFetched) {
        console.log("Profile Page - Skipping fetch:", { sessionStatus, hasFetched });
        return;
      }

      try {
        console.log("Profile Page - Starting profile fetch...");
        console.log("Profile Page - User ID:", session?.user?.id);
        
        const response = await fetch("/api/provider/profile");
        console.log("Profile Page - Response status:", response.status);
        
        const responseText = await response.text();
        console.log("Profile Page - Raw response:", responseText);
        
        if (!isMounted) return;

        let data;
        try {
          data = JSON.parse(responseText);
        } catch (e) {
          console.error("Profile Page - Parse error:", e);
          throw new Error("Invalid response from server");
        }

        if (!response.ok) {
          console.error("Profile Page - API error:", data);
          throw new Error(data.error || data.details || "Failed to load profile");
        }

        console.log("Profile Page - Profile data:", data);
        if (isMounted) {
          let experienceArr = [];
          if (data.providerProfile?.experience) {
            try {
              experienceArr = JSON.parse(data.providerProfile.experience);
              if (!Array.isArray(experienceArr)) throw new Error();
            } catch {
              experienceArr = [{ company: "", years: "", description: data.providerProfile.experience }];
            }
          }
          setProfile({ ...data.providerProfile, experience: experienceArr });
          if (data.providerProfile?.expertise) {
            setSelectedSkills(data.providerProfile.expertise.split(",").map((s: string) => s.trim()));
          } else {
            setSelectedSkills([]);
          }
          if (Array.isArray(data.providerProfile?.industry)) {
            setSelectedIndustries(data.providerProfile.industry);
          } else if (typeof data.providerProfile?.industry === 'string' && data.providerProfile.industry) {
            setSelectedIndustries([data.providerProfile.industry]);
          } else {
            setSelectedIndustries([]);
          }
          setHasFetched(true);
        }
      } catch (error) {
        console.error("Profile Page - Fetch error:", error);
        if (isMounted) {
          setError(error instanceof Error ? error.message : "Failed to load profile");
        }
      } finally {
        if (isMounted) {
          console.log("Profile Page - Setting loading to false");
          setIsLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, [sessionStatus, session?.user?.id, hasFetched]);

  useEffect(() => {
    console.log("Profile Page - Loading state:", isLoading);
  }, [isLoading]);

  useEffect(() => {
    console.log("Profile Page - Profile state:", profile);
  }, [profile]);

  // Update phone state when session changes
  useEffect(() => {
    if (session?.user?.phone) {
      setPhone(session.user.phone);
    }
  }, [session?.user?.phone]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setIsSaving(true);
    setError("");

    try {
      const formData = new FormData();
      
      // Add all text fields
      formData.append("bio", profile.bio);
      formData.append("experience", JSON.stringify(profile.experience));
      formData.append("industry", JSON.stringify(selectedIndustries));
      if (profile.yearsOfExperience) {
        formData.append("yearsOfExperience", profile.yearsOfExperience.toString());
      }
      formData.append("expertise", selectedSkills.join(", "));
      formData.append("location", profile.location);
      formData.append("socials", profile.socials);
      if (profile.videoUrl) {
        formData.append("videoUrl", profile.videoUrl);
      }
      
      // Add subdomains and levels if they exist
      if (profile.subdomains) {
        formData.append("subdomains", JSON.stringify(profile.subdomains));
      }
      if (profile.subdomainLevels) {
        formData.append("subdomainLevels", JSON.stringify(profile.subdomainLevels));
      }

      const response = await fetch("/api/provider/profile", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to save profile");
      }

      toast.success("Profile updated successfully!");
      await update();
    } catch (error) {
      console.error("Error saving profile:", error);
      setError(error instanceof Error ? error.message : "Failed to save profile");
      toast.error("Failed to save profile");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddSkill = () => {
    if (newSkill.trim() && !selectedSkills.includes(newSkill.trim())) {
      setSelectedSkills([...selectedSkills, newSkill.trim()]);
      setNewSkill("");
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setSelectedSkills(selectedSkills.filter((s) => s !== skill));
  };

  const handleIndustryToggle = (industry: string) => {
    if (selectedIndustries.includes(industry)) {
      setSelectedIndustries((prev) => prev.filter((i) => i !== industry));
    } else if (selectedIndustries.length < MAX_INDUSTRIES) {
      setSelectedIndustries((prev) => [...prev, industry]);
    }
  };

  const handleRemoveIndustry = (industry: string) => {
    setSelectedIndustries((prev) => prev.filter((i) => i !== industry));
  };

  // New function for profile photo upload
  const handleProfilePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setProfilePhotoError("File size must be less than 5MB.");
        return;
      }
      setProfilePhotoFile(file);
      setProfilePhotoPreview(URL.createObjectURL(file));
      setProfilePhotoError(null);
    } else {
      setProfilePhotoFile(null);
      setProfilePhotoPreview(null);
      setProfilePhotoError(null);
    }
  };

  // New function for phone number saving
  const handleSavePhone = async () => {
    if (!profile) return;
    
    // Client-side validation
    if (!phone.trim()) {
      setPhoneError("Phone number is required");
      return;
    }

    // Basic phone validation
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    if (!phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''))) {
      setPhoneError("Please enter a valid phone number");
      return;
    }

    setIsSavingPhone(true);
    setPhoneError(null);

    try {
      const formData = new FormData();
      formData.append("phone", phone);

      const response = await fetch("/api/provider/profile/phone", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to save phone number");
      }

      await update();
      toast.success("Phone number updated successfully!");
    } catch (err) {
      setPhoneError(err instanceof Error ? err.message : "An error occurred");
      toast.error("Failed to update phone number");
    } finally {
      setIsSavingPhone(false);
    }
  };

  // New function for experience changes
  const handleExperienceChange = (index: number, field: 'company' | 'years' | 'description', value: string) => {
    const updatedExperience = [...experience];
    updatedExperience[index][field] = value;
    setExperience(updatedExperience);
  };

  const handleAddExperience = () => {
    if (newExperience.company && newExperience.years && newExperience.description) {
      setExperience([...experience, newExperience]);
      setNewExperience({ company: "", years: "", description: "" });
    }
  };

  const handleDeleteExperience = (index: number) => {
    setExperience(experience.filter((_, i) => i !== index));
  };

  // New function for password change
  const handleChangePassword = async () => {
    if (!profile) return;
    
    // Client-side validation
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("All password fields are required");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters long");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation password do not match");
      return;
    }

    setIsChangingPassword(true);
    setPasswordError(null);

    try {
      const formData = new FormData();
      formData.append("currentPassword", currentPassword);
      formData.append("newPassword", newPassword);
      formData.append("confirmPassword", confirmPassword);

      const response = await fetch("/api/provider/profile/password", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to change password");
      }

      // Clear form on success
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      
      await update();
      toast.success("Password changed successfully!");
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "An error occurred");
      toast.error("Failed to change password");
    } finally {
      setIsChangingPassword(false);
    }
  };

  // New function for LinkedIn change
  const handleLinkedinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLinkedin(e.target.value);
    setLinkedinError(null);
  };

  // New function for Portfolio change
  const handlePortfolioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPortfolio(e.target.value);
    setPortfolioError(null);
  };

  // New function for notification preferences
  const handleEmailNotifChange = (checked: boolean) => {
    setEmailNotif(checked);
  };

  const handleSmsNotifChange = (checked: boolean) => {
    setSmsNotif(checked);
  };

  if (sessionStatus === "loading") {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (sessionStatus === "unauthenticated") {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-muted-foreground">Please log in to view your profile.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center text-red-500">
        {error}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-2">Profile Settings</h1>
          <p className="text-lg text-gray-600">Manage your professional profile and preferences</p>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Profile Picture & Contact */}
          <div className="lg:col-span-1 space-y-6">
            {/* Profile Picture Card */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardContent className="p-6">
                <div className="flex flex-col items-center text-center space-y-4">
                  <div className="relative">
                    <Avatar className="h-32 w-32 ring-4 ring-white shadow-2xl">
                      <AvatarImage src={profilePhotoPreview || profile?.avatarUrl || ""} />
                      <AvatarFallback className="text-2xl font-bold bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                        {profile?.id?.[0]?.toUpperCase() || "P"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="absolute -bottom-2 -right-2">
                      <input
                        type="file"
                        accept="image/png, image/jpeg"
                        className="hidden"
                        id="profile-photo-input"
                        onChange={handleProfilePhotoChange}
                      />
                      <Button
                        asChild
                        size="icon"
                        className="h-10 w-10 rounded-full bg-blue-600 hover:bg-blue-700 shadow-lg"
                      >
                        <label htmlFor="profile-photo-input" className="cursor-pointer">
                          <Camera className="h-5 w-5" />
                        </label>
                      </Button>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900">{session?.user?.name || "Provider"}</h3>
                    <p className="text-gray-600">{session?.user?.email}</p>
                  </div>

                  {profilePhotoPreview && (
                    <div className="w-full">
                      <p className="text-sm text-gray-600 mb-2">Preview:</p>
                      <Image 
                        src={profilePhotoPreview} 
                        alt="Preview" 
                        width={80}
                        height={80}
                        className="w-20 h-20 rounded-full object-cover border-2 border-blue-200 mx-auto" 
                      />
                    </div>
                  )}
                  
                  {profilePhotoError && (
                    <p className="text-sm text-red-500 bg-red-50 p-2 rounded-lg">{profilePhotoError}</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Contact Information Card */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Mail className="h-5 w-5 text-blue-600" />
                  Contact Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="email" className="text-sm font-medium text-gray-700">Email Address</Label>
                  <div className="mt-1 flex items-center gap-2">
                    <Input 
                      id="email" 
                      value={session?.user?.email || ""} 
                      readOnly 
                      className="bg-gray-50 border-gray-200" 
                    />
                    <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-200">
                      Verified
                    </Badge>
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="phone" className="text-sm font-medium text-gray-700">Phone Number</Label>
                  <div className="mt-1 flex gap-2">
                    <Input 
                      id="phone" 
                      value={phone} 
                      onChange={e => setPhone(e.target.value)}
                      placeholder="+91 9999999999"
                      className="flex-1"
                    />
                    <Button 
                      size="sm" 
                      onClick={handleSavePhone} 
                      disabled={isSavingPhone}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {isSavingPhone ? <Loader2 className="animate-spin h-4 w-4" /> : "Save"}
                    </Button>
                  </div>
                  {phoneError && <p className="text-xs text-red-500 mt-1">{phoneError}</p>}
                </div>
              </CardContent>
            </Card>

            {/* Security Card */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Lock className="h-5 w-5 text-blue-600" />
                  Security
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="current-password" className="text-sm font-medium text-gray-700">Current Password</Label>
                  <div className="mt-1 relative">
                    <Input 
                      id="current-password" 
                      type={showCurrentPassword ? "text" : "password"} 
                      value={currentPassword} 
                      onChange={e => setCurrentPassword(e.target.value)}
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    >
                      {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="new-password" className="text-sm font-medium text-gray-700">New Password</Label>
                  <div className="mt-1 relative">
                    <Input 
                      id="new-password" 
                      type={showNewPassword ? "text" : "password"} 
                      value={newPassword} 
                      onChange={e => setNewPassword(e.target.value)}
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="confirm-password" className="text-sm font-medium text-gray-700">Confirm New Password</Label>
                  <div className="mt-1 relative">
                    <Input 
                      id="confirm-password" 
                      type={showConfirmPassword ? "text" : "password"} 
                      value={confirmPassword} 
                      onChange={e => setConfirmPassword(e.target.value)}
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                
                {passwordError && <p className="text-xs text-red-500 bg-red-50 p-2 rounded-lg">{passwordError}</p>}
                
                <Button 
                  onClick={handleChangePassword} 
                  disabled={isChangingPassword}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  {isChangingPassword ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : null}
                  Change Password
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Main Profile Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Professional Information */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <User className="h-6 w-6 text-blue-600" />
                  Professional Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="location" className="text-sm font-medium text-gray-700">Location</Label>
                    <div className="mt-1 flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-gray-400" />
                      <Input 
                        id="location" 
                        value={profile?.location || ""} 
                        onChange={e => setProfile(prev => prev ? {...prev, location: e.target.value} : null)}
                        placeholder="City, Country"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="yearsOfExperience" className="text-sm font-medium text-gray-700">Years of Experience</Label>
                    <Select 
                      value={profile?.yearsOfExperience?.toString() || ""} 
                      onValueChange={(value) => setProfile(prev => prev ? {...prev, yearsOfExperience: parseInt(value)} : null)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select years" />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((year) => (
                          <SelectItem key={year} value={year.toString()}>
                            {year} {year === 1 ? 'year' : 'years'}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="bio" className="text-sm font-medium text-gray-700">Bio</Label>
                  <Textarea 
                    id="bio" 
                    value={profile?.bio || ""} 
                    onChange={e => setProfile(prev => prev ? {...prev, bio: e.target.value} : null)}
                    placeholder="Tell us about yourself, your expertise, and what makes you unique..."
                    className="mt-1 min-h-[120px]"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Experience Section */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Briefcase className="h-6 w-6 text-blue-600" />
                  Work Experience
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {experience?.map((exp, idx) => (
                  <div key={idx} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <Label htmlFor={`company-${idx}`} className="text-sm font-medium text-gray-700">Company</Label>
                        <Input 
                          id={`company-${idx}`} 
                          value={exp.company} 
                          onChange={e => handleExperienceChange(idx, 'company', e.target.value)}
                          placeholder="Company name"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`years-${idx}`} className="text-sm font-medium text-gray-700">Duration</Label>
                        <Input 
                          id={`years-${idx}`} 
                          value={exp.years} 
                          onChange={e => handleExperienceChange(idx, 'years', e.target.value)}
                          placeholder="2020 – 2023"
                        />
                      </div>
                      <div className="flex items-end">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => handleDeleteExperience(idx)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="mt-3">
                      <Label htmlFor={`desc-${idx}`} className="text-sm font-medium text-gray-700">Description</Label>
                      <Textarea 
                        id={`desc-${idx}`} 
                        value={exp.description} 
                        onChange={e => handleExperienceChange(idx, 'description', e.target.value)}
                        placeholder="Describe your role and achievements..."
                        className="mt-1"
                      />
                    </div>
                  </div>
                ))}
                
                <Button 
                  variant="outline" 
                  onClick={handleAddExperience}
                  className="w-full border-dashed border-2 border-gray-300 hover:border-blue-400 hover:bg-blue-50"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Experience
                </Button>
              </CardContent>
            </Card>

            {/* Social Links */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Globe className="h-6 w-6 text-blue-600" />
                  Social Links
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="linkedin" className="text-sm font-medium text-gray-700">LinkedIn Profile</Label>
                  <Input 
                    id="linkedin" 
                    value={linkedin} 
                    onChange={handleLinkedinChange}
                    placeholder="https://linkedin.com/in/username"
                    className="mt-1"
                  />
                  {linkedinError && <p className="text-xs text-red-500 mt-1">{linkedinError}</p>}
                </div>
                
                <div>
                  <Label htmlFor="portfolio" className="text-sm font-medium text-gray-700">Portfolio Website</Label>
                  <Input 
                    id="portfolio" 
                    value={portfolio} 
                    onChange={handlePortfolioChange}
                    placeholder="https://yourportfolio.com"
                    className="mt-1"
                  />
                  {portfolioError && <p className="text-xs text-red-500 mt-1">{portfolioError}</p>}
                </div>
              </CardContent>
            </Card>

            {/* Preferences */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Bell className="h-5 w-5 text-blue-600" />
                    Notifications
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="email-notif" 
                      checked={emailNotif} 
                      onCheckedChange={handleEmailNotifChange}
                    />
                    <Label htmlFor="email-notif" className="text-sm">Email Updates</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="sms-notif" 
                      checked={smsNotif} 
                      onCheckedChange={handleSmsNotifChange}
                    />
                    <Label htmlFor="sms-notif" className="text-sm">SMS Updates</Label>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Calendar className="h-5 w-5 text-blue-600" />
                    Availability
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600">Coming soon: Connect your calendar to enable direct bookings.</p>
                </CardContent>
              </Card>
            </div>

            {/* Save Button */}
            <div className="flex justify-end pt-6">
              <Button 
                onClick={handleSubmit}
                disabled={isSaving}
                size="lg"
                className="bg-blue-600 hover:bg-blue-700 px-8 py-3 text-lg"
              >
                {isSaving ? <Loader2 className="animate-spin h-5 w-5 mr-2" /> : null}
                Save All Changes
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 