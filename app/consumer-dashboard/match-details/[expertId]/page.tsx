"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import ProjectEditModal from "@/components/forms/ProjectEditModal";
import { 
  MessageCircle, 
  User, 
  Calendar, 
  DollarSign, 
  MapPin, 
  Globe, 
  Star, 
  Award, 
  Clock, 
  CheckCircle,
  Edit3,
  ArrowLeft,
  Sparkles,
  Brain,
  Target,
  Users,
  Lightbulb,
  Zap,
  Shield,
  Heart,
  X
} from "lucide-react";

interface ExpertData {
  id: string;
  name: string;
  title: string;
  description: string;
  imageUrl: string;
  match: number;
  coreCapability?: string;
  subSpecialities?: string[];
  industryExpertise?: string[];
  yearsOfExperience?: number;
  languages?: string[];
  engagementType?: string | null;
  generalAvailability?: string | null;
  experience?: string | null;
  topExperiences?: any[];
}

interface ProjectData {
  description: string;
  goals: string;
  audience: string;
  techStack: string;
  constraints: string;
  links: string[];
  companyName: string;
  startDate: string;
  endDate: string;
  priceRange: string;
  priceSub: string;
  companyStage: string;
  serviceType: string;
}

interface IntakeData {
  domains: string[];
  roles: string[];
  skills: string[];
  companyName: string;
  companyWebsite: string;
  companyRole: string;
}

