"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { 
  Briefcase, FileText, Plus, Tag, IndianRupee, Clock, 
  MapPin, ArrowRight, Sparkles, CheckCircle2, TrendingUp,
  Users, Zap, Edit, Trash2, Eye, Calendar
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function MyJobsPage() {
  const router = useRouter();
  const [activeJobs, setActiveJobs] = useState<any[]>([]);
  const [draftJobs, setDraftJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [activeRes, draftRes] = await Promise.all([
          fetch('/api/jobs?mine=true&status=ACTIVE'),
          fetch('/api/jobs?mine=true&status=DRAFT')
        ]);
        
        const activeData = activeRes.ok ? await activeRes.json() : [];
        const draftData = draftRes.ok ? await draftRes.json() : [];
        
        setActiveJobs(Array.isArray(activeData) ? activeData : []);
        setDraftJobs(Array.isArray(draftData) ? draftData : []);
      } catch (error) {
        console.error('Error fetching jobs:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: {
        duration: 0.5,
        ease: [0.4, 0, 0.2, 1] as const
      }
    }
  };

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center space-y-6"
        >
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-400/40 mb-4"
          >
            <Sparkles className="h-4 w-4 text-emerald-300" />
            <span className="text-sm font-medium text-emerald-200">Job Management Hub</span>
          </motion.div>
          
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white">
            Manage Your Job Postings
          </h1>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-zinc-400 leading-relaxed">
            Keep hiring organized in one place - publish roles, refine drafts, and monitor active listings with clarity.
          </p>
        </motion.div>

        {/* Post a Job Section */}
        <motion.section
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-6"
        >
          <motion.div variants={itemVariants} className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center shadow-lg shadow-emerald-500/30">
                <Plus className="h-6 w-6 text-emerald-200" />
              </div>
              <div>
                <h2 className="text-2xl font-semibold text-white">Post a New Job</h2>
                <p className="text-sm text-zinc-400 mt-1">Create and publish listings to attract top talent</p>
              </div>
            </div>
          </motion.div>

          <motion.div variants={itemVariants}>
            <Card className="group relative overflow-hidden border border-white/10 bg-zinc-950/80 hover:border-white/40 transition-all duration-300 hover:shadow-[0_0_50px_-20px_rgba(0,0,0,1)]">
              <div className="absolute inset-0 bg-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <CardContent className="p-8 relative">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                  <div className="space-y-4 flex-1">
                    <div>
                      <h3 className="text-xl font-semibold text-white">Create Your Next Job Posting</h3>
                      <p className="text-sm text-zinc-400 mt-1">
                        Use our comprehensive form to add all job details, requirements, and budget information
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3 pt-2">
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-400/40">
                        <Zap className="h-4 w-4 text-emerald-300" />
                        <span className="text-sm font-medium text-emerald-50">Quick Setup</span>
                      </div>
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-400/40">
                        <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                        <span className="text-sm font-medium text-emerald-50">Save as Draft</span>
                      </div>
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-400/40">
                        <TrendingUp className="h-4 w-4 text-emerald-300" />
                        <span className="text-sm font-medium text-emerald-50">Instant Publish</span>
                      </div>
                    </div>
                  </div>
                  <Button
                    size="lg"
                    onClick={() => router.push("/consumer-dashboard/jobs/post")}
                    className="bg-white text-black hover:bg-zinc-100 shadow-lg shadow-emerald-500/30 transition-all duration-300 px-7 py-5 text-base font-semibold group/btn"
                  >
                    <Plus className="h-5 w-5 mr-2 group-hover/btn:rotate-90 transition-transform duration-300" />
                    Post a Job
                    <ArrowRight className="h-5 w-5 ml-2 group-hover/btn:translate-x-1 transition-transform duration-300" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </motion.section>

        {/* Active Jobs Section */}
        <motion.section
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-6"
        >
          <motion.div variants={itemVariants} className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-pink-500/20 flex items-center justify-center shadow-lg shadow-pink-500/30">
                <Briefcase className="h-6 w-6 text-pink-100" />
              </div>
              <div>
                <h2 className="text-2xl font-semibold text-white">Active Jobs</h2>
                <p className="text-sm text-zinc-400 mt-1">
                  Manage your published job listings and track applications
                </p>
              </div>
            </div>
            <Badge
              variant="secondary"
              className="px-3.5 py-1 text-sm bg-pink-500/10 text-pink-200 border border-pink-400/40"
            >
              {activeJobs.length} Active
            </Badge>
          </motion.div>

          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="grid gap-6"
              >
                {[1, 2].map((i) => (
                  <Card key={i} className="animate-pulse bg-zinc-950/80 border border-white/10">
                    <CardContent className="p-6 h-32 bg-zinc-900 rounded-2xl" />
                  </Card>
                ))}
              </motion.div>
            ) : activeJobs.length === 0 ? (
              <motion.div
                key="empty"
                variants={itemVariants}
                initial="hidden"
                animate="visible"
                exit="hidden"
              >
                <Card className="border-2 border-dashed border-pink-400/40 bg-zinc-950/80">
                  <CardContent className="p-12 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-20 h-20 rounded-full bg-pink-500/10 flex items-center justify-center">
                      <Briefcase className="h-10 w-10 text-pink-200" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-lg font-semibold text-white">No active jobs yet</h3>
                          <p className="text-sm text-zinc-400">
                        Post your first job to start receiving proposals from experts
                      </p>
                    </div>
                    <Button
                      onClick={() => router.push("/consumer-dashboard/jobs/post")}
                      className="bg-white text-black hover:bg-zinc-100"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Post Your First Job
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ) : (
              <motion.div
                key="jobs"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="grid gap-6"
              >
                {activeJobs.slice(0, 3).map((job, index) => {
                  const compensation = job.compensationMin && job.compensationMax
                    ? `₹${job.compensationMin.toLocaleString()}–₹${job.compensationMax.toLocaleString()}/year`
                    : job.compensationMin
                    ? `₹${job.compensationMin.toLocaleString()}+/year`
                    : "—";
                  const preferredSkills = Array.isArray(job.preferredSkills) ? job.preferredSkills : (Array.isArray(job.skills) ? job.skills : []);
                  const skills = preferredSkills.slice(0, 4);
                  
                  return (
                    <motion.div
                      key={job.id}
                      variants={itemVariants}
                      whileHover={{ scale: 1.02, y: -4 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Card className="group relative overflow-hidden border border-white/10 bg-zinc-950/80 hover:border-white/40 hover:shadow-[0_0_50px_-20px_rgba(0,0,0,1)] transition-all duration-300">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-pink-500/10 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        <CardContent className="p-6 relative">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex-1">
                              <h3 className="text-xl font-semibold text-white mb-2">
                                {job.title || 'Untitled Job'}
                              </h3>
                              <div className="flex items-center gap-4 text-sm text-zinc-400 mb-3">
                                <span className="flex items-center gap-1.5">
                                  <Tag className="h-4 w-4" />
                                  {job.category} {job.subcategory ? `/ ${job.subcategory}` : ''}
                                </span>
                                <span className="flex items-center gap-1.5">
                                  <MapPin className="h-4 w-4" />
                                  {job.location || 'Remote'}
                                </span>
                              </div>
                            </div>
                            <Badge className="bg-pink-500/10 text-pink-200 border border-pink-400/40">
                              Active
                            </Badge>
                          </div>
                          
                          <p className="text-sm text-zinc-300 mb-4 line-clamp-2">
                            {(job.description || '').slice(0, 120)}{(job.description && job.description.length > 120) ? '...' : ''}
                          </p>
                          
                          {skills.length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-4">
                              {skills.map((skill: string) => (
                                <span
                                  key={skill}
                                  className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-zinc-900 border border-white/10 text-zinc-200"
                                >
                                  <Tag className="h-3 w-3" />
                                  {skill}
                                </span>
                              ))}
                            </div>
                          )}
                          
                          <div className="flex items-center justify-between pt-4 border-t border-white/10">
                            <div className="flex items-center gap-4 text-sm text-zinc-400">
                              {job.postedAt && (
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3.5 w-3.5" />
                                  Posted {new Date(job.postedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                                </span>
                              )}
                              <span className="flex items-center gap-1.5">
                                <IndianRupee className="h-4 w-4" />
                                {compensation}
                              </span>
                              {job.yearsOfExperience && (
                                <span className="flex items-center gap-1.5">
                                  <Users className="h-4 w-4" />
                                  {job.yearsOfExperience} years exp.
                                </span>
                              )}
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => router.push(`/consumer-dashboard/jobs/${job.id}`)}
                              className="border-white/30 text-white hover:bg-white hover:text-black"
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
                
                {activeJobs.length > 3 && (
                  <motion.div variants={itemVariants}>
                    <Card className="border-2 border-dashed border-pink-400/40 bg-zinc-950/80 hover:border-pink-300 transition-colors">
                      <CardContent className="p-6 text-center">
                        <p className="text-zinc-400 mb-4">
                          {activeJobs.length - 3} more active {activeJobs.length - 3 === 1 ? 'job' : 'jobs'}
                        </p>
                        <Button
                          variant="outline"
                          onClick={() => router.push("/consumer-dashboard/jobs/active")}
                          className="border-white/30 text-white hover:bg-white hover:text-black"
                        >
                          View All Active Jobs
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>

        {/* Job Drafts Section */}
        <motion.section
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-6"
        >
          <motion.div variants={itemVariants} className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-violet-500/20 flex items-center justify-center shadow-lg shadow-violet-500/30">
                <FileText className="h-6 w-6 text-violet-100" />
              </div>
              <div>
                <h2 className="text-2xl font-semibold text-white">Job Drafts</h2>
                <p className="text-sm text-zinc-400 mt-1">
                  Continue editing and publish your saved drafts when ready
                </p>
              </div>
            </div>
            <Badge
              variant="secondary"
              className="px-3.5 py-1 text-sm bg-violet-500/10 text-violet-200 border border-violet-400/40"
            >
              {draftJobs.length} Drafts
            </Badge>
          </motion.div>

          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="grid gap-6"
              >
                {[1, 2].map((i) => (
                  <Card key={i} className="animate-pulse bg-zinc-950/80 border border-white/10">
                    <CardContent className="p-6 h-32 bg-zinc-900 rounded-2xl" />
                  </Card>
                ))}
              </motion.div>
            ) : draftJobs.length === 0 ? (
              <motion.div
                key="empty"
                variants={itemVariants}
                initial="hidden"
                animate="visible"
                exit="hidden"
              >
                <Card className="border-2 border-dashed border-violet-400/40 bg-zinc-950/80">
                  <CardContent className="p-12 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-20 h-20 rounded-full bg-violet-500/10 flex items-center justify-center">
                      <FileText className="h-10 w-10 text-violet-200" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-lg font-semibold text-white">No drafts saved</h3>
                      <p className="text-sm text-zinc-400">
                        Create a draft now and publish whenever you're ready
                      </p>
                    </div>
                    <Button
                      onClick={() => router.push("/consumer-dashboard/jobs/post")}
                      className="bg-white text-black hover:bg-zinc-100"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Create a Draft
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ) : (
              <motion.div
                key="drafts"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="grid gap-6"
              >
                {draftJobs.slice(0, 3).map((job, index) => {
                  const budget = job.engagementModel === "FIXED"
                    ? (job.budgetFixedAmount ? `₹${job.budgetFixedAmount.toLocaleString()}` : "—")
                    : ((job.hourlyMinRate || job.hourlyMaxRate) 
                      ? `₹${job.hourlyMinRate || 0}–₹${job.hourlyMaxRate || 0}/hr` 
                      : "—");
                  const skills = Array.isArray(job.skills) ? job.skills.slice(0, 4) : [];
                  
                  return (
                    <motion.div
                      key={job.id}
                      variants={itemVariants}
                      whileHover={{ scale: 1.02, y: -4 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Card className="group relative overflow-hidden border border-white/10 bg-zinc-950/80 hover:border-white/40 hover:shadow-[0_0_50px_-20px_rgba(0,0,0,1)] transition-all duration-300">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-violet-500/10 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        <CardContent className="p-6 relative">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex-1">
                              <h3 className="text-xl font-semibold text-white mb-2">
                                {job.title || 'Untitled Draft'}
                              </h3>
                              <div className="flex items-center gap-4 text-sm text-zinc-400 mb-3">
                                <span className="flex items-center gap-1.5">
                                  <Tag className="h-4 w-4" />
                                  {job.category || 'No category'}
                                </span>
                                <span className="flex items-center gap-1.5">
                                  <Calendar className="h-4 w-4" />
                                  {job.createdAt ? new Date(job.createdAt).toLocaleDateString() : '—'}
                                </span>
                              </div>
                            </div>
                            <Badge className="bg-violet-500/10 text-violet-200 border border-violet-400/40">
                              Draft
                            </Badge>
                          </div>
                          
                          <p className="text-sm text-zinc-300 mb-4 line-clamp-2">
                            {(job.description || 'No description yet').slice(0, 120)}{(job.description && job.description.length > 120) ? '...' : ''}
                          </p>
                          
                          {skills.length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-4">
                              {skills.map((skill: string) => (
                                <span
                                  key={skill}
                                  className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-zinc-900 border border-white/10 text-zinc-200"
                                >
                                  <Tag className="h-3 w-3" />
                                  {skill}
                                </span>
                              ))}
                            </div>
                          )}
                          
                          <div className="flex items-center justify-between pt-4 border-t border-white/10">
                            <div className="flex items-center gap-2 text-sm text-zinc-400">
                              <span className="flex items-center gap-1.5">
                                <IndianRupee className="h-4 w-4" />
                                {budget}
                              </span>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => router.push(`/consumer-dashboard/jobs/post?draftId=${job.id}`)}
                                className="border-white/30 text-white hover:bg-white hover:text-black"
                              >
                                <Edit className="h-4 w-4 mr-2" />
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => router.push(`/consumer-dashboard/jobs/post?draftId=${job.id}`)}
                                className="bg-white text-black hover:bg-zinc-100"
                              >
                                Continue
                                <ArrowRight className="h-4 w-4 ml-2" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
                
                {draftJobs.length > 3 && (
                  <motion.div variants={itemVariants}>
                    <Card className="border-2 border-dashed border-violet-200 bg-gradient-to-br from-violet-50/30 to-white hover:border-violet-300 transition-colors">
                      <CardContent className="p-6 text-center">
                        <p className="text-gray-600 mb-4">
                          {draftJobs.length - 3} more draft {draftJobs.length - 3 === 1 ? 'job' : 'jobs'}
                        </p>
                        <Button
                          variant="outline"
                          onClick={() => router.push("/consumer-dashboard/jobs/drafts")}
                          className="border-violet-200 hover:bg-violet-50"
                        >
                          View All Drafts
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>
      </div>
    </div>
  );
}


