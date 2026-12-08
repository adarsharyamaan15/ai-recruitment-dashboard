"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Users, 
  MessageSquare, 
  Star, 
  MapPin, 
  Clock, 
  DollarSign, 
  Target, 
  Calendar,
  Search,
  Loader2,
  CheckCircle,
  Eye,
  Send,
  Phone,
  Mail,
  ExternalLink,
  Award,
  TrendingUp,
  Briefcase,
  Heart,
  Trash2,
  Bookmark,
  History,
  UserCheck,
  UserX,
  PlayCircle
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface MatchedExpert {
  id: string;
  userId: string;
  name: string;
  email: string;
  bio: string;
  experience: string;
  expertise: string;
  location: string;
  socials: string;
  videoUrl: string;
  isMatched?: boolean;
  lastMessage?: string;
  lastMessageTime?: Date;
  profileImage?: string;
  startDate: Date | undefined;
  matchScore?: number;
  rateRange?: string;
  availability?: string;
  status?: 'active' | 'busy' | 'available';
  rating?: number;
  reviewCount?: number;
  mainDomain?: string;
  industry?: string[];
  languages?: string[];
  advisoryTypes?: string[];
  engagementModels?: string[];
  coreCapability?: string;
  positioningStatement?: string;
  subSpecialities?: string[];
  industryExpertise?: string[];
  timeCommitment?: string;
  engagementType?: string;
  travelWillingness?: string;
  careerHighlights?: any[];
  projectDetails?: any[];
}

interface SavedExpert {
  id: string;
  expertId: string;
  createdAt: string;
  expert: {
    id: string;
    name: string;
    email: string;
    image?: string;
    providerProfile: {
      id: string;
      bio: string;
      expertise: string;
      location: string;
      yearsOfExperience: number;
      mainDomain?: string;
      industry?: any;
      languages?: any;
      coreCapability?: string;
    };
  };
}

interface CurrentMatch {
  id: string;
  userId: string;
  name: string;
  email: string;
  bio: string;
  expertise: string;
  location: string;
  yearsOfExperience: number;
  mainDomain?: string;
  industry?: any;
  languages?: any;
  coreCapability?: string;
  bookingId: string;
  bookingStatus: string;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
}

