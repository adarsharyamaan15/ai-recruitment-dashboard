"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { MapPin, Clock, Star, Award, GraduationCap, Briefcase, CheckCircle, ArrowLeft, Edit2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { formatMonthDayYear } from "@/lib/date-format";

interface ProviderProfile {
  id: string;
  userId: string;
  name: string;
  email: string;
  image: string | null;
  profileImageUrl: string | null;
  bio: string;
  experience: any;
  expertise: string;
  location: string;
  socials: any[];
  videoUrl: string | null;
  isApproved: boolean;
  createdAt: string;
  updatedAt: string;
  industry?: string[];
  coreCapability?: string | null;
  mainDomain?: string | null;
  subSpecialities?: any;
  industryExpertise?: any;
  yearsOfExperience?: number | null;
  positioningStatement?: string | null;
  rateRange?: { min?: number; max?: number; currency?: string } | null;
  rating?: number | null;
  reviewCount?: number | null;
  generalAvailability?: string | null;
  timeCommitment?: string | null;
  languages?: string[];
  skills?: string[];
  topExperiences?: any[];
  certifications?: any[];
  engagementType?: string | null;
  education?: any[];
  achievements?: any[];
  awards?: any[];
  publications?: any[];
  projects?: any[];
}

function renderSafeString(val: any): string {
  if (val == null) return '';
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (Array.isArray(val)) return val.map(renderSafeString).join(', ');
  if (typeof val === 'object' && val.description) return renderSafeString(val.description);
  if (typeof val === 'object') return JSON.stringify(val);
  return '';
}

function asStringArray(input: unknown): string[] {
  if (Array.isArray(input)) return (input as unknown[]).map(v => String(v)).filter(Boolean);
  if (typeof input === 'string') return input.split(/[|,]/).map(s => s.trim()).filter(Boolean);
  return [];
}

function renderCoreDomain(p: ProviderProfile): string {
  const map: Record<string, string> = {
    tech: 'TECHNOLOGY', 
    strategy: 'STRATEGY', 
    finances: 'FINANCES', 
    marketing: 'MARKETING', 
    entrepreneurship: 'ENTREPRENEURSHIP', 
    creative: 'CREATIVE'
  };
  const cap = p.coreCapability?.toLowerCase?.();
  if (cap && map[cap]) return map[cap];
  if (p.mainDomain) return String(p.mainDomain).toUpperCase();
  return '—';
}

function getAccentGradient(core?: string | null): string {
  const k = (core || "").toLowerCase();
  switch (k) {
    case "tech":
      return "bg-gradient-to-b from-sky-500 to-indigo-500";
    case "strategy":
      return "bg-gradient-to-b from-violet-500 to-fuchsia-500";
    case "finances":
      return "bg-gradient-to-b from-emerald-500 to-teal-500";
    case "marketing":
      return "bg-gradient-to-b from-rose-500 to-orange-500";
    case "entrepreneurship":
      return "bg-gradient-to-b from-amber-500 to-rose-500";
    case "creative":
      return "bg-gradient-to-b from-pink-500 to-purple-500";
    default:
      return "bg-gradient-to-b from-gray-300 to-gray-400";
  }
}

