"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { MapPin, Clock, Star, Award, GraduationCap, Briefcase, CheckCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import ProjectProposalModalNew from "@/components/ProjectProposalModalNew";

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

interface PageProps {
  params: Promise<{ id: string }>;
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

function formatDate(dateString: string): string {
  if (!dateString) return '';
  
  // Handle YYYY-MM format
  if (dateString.match(/^\d{4}-\d{2}$/)) {
    const [year, month] = dateString.split('-');
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthIndex = parseInt(month) - 1;
    return `${monthNames[monthIndex]} ${year}`;
  }
  
  // Handle other date formats or return as is
  return dateString;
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

export default function ProviderProfilePage({ params }: PageProps) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [provider, setProvider] = useState<ProviderProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProposalModalOpen, setIsProposalModalOpen] = useState(false);
  const [resolvedParams, setResolvedParams] = useState<{ id: string } | null>(null);

  useEffect(() => {
    const resolveParams = async () => {
      const resolved = await params;
      setResolvedParams(resolved);
    };
    resolveParams();
  }, [params]);

  useEffect(() => {
    if (resolvedParams?.id) {
        fetchProviderProfile();
    }
  }, [resolvedParams]);

  const fetchProviderProfile = async () => {
    if (!resolvedParams?.id) return;
    
    setIsLoading(true);
    try {
      // Use the public endpoint that doesn't require authentication
      const response = await fetch(`/api/providers/public/${resolvedParams.id}`);
      if (response.ok) {
        const data = await response.json();
        setProvider(data);
      } else {
        toast.error("Failed to fetch provider profile");
        router.push('/consumer-dashboard/browse');
      }
    } catch (error) {
      console.error("Error fetching provider:", error);
      toast.error("Failed to fetch provider profile");
      router.push('/consumer-dashboard/browse');
    } finally {
      setIsLoading(false);
    }
  };