export default function MatchedExpertsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [experts, setExperts] = useState<MatchedExpert[]>([]);
  const [savedExperts, setSavedExperts] = useState<SavedExpert[]>([]);
  const [currentMatches, setCurrentMatches] = useState<CurrentMatch[]>([]);
  const [filteredExperts, setFilteredExperts] = useState<MatchedExpert[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("current");
  const [isDeletingSaved, setIsDeletingSaved] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  useEffect(() => {
    if (status === "authenticated") {
      fetchData();
    }
  }, [status]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      
      // Fetch matched experts, saved experts, and current matches in parallel
      const [matchesResponse, savedResponse, currentMatchesResponse] = await Promise.all([
        fetch('/api/consumer/matches'),
        fetch('/api/saved-experts'),
        fetch('/api/consumer/current-matches')
      ]);

      if (matchesResponse.ok) {
        const matchesData = await matchesResponse.json();
        const list = Array.isArray(matchesData.matches) ? matchesData.matches : [];
        // Ensure unique experts by id to avoid duplicates
        const seen = new Set<string>();
        const unique = list.filter((e: any) => {
          if (!e?.id) return false;
          if (seen.has(e.id)) return false;
          seen.add(e.id);
          return true;
        });
        setExperts(unique);
        setFilteredExperts(unique);
        
        // Save matches to database for future reference
        await saveMatchesToDatabase(unique);
      }

      if (savedResponse.ok) {
        const savedData = await savedResponse.json();
        setSavedExperts(savedData);
      }

      if (currentMatchesResponse.ok) {
        const currentMatchesData = await currentMatchesResponse.json();
        setCurrentMatches(currentMatchesData.matches || []);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load data");
    } finally {
      setIsLoading(false);
    }
  };

  // Function to save match details to database
  const saveMatchesToDatabase = async (matches: MatchedExpert[]) => {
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
            expertTitle: match.coreCapability || match.expertise,
            expertDescription: match.bio || match.positioningStatement || 'Experienced professional',
            expertImageUrl: match.profileImage,
            coreCapability: match.coreCapability,
            subSpecialities: match.subSpecialities || [],
            industryExpertise: match.industryExpertise || [],
            yearsOfExperience: (match as any).yearsOfExperience,
            languages: match.languages || [],
            engagementType: match.engagementType,
            generalAvailability: match.availability,
            experience: match.experience,
            topExperiences: match.careerHighlights || [],
          }),
        });
      }
    } catch (error) {
      console.error('Error saving matches to database:', error);
      // Don't show error to user as this is background operation
    }
  };

  const handleDeleteSavedExpert = async (expertId: string) => {
    try {
      setIsDeletingSaved(expertId);
      const response = await fetch(`/api/saved-experts/delete?expertId=${expertId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setSavedExperts(prev => prev.filter(saved => saved.expertId !== expertId));
        toast.success("Expert removed from saved list");
      } else {
        toast.error("Failed to remove expert");
      }
    } catch (error) {
      console.error("Error deleting saved expert:", error);
      toast.error("Failed to remove expert");
    } finally {
      setIsDeletingSaved(null);
    }
  };

  const handleContactExpert = (expertId: string) => {
    router.push(`/consumer-dashboard/chats?expert=${expertId}`);
  };

  const handleViewProfile = (expertId: string) => {
    router.push(`/consumer-dashboard/match-details/${expertId}`);
  };

  const handleSaveExpert = async (expertId: string) => {
    try {
      const response = await fetch('/api/saved-experts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ expertId }),
      });

      if (response.ok) {
        toast.success("Expert saved successfully");
        // Refresh saved experts list
        const savedResponse = await fetch('/api/saved-experts');
        if (savedResponse.ok) {
          const savedData = await savedResponse.json();
          setSavedExperts(savedData);
        }
      } else if (response.status === 409) {
        toast.error("Expert already saved");
      } else {
        toast.error("Failed to save expert");
      }
    } catch (error) {
      console.error("Error saving expert:", error);
      toast.error("Failed to save expert");
    }
  };

  // Filter experts based on search term
  useEffect(() => {
    let filtered = experts;
    if (searchTerm) {
      filtered = experts.filter(expert =>
        expert.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        expert.expertise.toLowerCase().includes(searchTerm.toLowerCase()) ||
        expert.bio.toLowerCase().includes(searchTerm.toLowerCase()) ||
        expert.location.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    setFilteredExperts(filtered);
  }, [experts, searchTerm]);

  if (status === "loading" || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 rounded-full bg-gradient-to-br from-pink-500 to-rose-600">
            <Heart className="h-8 w-8 text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-pink-600 to-rose-600 bg-clip-text text-transparent">
              My Matches
            </h1>
            <p className="text-lg text-muted-foreground">
              Manage your saved experts and view your match history
            </p>
          </div>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        <Card className="border-2 border-pink-100 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-pink-100">
                <Bookmark className="h-5 w-5 text-pink-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Saved Experts</p>
                <p className="text-2xl font-bold text-pink-600">{savedExperts.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-blue-100 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Matches</p>
                <p className="text-2xl font-bold text-blue-600">{experts.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-green-100 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-100">
                <PlayCircle className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Current Matches</p>
                <p className="text-2xl font-bold text-green-600">
                  {currentMatches.length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Search Bar */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search experts by name, expertise, or location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </motion.div>

      {/* Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger 
              value="current" 
              className="bg-gradient-to-r from-green-500 to-emerald-600 text-white data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-600 data-[state=active]:to-emerald-700"
            >
              <PlayCircle className="h-4 w-4 mr-2" />
              Current Matches
            </TabsTrigger>
            <TabsTrigger 
              value="saved" 
              className="bg-gradient-to-r from-pink-500 to-rose-600 text-white data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-rose-700"
            >
              <Bookmark className="h-4 w-4 mr-2" />
              Saved Experts
            </TabsTrigger>
            <TabsTrigger 
              value="history"
              className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-indigo-700"
            >
              <History className="h-4 w-4 mr-2" />
              Match History
            </TabsTrigger>
          </TabsList>

          {/* Current Matches Tab */}
          <TabsContent value="current" className="mt-6">
            <AnimatePresence>
              {currentMatches.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-12"
                >
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-green-100 to-emerald-100 flex items-center justify-center">
                    <PlayCircle className="h-8 w-8 text-green-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No current matches</h3>
                  <p className="text-gray-600 mb-4">
                    You don't have any active engagements with experts at the moment
                  </p>
                  <Button
                    onClick={() => router.push("/consumer-dashboard/browse")}
                    className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                  >
                    Browse Experts
                  </Button>
                </motion.div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                  {currentMatches.map((match, index) => (
                    <motion.div
                      key={`${match.id}-${index}`}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="h-full"
                    >
                      <Card className="border-2 border-green-100 shadow-lg hover:shadow-xl transition-all duration-300 hover:border-green-200 h-full flex flex-col">
                        <CardHeader className="pb-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-12 w-12 border-2 border-green-200">
                                <AvatarFallback className="bg-gradient-to-br from-green-500 to-emerald-600 text-white font-semibold">
                                  {match.name.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <h3 className="font-semibold text-gray-900">{match.name}</h3>
                                <p className="text-sm text-gray-600">{match.expertise}</p>
                              </div>
                            </div>
                            <Badge className="bg-gradient-to-r from-green-500 to-emerald-600 text-white text-xs">
                              {match.bookingStatus}
                            </Badge>
                          </div>
                        </CardHeader>

                        <CardContent className="space-y-4 flex flex-col grow">
                          <p className="text-sm text-gray-700 line-clamp-3">
                            {match.bio || "No bio available"}
                          </p>

                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {match.location || "Location not specified"}
                            </span>
                            <span className="flex items-center gap-1">
                              <Briefcase className="h-3 w-3" />
                              {match.yearsOfExperience} years
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {new Date(match.startDate).toLocaleDateString()}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {match.bookingStatus}
                            </span>
                          </div>

                          <div className="flex gap-2 pt-2 mt-auto">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleViewProfile(match.id)}
                              className="flex-1"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View Profile
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleContactExpert(match.id)}
                              className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                            >
                              <MessageSquare className="h-3 w-3 mr-1" />
                              Message
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              )}
            </AnimatePresence>
          </TabsContent>

          {/* Saved Experts Tab */}
          <TabsContent value="saved" className="mt-6">
            <AnimatePresence>
              {savedExperts.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-12"
                >
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-pink-100 to-rose-100 flex items-center justify-center">
                    <Bookmark className="h-8 w-8 text-pink-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No saved experts yet</h3>
                  <p className="text-gray-600 mb-4">
                    Save experts you're interested in working with for easy access later
                  </p>
                  <Button
                    onClick={() => router.push("/consumer-dashboard/browse")}
                    className="bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700"
                  >
                    Browse Experts
                  </Button>
                </motion.div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                  {savedExperts.map((savedExpert, index) => (
                    <motion.div
                      key={`${savedExpert.id}-${index}`}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="h-full"
                    >
                      <Card className="border-2 border-pink-100 shadow-lg hover:shadow-xl transition-all duration-300 hover:border-pink-200 h-full flex flex-col">
                        <CardHeader className="pb-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                                                              <Avatar className="h-12 w-12 border-2 border-pink-200">
                                  <AvatarImage src={savedExpert.expert.image} />
                                  <AvatarFallback className="bg-gradient-to-br from-pink-500 to-rose-600 text-white font-semibold">
                                    {savedExpert.expert.name.charAt(0)}
                                  </AvatarFallback>
                                </Avatar>
                              <div>
                                <h3 className="font-semibold text-gray-900">{savedExpert.expert.name}</h3>
                                <p className="text-sm text-gray-600">{savedExpert.expert.providerProfile?.expertise}</p>
                              </div>
                            </div>
                            <Badge className="bg-gradient-to-r from-pink-500 to-rose-600 text-white text-xs">
                              Saved
                            </Badge>
                          </div>
                        </CardHeader>

                        <CardContent className="space-y-4 flex flex-col grow">
                          <p className="text-sm text-gray-700 line-clamp-3">
                            {savedExpert.expert.providerProfile?.bio || "No bio available"}
                          </p>

                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {savedExpert.expert.providerProfile?.location || "Location not specified"}
                            </span>
                            <span className="flex items-center gap-1">
                              <Target className="h-3 w-3" />
                              {savedExpert.expert.providerProfile?.yearsOfExperience || 0} years
                            </span>
                            {savedExpert.expert.providerProfile?.mainDomain && (
                              <span className="flex items-center gap-1">
                                <Briefcase className="h-3 w-3" />
                                {savedExpert.expert.providerProfile.mainDomain}
                              </span>
                            )}
                          </div>

                          {savedExpert.expert.providerProfile?.coreCapability && (
                            <div className="text-xs text-gray-600">
                              <span className="font-medium">Core Capability:</span> {savedExpert.expert.providerProfile.coreCapability}
                            </div>
                          )}

                          <div className="flex gap-2 pt-2 mt-auto">
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-1"
                              onClick={() => handleViewProfile(savedExpert.expertId)}
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Button>
                            <Button
                              size="sm"
                              className="flex-1 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700"
                              onClick={() => handleContactExpert(savedExpert.expertId)}
                            >
                              <Send className="h-3 w-3 mr-1" />
                              Contact
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDeleteSavedExpert(savedExpert.expertId)}
                              disabled={isDeletingSaved === savedExpert.expertId}
                            >
                              {isDeletingSaved === savedExpert.expertId ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Trash2 className="h-3 w-3" />
                              )}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              )}
            </AnimatePresence>
          </TabsContent>

          {/* Match History Tab */}
          <TabsContent value="history" className="mt-6">
            <AnimatePresence>
              {filteredExperts.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-12"
                >
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center">
                    <History className="h-8 w-8 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No match history found</h3>
                  <p className="text-gray-600 mb-4">
                    {searchTerm
                      ? "Try adjusting your search terms"
                      : "Start by using AI matchmaking to find experts for your project"
                    }
                  </p>
                  {!searchTerm && (
                    <Button
                      onClick={() => router.push("/consumer-dashboard/ai-match")}
                      className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                    >
                      Try AI Matchmaking
                    </Button>
                  )}
                </motion.div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                  {filteredExperts.map((expert, index) => (
                    <motion.div
                      key={`${expert.id}-${index}`}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="h-full"
                    >
                      <Card className="border-2 border-blue-100 shadow-lg hover:shadow-xl transition-all duration-300 hover:border-blue-200 h-full flex flex-col">
                        <CardHeader className="pb-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-12 w-12 border-2 border-blue-200">
                                <AvatarImage src={expert.profileImage} />
                                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-semibold">
                                  {expert.name.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <h3 className="font-semibold text-gray-900">{expert.name}</h3>
                                <p className="text-sm text-gray-600">{expert.expertise}</p>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              {expert.matchScore && (
                                <Badge className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-xs">
                                  {expert.matchScore}% Match
                                </Badge>
                              )}
                              <div className="flex items-center gap-1">
                                <div className={`w-2 h-2 rounded-full ${
                                  expert.status === 'available' ? 'bg-green-500' :
                                  expert.status === 'busy' ? 'bg-yellow-500' : 'bg-gray-500'
                                }`} />
                                <span className="text-xs text-gray-500 capitalize">
                                  {expert.status || 'unknown'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </CardHeader>

                        <CardContent className="space-y-4 flex flex-col grow">
                          <p className="text-sm text-gray-700 line-clamp-3">
                            {expert.bio}
                          </p>

                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {expert.location}
                            </span>
                            <span className="flex items-center gap-1">
                              <Target className="h-3 w-3" />
                              {expert.experience} years
                            </span>
                            {expert.mainDomain && (
                              <span className="flex items-center gap-1">
                                <Briefcase className="h-3 w-3" />
                                {expert.mainDomain}
                              </span>
                            )}
                          </div>

                          {expert.coreCapability && (
                            <div className="text-xs text-gray-600">
                              <span className="font-medium">Core Capability:</span> {expert.coreCapability}
                            </div>
                          )}

                          {expert.rating && (
                            <div className="flex items-center gap-2">
                              <div className="flex items-center gap-1">
                                {[...Array(5)].map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`h-3 w-3 ${
                                      i < Math.floor(expert.rating!) ? 'text-yellow-500 fill-current' : 'text-gray-300'
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="text-xs text-gray-600">
                                {expert.rating} ({expert.reviewCount || 0} reviews)
                              </span>
                            </div>
                          )}

                          {expert.rateRange && (
                            <div className="flex items-center gap-1 text-xs text-gray-600">
                              <DollarSign className="h-3 w-3" />
                              <span>{expert.rateRange}</span>
                            </div>
                          )}

                          <div className="flex gap-2 pt-2 mt-auto">
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-1"
                              onClick={() => handleViewProfile(expert.id)}
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Button>
                            <Button
                              size="sm"
                              className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                              onClick={() => handleContactExpert(expert.id)}
                            >
                              <Send className="h-3 w-3 mr-1" />
                              Contact
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleSaveExpert(expert.id)}
                              className="border-pink-200 text-pink-600 hover:bg-pink-50"
                            >
                              <Bookmark className="h-3 w-3" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              )}
            </AnimatePresence>
          </TabsContent>
        </Tabs>
      </motion.div>
    </div>
  );
} 