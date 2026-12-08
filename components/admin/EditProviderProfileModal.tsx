"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { X, Plus, Trash2, Save, Loader2, Upload, Sparkles, Eye } from "lucide-react";
import { toast } from "react-hot-toast";

interface ProviderProfile {
  id: string;
  bio: string;
  expertise: string;
  location: string;
  yearsOfExperience: number | null;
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
  cvUrl: string | null;
  cvFileName: string | null;
  cvContent: string | null;
  cvFileSize: number | null;
  cvUploadedAt: string | null;
  profileImageUrl: string | null;
  experience: any;
  education: any;
  socials: any[];
  industry: any;
  user: {
    id: string;
    name: string | null;
    email: string;
    phone: string | null;
  };
}

interface EditProviderProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  providerId: string | null;
  onProfileUpdated: () => void;
  onAutoPopulateQueueUpdate?: (providerId: string, status: "QUEUED" | "RUNNING" | "SUCCEEDED" | "FAILED", error?: string) => void;
}

export default function EditProviderProfileModal({
  isOpen,
  onClose,
  providerId,
  onProfileUpdated,
  onAutoPopulateQueueUpdate
}: EditProviderProfileModalProps) {
  const [profile, setProfile] = useState<ProviderProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingCV, setUploadingCV] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [autoPopulating, setAutoPopulating] = useState(false);
  const [newLanguage, setNewLanguage] = useState("");
  const [newIndustry, setNewIndustry] = useState("");
  const [newAdvisoryType, setNewAdvisoryType] = useState("");
  const [newSubSpeciality, setNewSubSpeciality] = useState("");
  const [showImageModal, setShowImageModal] = useState(false);
  const [newSocialPlatform, setNewSocialPlatform] = useState("LinkedIn");
  const [newSocialUrl, setNewSocialUrl] = useState("");
  const [newSocialCustom, setNewSocialCustom] = useState("");

  // Predefined options
  const toneOptions = [
    "Professional and Formal",
    "Friendly and Approachable", 
    "Direct and Concise",
    "Collaborative and Supportive",
    "Strategic and Analytical"
  ];

  const availabilityOptions = [
    "Full-time (40+ hours/week)",
    "Part-time (20-30 hours/week)",
    "Project-based",
    "On-demand consulting",
    "Flexible schedule"
  ];

  const timeCommitmentOptions = [
    "upto-5hrs",
    "5-10hrs", 
    "10-20hrs",
    "20-30hrs",
    "30-40hrs",
    "40+hrs"
  ];

  const engagementOptions = [
    "hourly",
    "weekly",
    "monthly", 
    "project-based"
  ];

  const travelOptions = [
    "Willing to travel extensively",
    "Occasional travel",
    "Local/regional only",
    "Remote only",
    "Flexible based on project"
  ];

  const currencyOptions = ["INR", "USD", "EUR", "GBP", "CAD", "AUD", "SGD", "JPY"];

  const socialPlatformOptions = [
    "LinkedIn",
    "Twitter",
    "GitHub",
    "Portfolio",
    "YouTube",
    "Other"
  ];

  const fetchProfile = useCallback(async () => {
    if (!providerId) return;
    
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/providers/${providerId}/update`);
      if (response.ok) {
        const data = await response.json();
        // Ensure socials is an array
        if (!data.socials || !Array.isArray(data.socials)) {
          data.socials = [];
        }
        setProfile(data);
      } else {
        toast.error("Failed to fetch provider profile");
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
      toast.error("Failed to fetch provider profile");
    } finally {
      setLoading(false);
    }
  }, [providerId]);

  useEffect(() => {
    if (isOpen && providerId) {
      fetchProfile();
    }
  }, [isOpen, providerId, fetchProfile]);

  const handleCVUpload = async (file: File) => {
    if (!providerId) return;
    
    setUploadingCV(true);
    try {
      const formData = new FormData();
      formData.append('cv', file);

      const response = await fetch(`/api/admin/providers/${providerId}/cv`, {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const result = await response.json();
        toast.success('CV uploaded successfully');
        
        // Update the profile state with new CV info
        setProfile(prev => prev ? {
          ...prev,
          cvUrl: result.cv.url,
          cvFileName: result.cv.fileName,
          cvFileSize: result.cv.fileSize,
          cvUploadedAt: result.cv.uploadedAt
        } : null);
        
        onProfileUpdated();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to upload CV');
      }
    } catch (error) {
      console.error('Error uploading CV:', error);
      toast.error('Failed to upload CV');
    } finally {
      setUploadingCV(false);
    }
  };

  const handleCVDelete = async () => {
    if (!providerId) return;
    
    setUploadingCV(true);
    try {
      const response = await fetch(`/api/admin/providers/${providerId}/cv`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('CV deleted successfully');
        
        // Update the profile state to remove CV info
        setProfile(prev => prev ? {
          ...prev,
          cvUrl: null,
          cvFileName: null,
          cvFileSize: null,
          cvUploadedAt: null
        } : null);
        
        onProfileUpdated();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to delete CV');
      }
    } catch (error) {
      console.error('Error deleting CV:', error);
      toast.error('Failed to delete CV');
    } finally {
      setUploadingCV(false);
    }
  };

  const handleImageUpload = async (file: File) => {
    if (!providerId) return;
    
    // Validate file size before upload
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      toast.error('Image is too large. Maximum size is 5MB.');
      return;
    }
    
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await fetch(`/api/admin/providers/${providerId}/image`, {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        let result: any = null;
        try {
          result = await response.json();
        } catch {
          result = null;
        }
        toast.success('Profile image uploaded successfully');

        const nextImageUrl = result?.profile?.profileImageUrl;
        if (nextImageUrl) {
          setProfile(prev => prev ? {
            ...prev,
            profileImageUrl: nextImageUrl
          } : null);
        } else {
          await fetchProfile();
        }

        onProfileUpdated();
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
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      const errorMessage = error instanceof Error 
        ? `Failed to upload image: ${error.message}`
        : 'Failed to upload image. Please check your connection and try again.';
      toast.error(errorMessage);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleImageDelete = async () => {
    if (!providerId) return;
    
    setUploadingImage(true);
    try {
      const response = await fetch(`/api/admin/providers/${providerId}/image`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Profile image removed successfully');
        
        // Update the profile state to remove image
        setProfile(prev => prev ? {
          ...prev,
          profileImageUrl: null
        } : null);
        
        onProfileUpdated();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to remove image');
      }
    } catch (error) {
      console.error('Error removing image:', error);
      toast.error('Failed to remove image');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAutoPopulateFromCV = async () => {
    if (!providerId || !profile) return;
    
    // Check if CV exists (check cvUrl, cvFileName, or cvContent)
    if (!profile.cvUrl && !profile.cvFileName && !profile.cvContent) {
      toast.error('No CV found. Please upload a CV first.');
      return;
    }

    setAutoPopulating(true);
    const maxPolls = 240; // ~20 minutes at 5s intervals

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
          onAutoPopulateQueueUpdate?.(providerId, statusData.status, statusData.error);
          if (statusData.status === 'SUCCEEDED') {
            toast.success('Profile auto-populated from CV successfully!');
            await fetchProfile();
            onProfileUpdated();
            onAutoPopulateQueueUpdate?.(providerId, 'SUCCEEDED');
            setAutoPopulating(false);
            return;
          }

          if (statusData.status === 'FAILED') {
            toast.error(statusData.error || 'Failed to auto-populate profile from CV');
            onAutoPopulateQueueUpdate?.(providerId, 'FAILED', statusData.error);
            setAutoPopulating(false);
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
        setAutoPopulating(false);
        return;
      }

      setTimeout(() => {
        void pollStatus(pollCount + 1);
      }, 5000);
    };

    try {
      const enqueueResponse = await fetch(
        `/api/admin/providers/${providerId}/auto-populate-from-cv/queue`,
        { method: 'POST' }
      );

      if (!enqueueResponse.ok) {
        const error = await enqueueResponse.json().catch(() => ({}));
        toast.error(error.error || 'Failed to enqueue auto-populate job');
        setAutoPopulating(false);
        return;
      }

      await enqueueResponse.json().catch(() => null);
      onAutoPopulateQueueUpdate?.(providerId, 'QUEUED');
      toast('Auto-populate queued. We will update once it finishes.');

      await triggerProcessing();
      void pollStatus();
    } catch (error) {
      console.error('Error auto-populating from CV:', error);
      toast.error('Failed to auto-populate profile from CV');
      setAutoPopulating(false);
    }
  };

  const handleSave = async () => {
    if (!profile || !providerId) return;

    setSaving(true);
    try {
      // Prepare profile data for update
      // Exclude profileImageUrl if it's a data URL (base64) since it was already saved via upload endpoint
      let profileData: any = { ...profile };

      // Add userName for user name update
      profileData.userName = profile.user.name;

      // Remove large CV fields and user object from payload
      const {
        user,
        cvData,
        cvContent,
        cvFileName,
        cvFileSize,
        cvUploadedAt,
        cvUrl,
        ...profileDataWithoutUser
      } = profileData;
      
      // If profileImageUrl is a data URL (base64), exclude it from the update
      // The image was already saved via the image upload endpoint
      if (
        profileDataWithoutUser.profileImageUrl &&
        profileDataWithoutUser.profileImageUrl.startsWith('data:')
      ) {
        // Don't include the base64 image in the update - it's already saved
        // We'll let the server use the existing value from the database
        const { profileImageUrl, ...rest } = profileDataWithoutUser;
        profileData = rest;
      } else {
        profileData = profileDataWithoutUser;
      }

      const response = await fetch(`/api/admin/providers/${providerId}/update`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(profileData),
      });

      if (response.ok) {
        toast.success("Profile updated successfully");
        onProfileUpdated();
        onClose();
      } else {
        let errorMessage = "Failed to update profile";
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
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      const errorMessage = error instanceof Error 
        ? `Failed to update profile: ${error.message}`
        : "Failed to update profile. Please check your connection and try again.";
      toast.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const addLanguage = () => {
    if (newLanguage.trim() && profile) {
      setProfile({
        ...profile,
        languages: [...(profile.languages || []), newLanguage.trim()]
      });
      setNewLanguage("");
    }
  };

  const removeLanguage = (index: number) => {
    if (profile) {
      setProfile({
        ...profile,
        languages: profile.languages?.filter((_, i) => i !== index) || []
      });
    }
  };

  const addIndustry = () => {
    if (newIndustry.trim() && profile) {
      setProfile({
        ...profile,
        industryExpertise: [...(profile.industryExpertise || []), newIndustry.trim()]
      });
      setNewIndustry("");
    }
  };

  const removeIndustry = (index: number) => {
    if (profile) {
      setProfile({
        ...profile,
        industryExpertise: profile.industryExpertise?.filter((_, i) => i !== index) || []
      });
    }
  };

  const addAdvisoryType = () => {
    if (newAdvisoryType.trim() && profile) {
      setProfile({
        ...profile,
        advisoryTypes: [...(profile.advisoryTypes || []), newAdvisoryType.trim()]
      });
      setNewAdvisoryType("");
    }
  };

  const removeAdvisoryType = (index: number) => {
    if (profile) {
      setProfile({
        ...profile,
        advisoryTypes: profile.advisoryTypes?.filter((_, i) => i !== index) || []
      });
    }
  };

  const addSubSpeciality = () => {
    if (newSubSpeciality.trim() && profile) {
      setProfile({
        ...profile,
        subSpecialities: [...(profile.subSpecialities || []), newSubSpeciality.trim()]
      });
      setNewSubSpeciality("");
    }
  };

  const removeSubSpeciality = (index: number) => {
    if (profile) {
      setProfile({
        ...profile,
        subSpecialities: profile.subSpecialities?.filter((_, i) => i !== index) || []
      });
    }
  };

  const addSocial = () => {
    if (!profile) return;
    
    if (!newSocialUrl.trim()) {
      toast.error("Please enter a URL for the social media link");
      return;
    }

    const newSocial = {
      platform: newSocialPlatform,
      url: newSocialUrl.trim(),
      ...(newSocialPlatform === "Other" && newSocialCustom.trim() ? { custom: newSocialCustom.trim() } : {})
    };

    setProfile({
      ...profile,
      socials: [...(profile.socials || []), newSocial]
    });

    setNewSocialPlatform("LinkedIn");
    setNewSocialUrl("");
    setNewSocialCustom("");
  };

  const removeSocial = (index: number) => {
    if (profile) {
      setProfile({
        ...profile,
        socials: profile.socials?.filter((_, i) => i !== index) || []
      });
    }
  };

  const updateSocial = (index: number, field: string, value: string) => {
    if (!profile) return;
    
    const updatedSocials = [...(profile.socials || [])];
    updatedSocials[index] = {
      ...updatedSocials[index],
      [field]: value
    };
    
    setProfile({
      ...profile,
      socials: updatedSocials
    });
  };

  if (loading) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle>Edit Provider Profile</DialogTitle>
            <DialogDescription>
              Loading provider information...
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle>Edit Provider Profile - {profile.user.name}</DialogTitle>
            <DialogDescription>
              Review and enhance the provider's profile information before approval.
            </DialogDescription>
          </DialogHeader>

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Basic Information</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={profile.user.name || ""}
                  onChange={(e) => setProfile({
                    ...profile,
                    user: {
                      ...profile.user,
                      name: e.target.value
                    }
                  })}
                  placeholder="Enter provider name"
                />
              </div>
              
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  value={profile.user.email}
                  disabled
                  className="bg-gray-50"
                />
              </div>
              
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={profile.user.phone || ""}
                  disabled
                  className="bg-gray-50"
                />
              </div>
              
              <div>
                <Label htmlFor="mobile">Mobile Number</Label>
                <Input
                  id="mobile"
                  value={profile.mobileNumber || ""}
                  onChange={(e) => setProfile({...profile, mobileNumber: e.target.value})}
                  placeholder="Enter mobile number"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                value={profile.bio || ""}
                onChange={(e) => setProfile({...profile, bio: e.target.value})}
                placeholder="Enter professional bio"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="expertise">Primary Expertise</Label>
                <Input
                  id="expertise"
                  value={profile.expertise || ""}
                  onChange={(e) => setProfile({...profile, expertise: e.target.value})}
                  placeholder="e.g., Strategy, Technology, Finance"
                />
              </div>
              
              <div>
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  value={profile.location || ""}
                  onChange={(e) => setProfile({...profile, location: e.target.value})}
                  placeholder="City, Country"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="yearsOfExperience">Years of Experience</Label>
              <Input
                id="yearsOfExperience"
                type="number"
                value={profile.yearsOfExperience || ""}
                onChange={(e) => setProfile({...profile, yearsOfExperience: parseInt(e.target.value) || null})}
                placeholder="Enter years of experience"
              />
            </div>
          </div>

          {/* Core Capability & Positioning */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Core Capability & Positioning</h3>
            
            <div>
              <Label htmlFor="coreCapability">Core Capability</Label>
              <Input
                id="coreCapability"
                value={profile.coreCapability || ""}
                onChange={(e) => setProfile({...profile, coreCapability: e.target.value})}
                placeholder="e.g., Digital Transformation Strategy"
              />
            </div>

            <div>
              <Label htmlFor="positioningStatement">Positioning Statement</Label>
              <Textarea
                id="positioningStatement"
                value={profile.positioningStatement || ""}
                onChange={(e) => setProfile({...profile, positioningStatement: e.target.value})}
                placeholder="Professional positioning statement"
                rows={2}
              />
            </div>

            <div>
              <Label htmlFor="tonePreference">Communication Tone Preference</Label>
              <Select
                value={profile.tonePreference || ""}
                onValueChange={(value) => setProfile({...profile, tonePreference: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select tone preference" />
                </SelectTrigger>
                <SelectContent>
                  {toneOptions.map((tone) => (
                    <SelectItem key={tone} value={tone}>
                      {tone}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Specializations */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Specializations</h3>
            
            <div>
              <Label>Sub-specialities</Label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={newSubSpeciality}
                  onChange={(e) => setNewSubSpeciality(e.target.value)}
                  placeholder="Add sub-speciality"
                  onKeyPress={(e) => e.key === 'Enter' && addSubSpeciality()}
                />
                <Button type="button" onClick={addSubSpeciality} size="sm">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.subSpecialities?.map((spec, index) => (
                  <Badge key={index} variant="secondary" className="flex items-center gap-1">
                    {spec}
                    <button
                      onClick={() => removeSubSpeciality(index)}
                      className="ml-1 hover:text-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <Label>Industry Expertise</Label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={newIndustry}
                  onChange={(e) => setNewIndustry(e.target.value)}
                  placeholder="Add industry"
                  onKeyPress={(e) => e.key === 'Enter' && addIndustry()}
                />
                <Button type="button" onClick={addIndustry} size="sm">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.industryExpertise?.map((industry, index) => (
                  <Badge key={index} variant="outline" className="flex items-center gap-1">
                    {industry}
                    <button
                      onClick={() => removeIndustry(index)}
                      className="ml-1 hover:text-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <Label>Advisory Types</Label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={newAdvisoryType}
                  onChange={(e) => setNewAdvisoryType(e.target.value)}
                  placeholder="Add advisory type"
                  onKeyPress={(e) => e.key === 'Enter' && addAdvisoryType()}
                />
                <Button type="button" onClick={addAdvisoryType} size="sm">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.advisoryTypes?.map((type, index) => (
                  <Badge key={index} variant="secondary" className="flex items-center gap-1">
                    {type}
                    <button
                      onClick={() => removeAdvisoryType(index)}
                      className="ml-1 hover:text-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <Label>Languages</Label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={newLanguage}
                  onChange={(e) => setNewLanguage(e.target.value)}
                  placeholder="Add language"
                  onKeyPress={(e) => e.key === 'Enter' && addLanguage()}
                />
                <Button type="button" onClick={addLanguage} size="sm">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.languages?.map((language, index) => (
                  <Badge key={index} variant="outline" className="flex items-center gap-1">
                    {language}
                    <button
                      onClick={() => removeLanguage(index)}
                      className="ml-1 hover:text-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* Engagement Details */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Engagement Details</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="availability">General Availability</Label>
                <Select
                  value={profile.generalAvailability || ""}
                  onValueChange={(value) => setProfile({...profile, generalAvailability: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select availability" />
                  </SelectTrigger>
                  <SelectContent>
                    {availabilityOptions.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="timeCommitment">Time Commitment</Label>
                <Select
                  value={profile.timeCommitment || ""}
                  onValueChange={(value) => setProfile({...profile, timeCommitment: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select time commitment" />
                  </SelectTrigger>
                  <SelectContent>
                    {timeCommitmentOptions.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="engagementType">Engagement Type</Label>
                <Select
                  value={profile.engagementType || ""}
                  onValueChange={(value) => setProfile({...profile, engagementType: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select engagement type" />
                  </SelectTrigger>
                  <SelectContent>
                    {engagementOptions.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="travelWillingness">Travel Willingness</Label>
                <Select
                  value={profile.travelWillingness || ""}
                  onValueChange={(value) => setProfile({...profile, travelWillingness: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select travel preference" />
                  </SelectTrigger>
                  <SelectContent>
                    {travelOptions.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Rate Range */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="rateMin">Rate Range (Min)</Label>
                <Input
                  id="rateMin"
                  type="number"
                  value={profile.rateRange?.min || ""}
                  onChange={(e) => setProfile({
                    ...profile, 
                    rateRange: {
                      min: parseInt(e.target.value) || 0,
                      max: profile.rateRange?.max || 0,
                      currency: profile.rateRange?.currency || "USD"
                    }
                  })}
                  placeholder="Min rate"
                />
              </div>
              
              <div>
                <Label htmlFor="rateMax">Rate Range (Max)</Label>
                <Input
                  id="rateMax"
                  type="number"
                  value={profile.rateRange?.max || ""}
                  onChange={(e) => setProfile({
                    ...profile, 
                    rateRange: {
                      min: profile.rateRange?.min || 0,
                      max: parseInt(e.target.value) || 0,
                      currency: profile.rateRange?.currency || "USD"
                    }
                  })}
                  placeholder="Max rate"
                />
              </div>
              
              <div>
                <Label htmlFor="currency">Currency</Label>
                <Select
                  value={profile.rateRange?.currency || ""}
                  onValueChange={(value) => setProfile({
                    ...profile, 
                    rateRange: {
                      min: profile.rateRange?.min || 0,
                      max: profile.rateRange?.max || 0,
                      currency: value
                    }
                  })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select currency" />
                  </SelectTrigger>
                  <SelectContent>
                    {currencyOptions.map((currency) => (
                      <SelectItem key={currency} value={currency}>
                        {currency}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Mobile Number */}
            <div>
              <Label htmlFor="mobileNumber">Mobile Number</Label>
              <Input
                id="mobileNumber"
                type="tel"
                value={profile.mobileNumber || ""}
                onChange={(e) => setProfile({...profile, mobileNumber: e.target.value})}
                placeholder="+91 9999999999"
              />
            </div>

            {/* CV/Resume Upload */}
            <div>
              <Label htmlFor="cvUpload">CV/Resume Upload</Label>
              <div className="mt-2">
                <Input
                  id="cvUpload"
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleCVUpload(file);
                    }
                  }}
                  className="cursor-pointer"
                  disabled={uploadingCV}
                />
                <p className="text-sm text-gray-500 mt-1">
                  Upload PDF, DOC, or DOCX files (Max 5MB)
                </p>
                
                {(profile.cvUrl || profile.cvFileName || profile.cvContent) && (
                  <div className="mt-2 p-3 bg-gray-50 rounded border">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-700">
                          Current CV: {profile.cvFileName || 'CV uploaded'}
                        </p>
                        <p className="text-xs text-gray-500">
                          Size: {profile.cvFileSize ? `${(profile.cvFileSize / 1024).toFixed(1)} KB` : 'Unknown'}
                          {profile.cvUploadedAt && ` • Uploaded: ${new Date(profile.cvUploadedAt).toLocaleDateString()}`}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {profile.cvUrl && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => window.open(profile.cvUrl!, '_blank')}
                            disabled={uploadingCV || autoPopulating}
                          >
                            View
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={handleCVDelete}
                          disabled={uploadingCV || autoPopulating}
                        >
                          {uploadingCV ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Delete'}
                        </Button>
                      </div>
                    </div>
                    {/* Auto-populate button */}
                    <div className="mt-3 pt-3 border-t">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleAutoPopulateFromCV}
                        disabled={autoPopulating || uploadingCV}
                        className="w-full"
                      >
                        {autoPopulating ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            Auto-populating from CV...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4 mr-2" />
                            Auto-populate Profile from CV
                          </>
                        )}
                      </Button>
                      <p className="text-xs text-gray-500 mt-1 text-center">
                        Uses AI to extract work experience, education, bio, and years of experience from the CV
                      </p>
                    </div>
                  </div>
                )}
                
                {uploadingCV && (
                  <div className="mt-2 p-2 bg-blue-50 rounded border border-blue-200">
                    <p className="text-sm text-blue-600 flex items-center">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Processing CV upload...
                    </p>
                  </div>
                )}
                
                {autoPopulating && (
                  <div className="mt-2 p-2 bg-purple-50 rounded border border-purple-200">
                    <p className="text-sm text-purple-600 flex items-center">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Extracting information from CV using AI...
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Profile Image Upload */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Profile Image</h3>
            
            {/* File Upload Option */}
            <div>
              <Label htmlFor="imageUpload">Upload Image File</Label>
              <div className="mt-2">
                <Input
                  id="imageUpload"
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleImageUpload(file);
                    }
                  }}
                  className="cursor-pointer"
                  disabled={uploadingImage}
                />
                <p className="text-sm text-gray-500 mt-1">
                  Upload JPG, PNG, or WebP images (Max 5MB)
                </p>
                
                {uploadingImage && (
                  <div className="mt-2 p-2 bg-blue-50 rounded border border-blue-200">
                    <p className="text-sm text-blue-600 flex items-center">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Processing image upload...
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Image Preview */}
            {profile.profileImageUrl && (
              <div className="mt-3 p-3 bg-gray-50 rounded border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Image 
                      src={profile.profileImageUrl} 
                      alt="Profile preview" 
                      width={64}
                      height={64}
                      className="w-16 h-16 rounded-full object-cover border-2 border-gray-200"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                    <div>
                      <p className="text-sm font-medium text-gray-700">
                        Profile Image Set
                      </p>
                      <p className="text-xs text-gray-500">
                        Click to view full size
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setShowImageModal(true)}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      View
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={handleImageDelete}
                      disabled={uploadingImage}
                    >
                      {uploadingImage ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Remove'}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Work Experience */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Work Experience</h3>
            
            <div>
              <Label>Professional Experience</Label>
              <div className="space-y-3">
                {Array.isArray(profile.experience) && profile.experience.map((exp: any, index: number) => (
                  <div key={index} className="p-4 border rounded-lg bg-gray-50">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor={`company-${index}`}>Company</Label>
                        <Input
                          id={`company-${index}`}
                          value={exp.company || ""}
                          onChange={(e) => {
                            const newExperience = [...(profile.experience || [])];
                            newExperience[index] = { ...newExperience[index], company: e.target.value };
                            setProfile({...profile, experience: newExperience});
                          }}
                          placeholder="Company name"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`position-${index}`}>Position</Label>
                        <Input
                          id={`position-${index}`}
                          value={exp.position || ""}
                          onChange={(e) => {
                            const newExperience = [...(profile.experience || [])];
                            newExperience[index] = { ...newExperience[index], position: e.target.value };
                            setProfile({...profile, experience: newExperience});
                          }}
                          placeholder="Job title"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`startDate-${index}`}>Start Date</Label>
                        <Input
                          id={`startDate-${index}`}
                          type="month"
                          value={exp.startDate || ""}
                          onChange={(e) => {
                            const newExperience = [...(profile.experience || [])];
                            newExperience[index] = { ...newExperience[index], startDate: e.target.value };
                            setProfile({...profile, experience: newExperience});
                          }}
                        />
                      </div>
                      <div>
                        <Label htmlFor={`endDate-${index}`}>End Date</Label>
                        <Input
                          id={`endDate-${index}`}
                          type="month"
                          value={exp.endDate || ""}
                          onChange={(e) => {
                            const newExperience = [...(profile.experience || [])];
                            newExperience[index] = { ...newExperience[index], endDate: e.target.value };
                            setProfile({...profile, experience: newExperience});
                          }}
                          placeholder="Leave empty if current"
                        />
                      </div>
                    </div>
                    <div className="mt-3">
                      <Label htmlFor={`description-${index}`}>Description</Label>
                      <Textarea
                        id={`description-${index}`}
                        value={exp.description || ""}
                        onChange={(e) => {
                          const newExperience = [...(profile.experience || [])];
                          newExperience[index] = { ...newExperience[index], description: e.target.value };
                          setProfile({...profile, experience: newExperience});
                        }}
                        placeholder="Describe your role and achievements"
                        rows={2}
                      />
                    </div>
                    <div className="mt-2 flex justify-end">
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          const newExperience = profile.experience?.filter((_: any, i: number) => i !== index) || [];
                          setProfile({...profile, experience: newExperience});
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const newExperience = [...(profile.experience || []), {
                      company: "",
                      position: "",
                      startDate: "",
                      endDate: "",
                      description: ""
                    }];
                    setProfile({...profile, experience: newExperience});
                  }}
                  className="w-full"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Work Experience
                </Button>
              </div>
            </div>
          </div>

          {/* Education */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Education</h3>
            
            <div>
              <Label>Educational Background</Label>
              <div className="space-y-3">
                {Array.isArray(profile.education) && profile.education.map((edu: any, index: number) => (
                  <div key={index} className="p-4 border rounded-lg bg-gray-50">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor={`degree-${index}`}>Degree</Label>
                        <Input
                          id={`degree-${index}`}
                          value={edu.degree || ""}
                          onChange={(e) => {
                            const newEducation = [...(profile.education || [])];
                            newEducation[index] = { ...newEducation[index], degree: e.target.value };
                            setProfile({...profile, education: newEducation});
                          }}
                          placeholder="e.g., Bachelor's in Computer Science"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`institution-${index}`}>Institution</Label>
                        <Input
                          id={`institution-${index}`}
                          value={edu.institution || ""}
                          onChange={(e) => {
                            const newEducation = [...(profile.education || [])];
                            newEducation[index] = { ...newEducation[index], institution: e.target.value };
                            setProfile({...profile, education: newEducation});
                          }}
                          placeholder="University or College name"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`field-${index}`}>Field of Study</Label>
                        <Input
                          id={`field-${index}`}
                          value={edu.field || ""}
                          onChange={(e) => {
                            const newEducation = [...(profile.education || [])];
                            newEducation[index] = { ...newEducation[index], field: e.target.value };
                            setProfile({...profile, education: newEducation});
                          }}
                          placeholder="e.g., Computer Science, Business Administration"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`graduationYear-${index}`}>Graduation Year</Label>
                        <Input
                          id={`graduationYear-${index}`}
                          type="number"
                          value={edu.graduationYear || ""}
                          onChange={(e) => {
                            const newEducation = [...(profile.education || [])];
                            newEducation[index] = { ...newEducation[index], graduationYear: e.target.value };
                            setProfile({...profile, education: newEducation});
                          }}
                          placeholder="2020"
                        />
                      </div>
                    </div>
                    <div className="mt-3">
                      <Label htmlFor={`educationDescription-${index}`}>Additional Details</Label>
                      <Textarea
                        id={`educationDescription-${index}`}
                        value={edu.description || ""}
                        onChange={(e) => {
                          const newEducation = [...(profile.education || [])];
                          newEducation[index] = { ...newEducation[index], description: e.target.value };
                          setProfile({...profile, education: newEducation});
                        }}
                        placeholder="Honors, achievements, relevant coursework, etc."
                        rows={2}
                      />
                    </div>
                    <div className="mt-2 flex justify-end">
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          const newEducation = profile.education?.filter((_: any, i: number) => i !== index) || [];
                          setProfile({...profile, education: newEducation});
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const newEducation = [...(profile.education || []), {
                      degree: "",
                      institution: "",
                      field: "",
                      graduationYear: "",
                      description: ""
                    }];
                    setProfile({...profile, education: newEducation});
                  }}
                  className="w-full"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Education
                </Button>
              </div>
            </div>
          </div>

          {/* Social Media Links */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Social Media Links</h3>
            
            <div>
              <Label>Add Social Media Link</Label>
              <div className="flex gap-2 mb-2">
                <Select value={newSocialPlatform} onValueChange={setNewSocialPlatform}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select platform" />
                  </SelectTrigger>
                  <SelectContent>
                    {socialPlatformOptions.map((platform) => (
                      <SelectItem key={platform} value={platform}>
                        {platform}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {newSocialPlatform === "Other" && (
                  <Input
                    value={newSocialCustom}
                    onChange={(e) => setNewSocialCustom(e.target.value)}
                    placeholder="Platform name"
                    className="flex-1"
                  />
                )}
                <Input
                  value={newSocialUrl}
                  onChange={(e) => setNewSocialUrl(e.target.value)}
                  placeholder={newSocialPlatform === "LinkedIn" ? "https://www.linkedin.com/in/your-profile" : "https://..."}
                  className="flex-1"
                />
                <Button type="button" onClick={addSocial} size="sm">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {profile.socials && profile.socials.length > 0 && (
              <div className="space-y-2">
                <Label>Current Social Media Links</Label>
                {profile.socials.map((social: any, index: number) => (
                  <div key={index} className="flex gap-2 items-center p-3 border rounded-lg bg-gray-50">
                    <Select
                      value={social.platform || "LinkedIn"}
                      onValueChange={(value) => updateSocial(index, "platform", value)}
                    >
                      <SelectTrigger className="w-[150px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {socialPlatformOptions.map((platform) => (
                          <SelectItem key={platform} value={platform}>
                            {platform}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {social.platform === "Other" && (
                      <Input
                        value={social.custom || ""}
                        onChange={(e) => updateSocial(index, "custom", e.target.value)}
                        placeholder="Platform name"
                        className="flex-1"
                      />
                    )}
                    <Input
                      value={social.url || ""}
                      onChange={(e) => updateSocial(index, "url", e.target.value)}
                      placeholder="URL"
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeSocial(index)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Career Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Career Information</h3>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="ndaAccepted"
                checked={profile.ndaAccepted || false}
                onCheckedChange={(checked) => setProfile({...profile, ndaAccepted: checked as boolean})}
              />
              <Label htmlFor="ndaAccepted">NDA Accepted</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="infoAccuracyAccepted"
                checked={profile.infoAccuracyAccepted || false}
                onCheckedChange={(checked) => setProfile({...profile, infoAccuracyAccepted: checked as boolean})}
              />
              <Label htmlFor="infoAccuracyAccepted">Information Accuracy Accepted</Label>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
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
      </DialogContent>
    </Dialog>

    {/* Profile Image View Modal */}
    <Dialog open={showImageModal} onOpenChange={setShowImageModal}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Profile Picture - {profile.user.name}</DialogTitle>
          <DialogDescription>
            View the provider's profile picture
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center justify-center p-4">
          {profile.profileImageUrl ? (
            <div className="relative w-full max-w-md">
              <Image
                src={profile.profileImageUrl}
                alt={`${profile.user.name}'s profile picture`}
                width={600}
                height={600}
                className="w-full h-auto rounded-lg object-contain border-2 border-gray-200"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No profile picture available
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}
