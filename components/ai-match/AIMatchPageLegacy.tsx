"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import ClientIntakeFormNew from "@/components/forms/ClientIntakeFormNew";
import ExpertsGrid, { type ExpertCard } from "@/components/experts/ExpertsGrid";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Sparkles, FolderOpen, Plus, Loader2 } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

interface MatchResult {
  providerId: string;
  score: number;
  breakdown: {
    expertise: number;
    availability: number;
    location: number;
    rate: number;
    experience: number;
    specialities: number;
    total: number;
  };
  reasons: string[];
  matchId?: string;
  timestamp?: string;
  searchId?: string;
  provider?: {
    id: string;
    name: string;
    email: string;
    image?: string;
    profile?: {
      coreCapability: string;
      yearsOfExperience: number;
      location: string;
      rateRange: { min: number; max: number };
      generalAvailability: string;
      bio?: string;
      positioningStatement?: string;
      subSpecialities?: string[];
      industryExpertise?: string[];
      profileImageUrl?: string;
    };
  };
}

interface ClientProject {
  id: string;
  title: string;
  description: string;
  domain: string;
  companyStage: string;
  serviceType: string;
  primaryGoals: string;
  targetAudience: string;
  techStack?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  budget?: string | null;
}

export default function AIMatchPageLegacy() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [expertCards, setExpertCards] = useState<ExpertCard[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [isPrefilled, setIsPrefilled] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [intakeData, setIntakeData] = useState<any>(null);
  const [existingProjects, setExistingProjects] = useState<ClientProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [projectMode, setProjectMode] = useState<'new' | 'existing'>('new');
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);
  const [showProjectEditView, setShowProjectEditView] = useState(false);
  const [editingProjectData, setEditingProjectData] = useState<ClientProject | null>(null);
  const [isNewProjectReview, setIsNewProjectReview] = useState(false);
  const [projectFormData, setProjectFormData] = useState({
    domain: '',
    companyStage: '',
    serviceType: '',
    projectDescription: '',
    primaryGoals: '',
    targetAudience: '',
    companyName: '',
    techStack: '',
    links: '',
    startDate: '',
    endDate: '',
    budget: '',
  });

  // Fetch existing projects
  useEffect(() => {
    if (status === "authenticated" && session?.user?.id) {
      fetchExistingProjects();
    }
  }, [status, session?.user?.id]);

  const fetchExistingProjects = async () => {
    setIsLoadingProjects(true);
    try {
      const response = await fetch('/api/projects');
      if (response.ok) {
        const data = await response.json();
        // Show all projects - we'll collect missing fields if needed
        setExistingProjects(data || []);
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setIsLoadingProjects(false);
    }
  };

  // Prefill auto-run: wait for authenticated session to avoid first-run failure
  useEffect(() => {
    const prefill = searchParams?.get('prefill');
    if (prefill === 'true' && status === 'authenticated') {
      setIsPrefilled(true);
      try {
        const storedData = localStorage.getItem('intake-form-data');
        if (storedData) {
          const parsedData = JSON.parse(storedData);
          setIntakeData(parsedData);
          handleAutoMatch(parsedData);
        }
      } catch (error) {
        console.error('Error parsing intake data:', error);
      }
    }
  }, [searchParams, status]);

  const handleAutoMatch = async (data: any) => {
    setIsSubmitting(true);
    try {
      const matchmakingRequest = {
        formData: {
          domain: data.domain || 'general',
          companyStage: data.companyStage || 'early',
          serviceType: data.serviceType || 'advisory',
          projectDescription: data.projectDescription || 'Looking for expert assistance',
          primaryGoals: data.primaryGoals || '',
          targetAudience: data.targetAudience || '',
          companyName: data.companyName || '',
          techStack: data.techStack || '',
          constraints: data.constraints || '',
          links: data.links || '',
          startDate: data.startDate || '',
          endDate: data.endDate || ''
        },
        userId: session?.user?.id
      };
      
      const response = await fetch('/api/ai-matchmaking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(matchmakingRequest)
      });
      
      if (response.ok) {
        const result = await response.json();
        setMatches(result.matches || []);
        transformMatchesToExpertCards(result.matches || []);
        setShowResults(true);
        toast.success(`AI matchmaking completed! Found ${result.matches?.length || 0} expert matches.`);
        
        if (typeof window !== 'undefined') {
          localStorage.removeItem('intake-form-data');
          localStorage.removeItem('created-project-id');
        }
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Matchmaking request failed');
      }
    } catch (error) {
      console.error('Auto-match failed:', error);
      toast.error('Failed to run AI matchmaking. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Transform match results to ExpertCard format
  const transformMatchesToExpertCards = (matchResults: MatchResult[]) => {
    const cards: ExpertCard[] = matchResults.map((match) => {
      const provider = match.provider;
      const profile = provider?.profile;
      
      return {
        id: provider?.id || match.providerId,
        name: provider?.name || 'Expert',
        title: profile?.coreCapability || 'Consultant',
        description: profile?.positioningStatement || profile?.bio || match.reasons?.[0] || 'Strong match for your project',
        achievements: match.reasons?.slice(0, 4) || [],
        imageUrl: profile?.profileImageUrl || provider?.image || '/images/person1.png',
        match: Math.round((match.breakdown?.total || match.score || 0.75) * 100),
        coreCapability: profile?.coreCapability,
        subSpecialities: profile?.subSpecialities || [],
        industryExpertise: profile?.industryExpertise || [],
        yearsOfExperience: profile?.yearsOfExperience || 0,
        languages: [],
        engagementType: null,
        generalAvailability: profile?.generalAvailability || null,
      };
    });
    
    setExpertCards(cards);
  };

  const handleSubmit = async (formData: any) => {
    // If coming from new project form, show review page first
    if (projectMode === 'new' && !isNewProjectReview) {
      setProjectFormData({
        domain: formData.domain || '',
        companyStage: formData.companyStage || '',
        serviceType: formData.serviceType || '',
        projectDescription: formData.projectDescription || '',
        primaryGoals: formData.primaryGoals || '',
        targetAudience: formData.targetAudience || '',
        companyName: formData.companyName || '',
        techStack: formData.techStack || '',
        links: formData.links || '',
        startDate: formData.startDate ? formatDateForInput(formData.startDate) : '',
        endDate: formData.endDate ? formatDateForInput(formData.endDate) : '',
        budget: formData.budget || formData.budgetInr || '',
      });
      setIsNewProjectReview(true);
      return;
    }

    // Proceed with matchmaking
    setIntakeData(formData);
    setShowResults(true);
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/ai-matchmaking', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          formData,
          userId: session?.user?.id,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get matches');
      }

      const data = await response.json();
      
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setMatches(data.matches || []);
      transformMatchesToExpertCards(data.matches || []);
      setShowResults(true);
      setIsNewProjectReview(false);
      toast.success(`Found ${data.matches?.length || 0} expert matches`);
    } catch (error) {
      console.error('Error getting matches:', error);
      toast.error("Failed to get expert matches. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitProjectForm = async () => {
    // Validate required fields
    if (!projectFormData.domain || !projectFormData.projectDescription) {
      toast.error('Please fill in Domain and Project Description (required fields)');
      return;
    }

    setIsSubmitting(true);
    try {
      // Prepare form data for submission
      const formDataToSubmit = {
        ...projectFormData,
        // Ensure dates are in correct format
        startDate: projectFormData.startDate ? new Date(projectFormData.startDate).toISOString() : '',
        endDate: projectFormData.endDate ? new Date(projectFormData.endDate).toISOString() : '',
      };
      
      await handleSubmit(formDataToSubmit);
      setShowProjectEditView(false);
      setEditingProjectData(null);
      setIsNewProjectReview(false);
    } catch (error) {
      console.error('Error submitting project form:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper function to format date for input
  const formatDateForInput = (date: string | null | undefined): string => {
    if (!date) return '';
    try {
      if (typeof date === 'string' && date.includes('T')) {
        return new Date(date).toISOString().split('T')[0];
      }
      if (typeof date === 'string' && date.includes('-')) {
        return date.split('T')[0];
      }
      return date;
    } catch {
      return '';
    }
  };

  const handleSelectProjectForEdit = (projectId: string) => {
    const selectedProject = existingProjects.find(p => p.id === projectId);
    if (!selectedProject) {
      toast.error('Project not found');
      return;
    }

    // Ensure projectMode is set to 'existing' when selecting a project
    setProjectMode('existing');
    setSelectedProjectId(projectId);
    setEditingProjectData(selectedProject);
    setProjectFormData({
      domain: selectedProject.domain || '',
      companyStage: selectedProject.companyStage || '',
      serviceType: selectedProject.serviceType || '',
      projectDescription: selectedProject.description || selectedProject.primaryGoals || '',
      primaryGoals: selectedProject.primaryGoals || selectedProject.description || '',
      targetAudience: selectedProject.targetAudience || '',
      companyName: '',
      techStack: selectedProject.techStack || '',
      links: '',
      startDate: formatDateForInput(selectedProject.startDate),
      endDate: formatDateForInput(selectedProject.endDate),
      budget: selectedProject.budget || '',
    });
    setShowProjectEditView(true);
  };

  const handleMatchExpert = (expertId: string) => {
    router.push(`/consumer-dashboard/browse/${expertId}`);
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="relative w-12 h-12 mx-auto mb-4">
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-white/30 border-r-white/30 animate-spin" />
            <div className="absolute inset-2 rounded-full border-2 border-transparent border-b-white/40 border-l-white/40 animate-[spin_1.2s_linear_infinite_reverse]" />
          </div>
          <p className="text-sm text-zinc-300">Loading AI Matchmaking...</p>
        </div>
      </div>
    );
  }

  if (isPrefilled && isSubmitting) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="relative w-12 h-12 mx-auto mb-4">
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-white/30 border-r-white/30 animate-spin" />
            <div className="absolute inset-2 rounded-full border-2 border-transparent border-b-white/40 border-l-white/40 animate-[spin_1.2s_linear_infinite_reverse]" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Running AI Matchmaking</h2>
          <p className="text-sm text-zinc-400">
            We're analyzing your project requirements and finding the best expert matches for you...
          </p>
        </div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Access Denied</h1>
          <p className="text-sm text-zinc-400">Please log in to access AI Matchmaking.</p>
        </div>
      </div>
    );
  }

  if (showResults) {
    return (
      <div className="min-h-screen bg-black py-8">
        <div className="max-w-7xl mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 text-center"
          >
            <h1 className="text-4xl font-bold text-white mb-2">Your Expert Matches</h1>
            <p className="text-lg text-zinc-400">
              We found {expertCards.length} experts that match your requirements
            </p>
          </motion.div>

          {isSubmitting ? (
            <div className="flex items-center justify-center py-16">
              <div className="text-center">
                <Loader2 className="h-12 w-12 text-white animate-spin mx-auto mb-4" />
                <p className="text-lg font-medium text-white">Finding the best experts for you...</p>
                <p className="mt-2 text-sm text-zinc-400">
                  Analyzing your requirements and matching with our expert network
                </p>
              </div>
            </div>
          ) : expertCards.length === 0 ? (
            <div className="text-center py-16">
              <div className="text-zinc-600 mb-4">
                <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">No Matches Found</h3>
              <p className="text-zinc-400 mb-4">
                We couldn't find experts matching your current requirements. Try adjusting your criteria.
              </p>
              <Button 
                onClick={() => {
                  setShowResults(false);
                  setMatches([]);
                  setExpertCards([]);
                }}
                variant="outline"
              >
                Start New Search
              </Button>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <ExpertsGrid 
                experts={expertCards}
                gridClassName="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full"
                layout="default"
                onMatchOverride={handleMatchExpert}
              />
            </motion.div>
                )}

          <div className="mt-8 text-center">
            <Button 
              variant="outline" 
              onClick={() => {
                setShowResults(false);
                setIntakeData(null);
                setMatches([]);
                setExpertCards([]);
              }}
              className="px-6"
            >
              Start New Search
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // If showing existing projects, use full page layout
  if (projectMode === 'existing') {
    return (
      <div className="min-h-screen bg-black py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {showProjectEditView && editingProjectData ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full"
            >
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-semibold text-white mb-2">
                    Edit Project: {editingProjectData.title}
                  </h2>
                  <p className="text-zinc-400">
                    Review and update project information, then find matching experts
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowProjectEditView(false);
                    setEditingProjectData(null);
                    setSelectedProjectId(null);
                  }}
                  className="border-white/40 text-white hover:bg-white hover:text-black"
                >
                  Back to Projects
                </Button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                  <Card className="bg-zinc-950/70 border border-white/10 text-white">
                    <CardHeader>
                      <CardTitle className="text-white">Project Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="space-y-2">
                        <Label htmlFor="domain" className="text-zinc-200">
                          Domain <span className="text-red-500">*</span>
                        </Label>
                        <Select
                          value={projectFormData.domain}
                          onValueChange={(value) => setProjectFormData(prev => ({ ...prev, domain: value }))}
                        >
                          <SelectTrigger className="bg-black/40 border-white/10 text-white">
                            <SelectValue placeholder="Select a domain" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="tech">Technology</SelectItem>
                            <SelectItem value="strategy">Strategy & Growth</SelectItem>
                            <SelectItem value="finance">Finances</SelectItem>
                            <SelectItem value="marketing">Marketing</SelectItem>
                            <SelectItem value="entrepreneurship">Entrepreneurship</SelectItem>
                            <SelectItem value="creative">Creative</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="companyStage" className="text-zinc-200">Company Stage (Optional)</Label>
                        <Select
                          value={projectFormData.companyStage}
                          onValueChange={(value) => setProjectFormData(prev => ({ ...prev, companyStage: value }))}
                        >
                          <SelectTrigger className="bg-black/40 border-white/10 text-white">
                            <SelectValue placeholder="Select company stage" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="idea">Idea Stage</SelectItem>
                            <SelectItem value="early">Early Stage</SelectItem>
                            <SelectItem value="growth">Growth Stage</SelectItem>
                            <SelectItem value="enterprise">Enterprise</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="serviceType" className="text-zinc-200">Service Type (Optional)</Label>
                        <Select
                          value={projectFormData.serviceType}
                          onValueChange={(value) => setProjectFormData(prev => ({ ...prev, serviceType: value }))}
                        >
                          <SelectTrigger className="bg-black/40 border-white/10 text-white">
                            <SelectValue placeholder="Select service type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="strategy-hour">On-Demand Strategy Hour</SelectItem>
                            <SelectItem value="diagnostic-sprint">Diagnostic Sprint</SelectItem>
                            <SelectItem value="impact-sprint">Impact Sprint</SelectItem>
                            <SelectItem value="embedded-growth-lead">Embedded Growth Lead</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="projectDescription" className="text-zinc-200">
                          Project Description <span className="text-red-500">*</span>
                        </Label>
                        <Textarea
                          id="projectDescription"
                          value={projectFormData.projectDescription}
                          onChange={(e) => setProjectFormData(prev => ({ ...prev, projectDescription: e.target.value }))}
                          placeholder="What are you trying to accomplish? Include goals, audience, constraints, and success criteria."
                          className="min-h-32 bg-black/40 border border-white/10 text-white placeholder:text-zinc-500"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="primaryGoals" className="text-zinc-200">Primary Goals</Label>
                        <Textarea
                          id="primaryGoals"
                          value={projectFormData.primaryGoals}
                          onChange={(e) => setProjectFormData(prev => ({ ...prev, primaryGoals: e.target.value }))}
                          placeholder="What outcomes do you want? e.g., launch MVP, improve conversion by 20%, migrate infra."
                          className="min-h-24 bg-black/40 border border-white/10 text-white placeholder:text-zinc-500"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="targetAudience" className="text-zinc-200">Target Audience</Label>
                        <Input
                          id="targetAudience"
                          value={projectFormData.targetAudience}
                          onChange={(e) => setProjectFormData(prev => ({ ...prev, targetAudience: e.target.value }))}
                          placeholder="Who is this for? e.g., SMB retailers, Gen-Z consumers"
                          className="bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="techStack" className="text-zinc-200">Tech Stack / Tools</Label>
                        <Input
                          id="techStack"
                          value={projectFormData.techStack}
                          onChange={(e) => setProjectFormData(prev => ({ ...prev, techStack: e.target.value }))}
                          placeholder="e.g., React, Node, Postgres, AWS, HubSpot"
                          className="bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="startDate">Start Date</Label>
                          <Input
                            id="startDate"
                            type="date"
                            value={formatDateForInput(projectFormData.startDate)}
                            onChange={(e) => setProjectFormData(prev => ({ ...prev, startDate: e.target.value }))}
                            className="bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="endDate">End Date</Label>
                          <Input
                            id="endDate"
                            type="date"
                            value={formatDateForInput(projectFormData.endDate)}
                            onChange={(e) => setProjectFormData(prev => ({ ...prev, endDate: e.target.value }))}
                            className="bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="budget">Budget</Label>
                        <Input
                          id="budget"
                          value={projectFormData.budget}
                          onChange={(e) => setProjectFormData(prev => ({ ...prev, budget: e.target.value }))}
                          placeholder="e.g., ₹ 250000"
                          className="bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                        />
                      </div>
                    </CardContent>
                  </Card>

                  <div className="flex justify-end gap-4">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowProjectEditView(false);
                        setEditingProjectData(null);
                        setSelectedProjectId(null);
                      }}
                      className="border-white/40 text-white hover:bg-white hover:text-black"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleSubmitProjectForm}
                      disabled={isSubmitting || !projectFormData.domain || !projectFormData.projectDescription}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Finding Matches...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4 mr-2" />
                          Find Experts
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                <div className="lg:col-span-1">
                  <Card className="bg-zinc-900/70 border border-white/10">
                    <CardHeader>
                      <CardTitle className="text-lg text-white">Tips</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm text-zinc-400">
                      <p>• <strong>Domain</strong> and <strong>Project Description</strong> are required for matchmaking</p>
                      <p>• Company Stage and Service Type are optional but help improve match quality</p>
                      <p>• The more details you provide, the better we can match you with experts</p>
                      <p>• You can update any field before finding experts</p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </motion.div>
          ) : (
            <>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8"
              >
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <Sparkles className="h-8 w-8 text-sky-400" />
                      <h1 className="text-4xl font-bold text-white">AI Matchmaking</h1>
                    </div>
                    <p className="text-lg text-zinc-400">
                      Select an existing project to find matching experts
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => setProjectMode('new')}
                    className="flex items-center gap-2 border-white/20 text-white hover:bg-white hover:text-black"
                  >
                    <Plus className="h-4 w-4" />
                    Create New Project
                  </Button>
                </div>
              </motion.div>

              {isLoadingProjects ? (
                <div className="flex items-center justify-center py-16">
                  <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-blue-500 mx-auto mb-4" />
            <p className="text-zinc-400">Loading your projects...</p>
                  </div>
                </div>
              ) : existingProjects.length === 0 ? (
                <div className="text-center py-16">
                  <FolderOpen className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">No Projects Found</h3>
                  <p className="text-zinc-400 mb-6">You don't have any existing projects yet.</p>
                    <Button
                    onClick={() => setProjectMode('new')}
                      className="bg-white text-black hover:bg-zinc-100"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Your First Project
                  </Button>
                </div>
              ) : (
                <>
                  <div className="mb-6">
                    <h2 className="text-2xl font-semibold text-white mb-2">
                      Your Projects ({existingProjects.length})
                    </h2>
                    <p className="text-zinc-400">Click on a project card to find matching experts</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {existingProjects.map((project) => (
                      <motion.div
                        key={project.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        whileHover={{ y: -4, scale: 1.02 }}
                        transition={{ duration: 0.2 }}
                      >
                        <Card
                          className={`h-full cursor-pointer transition-all duration-200 border-2 ${
                            selectedProjectId === project.id
                              ? 'border-white shadow-lg ring-2 ring-white/40'
                              : 'border-white/10 hover:border-white/40 hover:shadow-md'
                          }`}
                          onClick={() => {
                            setSelectedProjectId(project.id);
                          }}
                        >
                              <CardContent className="p-6 h-full flex flex-col bg-zinc-950/70">
                            <div className="flex-1">
                              <div className="flex items-start justify-between mb-3">
                                <h3 className="text-lg font-semibold text-white line-clamp-2 flex-1">
                                  {project.title}
                                </h3>
                                {selectedProjectId === project.id && (
                                  <div className="ml-2 flex-shrink-0">
                                    <div className="h-5 w-5 rounded-full bg-blue-600 flex items-center justify-center">
                                      <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                      </svg>
                                    </div>
                                  </div>
                                )}
                              </div>
                              
                              <p className="text-sm text-zinc-400 line-clamp-3 mb-4 min-h-[3rem]">
                                {project.description || project.primaryGoals || 'No description available'}
                              </p>

                              <div className="space-y-2 mb-4">
                                {project.domain && (
                                  <Badge variant="secondary" className="text-xs">
                                    {project.domain.charAt(0).toUpperCase() + project.domain.slice(1)}
                                  </Badge>
                                )}
                                {project.companyStage && (
                                  <Badge variant="secondary" className="text-xs ml-1">
                                    {project.companyStage.charAt(0).toUpperCase() + project.companyStage.slice(1)}
                                  </Badge>
                                )}
                                {project.serviceType && (
                                  <Badge variant="secondary" className="text-xs ml-1">
                                    {project.serviceType.charAt(0).toUpperCase() + project.serviceType.slice(1)}
                                  </Badge>
                                )}
                              </div>

                              <div className="text-xs text-zinc-400 space-y-1">
                                {project.startDate && project.endDate && (
                                  <div className="flex items-center gap-1">
                                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    <span className="text-zinc-400">
                                      {new Date(project.startDate).toLocaleDateString()} - {new Date(project.endDate).toLocaleDateString()}
                                    </span>
                                  </div>
                                )}
                                {project.budget && (
                                  <div className="flex items-center gap-1">
                                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span className="text-zinc-400">Budget: {project.budget}</span>
                                  </div>
                                )}
                              </div>
                            </div>

                            <Button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectProjectForEdit(project.id);
                              }}
                              className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white"
                            >
                              <Sparkles className="h-4 w-4 mr-2" />
                              Find Experts
                            </Button>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Sparkles className="h-8 w-8 text-indigo-400" />
                <h1 className="text-4xl font-bold text-white">AI Matchmaking</h1>
              </div>
              <p className="text-zinc-400 text-lg">Tell us about your project and we'll find the perfect experts for you</p>
              <a
                href="/consumer-dashboard/ai-match"
                className="inline-block mt-3 text-sm text-indigo-400 hover:text-indigo-300 underline-offset-4 hover:underline"
              >
                Prefer the one-paragraph quick match?
              </a>
            </div>
            <Button
              variant="outline"
              onClick={() => setProjectMode('existing')}
              className="flex items-center gap-2 border-white/20 text-white hover:bg-white hover:text-black"
            >
              <FolderOpen className="h-4 w-4" />
              Use Existing Project
            </Button>
          </div>
        </motion.div>

        {projectMode === 'new' && isNewProjectReview ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full"
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-white mb-2">
                  Review Project Information
                </h2>
                <p className="text-zinc-400">Review and update project information, then find matching experts</p>
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  setIsNewProjectReview(false);
                  setProjectFormData({
                    domain: '',
                    companyStage: '',
                    serviceType: '',
                    projectDescription: '',
                    primaryGoals: '',
                    targetAudience: '',
                    companyName: '',
                    techStack: '',
                    links: '',
                    startDate: '',
                    endDate: '',
                    budget: '',
                  });
                }}
              >
                Back to Form
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <Card className="bg-zinc-950/70 border border-white/10 text-white">
                  <CardHeader>
                    <CardTitle className="text-white">Project Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="domain" className="text-zinc-200">
                        Domain <span className="text-red-500">*</span>
                      </Label>
                      <Select
                        value={projectFormData.domain}
                        onValueChange={(value) => setProjectFormData(prev => ({ ...prev, domain: value }))}
                      >
                        <SelectTrigger className="bg-black/40 border-white/10 text-white">
                          <SelectValue placeholder="Select a domain" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="tech">Technology</SelectItem>
                          <SelectItem value="strategy">Strategy & Growth</SelectItem>
                          <SelectItem value="finance">Finances</SelectItem>
                          <SelectItem value="marketing">Marketing</SelectItem>
                          <SelectItem value="entrepreneurship">Entrepreneurship</SelectItem>
                          <SelectItem value="creative">Creative</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="companyStage" className="text-zinc-200">Company Stage (Optional)</Label>
                      <Select
                        value={projectFormData.companyStage}
                        onValueChange={(value) => setProjectFormData(prev => ({ ...prev, companyStage: value }))}
                      >
                        <SelectTrigger className="bg-black/40 border-white/10 text-white">
                          <SelectValue placeholder="Select company stage" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="idea">Idea Stage</SelectItem>
                          <SelectItem value="early">Early Stage</SelectItem>
                          <SelectItem value="growth">Growth Stage</SelectItem>
                          <SelectItem value="enterprise">Enterprise</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="serviceType" className="text-zinc-200">Service Type (Optional)</Label>
                      <Select
                        value={projectFormData.serviceType}
                        onValueChange={(value) => setProjectFormData(prev => ({ ...prev, serviceType: value }))}
                      >
                        <SelectTrigger className="bg-black/40 border-white/10 text-white">
                          <SelectValue placeholder="Select service type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="strategy-hour">On-Demand Strategy Hour</SelectItem>
                          <SelectItem value="diagnostic-sprint">Diagnostic Sprint</SelectItem>
                          <SelectItem value="impact-sprint">Impact Sprint</SelectItem>
                          <SelectItem value="embedded-growth-lead">Embedded Growth Lead</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="projectDescription" className="text-zinc-200">
                        Project Description <span className="text-red-500">*</span>
                      </Label>
                      <Textarea
                        id="projectDescription"
                        value={projectFormData.projectDescription}
                        onChange={(e) => setProjectFormData(prev => ({ ...prev, projectDescription: e.target.value }))}
                        placeholder="What are you trying to accomplish? Include goals, audience, constraints, and success criteria."
                        className="min-h-32 bg-black/40 border border-white/10 text-white placeholder:text-zinc-500"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="primaryGoals" className="text-zinc-200">Primary Goals</Label>
                      <Textarea
                        id="primaryGoals"
                        value={projectFormData.primaryGoals}
                        onChange={(e) => setProjectFormData(prev => ({ ...prev, primaryGoals: e.target.value }))}
                        placeholder="What outcomes do you want? e.g., launch MVP, improve conversion by 20%, migrate infra."
                        className="min-h-24 bg-black/40 border border-white/10 text-white placeholder:text-zinc-500"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="targetAudience" className="text-zinc-200">Target Audience</Label>
                      <Input
                        id="targetAudience"
                        value={projectFormData.targetAudience}
                        onChange={(e) => setProjectFormData(prev => ({ ...prev, targetAudience: e.target.value }))}
                        placeholder="Who is this for? e.g., SMB retailers, Gen-Z consumers"
                        className="bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="companyName" className="text-zinc-200">Company Name</Label>
                      <Input
                        id="companyName"
                        value={projectFormData.companyName}
                        onChange={(e) => setProjectFormData(prev => ({ ...prev, companyName: e.target.value }))}
                        placeholder="Your company"
                        className="bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="techStack" className="text-zinc-200">Tech Stack / Tools</Label>
                      <Input
                        id="techStack"
                        value={projectFormData.techStack}
                        onChange={(e) => setProjectFormData(prev => ({ ...prev, techStack: e.target.value }))}
                        placeholder="e.g., React, Node, Postgres, AWS, HubSpot"
                        className="bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                      />
                    </div>

                      <div className="space-y-2">
                        <Label htmlFor="links" className="text-zinc-200">Links (optional, comma separated)</Label>
                      <Input
                        id="links"
                        value={projectFormData.links}
                        onChange={(e) => setProjectFormData(prev => ({ ...prev, links: e.target.value }))}
                        placeholder="e.g., Share docs, repos, designs or references"
                        className="bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="startDate" className="text-zinc-200">Start Date</Label>
                        <Input
                          id="startDate"
                          type="date"
                          value={formatDateForInput(projectFormData.startDate)}
                          onChange={(e) => setProjectFormData(prev => ({ ...prev, startDate: e.target.value }))}
                          className="bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                        />
                      </div>
                    <div className="space-y-2">
                      <Label htmlFor="endDate" className="text-zinc-200">End Date</Label>
                        <Input
                          id="endDate"
                          type="date"
                          value={formatDateForInput(projectFormData.endDate)}
                          onChange={(e) => setProjectFormData(prev => ({ ...prev, endDate: e.target.value }))}
                          className="bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="budget" className="text-zinc-200">Budget</Label>
                      <Input
                        id="budget"
                        value={projectFormData.budget}
                        onChange={(e) => setProjectFormData(prev => ({ ...prev, budget: e.target.value }))}
                        placeholder="e.g., ₹ 250000"
                        className="bg-black/40 border-white/10 text-white placeholder:text-zinc-500"
                      />
                    </div>
                  </CardContent>
                </Card>

                <div className="flex justify-end gap-4">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsNewProjectReview(false);
                      setProjectFormData({
                        domain: '',
                        companyStage: '',
                        serviceType: '',
                        projectDescription: '',
                        primaryGoals: '',
                        targetAudience: '',
                        companyName: '',
                        techStack: '',
                        links: '',
                        startDate: '',
                        endDate: '',
                        budget: '',
                      });
                    }}
                    className="border-white/40 text-white hover:bg-white hover:text-black"
                  >
                    Back to Form
                  </Button>
                  <Button
                    onClick={handleSubmitProjectForm}
                    disabled={isSubmitting || !projectFormData.domain || !projectFormData.projectDescription}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Finding Matches...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        Find Experts
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-1">
                <Card className="bg-zinc-900/70 border border-white/10">
                  <CardHeader>
                    <CardTitle className="text-lg text-white">Tips</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm text-zinc-400">
                    <p>• <strong>Domain</strong> and <strong>Project Description</strong> are required for matchmaking</p>
                    <p>• Company Stage and Service Type are optional but help improve match quality</p>
                    <p>• The more details you provide, the better we can match you with experts</p>
                    <p>• You can update any field before finding experts</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </motion.div>
        ) : projectMode === 'new' ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="w-full"
          >
            <ClientIntakeFormNew 
              onSubmit={handleSubmit}
              submitLabel="Review & Find Experts"
              isSubmitting={isSubmitting}
              theme="dark"
            />
          </motion.div>
        ) : (showProjectEditView && editingProjectData) ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full"
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-white mb-2">
                  Edit Project: {editingProjectData.title}
                </h2>
                <p className="text-zinc-400">Review and update project information, then find matching experts</p>
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  setShowProjectEditView(false);
                  setEditingProjectData(null);
                  setSelectedProjectId(null);
                }}
                className="border-white/40 text-white hover:bg-white hover:text-black"
              >
                Back to Projects
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <Card className="bg-zinc-950/70 border border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white">Project Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="domain">
                        Domain <span className="text-red-500">*</span>
                      </Label>
                      <Select
                        value={projectFormData.domain}
                        onValueChange={(value) => setProjectFormData(prev => ({ ...prev, domain: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a domain" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="tech">Technology</SelectItem>
                          <SelectItem value="strategy">Strategy & Growth</SelectItem>
                          <SelectItem value="finance">Finances</SelectItem>
                          <SelectItem value="marketing">Marketing</SelectItem>
                          <SelectItem value="entrepreneurship">Entrepreneurship</SelectItem>
                          <SelectItem value="creative">Creative</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="companyStage">Company Stage (Optional)</Label>
                      <Select
                        value={projectFormData.companyStage}
                        onValueChange={(value) => setProjectFormData(prev => ({ ...prev, companyStage: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select company stage" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="idea">Idea Stage</SelectItem>
                          <SelectItem value="early">Early Stage</SelectItem>
                          <SelectItem value="growth">Growth Stage</SelectItem>
                          <SelectItem value="enterprise">Enterprise</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="serviceType">Service Type (Optional)</Label>
                      <Select
                        value={projectFormData.serviceType}
                        onValueChange={(value) => setProjectFormData(prev => ({ ...prev, serviceType: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select service type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="strategy-hour">On-Demand Strategy Hour</SelectItem>
                          <SelectItem value="diagnostic-sprint">Diagnostic Sprint</SelectItem>
                          <SelectItem value="impact-sprint">Impact Sprint</SelectItem>
                          <SelectItem value="embedded-growth-lead">Embedded Growth Lead</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="projectDescription">
                        Project Description <span className="text-red-500">*</span>
                      </Label>
                      <Textarea
                        id="projectDescription"
                        value={projectFormData.projectDescription}
                        onChange={(e) => setProjectFormData(prev => ({ ...prev, projectDescription: e.target.value }))}
                        placeholder="What are you trying to accomplish? Include goals, audience, constraints, and success criteria."
                        className="min-h-32"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="primaryGoals">Primary Goals</Label>
                      <Textarea
                        id="primaryGoals"
                        value={projectFormData.primaryGoals}
                        onChange={(e) => setProjectFormData(prev => ({ ...prev, primaryGoals: e.target.value }))}
                        placeholder="What outcomes do you want? e.g., launch MVP, improve conversion by 20%, migrate infra."
                        className="min-h-24"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="targetAudience">Target Audience</Label>
                      <Input
                        id="targetAudience"
                        value={projectFormData.targetAudience}
                        onChange={(e) => setProjectFormData(prev => ({ ...prev, targetAudience: e.target.value }))}
                        placeholder="Who is this for? e.g., SMB retailers, Gen-Z consumers"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="techStack">Tech Stack / Tools</Label>
                      <Input
                        id="techStack"
                        value={projectFormData.techStack}
                        onChange={(e) => setProjectFormData(prev => ({ ...prev, techStack: e.target.value }))}
                        placeholder="e.g., React, Node, Postgres, AWS, HubSpot"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="startDate">Start Date</Label>
                        <Input
                          id="startDate"
                          type="date"
                          value={formatDateForInput(projectFormData.startDate)}
                          onChange={(e) => setProjectFormData(prev => ({ ...prev, startDate: e.target.value }))}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="endDate">End Date</Label>
                        <Input
                          id="endDate"
                          type="date"
                          value={formatDateForInput(projectFormData.endDate)}
                          onChange={(e) => setProjectFormData(prev => ({ ...prev, endDate: e.target.value }))}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="budget">Budget</Label>
                      <Input
                        id="budget"
                        value={projectFormData.budget}
                        onChange={(e) => setProjectFormData(prev => ({ ...prev, budget: e.target.value }))}
                        placeholder="e.g., ₹ 250000"
                      />
                    </div>
                  </CardContent>
                </Card>

              <div className="flex justify-end gap-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowProjectEditView(false);
                    setEditingProjectData(null);
                    setSelectedProjectId(null);
                  }}
                  className="border-white/40 text-white hover:bg-white hover:text-black"
                >
                  Cancel
                </Button>
                  <Button
                    onClick={handleSubmitProjectForm}
                    disabled={isSubmitting || !projectFormData.domain || !projectFormData.projectDescription}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Finding Matches...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        Find Experts
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-1">
                <Card className="bg-zinc-900/70 border border-white/10">
                  <CardHeader>
                    <CardTitle className="text-lg text-white">Tips</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm text-zinc-400">
                    <p>• <strong>Domain</strong> and <strong>Project Description</strong> are required for matchmaking</p>
                    <p>• Company Stage and Service Type are optional but help improve match quality</p>
                    <p>• The more details you provide, the better we can match you with experts</p>
                    <p>• You can update any field before finding experts</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            {isLoadingProjects ? (
              <div className="flex items-center justify-center py-16">
                <div className="text-center">
                  <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
                    <p className="text-zinc-400">Loading your projects...</p>
                </div>
              </div>
            ) : existingProjects.length === 0 ? (
              <div className="text-center py-16">
                <FolderOpen className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Projects Found</h3>
                <p className="text-zinc-400 mb-6">You don't have any existing projects yet.</p>
                <Button
                  onClick={() => setProjectMode('new')}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Project
                </Button>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <h2 className="text-2xl font-semibold text-white mb-2">
                    Your Projects ({existingProjects.length})
                  </h2>
                  <p className="text-zinc-400">Select a project and click "Find Experts" to review and update information</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {existingProjects.map((project) => (
                    <motion.div
                      key={project.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ y: -4, scale: 1.02 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Card
                        className={`h-full cursor-pointer transition-all duration-200 border-2 ${
                          selectedProjectId === project.id
                            ? 'border-white shadow-lg ring-2 ring-white/40 bg-zinc-950/80'
                            : 'border-white/10 hover:border-white/40 hover:shadow-md bg-zinc-950/60'
                        }`}
                        onClick={() => {
                          setSelectedProjectId(project.id);
                        }}
                      >
                        <CardContent className="p-6 h-full flex flex-col">
                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-3">
                              <h3 className="text-lg font-semibold text-white line-clamp-2 flex-1">
                                {project.title}
                              </h3>
                              {selectedProjectId === project.id && (
                                <div className="ml-2 flex-shrink-0">
                                  <div className="h-5 w-5 rounded-full bg-blue-600 flex items-center justify-center">
                                    <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                    </svg>
                                  </div>
                                </div>
                              )}
                            </div>
                            
                            <p className="text-sm text-zinc-400 line-clamp-3 mb-4 min-h-[3rem]">
                              {project.description || project.primaryGoals || 'No description available'}
                            </p>

                            <div className="space-y-2 mb-4">
                              {project.domain && (
                                <Badge variant="secondary" className="text-xs">
                                  {project.domain.charAt(0).toUpperCase() + project.domain.slice(1)}
                                </Badge>
                              )}
                              {project.companyStage && (
                                <Badge variant="secondary" className="text-xs ml-1">
                                  {project.companyStage.charAt(0).toUpperCase() + project.companyStage.slice(1)}
                                </Badge>
                              )}
                              {project.serviceType && (
                                <Badge variant="secondary" className="text-xs ml-1">
                                  {project.serviceType.charAt(0).toUpperCase() + project.serviceType.slice(1)}
                                </Badge>
                              )}
                            </div>

                            <div className="text-xs text-gray-500 space-y-1">
                              {/* Meta info */}
                              {project.startDate && project.endDate && (
                                <div className="flex items-center gap-1">
                                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                  </svg>
                                  <span className="text-zinc-500">
                                    {new Date(project.startDate).toLocaleDateString()} - {new Date(project.endDate).toLocaleDateString()}
                                  </span>
                                </div>
                              )}
                              {project.budget && (
                                <div className="flex items-center gap-1">
                                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                  <span className="text-zinc-500">Budget: {project.budget}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          <Button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectProjectForEdit(project.id);
                            }}
                            className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white"
                          >
                            <Sparkles className="h-4 w-4 mr-2" />
                            Find Experts
                          </Button>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </>
            )}
          </motion.div>
        )}

      </div>
    </div>
  );
}
