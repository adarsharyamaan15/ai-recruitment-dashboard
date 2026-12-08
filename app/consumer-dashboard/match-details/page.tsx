"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { 
  MessageCircle, 
  User, 
  Target,
  ArrowRight,
  Sparkles,
  Users,
  CheckCircle,
  Clock,
  Zap,
  Heart,
  Brain,
  Lightbulb,
  Globe,
  Award,
  Bookmark
} from "lucide-react";

interface ExpertData {
  id: string;
  userId?: string; // Add userId field for compatibility
  name: string;
  title: string;
  description: string;
  imageUrl: string;
  coreCapability?: string;
  subSpecialities?: string[];
  industryExpertise?: string[];
  yearsOfExperience?: number;
  languages?: string[];
  engagementType?: string | null;
  generalAvailability?: string | null;
  experience?: string | null;
  topExperiences?: any[];
  match?: number;
  achievements?: string[];
}

export default function MatchDetailsIndex() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [matches, setMatches] = useState<ExpertData[]>([]);
  const [savedMatches, setSavedMatches] = useState<ExpertData[]>([]);
  const [matchHistory, setMatchHistory] = useState<ExpertData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<'matches' | 'history'>('matches');

  useEffect(() => {
    // Check if there's an expertId query parameter and redirect to dynamic route
    const expertId = searchParams?.get('expertId');
    if (expertId) {
      console.log('Redirecting to dynamic route for expertId:', expertId);
      router.replace(`/consumer-dashboard/match-details/${expertId}`);
      return;
    }

    const loadMatches = async () => {
      try {
        setLoading(true);
        
        // First try to fetch user's current matches
        const currentMatchesResponse = await fetch('/api/consumer/current-matches');
        let currentMatches = [];
        
        if (currentMatchesResponse.ok) {
          const currentData = await currentMatchesResponse.json();
          currentMatches = currentData.matches || [];
        }
        
        // Always load saved matches and match history
        await loadSavedMatches();
        await loadMatchHistory();
        
        // If no current matches, try to fetch saved matches
        if (currentMatches.length === 0) {
          const savedMatchesResponse = await fetch('/api/consumer/saved-matches-db');
          if (savedMatchesResponse.ok) {
            const savedData = await savedMatchesResponse.json();
            const savedMatches = savedData.matches || [];
            
            // Transform saved matches to our interface
            const transformedSavedMatches = savedMatches.map((match: any) => ({
              id: match.providerId,
              name: match.expertName || 'Expert',
              title: match.expertTitle || 'Professional',
              description: match.expertDescription || 'Experienced professional',
              imageUrl: match.expertImageUrl || '/images/person1.png',
              coreCapability: match.coreCapability,
              subSpecialities: match.subSpecialities || [],
              industryExpertise: match.industryExpertise || [],
              yearsOfExperience: match.yearsOfExperience,
              languages: match.languages || [],
              engagementType: match.engagementType,
              generalAvailability: match.generalAvailability,
              experience: match.experience,
              topExperiences: match.topExperiences || [],
            }));
            
            setMatches(transformedSavedMatches);
            return;
          }
        }
        
        if (currentMatches.length > 0) {
          // Transform current match data to our interface
          const transformedMatches = currentMatches.map((match: any) => ({
            id: match.provider?.providerProfile?.id || match.providerId, // Use providerProfile.id for browse page compatibility
            userId: match.providerId, // Keep userId for other uses
            name: match.provider?.name || 'Expert',
            title: match.provider?.coreCapability || 'Professional',
            description: match.provider?.positioningStatement || match.provider?.bio || 'Experienced professional',
            imageUrl: match.provider?.profileImageUrl || '/images/person1.png',
            coreCapability: match.provider?.coreCapability,
            subSpecialities: match.provider?.subSpecialities || [],
            industryExpertise: match.provider?.industryExpertise || [],
            yearsOfExperience: match.provider?.yearsOfExperience,
            languages: match.provider?.languages || [],
            engagementType: match.provider?.engagementType,
            generalAvailability: match.provider?.generalAvailability,
            experience: match.provider?.experience,
            topExperiences: match.provider?.topExperiences || [],
          }));
          
          setMatches(transformedMatches);
        } else {
          setMatches([]);
        }
      } catch (err: any) {
        console.error('Error loading matches:', err);
        setError(err.message || 'Failed to load matches');
      } finally {
        setLoading(false);
      }
    };

    loadMatches();
  }, [searchParams, router]);

  // Function to load saved matches
  const loadSavedMatches = async () => {
    try {
      console.log('🔍 Loading saved matches...');
      const response = await fetch('/api/consumer/saved-matches-db');
      console.log('📡 Load saved matches response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        const savedMatches = data.matches || [];
        console.log('📦 Loaded saved matches:', savedMatches.length);
        
        const transformedSavedMatches = savedMatches.map((match: any) => ({
          id: match.providerId,
          name: match.expertName || 'Expert',
          title: match.expertTitle || 'Professional',
          description: match.expertDescription || 'Experienced professional',
          imageUrl: match.expertImageUrl || '/images/person1.png',
          coreCapability: match.coreCapability,
          subSpecialities: match.subSpecialities || [],
          industryExpertise: match.industryExpertise || [],
          yearsOfExperience: match.yearsOfExperience,
          languages: match.languages || [],
          engagementType: match.engagementType,
          generalAvailability: match.generalAvailability,
          experience: match.experience,
          topExperiences: match.topExperiences || [],
          match: match.matchScore ? Math.round(match.matchScore * 100) : 85,
          achievements: match.matchReasons || [],
        }));
        
        setSavedMatches(transformedSavedMatches);
        console.log('✅ Saved matches loaded successfully');
      } else {
        const errorData = await response.json();
        console.error('❌ Failed to load saved matches:', response.status, errorData);
      }
    } catch (error) {
      console.error('❌ Error loading saved matches:', error);
    }
  };

  // Function to load match history (experts from completed projects)
  const loadMatchHistory = async () => {
    try {
      // For now, we'll use a placeholder. In a real app, this would fetch from a projects/completed matches API
      const response = await fetch('/api/consumer/projects?status=COMPLETED');
      if (response.ok) {
        const data = await response.json();
        // This would need to be implemented based on your project structure
        setMatchHistory([]);
      }
    } catch (error) {
      console.error('Error loading match history:', error);
    }
  };

  // Function to save match details to database
  const saveMatchesToDatabase = async (matches: ExpertData[]) => {
    try {
      for (const match of matches) {
        await fetch('/api/consumer/saved-matches-db', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            providerId: match.id,
            expertName: match.name,
            expertTitle: match.title,
            expertDescription: match.description,
            expertImageUrl: match.imageUrl,
            coreCapability: match.coreCapability,
            subSpecialities: match.subSpecialities,
            industryExpertise: match.industryExpertise,
            yearsOfExperience: match.yearsOfExperience,
            languages: match.languages,
            engagementType: match.engagementType,
            generalAvailability: match.generalAvailability,
            experience: match.experience,
            topExperiences: match.topExperiences,
          }),
        });
      }
    } catch (error) {
      console.error('Error saving matches to database:', error);
      // Don't show error to user as this is background operation
    }
  };

  const handleViewMatch = (expert: ExpertData) => {
    // Use userId for the dynamic route that expects userId
    const expertId = expert.userId || expert.id;
    router.push(`/consumer-dashboard/match-details/${expertId}`);
  };

  const handleStartChat = (expert: ExpertData) => {
    // Use userId for chat functionality
    const expertId = expert.userId || expert.id;
    router.push(`/consumer-dashboard/chats?expert=${expertId}`);
  };

  const handleViewProfile = (expert: ExpertData) => {
    // Use userId for the browse page since it now uses the public endpoint
    const expertId = expert.userId || expert.id;
    router.push(`/consumer-dashboard/browse/${expertId}`);
  };

  // Function to save an expert to saved matches
  const handleSaveExpert = async (expert: ExpertData) => {
    try {
      console.log('💾 Attempting to save expert:', expert.name);
      const response = await fetch('/api/consumer/saved-matches-db', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          providerId: expert.id,
          expertName: expert.name,
          expertTitle: expert.title,
          expertDescription: expert.description,
          expertImageUrl: expert.imageUrl,
          coreCapability: expert.coreCapability,
          subSpecialities: expert.subSpecialities,
          industryExpertise: expert.industryExpertise,
          yearsOfExperience: expert.yearsOfExperience,
          languages: expert.languages,
          engagementType: expert.engagementType,
          generalAvailability: expert.generalAvailability,
          experience: expert.experience,
          topExperiences: expert.topExperiences,
          matchScore: expert.match ? expert.match / 100 : 0.85,
          matchReasons: expert.achievements || [],
        }),
      });

      console.log('📡 Response status:', response.status);
      
      if (response.ok) {
        // Add to saved matches state
        setSavedMatches(prev => [...prev, expert]);
        console.log('✅ Expert saved successfully');
        // Show success message
        alert('Expert saved successfully!');
      } else {
        const errorData = await response.json();
        console.error('❌ Failed to save expert:', response.status, errorData);
        alert('Failed to save expert. Please try again.');
      }
    } catch (error) {
      console.error('❌ Error saving expert:', error);
      alert('Error saving expert. Please try again.');
    }
  };

  // Helper function to get current data based on active section
  const getCurrentData = () => {
    switch (activeSection) {
      case 'history':
        return matchHistory;
      default:
        // For matches section, combine current matches and saved matches
        const combinedMatches = [...matches, ...savedMatches];
        // Remove duplicates based on expert ID
        const uniqueMatches = combinedMatches.filter((match, index, self) => 
          index === self.findIndex(m => m.id === match.id)
        );
        return uniqueMatches;
    }
  };

  const getSectionTitle = () => {
    switch (activeSection) {
      case 'history':
        return 'Match History';
      default:
        return 'Matches';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center shadow-[0_0_24px_rgba(59,130,246,0.6)]">
            <Sparkles className="w-8 h-8 text-white animate-pulse" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Loading your matches</h2>
          <p className="text-sm text-zinc-400">Fetching your expert matches...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 border border-red-500/40 flex items-center justify-center">
            <Target className="w-8 h-8 text-red-400" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Error loading matches</h2>
          <p className="text-sm text-zinc-400 mb-4 max-w-md mx-auto">{error}</p>
          <Button
            onClick={() => router.push('/consumer-dashboard')}
            className="bg-white text-black hover:bg-zinc-200"
          >
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const currentData = getCurrentData();
  
  if (currentData.length === 0 && activeSection === 'matches') {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center">
            <Users className="w-8 h-8 text-zinc-300" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">No matches yet</h2>
          <p className="text-sm text-zinc-400 mb-6">
            You don&apos;t have any expert matches yet. Complete your project requirements to get matched with the best experts for your needs.
          </p>
          <div className="space-y-3">
            <Button 
              onClick={() => router.push('/consumer-dashboard/ai-match')}
              className="w-full bg-white text-black hover:bg-zinc-200"
            >
              <Target className="w-4 h-4 mr-2" />
              Find expert matches
            </Button>
            <Button 
              variant="outline" 
              onClick={() => router.push('/consumer-dashboard')}
              className="w-full border-zinc-700 text-zinc-200 hover:bg-zinc-900"
            >
              Back to dashboard
            </Button>
          </div>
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
              <h1 className="text-xl font-semibold text-white">{getSectionTitle()}</h1>
            </div>
          </div>
          
          {/* Section Buttons */}
          <div className="flex gap-2 pb-4">
            <Button
              variant={activeSection === 'matches' ? 'default' : 'outline'}
              onClick={() => setActiveSection('matches')}
              className={`flex items-center gap-2 ${
                activeSection === 'matches'
                  ? 'bg-white text-black hover:bg-zinc-200'
                  : 'border-zinc-700 text-zinc-200 hover:bg-zinc-900'
              }`}
            >
              <Heart className="w-4 h-4" />
              Matches
            </Button>
            <Button
              variant={activeSection === 'history' ? 'default' : 'outline'}
              onClick={() => setActiveSection('history')}
              className={`flex items-center gap-2 ${
                activeSection === 'history'
                  ? 'bg-white text-black hover:bg-zinc-200'
                  : 'border-zinc-700 text-zinc-200 hover:bg-zinc-900'
              }`}
            >
              <Clock className="w-4 h-4" />
              Match history
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentData.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center">
              <Users className="w-8 h-8 text-zinc-300" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">
              {activeSection === 'history' ? 'No match history' : 'No matches'}
            </h3>
            <p className="text-sm text-zinc-400">
              {activeSection === 'history' ? 'You haven&apos;t completed any projects yet.' : 'No matches found.'}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {currentData.map((expert, index) => (
              <motion.div
                key={`${expert.id || 'expert'}-${index}-${activeSection}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="hover:shadow-xl transition-shadow duration-300 border border-white/10 bg-zinc-900/70">
                  <div className="flex p-6">
                    {/* Image and Basic Info */}
                    <div className="flex-shrink-0 mr-6">
                      <Avatar className="w-20 h-20">
                        <AvatarImage src={expert.imageUrl} alt={expert.name} />
                        <AvatarFallback className="text-lg">
                          {expert.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <h3 className="text-xl font-bold text-white mb-1">{expert.name}</h3>
                          <p className="text-sm text-zinc-400 mb-3">{expert.title}</p>
                          
                          {/* Expertise Row */}
                          <div className="flex flex-wrap gap-4 mb-4">
                            {expert.coreCapability && (
                              <div className="flex items-center gap-2">
                                <Target className="w-4 h-4 text-blue-400" />
                                <span className="text-sm text-zinc-200">{expert.coreCapability}</span>
                              </div>
                            )}
                            {expert.yearsOfExperience && (
                              <div className="flex items-center gap-2">
                                <Award className="w-4 h-4 text-emerald-400" />
                                <span className="text-sm text-zinc-200">{expert.yearsOfExperience}+ years</span>
                              </div>
                            )}
                            {expert.engagementType && (
                              <div className="flex items-center gap-2">
                                <Clock className="w-4 h-4 text-purple-400" />
                                <span className="text-sm text-zinc-200">{expert.engagementType}</span>
                              </div>
                            )}
                          </div>
                          
                          {/* Specializations */}
                          {expert.subSpecialities && expert.subSpecialities.length > 0 && (
                            <div className="mb-4">
                              <div className="flex flex-wrap gap-1">
                                {expert.subSpecialities.slice(0, 4).map((specialty, idx) => (
                                  <Badge key={idx} variant="secondary" className="text-xs bg-zinc-800 text-zinc-100 border-zinc-700">
                                    {specialty}
                                  </Badge>
                                ))}
                                {expert.subSpecialities.length > 4 && (
                                  <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-300">
                                    +{expert.subSpecialities.length - 4} more
                                  </Badge>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                        
                        {/* Actions */}
                        <div className="flex flex-col gap-2 ml-4">
                          <Button 
                            onClick={() => handleViewMatch(expert)}
                            className="bg-white text-black hover:bg-zinc-200"
                          >
                            <Target className="w-4 h-4 mr-2" />
                            View Details
                          </Button>
                          
                          {activeSection === 'matches' && (
                            <Button 
                              onClick={() => handleSaveExpert(expert)}
                              variant="outline"
                              className="text-xs border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10"
                            >
                              <Bookmark className="w-3 h-3 mr-1" />
                              Save Expert
                            </Button>
                          )}
                          
                          <div className="grid grid-cols-2 gap-2">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleStartChat(expert)}
                              className="text-xs border-zinc-700 text-zinc-200 hover:bg-zinc-900"
                            >
                              <MessageCircle className="w-3 h-3 mr-1" />
                              Chat
                            </Button>
                            
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleViewProfile(expert)}
                              className="text-xs border-zinc-700 text-zinc-200 hover:bg-zinc-900"
                            >
                              <User className="w-3 h-3 mr-1" />
                              Profile
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        {/* How We Match Information */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-12"
        >
          <Card className="border border-white/10 bg-zinc-900/70">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white">
                <Sparkles className="w-5 h-5 text-blue-300" />
                How we match you with experts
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
                    <h4 className="font-medium text-white mb-1">Experts ready to connect</h4>
                    <p className="text-sm text-zinc-400">
                      Your matched experts are waiting to connect with you. Click the <strong className="font-semibold text-zinc-100">&quot;Start Conversation&quot;</strong> button on any expert profile to initiate a chat and share your project details directly with them.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