export default function MatchDetailsPage({ params }: { params: Promise<{ expertId: string }> }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [expert, setExpert] = useState<ExpertData | null>(null);
  const [project, setProject] = useState<ProjectData | null>(null);
  const [intake, setIntake] = useState<IntakeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [savedProjectId, setSavedProjectId] = useState<string | null>(null);

  // Save project data to database
  const saveProjectToDatabase = async (projectData: any, intakeData: any) => {
    try {
      // Check if project already exists to prevent duplicates
      const existingProjectsResponse = await fetch('/api/consumer/projects');
      if (existingProjectsResponse.ok) {
        const existingProjects = await existingProjectsResponse.json();
        if (existingProjects.projects && existingProjects.projects.length > 0) {
          // Project already exists, use the first one
          const existingProject = existingProjects.projects[0];
          setSavedProjectId(existingProject.id);
          setProject(existingProject);
          console.log('Project already exists, using existing project:', existingProject.id);
          return;
        }
      }

      const response = await fetch('/api/consumer/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: projectData?.title || 'Project Consultation',
          description: projectData?.description || '',
          projectDescription: projectData?.description || '',
          primaryGoals: projectData?.goals || '',
          targetAudience: projectData?.audience || '',
          techStack: projectData?.techStack || '',
          constraints: projectData?.constraints || '',
          links: projectData?.links || '',
          companyName: intakeData?.companyName || projectData?.company?.name || '',
          companyRole: intakeData?.companyRole || '',
          companyWebsite: intakeData?.companyWebsite || '',
          companyStage: projectData?.companyStage || '',
          serviceType: projectData?.serviceType || '',
          startDate: projectData?.startDate || '',
          endDate: projectData?.endDate || '',
          budget: projectData?.priceRange || '',
          domains: intakeData?.domains || [],
          roles: intakeData?.roles || [],
          skills: intakeData?.skills || [],
        }),
      });

      if (response.ok) {
        const result = await response.json();
        setSavedProjectId(result.project.id);
        setProject(result.project);
        console.log('Project saved to database:', result.project.id);
      }
    } catch (error) {
      console.error('Error saving project to database:', error);
    }
  };

  // Handle project edit
  const handleEditProject = () => {
    setIsEditModalOpen(true);
  };

  // Handle project save
  const handleSaveProject = async (projectData: any) => {
    try {
      if (savedProjectId) {
        // Update existing project
        const response = await fetch(`/api/consumer/projects/${savedProjectId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(projectData),
        });

        if (response.ok) {
          const result = await response.json();
          setProject(result.project);
          console.log('Project updated successfully');
        }
      } else {
        // Create new project
        const response = await fetch('/api/consumer/projects', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(projectData),
        });

        if (response.ok) {
          const result = await response.json();
          setSavedProjectId(result.project.id);
          setProject(result.project);
          console.log('Project created successfully');
        }
      }
    } catch (error) {
      console.error('Error saving project:', error);
    }
  };

  useEffect(() => {
    const loadMatchData = async () => {
      try {
        console.log('Loading match data...');
        setLoading(true);
        
        // Get expert ID from URL params
        const resolvedParams = await params;
        const expertId = resolvedParams.expertId;
        console.log('Expert ID from params:', expertId);
        console.log('Expert ID type:', typeof expertId);
        console.log('Expert ID length:', expertId?.length);
        
        if (!expertId) {
          console.error('No expert ID found in params');
          setError('No expert selected');
          return;
        }

        // Load project data from localStorage and save to database
        try {
          const projectDataRaw = localStorage.getItem('ard_project_data');
          if (projectDataRaw) {
            const projectData = JSON.parse(projectDataRaw);
            setProject(projectData.project || {});
            
            // Ensure intake data arrays are properly formatted
            const intakeData = projectData.intake || {};
            const formattedIntake = {
              ...intakeData,
              domains: Array.isArray(intakeData.domains) ? intakeData.domains : 
                       (intakeData.domains ? [intakeData.domains] : []),
              roles: Array.isArray(intakeData.roles) ? intakeData.roles : 
                     (intakeData.roles ? [intakeData.roles] : []),
              skills: Array.isArray(intakeData.skills) ? intakeData.skills : 
                      (intakeData.skills ? [intakeData.skills] : []),
              // Handle other potential array fields
              companyName: intakeData.companyName || '',
              companyWebsite: intakeData.companyWebsite || '',
              companyRole: intakeData.companyRole || '',
            };
            setIntake(formattedIntake);

            // Save project to database
            await saveProjectToDatabase(projectData.project, formattedIntake);
          }
        } catch (error) {
          console.error('Error loading project data from localStorage:', error);
          // Set default values if localStorage data is corrupted
          setIntake({
            domains: [],
            roles: [],
            skills: [],
            companyName: '',
            companyWebsite: '',
            companyRole: '',
          });
        }

        // Fetch expert details (public endpoint - no auth required)
        console.log('Fetching expert details for ID:', expertId);
        const expertResponse = await fetch(`/api/providers/public/${expertId}`);
        console.log('Expert response status:', expertResponse.status);
        
        if (!expertResponse.ok) {
          const errorText = await expertResponse.text();
          console.error('Expert API error:', errorText);
          throw new Error('Failed to fetch expert details');
        }
        
        const expertData = await expertResponse.json();
        console.log('Expert data received:', expertData);
        
        // Transform expert data to match our interface
        const transformedExpert: ExpertData = {
          id: expertData.userId, // Use userId instead of provider profile id
          name: expertData.name,
          title: expertData.coreCapability || expertData.positioningStatement || 'Expert',
          description: expertData.positioningStatement || expertData.bio || 'Experienced professional',
          imageUrl: expertData.profileImageUrl || '/images/person1.png',
          match: 0, // No fake match percentage
          coreCapability: expertData.coreCapability,
          subSpecialities: expertData.subSpecialities || [],
          industryExpertise: expertData.industryExpertise || [],
          yearsOfExperience: expertData.yearsOfExperience,
          languages: expertData.languages || [],
          engagementType: expertData.engagementType,
          generalAvailability: expertData.generalAvailability,
          experience: expertData.experience,
          topExperiences: expertData.topExperiences || [],
        };

        setExpert(transformedExpert);
        console.log('Expert data set:', transformedExpert);
      } catch (err: any) {
        console.error('Error loading match data:', err);
        setError(err.message || 'Failed to load match details');
      } finally {
        setLoading(false);
        console.log('Loading completed');
      }
    };

    loadMatchData();
  }, [params]);

  const handleStartChat = async () => {
    if (!expert || !session?.user?.id) return;
    
    try {
      console.log('Match Details - Starting chat with expert:', expert.id);
      console.log('Match Details - Current user ID:', session.user.id);
      
      // Create conversation using the API
      const response = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expertId: expert.id }),
      });
      
      if (response.ok) {
        const conversation = await response.json();
        console.log('Match Details - Conversation created:', conversation);
        // Navigate to chat with the specific conversation
        router.push(`/consumer-dashboard/chats?conversation=${conversation.id}`);
      } else {
        console.error('Failed to create conversation');
        // Fallback to direct navigation
        const conversationId = [session.user.id, expert.id].sort().join('-');
        router.push(`/consumer-dashboard/chats?conversation=${conversationId}`);
      }
    } catch (error) {
      console.error('Error creating conversation:', error);
      // Fallback to direct navigation
      const conversationId = [session.user.id, expert.id].sort().join('-');
      router.push(`/consumer-dashboard/chats?conversation=${conversationId}`);
    }
  };

  const handleViewProfile = () => {
    if (!expert) return;
    router.push(`/consumer-dashboard/browse/${expert.id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center shadow-[0_0_24px_rgba(59,130,246,0.6)]">
            <Sparkles className="w-8 h-8 text-white animate-pulse" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Loading match details</h2>
          <p className="text-sm text-zinc-400">Fetching your expert match...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 border border-red-500/40 flex items-center justify-center">
            <X className="w-8 h-8 text-red-400" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Error loading match</h2>
          <p className="text-sm text-zinc-400 mb-4 max-w-md mx-auto">{error}</p>
          <Button
            onClick={() => router.push('/consumer-dashboard')}
            className="bg-white text-black hover:bg-zinc-200"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to dashboard
          </Button>
        </div>
      </div>
    );
  }

  if (!expert) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center">
            <User className="w-8 h-8 text-zinc-300" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">No expert found</h2>
          <p className="text-sm text-zinc-400 mb-4">The requested expert could not be found.</p>
          <Button
            onClick={() => router.push('/consumer-dashboard')}
            className="bg-white text-black hover:bg-zinc-200"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <div className="bg-zinc-950/90 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                onClick={() => router.push('/consumer-dashboard/match-details')}
                className="flex items-center gap-2 text-zinc-200 hover:bg-zinc-900"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to matches
              </Button>
              <Separator orientation="vertical" className="h-6 bg-white/10" />
              <h1 className="text-xl font-semibold text-white">Project match details</h1>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Expert Profile - Left Side */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-1"
          >
            <Card className="sticky top-8 border border-white/10 bg-zinc-900/70">
              <CardHeader className="text-center">
                <div className="relative">
                  <Avatar className="w-24 h-24 mx-auto mb-4">
                    <AvatarImage src={expert.imageUrl} alt={expert.name} />
                    <AvatarFallback className="text-2xl">
                      {expert.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold text-white">{expert.name}</h2>
                  <p className="text-lg text-zinc-400">{expert.title}</p>
                  
                  <div className="flex items-center justify-center gap-2">
                  </div>
                  
                </div>
              </CardHeader>

              <CardContent className="space-y-6">
                <div>
                  <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                    <Brain className="w-5 h-5 text-blue-300" />
                    Expertise
                  </h3>
                  <div className="space-y-2">
                    {expert.coreCapability && (
                      <div className="flex items-center gap-2">
                        <Target className="w-4 h-4 text-blue-400" />
                        <span className="text-sm text-zinc-200">{expert.coreCapability}</span>
                      </div>
                    )}
                    {expert.yearsOfExperience && (
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-emerald-400" />
                        <span className="text-sm text-zinc-200">{expert.yearsOfExperience}+ years experience</span>
                      </div>
                    )}
                    {expert.engagementType && (
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-purple-400" />
                        <span className="text-sm text-zinc-200">{expert.engagementType}</span>
                      </div>
                    )}
                  </div>
                </div>

                {expert.subSpecialities && expert.subSpecialities.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                      <Lightbulb className="w-5 h-5 text-amber-300" />
                      Specializations
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {expert.subSpecialities.slice(0, 4).map((specialty, index) => (
                        <Badge key={index} variant="secondary" className="text-xs bg-zinc-800 text-zinc-100 border-zinc-700">
                          {specialty}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {expert.languages && expert.languages.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                      <Globe className="w-5 h-5 text-sky-300" />
                      Languages
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {expert.languages.map((language, index) => (
                        <Badge key={index} variant="outline" className="text-xs border-zinc-700 text-zinc-200">
                          {language}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <Separator className="bg-white/10" />

                <div className="space-y-3">
                  <Button 
                    onClick={handleStartChat}
                    className="w-full bg-white text-black hover:bg-zinc-200"
                  >
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Start Conversation
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    onClick={handleViewProfile}
                    className="w-full border-zinc-700 text-zinc-200 hover:bg-zinc-900"
                  >
                    <User className="w-4 h-4 mr-2" />
                    View Full Profile
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Project Details - Right Side */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2 space-y-6"
          >
            {/* Project Overview */}
            <Card className="border border-white/10 bg-zinc-900/70">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Target className="w-5 h-5 text-blue-300" />
                    Project overview
                  </CardTitle>
                  <Button variant="ghost" size="sm" onClick={handleEditProject} className="text-zinc-200 hover:bg-zinc-800">
                    <Edit3 className="w-4 h-4 mr-2" />
                    Edit project
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {project?.description && (
                  <div>
                    <h4 className="font-medium text-white mb-2">Project description</h4>
                    <p className="text-zinc-300 text-sm leading-relaxed">{project.description}</p>
                  </div>
                )}

                {project?.goals && (
                  <div>
                    <h4 className="font-medium text-white mb-2">Primary goals</h4>
                    <p className="text-zinc-300 text-sm leading-relaxed">{project.goals}</p>
                  </div>
                )}

                {project?.audience && (
                  <div>
                    <h4 className="font-medium text-white mb-2">Target audience</h4>
                    <p className="text-zinc-300 text-sm leading-relaxed">{project.audience}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {project?.companyName && (
                    <div>
                      <h4 className="font-medium text-white mb-2">Company</h4>
                      <p className="text-zinc-300 text-sm">{project.companyName}</p>
                    </div>
                  )}
                  
                  {project?.techStack && (
                    <div>
                      <h4 className="font-medium text-white mb-2">Tech stack</h4>
                      <p className="text-zinc-300 text-sm">{project.techStack}</p>
                    </div>
                  )}
                </div>

                {/* Additional Company Information from Intake */}
                {(intake?.companyName || intake?.companyWebsite || intake?.companyRole) && (
                  <div className="border-t pt-4">
                    <h4 className="font-medium text-white mb-3">Company details</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {intake?.companyName && (
                        <div>
                          <h5 className="font-medium text-zinc-200 mb-1">Company name</h5>
                          <p className="text-zinc-300 text-sm">{intake.companyName}</p>
                        </div>
                      )}
                      
                      {intake?.companyWebsite && (
                        <div>
                          <h5 className="font-medium text-zinc-200 mb-1">Website</h5>
                          <a 
                            href={intake.companyWebsite.startsWith('http') ? intake.companyWebsite : `https://${intake.companyWebsite}`}
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-sky-400 hover:text-sky-300 text-sm underline"
                          >
                            {intake.companyWebsite}
                          </a>
                        </div>
                      )}
                      
                      {intake?.companyRole && (
                        <div>
                          <h5 className="font-medium text-zinc-200 mb-1">Your role</h5>
                          <p className="text-zinc-300 text-sm">{intake.companyRole}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {project?.startDate && (
                    <div>
                      <h4 className="font-medium text-white mb-2">Start date</h4>
                      <p className="text-zinc-300 text-sm">{new Date(project.startDate).toLocaleDateString()}</p>
                    </div>
                  )}
                  
                  {project?.endDate && (
                    <div>
                      <h4 className="font-medium text-white mb-2">End date</h4>
                      <p className="text-zinc-300 text-sm">{new Date(project.endDate).toLocaleDateString()}</p>
                    </div>
                  )}
                </div>

                {project?.priceRange && (
                  <div>
                    <h4 className="font-medium text-white mb-2">Budget range</h4>
                    <p className="text-zinc-300 text-sm">{project.priceRange} {project.priceSub}</p>
                  </div>
                )}

                {project?.constraints && (
                  <div>
                    <h4 className="font-medium text-white mb-2">Constraints &amp; requirements</h4>
                    <p className="text-zinc-300 text-sm leading-relaxed">{project.constraints}</p>
                  </div>
                )}

                {project?.links && Array.isArray(project.links) && project.links.length > 0 && (
                  <div>
                    <h4 className="font-medium text-white mb-2">Project links</h4>
                    <div className="space-y-1">
                      {project.links.map((link, index) => (
                        <a 
                          key={index}
                          href={link} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-sky-400 hover:text-sky-300 text-sm underline block"
                        >
                          {link}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {project?.companyStage && (
                    <div>
                      <h4 className="font-medium text-white mb-2">Company stage</h4>
                      <p className="text-zinc-300 text-sm">{project.companyStage}</p>
                    </div>
                  )}
                  
                  {project?.serviceType && (
                    <div>
                      <h4 className="font-medium text-white mb-2">Service type</h4>
                      <p className="text-zinc-300 text-sm">{project.serviceType}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Client Intake Information */}
            {intake && (
              <Card className="border border-white/10 bg-zinc-900/70">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <User className="w-5 h-5 text-emerald-300" />
                    Your requirements
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {intake.domains && Array.isArray(intake.domains) && intake.domains.length > 0 && (
                    <div>
                      <h4 className="font-medium text-white mb-2">Domains of interest</h4>
                      <div className="flex flex-wrap gap-2">
                        {intake.domains.map((domain, index) => (
                          <Badge key={index} variant="secondary" className="text-xs bg-zinc-800 text-zinc-100 border-zinc-700">
                            {domain}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {intake.roles && Array.isArray(intake.roles) && intake.roles.length > 0 && (
                    <div>
                      <h4 className="font-medium text-white mb-2">Roles needed</h4>
                      <div className="flex flex-wrap gap-2">
                        {intake.roles.map((role, index) => (
                          <Badge key={index} variant="outline" className="text-xs border-zinc-700 text-zinc-200">
                            {role}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {intake.skills && Array.isArray(intake.skills) && intake.skills.length > 0 && (
                    <div>
                      <h4 className="font-medium text-white mb-2">Required skills</h4>
                      <div className="flex flex-wrap gap-2">
                        {intake.skills.map((skill, index) => (
                          <Badge key={index} variant="secondary" className="text-xs bg-zinc-800 text-zinc-100 border-zinc-700">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Matchmaking Information */}
            <Card className="border border-white/10 bg-zinc-900/70">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Sparkles className="w-5 h-5 text-blue-300" />
                  How we matched you
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-gradient-to-r from-blue-500/10 to-indigo-500/10 p-4 rounded-lg border border-blue-500/20">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                      <Brain className="w-4 h-4 text-blue-300" />
                    </div>
                    <div>
                      <h4 className="font-medium text-white mb-1">AI-powered matching</h4>
                      <p className="text-sm text-zinc-400">
                        Our advanced AI analyzes your project requirements and matches you with the most suitable experts based on their expertise, experience, and availability.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                      <CheckCircle className="w-4 h-4 text-emerald-300" />
                    </div>
                    <div>
                      <h4 className="font-medium text-white">Expertise match</h4>
                      <p className="text-sm text-zinc-400">Core capability alignment</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                      <Users className="w-4 h-4 text-purple-300" />
                    </div>
                    <div>
                      <h4 className="font-medium text-white">Experience level</h4>
                      <p className="text-sm text-zinc-400">Years of relevant experience</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center">
                      <Clock className="w-4 h-4 text-amber-300" />
                    </div>
                    <div>
                      <h4 className="font-medium text-white">Availability</h4>
                      <p className="text-sm text-zinc-400">Timeline compatibility</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-teal-500/20 flex items-center justify-center">
                      <Zap className="w-4 h-4 text-teal-300" />
                    </div>
                    <div>
                      <h4 className="font-medium text-white">Project fit</h4>
                      <p className="text-sm text-zinc-400">Technical requirements match</p>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-blue-500/10 to-indigo-500/10 p-4 rounded-lg border border-blue-500/20">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                      <MessageCircle className="w-4 h-4 text-blue-300" />
                    </div>
                    <div>
                      <h4 className="font-medium text-white mb-1">Expert ready to connect</h4>
                      <p className="text-sm text-zinc-400 mb-2">
                        This expert is waiting to connect with you. Click the <strong className="font-semibold text-zinc-100">&quot;Start Conversation&quot;</strong> button above to initiate a chat and share your project details directly with them.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>

      {/* Project Edit Modal */}
      <ProjectEditModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleSaveProject}
        initialData={project}
        expertId={expert?.id}
      />
    </div>
  );
}