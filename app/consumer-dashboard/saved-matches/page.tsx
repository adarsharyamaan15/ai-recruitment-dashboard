"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  Bookmark,
  BookmarkCheck,
  Search,
  Filter,
  Star,
  Eye,
  Edit,
  Trash2
} from "lucide-react";

interface SavedMatch {
  id: string;
  providerId: string;
  expertName: string;
  expertTitle: string;
  expertDescription: string;
  expertImageUrl?: string;
  coreCapability?: string;
  subSpecialities: string[];
  industryExpertise: string[];
  yearsOfExperience?: number;
  languages: string[];
  engagementType?: string;
  generalAvailability?: string;
  experience?: any;
  topExperiences?: any[];
  matchScore?: number;
  matchReasons: string[];
  isBookmarked: boolean;
  notes?: string;
  lastViewedAt?: string;
  viewCount: number;
  savedAt: string;
  status: string;
}

export default function SavedMatchesPage() {
  const router = useRouter();
  const [savedMatches, setSavedMatches] = useState<SavedMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterBookmarked, setFilterBookmarked] = useState(false);
  const [editingMatch, setEditingMatch] = useState<string | null>(null);
  const [editNotes, setEditNotes] = useState("");

  useEffect(() => {
    loadSavedMatches();
  }, []);

  const loadSavedMatches = async () => {
    try {
      setLoading(true);
      
      const response = await fetch('/api/consumer/saved-matches-db');
      if (!response.ok) {
        throw new Error('Failed to fetch saved matches');
      }
      
      const data = await response.json();
      setSavedMatches(data.matches || []);
    } catch (err: any) {
      console.error('Error loading saved matches:', err);
      setError(err.message || 'Failed to load saved matches');
    } finally {
      setLoading(false);
    }
  };

  const handleBookmarkToggle = async (matchId: string, isBookmarked: boolean) => {
    try {
      const response = await fetch(`/api/consumer/saved-matches-db/${matchId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          isBookmarked: !isBookmarked
        }),
      });

      if (response.ok) {
        setSavedMatches(prev => 
          prev.map(match => 
            match.id === matchId 
              ? { ...match, isBookmarked: !isBookmarked }
              : match
          )
        );
      }
    } catch (error) {
      console.error('Error updating bookmark:', error);
    }
  };

  const handleNotesUpdate = async (matchId: string) => {
    try {
      const response = await fetch(`/api/consumer/saved-matches-db/${matchId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          notes: editNotes
        }),
      });

      if (response.ok) {
        setSavedMatches(prev => 
          prev.map(match => 
            match.id === matchId 
              ? { ...match, notes: editNotes }
              : match
          )
        );
        setEditingMatch(null);
        setEditNotes("");
      }
    } catch (error) {
      console.error('Error updating notes:', error);
    }
  };

  const handleDeleteMatch = async (matchId: string) => {
    if (!confirm('Are you sure you want to remove this match from your saved list?')) {
      return;
    }

    try {
      const response = await fetch(`/api/consumer/saved-matches-db/${matchId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setSavedMatches(prev => prev.filter(match => match.id !== matchId));
      }
    } catch (error) {
      console.error('Error deleting match:', error);
    }
  };

  const filteredMatches = savedMatches.filter(match => {
    const matchesSearch = match.expertName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         match.expertTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         match.coreCapability?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesBookmark = !filterBookmarked || match.isBookmarked;
    
    return matchesSearch && matchesBookmark;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center">
            <Sparkles className="w-8 h-8 text-white animate-pulse" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Loading Your Saved Matches</h2>
          <p className="text-gray-600">Fetching your expert matches...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
            <Target className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Matches</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={() => router.push('/consumer-dashboard')}>
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <h1 className="text-xl font-semibold text-gray-900">Your Saved Matches</h1>
              <Badge variant="secondary" className="bg-purple-100 text-purple-800">
                {filteredMatches.length} {filteredMatches.length === 1 ? 'Match' : 'Matches'}
              </Badge>
            </div>
            <Button 
              variant="outline" 
              onClick={() => router.push('/consumer-dashboard/match-details')}
            >
              <Target className="w-4 h-4 mr-2" />
              View All Matches
            </Button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search experts by name, title, or expertise..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Button
            variant={filterBookmarked ? "default" : "outline"}
            onClick={() => setFilterBookmarked(!filterBookmarked)}
            className="flex items-center gap-2"
          >
            <Filter className="w-4 h-4" />
            {filterBookmarked ? 'Show All' : 'Bookmarked Only'}
          </Button>
        </div>

        {/* Saved Matches Grid */}
        {filteredMatches.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
              <Bookmark className="w-8 h-8 text-gray-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              {searchQuery || filterBookmarked ? 'No Matches Found' : 'No Saved Matches Yet'}
            </h2>
            <p className="text-gray-600 mb-6">
              {searchQuery || filterBookmarked 
                ? 'Try adjusting your search or filter criteria.'
                : 'View your expert matches to start saving them for future reference.'
              }
            </p>
            <Button 
              onClick={() => router.push('/consumer-dashboard/match-details')}
              className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white"
            >
              <Target className="w-4 h-4 mr-2" />
              View Expert Matches
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredMatches.map((match, index) => (
              <motion.div
                key={match.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="h-full hover:shadow-lg transition-shadow duration-300">
                  <CardHeader className="text-center">
                    <div className="relative">
                      <Avatar className="w-20 h-20 mx-auto mb-4">
                        <AvatarImage src={match.expertImageUrl} alt={match.expertName} />
                        <AvatarFallback className="text-lg">
                          {match.expertName.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      {match.isBookmarked && (
                        <div className="absolute -top-2 -right-2">
                          <BookmarkCheck className="w-6 h-6 text-yellow-500 fill-current" />
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-lg font-bold text-gray-900">{match.expertName}</h3>
                      <p className="text-sm text-gray-600">{match.expertTitle}</p>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {/* Expert Details */}
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                        <Brain className="w-4 h-4" />
                        Expertise
                      </h4>
                      <div className="space-y-1">
                        {match.coreCapability && (
                          <div className="flex items-center gap-2">
                            <Target className="w-3 h-3 text-blue-600" />
                            <span className="text-xs text-gray-700">{match.coreCapability}</span>
                          </div>
                        )}
                        {match.yearsOfExperience && (
                          <div className="flex items-center gap-2">
                            <Award className="w-3 h-3 text-green-600" />
                            <span className="text-xs text-gray-700">{match.yearsOfExperience}+ years</span>
                          </div>
                        )}
                        {match.engagementType && (
                          <div className="flex items-center gap-2">
                            <Clock className="w-3 h-3 text-purple-600" />
                            <span className="text-xs text-gray-700">{match.engagementType}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Specializations */}
                    {match.subSpecialities && match.subSpecialities.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                          <Lightbulb className="w-4 h-4" />
                          Specializations
                        </h4>
                        <div className="flex flex-wrap gap-1">
                          {match.subSpecialities.slice(0, 3).map((specialty, idx) => (
                            <Badge key={idx} variant="secondary" className="text-xs">
                              {specialty}
                            </Badge>
                          ))}
                          {match.subSpecialities.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{match.subSpecialities.length - 3} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Languages */}
                    {match.languages && match.languages.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                          <Globe className="w-4 h-4" />
                          Languages
                        </h4>
                        <div className="flex flex-wrap gap-1">
                          {match.languages.slice(0, 2).map((language, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {language}
                            </Badge>
                          ))}
                          {match.languages.length > 2 && (
                            <Badge variant="outline" className="text-xs">
                              +{match.languages.length - 2} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Notes Section */}
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                        <Edit className="w-4 h-4" />
                        Notes
                      </h4>
                      {editingMatch === match.id ? (
                        <div className="space-y-2">
                          <Textarea
                            value={editNotes}
                            onChange={(e) => setEditNotes(e.target.value)}
                            placeholder="Add your notes about this expert..."
                            rows={2}
                          />
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => handleNotesUpdate(match.id)}>
                              Save
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              onClick={() => {
                                setEditingMatch(null);
                                setEditNotes("");
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-sm text-gray-600 min-h-[2rem]">
                            {match.notes || 'No notes added yet'}
                          </p>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => {
                              setEditingMatch(match.id);
                              setEditNotes(match.notes || "");
                            }}
                          >
                            <Edit className="w-3 h-3 mr-1" />
                            {match.notes ? 'Edit' : 'Add'} Notes
                          </Button>
                        </div>
                      )}
                    </div>

                    <Separator />

                    {/* Match Info */}
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        <span>Viewed {match.viewCount} times</span>
                      </div>
                      <div>
                        Saved {new Date(match.savedAt).toLocaleDateString()}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="space-y-2">
                      <Button 
                        onClick={() => router.push(`/consumer-dashboard/match-details/${match.providerId}`)}
                        className="w-full bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-600 hover:to-violet-700 text-white"
                      >
                        <Target className="w-4 h-4 mr-2" />
                        View Details
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                      
                      <div className="grid grid-cols-2 gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => router.push(`/consumer-dashboard/chats?expert=${match.providerId}`)}
                          className="text-xs"
                        >
                          <MessageCircle className="w-3 h-3 mr-1" />
                          Chat
                        </Button>
                        
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => router.push(`/consumer-dashboard/browse/${match.providerId}`)}
                          className="text-xs"
                        >
                          <User className="w-3 h-3 mr-1" />
                          Profile
                        </Button>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleBookmarkToggle(match.id, match.isBookmarked)}
                          className={`flex-1 ${match.isBookmarked ? 'bg-yellow-50 border-yellow-200' : ''}`}
                        >
                          {match.isBookmarked ? (
                            <>
                              <BookmarkCheck className="w-3 h-3 mr-1" />
                              Bookmarked
                            </>
                          ) : (
                            <>
                              <Bookmark className="w-3 h-3 mr-1" />
                              Bookmark
                            </>
                          )}
                        </Button>
                        
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteMatch(match.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