  const handleProposalSubmit = async (proposalData: any) => {
    try {
      const response = await fetch('/api/project-proposals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          providerId: provider?.userId,
          ...proposalData,
        }),
      });

      if (response.ok) {
        toast.success("Proposal sent successfully!");
        setIsProposalModalOpen(false);
        router.push('/consumer-dashboard');
      } else {
        const error = await response.json();
        
        // Handle the case where there's already a pending proposal or active project
        if (response.status === 409) {
          toast.error(error.message || error.error || 'You already have an ongoing project with this expert. Please complete or cancel the existing project before creating a new one.', { duration: 6000 });
        } else {
          toast.error(error.error || "Failed to send proposal");
        }
      }
    } catch (error) {
      console.error("Error sending proposal:", error);
      toast.error("Failed to send proposal");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black">
        <div className="container mx-auto px-4 py-8">
          <div className="flex gap-4 mb-6">
            <Skeleton className="h-10 w-24" />
          </div>
          <div className="flex h-[80vh]">
            <div className="w-80 bg-zinc-900 p-6 flex flex-col items-center border-r border-zinc-800">
              <Skeleton className="h-32 w-32 rounded-full mb-4" />
              <Skeleton className="h-6 w-32 mb-2" />
              <Skeleton className="h-4 w-24 mb-4" />
              <Skeleton className="h-8 w-20 mb-4" />
              <div className="flex gap-2">
                <Skeleton className="h-16 w-16" />
                <Skeleton className="h-16 w-16" />
              </div>
            </div>
            <div className="flex-1 p-6 overflow-y-auto">
              <Skeleton className="h-4 w-full mb-4" />
              <Skeleton className="h-4 w-3/4 mb-8" />
              <Skeleton className="h-6 w-32 mb-4" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-2/3 mb-8" />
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
          <h1 className="text-2xl font-bold text-white mb-4">Expert not found</h1>
          <Button
            variant="outline"
            className="border-white/40 text-white hover:bg-white/10 hover:border-white"
            onClick={() => router.push('/consumer-dashboard/browse')}
          >
            Back to Browse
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
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-black to-zinc-900">
      <div className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <div className="flex gap-4 mb-6">
          <Button 
            variant="outline" 
            onClick={() => router.push('/consumer-dashboard/browse')}
            className="flex items-center gap-2 border-white/30 text-white hover:bg-white/10 hover:border-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Browse
          </Button>
        </div>

        <div className="flex flex-col lg:flex-row lg:h-[80vh] gap-6">
          {/* Left Column - Fixed Profile Summary */}
          <div className="w-full lg:w-80 bg-zinc-900/80 p-4 lg:p-6 flex flex-col items-center border-b lg:border-r lg:border-b-0 border-zinc-800 shadow-sm rounded-2xl">
            {/* Profile Picture */}
            <Avatar className="h-24 w-24 sm:h-32 sm:w-32 mb-4">
              <AvatarImage src={provider.profileImageUrl || provider.image || ""} alt={provider.name} />
              <AvatarFallback className="text-xl sm:text-2xl">
                {provider.name?.split(' ').map(n => n[0]).join('').toUpperCase()}
              </AvatarFallback>
              </Avatar>

            {/* Name */}
            <h1 className="text-xl sm:text-2xl font-bold text-white mb-2 text-center">
              {provider.name}
            </h1>

            {/* Core Domain */}
            <div className={`${getAccentGradient(provider.coreCapability)} text-white px-4 sm:px-6 py-2 rounded-full mb-4 sm:mb-6`}>
              <span className="text-sm sm:text-lg font-semibold">{renderCoreDomain(provider)}</span>
            </div>

            {/* Experience and Projects Cards */}
            <div className="flex gap-2 sm:gap-3 w-full">
              <Card className="flex-1 text-center bg-zinc-950/70 border border-white/10">
                <CardContent className="p-3 sm:p-4">
                  <div className="text-xl sm:text-2xl font-bold text-white">
                    {provider.yearsOfExperience || 0}+
                  </div>
                  <div className="text-xs sm:text-sm text-zinc-400">Years Experience</div>
                </CardContent>
              </Card>
              <Card className="flex-1 text-center bg-zinc-950/70 border border-white/10">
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
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto bg-zinc-900/80 shadow-sm rounded-2xl">
            {/* Positioning Statement (no title) */}
          {provider.positioningStatement && (
              <div className="mb-8">
                <p className="text-lg text-zinc-300 leading-relaxed">
                  {provider.positioningStatement}
                </p>
              </div>
            )}

            {/* About Section */}
            {provider.bio && (
              <div className="mb-8">
                <h2 className="text-xl font-bold text-white mb-4">About</h2>
                <p className="text-zinc-300 leading-relaxed">
                  {renderSafeString(provider.bio)}
                </p>
              </div>
            )}

            {/* Education & Background */}
            <div className="mb-6 sm:mb-8">
              <h2 className="text-lg sm:text-xl font-bold text-white mb-3 sm:mb-4">Education & Background</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {provider.education && Array.isArray(provider.education) && provider.education.length > 0 ? (
                  provider.education.slice(0, 2).map((edu: any, index: number) => (
                    <Card
                      key={index}
                      className={`${
                        index === 0
                          ? 'bg-blue-950/40 border-blue-500/40'
                          : 'bg-green-950/40 border-green-500/40'
                      }`}
                    >
                      <CardContent className="p-3 sm:p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <GraduationCap
                            className={`h-4 w-4 sm:h-5 sm:w-5 ${
                              index === 0 ? 'text-blue-300' : 'text-green-300'
                            }`}
                          />
                          <span
                            className={`text-sm sm:text-base font-semibold ${
                              index === 0 ? 'text-blue-100' : 'text-green-100'
                            }`}
                          >
                            {edu.degree || 'Degree'}
                          </span>
                        </div>
                        <p
                          className={`text-xs sm:text-sm ${
                            index === 0 ? 'text-blue-200' : 'text-green-200'
                          }`}
                        >
                          {edu.institution || 'Institution'}
                        </p>
                        <p
                          className={`text-xs ${
                            index === 0 ? 'text-blue-300' : 'text-green-300'
                          }`}
                        >
                          {edu.field && `${edu.field} • `}{edu.graduationYear || 'Year'}
                        </p>
                        {edu.description && (
                          <p
                            className={`text-xs mt-2 ${
                              index === 0 ? 'text-blue-200' : 'text-green-200'
                            }`}
                          >
                            {edu.description}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <>
                    <Card className="bg-blue-950/40 border-blue-500/40">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <GraduationCap className="h-5 w-5 text-blue-300" />
                          <span className="font-semibold text-blue-100">Education</span>
                        </div>
                        <p className="text-sm text-blue-200">Professional background</p>
                        <p className="text-xs text-blue-300">Relevant experience</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-green-950/40 border-green-500/40">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Award className="h-5 w-5 text-green-300" />
                          <span className="font-semibold text-green-100">Expertise</span>
                        </div>
                        <p className="text-sm text-green-200">{provider.expertise || 'Professional expertise'}</p>
                        <p className="text-xs text-green-300">{provider.yearsOfExperience || 0}+ years experience</p>
                      </CardContent>
                    </Card>
                  </>
          )}
        </div>
      </div>

            {/* Location & Availability */}
            <div className="mb-8">
              <h2 className="text-xl font-bold text-white mb-4">Location & Availability</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="bg-blue-950/40 border-blue-500/40">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="h-5 w-5 text-red-500" />
                      <span className="font-semibold text-white">Location</span>
                    </div>
                    <p className="text-sm text-zinc-300">{provider.location || 'Not specified'}</p>
                    <p className="text-xs text-zinc-500">Time zone not specified</p>
                  </CardContent>
                </Card>
                <Card className="bg-yellow-950/40 border-yellow-500/40">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="h-5 w-5 text-red-500" />
                      <span className="font-semibold text-white">Availability</span>
                    </div>
                    <p className="text-sm text-zinc-300">{provider.timeCommitment || provider.generalAvailability || "Flexible availability"}</p>
                    <p className="text-xs text-zinc-500">{provider.engagementType || "Project-based engagement"}</p>
            </CardContent>
          </Card>
              </div>
            </div>

            {/* Key Achievements */}
            {(achievementsArray.length > 0 || provider.topExperiences) && (
              <div className="mb-8">
                <h2 className="text-xl font-bold text-white mb-4">Key Achievements</h2>
                <div className="space-y-3">
                  {achievementsArray.length > 0 ? (
                    achievementsArray.slice(0, 4).map((achievement, index) => (
                      <div key={index} className="flex items-start gap-3">
                        <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                        <p className="text-zinc-300">{achievement}</p>
                      </div>
                    ))
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                        <p className="text-zinc-300">Professional expertise in {provider.expertise || 'relevant field'}</p>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                        <p className="text-zinc-300">{provider.yearsOfExperience || 0}+ years of experience</p>
                      </div>
                      {provider.coreCapability && (
                        <div className="flex items-start gap-3">
                          <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                          <p className="text-zinc-300">Core capability in {provider.coreCapability}</p>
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
                <h2 className="text-lg sm:text-xl font-bold text-white mb-4 sm:mb-6">Skills & Expertise</h2>
                
                {/* Core Expertise */}
                {provider.expertise && (
                  <div className="mb-4 sm:mb-6">
                    <h3 className="text-base sm:text-lg font-semibold text-white mb-2 sm:mb-3 flex items-center gap-2">
                      <Briefcase className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                      Core Expertise
                    </h3>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4">
                      <p className="text-sm sm:text-base text-blue-900 font-medium">{provider.expertise}</p>
                    </div>
                  </div>
                )}

                {/* Technical Skills */}
                {skillsArray.length > 0 && (
                  <div className="mb-4 sm:mb-6">
                    <h3 className="text-base sm:text-lg font-semibold text-white mb-2 sm:mb-3 flex items-center gap-2">
                      <Star className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
                      Technical Skills
                    </h3>
                        <div className="flex flex-wrap gap-1.5 sm:gap-2">
                          {skillsArray.map((skill, index) => (
                            <Badge
                              key={index}
                              variant="secondary"
                              className="px-2 sm:px-3 py-1 sm:py-2 text-xs sm:text-sm bg-green-900/40 text-green-200 border-green-500/40 hover:bg-green-800/60"
                            >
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
                      <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-orange-600" />
                      Industry Expertise
                    </h3>
                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                      {provider.industryExpertise.map((industry: string, index: number) => (
                        <Badge
                          key={index}
                          variant="outline"
                          className="px-2 sm:px-3 py-1 sm:py-2 text-xs sm:text-sm bg-orange-900/30 text-orange-200 border-orange-500/50 hover:bg-orange-800/60"
                        >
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
                <h2 className="text-lg sm:text-xl font-bold text-white mb-3 sm:mb-4">Work Experience</h2>
        <div className="space-y-4 sm:space-y-6">
                  {experienceArray.slice(0, 5).map((exp: any, index: number) => (
                    <div key={index} className="relative pl-5 sm:pl-6">
                      {/* Timeline line */}
                      {index < experienceArray.length - 1 && (
                        <div className="absolute left-1.5 sm:left-2 top-6 sm:top-8 w-0.5 h-full bg-zinc-700"></div>
                      )}
                      {/* Timeline dot */}
                      <div className="absolute left-0 top-1.5 sm:top-2 w-3 h-3 sm:w-4 sm:h-4 bg-zinc-300 rounded-full"></div>
                      
                      <div className="bg-zinc-900/80 border border-white/10 rounded-lg p-3 sm:p-4">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between mb-2">
                          <div className="flex-1">
                        <h3 className="text-sm sm:text-base font-semibold text-white">
                              {exp.position || exp.title || exp.jobTitle || "Position"}
                            </h3>
                          <p className="text-xs sm:text-sm text-zinc-500">
                              {exp.company || exp.organization || exp.employer || "Company"}
                            </p>
                          </div>
                        <span className="text-xs sm:text-sm text-zinc-500 mt-1 sm:mt-0">
                            {exp.startDate && exp.endDate 
                              ? `${formatDate(exp.startDate)} - ${formatDate(exp.endDate)}`
                              : exp.duration || exp.period || "Duration"
                            }
                          </span>
                        </div>
                        {exp.description && (
                      <div className="text-xs sm:text-sm text-zinc-300 mt-2">
                            {exp.description.split('\n').map((line: string, lineIndex: number) => (
                              <p key={lineIndex} className={lineIndex > 0 ? "mt-1 sm:mt-2" : ""}>
                                {line}
                              </p>
                            ))}
                          </div>
                        )}
                        {exp.responsibilities && Array.isArray(exp.responsibilities) && (
                          <div className="mt-2">
                          <p className="text-xs text-zinc-500 font-medium mb-1">Key Responsibilities:</p>
                          <ul className="text-xs text-zinc-400 space-y-1">
                              {exp.responsibilities.slice(0, 3).map((resp: string, respIndex: number) => (
                                <li key={respIndex} className="flex items-start gap-1">
                                  <span className="text-blue-500">•</span>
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

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 pt-6 border-t">
              <Button 
                className="w-full sm:flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
                onClick={async () => {
                  try {
                    // Check if there's already an active project with this expert
                    const activeProjectsRes = await fetch('/api/consumer/active-projects');
                    if (activeProjectsRes.ok) {
                      const data = await activeProjectsRes.json();
                      const activeProject = data.projects?.find((p: any) => p.providerId === provider.userId);
                      if (activeProject) {
                        toast.error(
                          `You already have an ongoing project "${activeProject.title}" with this expert. Please complete or cancel the existing project before creating a new one.`,
                          { duration: 6000 }
                        );
                        return;
                      }
                    }
                    setIsProposalModalOpen(true);
                  } catch (error) {
                    console.error('Error checking active projects:', error);
                    // If check fails, still allow opening the modal - the API will catch it
                    setIsProposalModalOpen(true);
                  }
                }}
              >
                Match with {provider.name?.split(' ')[0]}
              </Button>
              <Button 
                variant="outline" 
                className="w-full sm:w-auto border-white/30 text-white hover:bg-white/10 hover:border-white"
                onClick={() => router.push('/consumer-dashboard/browse')}
              >
                Back to Browse
              </Button>
            </div>
          </div>
        </div>
      </div>

      <ProjectProposalModalNew
        isOpen={isProposalModalOpen}
        onClose={() => setIsProposalModalOpen(false)}
        providerId={provider.userId}
        providerName={provider.name}
        onSubmit={handleProposalSubmit}
      />
    </div>
  );
} 