export default function ProfilePreviewPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [provider, setProvider] = useState<ProviderProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Record<string, any>>({});

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }
    if (status === "authenticated" && session?.user) {
      fetchProviderProfile();
    }
  }, [session, status, router]);

  const fetchProviderProfile = async () => {
    setIsLoading(true);
    try {
      // First try the public endpoint (works if approved)
      const response = await fetch(`/api/providers/public/${session?.user?.id}`);
      if (response.ok) {
        const data = await response.json();
        setProvider(data);
        return;
      }
      
      // Fallback: get profile from provider profile endpoint (works for all providers)
      const profileResponse = await fetch('/api/provider/profile');
      if (profileResponse.ok) {
        const profileData = await profileResponse.json();
        // Transform the data to match the expected format
        const transformedData: ProviderProfile = {
          id: profileData.providerProfile?.id || '',
          userId: profileData.user?.id || '',
          name: profileData.user?.name || '',
          email: profileData.user?.email || '',
          image: null,
          profileImageUrl: profileData.providerProfile?.profileImageUrl || null,
          bio: profileData.providerProfile?.bio || '',
          experience: Array.isArray(profileData.providerProfile?.experience) 
            ? profileData.providerProfile.experience 
            : (typeof profileData.providerProfile?.experience === 'string' ? [] : Object.values(profileData.providerProfile?.experience || {})),
          expertise: profileData.providerProfile?.expertise || '',
          location: profileData.providerProfile?.location || '',
          socials: Array.isArray(profileData.providerProfile?.socials) 
            ? profileData.providerProfile.socials 
            : (typeof profileData.providerProfile?.socials === 'string' && profileData.providerProfile.socials ? JSON.parse(profileData.providerProfile.socials) : []),
          videoUrl: profileData.providerProfile?.videoUrl || null,
          isApproved: profileData.providerProfile?.isApproved || false,
          createdAt: profileData.providerProfile?.createdAt || new Date().toISOString(),
          updatedAt: profileData.providerProfile?.updatedAt || new Date().toISOString(),
          coreCapability: profileData.providerProfile?.coreCapability,
          positioningStatement: profileData.providerProfile?.positioningStatement,
          yearsOfExperience: profileData.providerProfile?.yearsOfExperience,
          rateRange: profileData.providerProfile?.rateRange,
          languages: Array.isArray(profileData.providerProfile?.languages) 
            ? profileData.providerProfile.languages 
            : [],
          skills: Array.isArray(profileData.providerProfile?.skills) 
            ? profileData.providerProfile.skills 
            : [],
          subSpecialities: profileData.providerProfile?.subSpecialities,
          industryExpertise: Array.isArray(profileData.providerProfile?.industryExpertise) 
            ? profileData.providerProfile.industryExpertise 
            : [],
          generalAvailability: profileData.providerProfile?.generalAvailability,
          timeCommitment: profileData.providerProfile?.timeCommitment,
          engagementType: profileData.providerProfile?.engagementType,
          education: Array.isArray(profileData.providerProfile?.education) 
            ? profileData.providerProfile.education 
            : [],
          certifications: Array.isArray(profileData.providerProfile?.certifications) 
            ? profileData.providerProfile.certifications 
            : [],
          topExperiences: Array.isArray(profileData.providerProfile?.topExperiences) 
            ? profileData.providerProfile.topExperiences 
            : [],
        };
        setProvider(transformedData);
      } else {
        const errorData = await profileResponse.json().catch(() => ({}));
        toast.error(errorData.error || "Failed to fetch profile");
      }
    } catch (error) {
      console.error("Error fetching provider:", error);
      toast.error("Failed to fetch profile");
    } finally {
      setIsLoading(false);
    }
  };

  const startEditing = (field: string, currentValue: any) => {
    setEditingField(field);
    setEditValues({ [field]: currentValue });
  };

  const cancelEditing = () => {
    setEditingField(null);
    setEditValues({});
  };

  const saveField = async (field: string) => {
    if (!provider) return;

    setIsSaving(true);
    try {
      const value = editValues[field];
      let endpoint = '/api/provider/settings';
      let updateData: any = {};

      // Map fields to the correct API structure
      if (['name', 'phone'].includes(field)) {
        updateData = {
          type: 'profile',
          data: {
            name: field === 'name' ? value : provider.name,
            phone: field === 'phone' ? value : undefined,
            coreCapability: provider.coreCapability,
            positioningStatement: provider.positioningStatement,
            rateRange: provider.rateRange,
            subSpecialities: provider.subSpecialities,
            industryExpertise: provider.industryExpertise,
            languages: provider.languages,
          }
        };
      } else if (['bio', 'expertise', 'yearsOfExperience'].includes(field)) {
        endpoint = '/api/provider/profile/additional';
        updateData = {
          bio: field === 'bio' ? value : provider.bio,
          expertise: field === 'expertise' ? value : provider.expertise,
          yearsOfExperience: field === 'yearsOfExperience' ? Number(value) : provider.yearsOfExperience,
          socials: provider.socials || [],
          experience: provider.experience || [],
          certifications: provider.certifications || [],
          videoUrl: provider.videoUrl || '',
        };
      } else if (field === 'positioningStatement') {
        updateData = {
          type: 'profile',
          data: {
            name: provider.name,
            phone: undefined,
            coreCapability: provider.coreCapability,
            positioningStatement: value,
            rateRange: provider.rateRange,
            subSpecialities: provider.subSpecialities,
            industryExpertise: provider.industryExpertise,
            languages: provider.languages,
          }
        };
      }

      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData),
      });

      if (response.ok) {
        toast.success(`${field} updated successfully`);
        setEditingField(null);
        setEditValues({});
        // Refresh the profile
        await fetchProviderProfile();
      } else {
        const error = await response.json();
        toast.error(error.error || `Failed to update ${field}`);
      }
    } catch (error) {
      console.error(`Error updating ${field}:`, error);
      toast.error(`Failed to update ${field}`);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black">
        <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 2xl:px-16 py-8">
          <div className="flex gap-4 mb-6">
            <Skeleton className="h-10 w-24 bg-zinc-800" />
          </div>
          <div className="flex h-[80vh]">
            <div className="w-80 bg-zinc-900/50 backdrop-blur-md border border-white/10 p-6 flex flex-col items-center rounded-3xl">
              <Skeleton className="h-32 w-32 rounded-full mb-4 bg-zinc-800" />
              <Skeleton className="h-6 w-32 mb-2 bg-zinc-800" />
              <Skeleton className="h-4 w-24 mb-4 bg-zinc-800" />
              <Skeleton className="h-8 w-20 mb-4 bg-zinc-800" />
              <div className="flex gap-2">
                <Skeleton className="h-16 w-16 bg-zinc-800" />
                <Skeleton className="h-16 w-16 bg-zinc-800" />
              </div>
            </div>
            <div className="flex-1 p-6 overflow-y-auto bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl ml-4">
              <Skeleton className="h-4 w-full mb-4 bg-zinc-800" />
              <Skeleton className="h-4 w-3/4 mb-8 bg-zinc-800" />
              <Skeleton className="h-6 w-32 mb-4 bg-zinc-800" />
              <Skeleton className="h-4 w-full mb-2 bg-zinc-800" />
              <Skeleton className="h-4 w-2/3 mb-8 bg-zinc-800" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Profile not found</h1>
          <Button onClick={() => router.push('/provider-dashboard/settings')} className="bg-white text-black hover:bg-zinc-200 rounded-2xl">
            Back to Settings
          </Button>
        </div>
      </div>
    );
  }

  const experienceArray = Array.isArray(provider.experience) ? provider.experience : [];
  const skillsArray = asStringArray(provider.skills || provider.subSpecialities || []);
  const languagesArray = asStringArray(provider.languages || []);
  const achievementsArray = asStringArray(provider.topExperiences || []);

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 2xl:px-16 py-8">
        {/* Header with Back Button and Info Banner */}
        <div className="mb-6 space-y-4">
          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              onClick={() => router.push('/provider-dashboard/settings')}
              className="flex items-center gap-2 border-white/10 text-white hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Settings
            </Button>
          </div>
          <Card className="bg-blue-500/20 border-blue-500/30 rounded-3xl">
            <CardContent className="p-4">
              <p className="text-sm text-blue-300">
                <strong className="text-white">Preview Mode:</strong> This is how your profile appears to clients. Click the edit icon next to any field to update it directly.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col lg:flex-row lg:h-[80vh]">
          {/* Left Column - Fixed Profile Summary */}
          <div className="w-full lg:w-80 bg-zinc-900/50 backdrop-blur-md border border-white/10 p-4 lg:p-6 flex flex-col items-center border-b lg:border-r lg:border-b-0 rounded-3xl">
            {/* Profile Picture */}
            <Avatar className="h-24 w-24 sm:h-32 sm:w-32 mb-4 border-4 border-white/20">
              <AvatarImage src={provider.profileImageUrl || provider.image || ""} alt={provider.name} />
              <AvatarFallback className="text-xl sm:text-2xl bg-white/10 text-white border border-white/10">
                {provider.name?.split(' ').map(n => n[0]).join('').toUpperCase()}
              </AvatarFallback>
            </Avatar>

            {/* Name - Editable */}
            <div className="flex items-center gap-2 mb-2">
              {editingField === 'name' ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={editValues.name || provider.name}
                    onChange={(e) => setEditValues({ name: e.target.value })}
                    className="text-xl sm:text-2xl font-bold text-center bg-zinc-800/50 text-white border-white/10"
                  />
                  <Button size="sm" onClick={() => saveField('name')} disabled={isSaving} className="bg-white text-black hover:bg-zinc-200">
                    <Save className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={cancelEditing} className="text-white hover:bg-white/10">
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <>
                  <h1 className="text-xl sm:text-2xl font-bold text-white text-center font-[var(--font-space-grotesk)]">
                    {provider.name}
                  </h1>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => startEditing('name', provider.name)}
                    className="h-6 w-6 p-0 text-white hover:bg-white/10"
                  >
                    <Edit2 className="h-3 w-3" />
                  </Button>
                </>
              )}
            </div>

            {/* Core Domain */}
            <div className={`${getAccentGradient(provider.coreCapability)} text-white px-4 sm:px-6 py-2 rounded-full mb-4 sm:mb-6`}>
              <span className="text-sm sm:text-lg font-semibold">{renderCoreDomain(provider)}</span>
            </div>

            {/* Experience and Projects Cards */}
            <div className="flex gap-2 sm:gap-3 w-full">
              <Card className="flex-1 text-center bg-white/5 border border-white/10">
                <CardContent className="p-3 sm:p-4">
                  <div className="text-xl sm:text-2xl font-bold text-white">
                    {provider.yearsOfExperience || 0}+
                  </div>
                  <div className="text-xs sm:text-sm text-zinc-400">Years Experience</div>
                </CardContent>
              </Card>
              <Card className="flex-1 text-center bg-white/5 border border-white/10">
                <CardContent className="p-3 sm:p-4">
                  <div className="text-xl sm:text-2xl font-bold text-white">
                    {experienceArray.length}+
                  </div>
                  <div className="text-xs sm:text-sm text-zinc-400">Projects</div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Right Column - Scrollable Content */}
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
            {/* Positioning Statement - Editable */}
            {editingField === 'positioningStatement' ? (
              <div className="mb-8">
                <div className="flex items-start gap-2">
                  <Textarea
                    value={editValues.positioningStatement || provider.positioningStatement || ''}
                    onChange={(e) => setEditValues({ positioningStatement: e.target.value })}
                    className="text-lg text-white bg-zinc-800/50 border-white/10 leading-relaxed min-h-[100px]"
                  />
                  <div className="flex flex-col gap-2">
                    <Button size="sm" onClick={() => saveField('positioningStatement')} disabled={isSaving} className="bg-white text-black hover:bg-zinc-200">
                      <Save className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={cancelEditing} className="text-white hover:bg-white/10">
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              provider.positioningStatement && (
                <div className="mb-8 flex items-start gap-2">
                  <p className="text-lg text-white leading-relaxed flex-1">
                    {provider.positioningStatement}
                  </p>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => startEditing('positioningStatement', provider.positioningStatement)}
                    className="h-6 w-6 p-0 flex-shrink-0 text-white hover:bg-white/10"
                  >
                    <Edit2 className="h-3 w-3" />
                  </Button>
                </div>
              )
            )}

            {/* About Section - Editable */}
            {editingField === 'bio' ? (
              <div className="mb-8">
                <h2 className="text-xl font-bold text-white mb-4 font-[var(--font-space-grotesk)]">About</h2>
                <div className="flex items-start gap-2">
                  <Textarea
                    value={editValues.bio || provider.bio || ''}
                    onChange={(e) => setEditValues({ bio: e.target.value })}
                    className="text-white bg-zinc-800/50 border-white/10 leading-relaxed min-h-[150px] flex-1"
                  />
                  <div className="flex flex-col gap-2">
                    <Button size="sm" onClick={() => saveField('bio')} disabled={isSaving} className="bg-white text-black hover:bg-zinc-200">
                      <Save className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={cancelEditing} className="text-white hover:bg-white/10">
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              provider.bio && (
                <div className="mb-8 flex items-start gap-2">
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-white mb-4 font-[var(--font-space-grotesk)]">About</h2>
                    <p className="text-white leading-relaxed">
                      {renderSafeString(provider.bio)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => startEditing('bio', provider.bio)}
                    className="h-6 w-6 p-0 flex-shrink-0 text-white hover:bg-white/10"
                  >
                    <Edit2 className="h-3 w-3" />
                  </Button>
                </div>
              )
            )}

            {/* Education & Background */}
            <div className="mb-6 sm:mb-8">
              <h2 className="text-lg sm:text-xl font-bold text-white mb-3 sm:mb-4 font-[var(--font-space-grotesk)]">Education & Background</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {provider.education && Array.isArray(provider.education) && provider.education.length > 0 ? (
                  provider.education.slice(0, 2).map((edu: any, index: number) => (
                    <Card key={index} className={`${index === 0 ? 'bg-blue-500/20 border-blue-500/30' : 'bg-green-500/20 border-green-500/30'} rounded-xl`}>
                      <CardContent className="p-3 sm:p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <GraduationCap className={`h-4 w-4 sm:h-5 sm:w-5 ${index === 0 ? 'text-blue-400' : 'text-green-400'}`} />
                          <span className={`text-sm sm:text-base font-semibold text-white`}>
                            {edu.degree || 'Degree'}
                          </span>
                        </div>
                        <p className={`text-xs sm:text-sm text-zinc-300`}>
                          {edu.institution || 'Institution'}
                        </p>
                        <p className={`text-xs text-zinc-400`}>
                          {edu.field && `${edu.field} • `}{edu.graduationYear || 'Year'}
                        </p>
                        {edu.description && (
                          <p className={`text-xs mt-2 text-zinc-400`}>
                            {edu.description}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <>
                    <Card className="bg-blue-500/20 border-blue-500/30 rounded-xl">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <GraduationCap className="h-5 w-5 text-blue-400" />
                          <span className="font-semibold text-white">Education</span>
                        </div>
                        <p className="text-sm text-zinc-300">Professional background</p>
                        <p className="text-xs text-zinc-400">Relevant experience</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-green-500/20 border-green-500/30 rounded-xl">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Award className="h-5 w-5 text-green-400" />
                          <span className="font-semibold text-white">Expertise</span>
                        </div>
                        <p className="text-sm text-zinc-300">{provider.expertise || 'Professional expertise'}</p>
                        <p className="text-xs text-zinc-400">{provider.yearsOfExperience || 0}+ years experience</p>
                      </CardContent>
                    </Card>
                  </>
                )}
              </div>
            </div>

            {/* Location & Availability */}
            <div className="mb-8">
              <h2 className="text-xl font-bold text-white mb-4 font-[var(--font-space-grotesk)]">Location & Availability</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="bg-white/5 border border-white/10 rounded-xl">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="h-5 w-5 text-white" />
                      <span className="font-semibold text-white">Location</span>
                    </div>
                    <p className="text-sm text-white">{provider.location || 'Not specified'}</p>
                    <p className="text-xs text-zinc-400">Time zone not specified</p>
                  </CardContent>
                </Card>
                <Card className="bg-white/5 border border-white/10 rounded-xl">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="h-5 w-5 text-white" />
                      <span className="font-semibold text-white">Availability</span>
                    </div>
                    <p className="text-sm text-white">{provider.timeCommitment || provider.generalAvailability || "Flexible availability"}</p>
                    <p className="text-xs text-zinc-400">{provider.engagementType || "Project-based engagement"}</p>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Key Achievements */}
            {(achievementsArray.length > 0 || provider.topExperiences) && (
              <div className="mb-8">
                <h2 className="text-xl font-bold text-white mb-4 font-[var(--font-space-grotesk)]">Key Achievements</h2>
                <div className="space-y-3">
                  {achievementsArray.length > 0 ? (
                    achievementsArray.slice(0, 4).map((achievement, index) => (
                      <div key={index} className="flex items-start gap-3">
                        <div className="w-2 h-2 bg-blue-400 rounded-full mt-2 flex-shrink-0"></div>
                        <p className="text-white">{achievement}</p>
                      </div>
                    ))
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-2 h-2 bg-blue-400 rounded-full mt-2 flex-shrink-0"></div>
                        <p className="text-white">Professional expertise in {provider.expertise || 'relevant field'}</p>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-2 h-2 bg-blue-400 rounded-full mt-2 flex-shrink-0"></div>
                        <p className="text-white">{provider.yearsOfExperience || 0}+ years of experience</p>
                      </div>
                      {provider.coreCapability && (
                        <div className="flex items-start gap-3">
                          <div className="w-2 h-2 bg-blue-400 rounded-full mt-2 flex-shrink-0"></div>
                          <p className="text-white">Core capability in {provider.coreCapability}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Skills & Expertise */}
            {(skillsArray.length > 0 || provider.subSpecialities || provider.industryExpertise || provider.expertise) && (
              <div className="mb-6 sm:mb-8">
                <h2 className="text-lg sm:text-xl font-bold text-white mb-4 sm:mb-6 font-[var(--font-space-grotesk)]">Skills & Expertise</h2>
                
                {/* Core Expertise - Editable */}
                {provider.expertise && (
                  <div className="mb-4 sm:mb-6">
                    <div className="flex items-center gap-2 mb-2 sm:mb-3">
                      <Briefcase className="h-4 w-4 sm:h-5 sm:w-5 text-blue-400" />
                      <h3 className="text-base sm:text-lg font-semibold text-white">Core Expertise</h3>
                      {editingField === 'expertise' ? (
                        <div className="flex items-center gap-2 ml-auto">
                          <Input
                            value={editValues.expertise || provider.expertise}
                            onChange={(e) => setEditValues({ expertise: e.target.value })}
                            className="flex-1 bg-zinc-800/50 text-white border-white/10"
                          />
                          <Button size="sm" onClick={() => saveField('expertise')} disabled={isSaving} className="bg-white text-black hover:bg-zinc-200">
                            <Save className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={cancelEditing} className="text-white hover:bg-white/10">
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => startEditing('expertise', provider.expertise)}
                          className="h-6 w-6 p-0 ml-auto text-white hover:bg-white/10"
                        >
                          <Edit2 className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                    {editingField !== 'expertise' && (
                      <div className="bg-blue-500/20 border border-blue-500/30 rounded-lg p-3 sm:p-4">
                        <p className="text-sm sm:text-base text-blue-300 font-medium">{provider.expertise}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Technical Skills */}
                {skillsArray.length > 0 && (
                  <div className="mb-4 sm:mb-6">
                    <h3 className="text-base sm:text-lg font-semibold text-white mb-2 sm:mb-3 flex items-center gap-2">
                      <Star className="h-4 w-4 sm:h-5 sm:w-5 text-green-400" />
                      Technical Skills
                    </h3>
                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                      {skillsArray.map((skill, index) => (
                        <Badge key={index} variant="secondary" className="px-2 sm:px-3 py-1 sm:py-2 text-xs sm:text-sm bg-green-500/20 text-green-300 border-green-500/30">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Industry Expertise */}
                {provider.industryExpertise && Array.isArray(provider.industryExpertise) && provider.industryExpertise.length > 0 && (
                  <div className="mb-4 sm:mb-6">
                    <h3 className="text-base sm:text-lg font-semibold text-white mb-2 sm:mb-3 flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-orange-400" />
                      Industry Expertise
                    </h3>
                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                      {provider.industryExpertise.map((industry: string, index: number) => (
                        <Badge key={index} variant="outline" className="px-2 sm:px-3 py-1 sm:py-2 text-xs sm:text-sm bg-orange-500/20 text-orange-300 border-orange-500/30">
                          {industry}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Work Experience */}
            {experienceArray.length > 0 && (
              <div className="mb-6 sm:mb-8">
                <h2 className="text-lg sm:text-xl font-bold text-white mb-3 sm:mb-4 font-[var(--font-space-grotesk)]">Work Experience</h2>
                <div className="space-y-4 sm:space-y-6">
                  {experienceArray.slice(0, 5).map((exp: any, index: number) => (
                    <div key={index} className="relative pl-5 sm:pl-6">
                      {/* Timeline line */}
                      {index < experienceArray.length - 1 && (
                        <div className="absolute left-1.5 sm:left-2 top-6 sm:top-8 w-0.5 h-full bg-white/20"></div>
                      )}
                      {/* Timeline dot */}
                      <div className="absolute left-0 top-1.5 sm:top-2 w-3 h-3 sm:w-4 sm:h-4 bg-white/40 rounded-full"></div>
                      
                      <div className="bg-white/5 border border-white/10 rounded-lg p-3 sm:p-4">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between mb-2">
                          <div className="flex-1">
                            <h3 className="text-sm sm:text-base font-semibold text-white">
                              {exp.position || exp.title || exp.jobTitle || "Position"}
                            </h3>
                            <p className="text-xs sm:text-sm text-zinc-400">
                              {exp.company || exp.organization || exp.employer || "Company"}
                            </p>
                          </div>
                          <span className="text-xs sm:text-sm text-zinc-500 mt-1 sm:mt-0">
                            {exp.startDate && exp.endDate 
                              ? `${formatMonthDayYear(exp.startDate)} - ${formatMonthDayYear(exp.endDate)}`
                              : exp.duration || exp.period || "Duration"
                            }
                          </span>
                        </div>
                        {exp.description && (
                          <div className="text-xs sm:text-sm text-white mt-2">
                            {exp.description.split('\n').map((line: string, lineIndex: number) => (
                              <p key={lineIndex} className={lineIndex > 0 ? "mt-1 sm:mt-2" : ""}>
                                {line}
                              </p>
                            ))}
                          </div>
                        )}
                        {exp.responsibilities && Array.isArray(exp.responsibilities) && (
                          <div className="mt-2">
                            <p className="text-xs text-zinc-400 font-medium mb-1">Key Responsibilities:</p>
                            <ul className="text-xs text-white space-y-1">
                              {exp.responsibilities.slice(0, 3).map((resp: string, respIndex: number) => (
                                <li key={respIndex} className="flex items-start gap-1">
                                  <span className="text-blue-400">•</span>
                                  <span>{resp}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

