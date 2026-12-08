"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";
import { 
  Award, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  ArrowLeft,
  Shield,
  Star,
  TrendingUp,
  UserCheck,
  FileText,
  Video,
  Briefcase,
  MapPin,
  Globe,
  DollarSign,
  Loader2
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

interface VettingScore {
  overall: number;
  profile: number;
  responsiveness: number;
  reviews: number;
  verification: number;
  experience: number;
}

interface VettingBreakdown {
  profileCompleteness: number;
  experience: number;
  responsiveness: number;
  clientFeedback: number;
  projectSuccess: number;
  verification: number;
}

interface VettingLevel {
  level: string;
  pointsNeeded: number;
}

interface VettingStatus {
  idVerified: boolean;
  backgroundChecked: boolean;
  skillsValidated: boolean;
  referencesChecked: boolean;
  portfolioReviewed: boolean;
}

interface VettingData {
  scores: VettingScore;
  breakdown: VettingBreakdown;
  level: string;
  nextLevel: VettingLevel;
  status: VettingStatus;
  vettingStep: number;
  isApproved: boolean;
  profileStatus: string;
}

export default function VettingScore() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [vettingData, setVettingData] = useState<VettingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "loading") return;
    
    if (status === "unauthenticated" || (session?.user as any)?.role !== "PROVIDER") {
      router.push("/login/provider");
      return;
    }

    const fetchVettingData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await fetch("/api/provider/vetting");
        if (!response.ok) {
          throw new Error("Failed to fetch vetting data");
        }
        
        const data = await response.json();
        setVettingData(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load vetting data");
        console.error("Error fetching vetting data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchVettingData();
  }, [status, session, router]);

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-400";
    if (score >= 60) return "text-yellow-400";
    return "text-red-400";
  };

  const getScoreBadge = (score: number) => {
    if (score >= 80) return { text: "Excellent", color: "bg-green-500/20 text-green-300 border-green-500/30" };
    if (score >= 60) return { text: "Good", color: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30" };
    return { text: "Needs Improvement", color: "bg-red-500/20 text-red-300 border-red-500/30" };
  };

  const verificationSteps = vettingData ? [
    { 
      title: "ID Verification", 
      description: "ID verified",
      icon: UserCheck,
      completed: vettingData.status.idVerified,
      color: "text-blue-600"
    },
    { 
      title: "Background Check", 
      description: "Criminal and employment history verified",
      icon: Shield,
      completed: vettingData.status.backgroundChecked,
      color: "text-green-600"
    },
    { 
      title: "Skills Validation", 
      description: "Technical skills and expertise verified",
      icon: Star,
      completed: vettingData.status.skillsValidated,
      color: "text-purple-600"
    },
    { 
      title: "References Check", 
      description: "Professional references contacted",
      icon: FileText,
      completed: vettingData.status.referencesChecked,
      color: "text-orange-600"
    },
    { 
      title: "Portfolio Review", 
      description: "Work samples and projects reviewed",
      icon: Briefcase,
      completed: vettingData.status.portfolioReviewed,
      color: "text-pink-600"
    }
  ] : [];

  if (loading) {
    return (
      <div className="min-h-screen bg-black p-6">
        <div className="max-w-6xl 2xl:max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 2xl:px-16 space-y-8">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.back()}
              className="h-10 w-10 rounded-xl hover:bg-white/10 text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-white font-[var(--font-space-grotesk)]">
                Vetting Score
              </h1>
              <p className="text-zinc-400 mt-1">Your verification status and trust score</p>
            </div>
          </div>
          
          <div className="flex items-center justify-center h-64">
            <div className="flex items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-white" />
              <span className="text-lg text-zinc-400">Loading vetting data...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black p-6">
        <div className="max-w-6xl 2xl:max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 2xl:px-16 space-y-8">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.back()}
              className="h-10 w-10 rounded-xl hover:bg-white/10 text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-white font-[var(--font-space-grotesk)]">
                Vetting Score
              </h1>
              <p className="text-zinc-400 mt-1">Your verification status and trust score</p>
            </div>
          </div>
          
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <p className="text-lg text-red-400 mb-4">{error}</p>
              <Button onClick={() => window.location.reload()} className="bg-white text-black hover:bg-zinc-200 rounded-2xl">
                Try Again
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!vettingData) {
    return (
      <div className="min-h-screen bg-black p-6">
        <div className="max-w-6xl 2xl:max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 2xl:px-16 space-y-8">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.back()}
              className="h-10 w-10 rounded-xl hover:bg-white/10 text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-white font-[var(--font-space-grotesk)]">
                Vetting Score
              </h1>
              <p className="text-zinc-400 mt-1">Your verification status and trust score</p>
            </div>
          </div>
          
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <p className="text-lg text-zinc-400 mb-4">No vetting data available</p>
              <Button onClick={() => window.location.reload()} className="bg-white text-black hover:bg-zinc-200 rounded-2xl">
                Refresh
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black p-6">
      <div className="max-w-6xl 2xl:max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 2xl:px-16 space-y-8">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4"
        >
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="h-10 w-10 rounded-xl hover:bg-white/10 text-white"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-white font-[var(--font-space-grotesk)]">
              Vetting Score
            </h1>
            <p className="text-zinc-400 mt-1">Your verification status and trust score</p>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Overall Score */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl text-white">
                  <Award className="h-6 w-6 text-emerald-400" />
                  Overall Vetting Score
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="text-center">
                  <div className="relative inline-flex items-center justify-center">
                    <svg className="w-32 h-32 transform -rotate-90">
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="transparent"
                        className="text-white/10"
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        stroke="url(#scoreGradient)"
                        strokeWidth="8"
                        fill="transparent"
                        strokeDasharray={`${2 * Math.PI * 56}`}
                        strokeDashoffset={`${2 * Math.PI * 56 * (1 - vettingData.scores.overall / 100)}`}
                        className="transition-all duration-1000"
                      />
                      <defs>
                        <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#10b981" />
                          <stop offset="100%" stopColor="#059669" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute text-3xl font-bold text-white">
                      {vettingData.scores.overall}
                    </div>
                  </div>
                  <Badge className={`mt-4 border ${getScoreBadge(vettingData.scores.overall).color}`}>
                    {getScoreBadge(vettingData.scores.overall).text}
                  </Badge>
                  
                  {/* Level Indicator */}
                  <div className="mt-4 p-3 rounded-lg bg-yellow-500/20 border border-yellow-500/30">
                    <div className="text-center">
                      <div className="text-sm font-semibold text-yellow-300">
                        {vettingData.level} Level
                      </div>
                      {vettingData.nextLevel.pointsNeeded > 0 && (
                        <div className="text-xs text-yellow-400 mt-1">
                          {vettingData.nextLevel.pointsNeeded} points to {vettingData.nextLevel.level}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold text-white">Score Breakdown</h3>
                  
                  {/* Profile Completeness */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400">Profile Completeness</span>
                      <span className={`font-semibold ${getScoreColor(vettingData.breakdown.profileCompleteness)}`}>
                        {vettingData.breakdown.profileCompleteness}%
                      </span>
                    </div>
                    <Progress value={vettingData.breakdown.profileCompleteness} className="h-2" />
                  </div>

                  {/* Experience */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400">Experience</span>
                      <span className={`font-semibold ${getScoreColor(vettingData.breakdown.experience)}`}>
                        {vettingData.breakdown.experience}%
                      </span>
                    </div>
                    <Progress value={vettingData.breakdown.experience} className="h-2" />
                  </div>

                  {/* Responsiveness */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400">Responsiveness</span>
                      <span className={`font-semibold ${getScoreColor(vettingData.breakdown.responsiveness)}`}>
                        {vettingData.breakdown.responsiveness}%
                      </span>
                    </div>
                    <Progress value={vettingData.breakdown.responsiveness} className="h-2" />
                  </div>

                  {/* Project Success */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400">Project Success</span>
                      {vettingData.breakdown.projectSuccess === 0 ? (
                        <span className="text-zinc-500 font-semibold">No Data Available</span>
                      ) : (
                        <span className={`font-semibold ${getScoreColor(vettingData.breakdown.projectSuccess)}`}>
                          {vettingData.breakdown.projectSuccess}%
                        </span>
                      )}
                    </div>
                    <Progress value={vettingData.breakdown.projectSuccess} className="h-2" />
                    {vettingData.breakdown.projectSuccess === 0 && (
                      <p className="text-xs text-zinc-500">Complete your first project to see your success rate</p>
                    )}
                  </div>

                  {/* Verification */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400">Verification</span>
                      <span className={`font-semibold ${getScoreColor(vettingData.breakdown.verification)}`}>
                        {vettingData.breakdown.verification}%
                      </span>
                    </div>
                    <Progress value={vettingData.breakdown.verification} className="h-2" />
                  </div>

                  {/* Client Feedback */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400">Client Feedback</span>
                      {vettingData.breakdown.clientFeedback === 0 ? (
                        <span className="text-zinc-500 font-semibold">No Data Available</span>
                      ) : (
                        <span className={`font-semibold ${getScoreColor(vettingData.breakdown.clientFeedback)}`}>
                          {vettingData.breakdown.clientFeedback}%
                        </span>
                      )}
                    </div>
                    <Progress value={vettingData.breakdown.clientFeedback} className="h-2" />
                    {vettingData.breakdown.clientFeedback === 0 && (
                      <p className="text-xs text-zinc-500">Start working with clients to receive feedback</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Verification Status */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl text-white">
                  <Shield className="h-6 w-6 text-blue-400" />
                  Verification Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {verificationSteps.map((step, index) => (
                  <motion.div
                    key={step.title}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 * index }}
                    className="flex items-center gap-4 p-4 rounded-xl border border-white/10 hover:border-white/20 transition-all duration-200 bg-white/5"
                  >
                    <div className={`p-3 rounded-lg ${step.completed ? 'bg-green-500/20 border border-green-500/30' : 'bg-white/10 border border-white/10'}`}>
                      <step.icon className={`h-5 w-5 ${step.completed ? 'text-green-400' : 'text-zinc-400'}`} />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-white">{step.title}</h4>
                      <p className="text-sm text-zinc-400">{step.description}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {step.completed ? (
                        <>
                          <CheckCircle className="h-5 w-5 text-green-400" />
                          <Badge className="bg-green-500/20 text-green-300 border-green-500/30">Verified</Badge>
                        </>
                      ) : (
                        <>
                          <Clock className="h-5 w-5 text-yellow-400" />
                          <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">Pending</Badge>
                        </>
                      )}
                    </div>
                  </motion.div>
                ))}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Score Insights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl text-white">
                <TrendingUp className="h-6 w-6 text-purple-400" />
                Score Insights & Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-semibold text-white">How Your Score is Calculated</h3>
                  {(vettingData.breakdown.clientFeedback === 0 || vettingData.breakdown.projectSuccess === 0) && (
                    <div className="p-3 bg-blue-500/20 border border-blue-500/30 rounded-lg">
                      <p className="text-sm text-blue-300">
                        <strong className="text-white">New User Adjustment:</strong> Since you haven't worked with clients yet, 
                        Client Feedback and Project Success weights are redistributed to other factors 
                        to provide a fair initial score.
                      </p>
                    </div>
                  )}
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-blue-400 rounded-full mt-2 flex-shrink-0"></div>
                      <div>
                        <p className="text-sm font-medium text-white">Profile Completeness (30%)</p>
                        <p className="text-xs text-zinc-400">Based on required and bonus profile fields</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-green-400 rounded-full mt-2 flex-shrink-0"></div>
                      <div>
                        <p className="text-sm font-medium text-white">Experience (20%)</p>
                        <p className="text-xs text-zinc-400">Years of experience, career highlights, and projects</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-purple-400 rounded-full mt-2 flex-shrink-0"></div>
                      <div>
                        <p className="text-sm font-medium text-white">Responsiveness (20%)</p>
                        <p className="text-xs text-zinc-400">Average response time to client messages</p>
                        {vettingData.breakdown.clientFeedback === 0 && (
                          <p className="text-xs text-blue-400 mt-1">Weight redistributed for new users</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-orange-400 rounded-full mt-2 flex-shrink-0"></div>
                      <div>
                        <p className="text-sm font-medium text-white">Project Success (10%)</p>
                        <p className="text-xs text-zinc-400">Completion rate of your bookings</p>
                        {vettingData.breakdown.projectSuccess === 0 && (
                          <p className="text-xs text-blue-400 mt-1">Weight redistributed for new users</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-red-400 rounded-full mt-2 flex-shrink-0"></div>
                      <div>
                        <p className="text-sm font-medium text-white">Verification (5%)</p>
                        <p className="text-xs text-zinc-400">Approval status, CV, video, and contact info</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h3 className="font-semibold text-white">Improvement Tips</h3>
                  <div className="space-y-3">
                    {vettingData.breakdown.profileCompleteness < 80 && (
                      <div className="p-3 rounded-lg bg-blue-500/20 border border-blue-500/30">
                        <p className="text-sm font-medium text-blue-300">Complete Your Profile</p>
                        <p className="text-xs text-blue-200">Add missing information to boost your profile completeness score</p>
                      </div>
                    )}
                    {vettingData.breakdown.experience < 70 && (
                      <div className="p-3 rounded-lg bg-green-500/20 border border-green-500/30">
                        <p className="text-sm font-medium text-green-300">Add Experience</p>
                        <p className="text-xs text-green-200">Include career highlights and project details to showcase your expertise</p>
                      </div>
                    )}
                    {vettingData.breakdown.responsiveness < 80 && (
                      <div className="p-3 rounded-lg bg-purple-500/20 border border-purple-500/30">
                        <p className="text-sm font-medium text-purple-300">Improve Response Time</p>
                        <p className="text-xs text-purple-200">Respond to client messages within 2-6 hours for better scores</p>
                      </div>
                    )}
                    {vettingData.breakdown.verification < 80 && (
                      <div className="p-3 rounded-lg bg-red-500/20 border border-red-500/30">
                        <p className="text-sm font-medium text-red-300">Complete Verification</p>
                        <p className="text-xs text-red-200">Upload CV, add video introduction, and verify your contact information</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Benefits */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl text-white">
                <Award className="h-6 w-6 text-yellow-400" />
                Benefits of High Vetting Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center p-6 rounded-xl bg-white/5 border border-white/10">
                  <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-green-500/20 border border-green-500/30 flex items-center justify-center">
                    <Star className="h-6 w-6 text-green-400" />
                  </div>
                  <h3 className="font-semibold text-white mb-2">Priority Matching</h3>
                  <p className="text-sm text-zinc-400">Get matched with high-value clients first</p>
                </div>
                <div className="text-center p-6 rounded-xl bg-white/5 border border-white/10">
                  <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
                    <DollarSign className="h-6 w-6 text-blue-400" />
                  </div>
                  <h3 className="font-semibold text-white mb-2">Higher Rates</h3>
                  <p className="text-sm text-zinc-400">Command premium pricing for your services</p>
                </div>
                <div className="text-center p-6 rounded-xl bg-white/5 border border-white/10">
                  <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center">
                    <Award className="h-6 w-6 text-purple-400" />
                  </div>
                  <h3 className="font-semibold text-white mb-2">Trust Badge</h3>
                  <p className="text-sm text-zinc-400">Display verified status to build confidence</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
} 