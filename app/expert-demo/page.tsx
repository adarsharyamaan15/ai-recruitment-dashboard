"use client";

import { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { 
  Users, 
  MessageCircle, 
  Calendar, 
  DollarSign, 
  FileText, 
  Settings, 
  Bell, 
  Search,
  Plus,
  ArrowRight,
  ArrowLeft,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Home,
  Briefcase,
  TrendingUp,
  Star,
  Clock,
  CheckCircle,
  XCircle,
  Edit,
  Eye,
  Download,
  Upload,
  Phone,
  Mail,
  MapPin,
  Globe,
  Award,
  Target,
  Zap,
  BarChart3,
  PieChart,
  Activity,
  CalendarDays,
  Timer,
  UserCheck,
  Shield,
  Star as StarIcon,
  MessageSquare,
  FileCheck,
  CalendarCheck,
  DollarSign as DollarIcon,
  TrendingDown,
  AlertCircle,
  Info,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  MoreHorizontal,
  Filter,
  SortAsc,
  SortDesc,
  RefreshCw,
  Download as DownloadIcon,
  Share2,
  Bookmark,
  Heart,
  ThumbsUp,
  ThumbsDown,
  Send,
  Paperclip,
  Smile,
  Camera,
  Video,
  Mic,
  Headphones,
  Monitor,
  Smartphone,
  Tablet,
  Laptop,
  Server,
  Database,
  Cloud,
  Lock,
  Unlock,
  Key,
  Fingerprint,
  QrCode,
  Barcode,
  Tag,
  Hash,
  AtSign,
  Hash as HashIcon,
  Percent,
  Minus,
  Plus as PlusIcon,
  X,
  Check,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Maximize,
  Minimize,
  Move,
  Copy,
  Scissors,
  Type,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  Grid,
  Columns,
  Rows,
  Layout,
  Sidebar,
  SidebarClose,
  Menu,
  MenuSquare,
  Grid3X3,
  Hash as HashIcon2,
  Hash as HashIcon3,
  Hash as HashIcon4,
  Hash as HashIcon5,
  Hash as HashIcon6,
  Hash as HashIcon7,
  Hash as HashIcon8,
  Hash as HashIcon9,
  Hash as HashIcon10,
  Brain,
  ShoppingCart
} from 'lucide-react';

interface DemoStep {
  id: string;
  title: string;
  description: string;
  duration: number;
  component: React.ReactNode;
}

export default function ExpertDemoPage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const demoSteps: DemoStep[] = useMemo(() => [
    {
      id: 'overview',
      title: 'Expert Dashboard Overview',
      description: 'Welcome to your comprehensive expert dashboard',
      duration: 3000,
      component: <DashboardOverview />
    },
    {
      id: 'profile',
      title: 'Profile Management',
      description: 'Complete your expert profile and showcase your skills',
      duration: 4000,
      component: <ProfileManagement />
    },
    {
      id: 'clients',
      title: 'Client Management',
      description: 'Manage your client relationships and communications',
      duration: 5000,
      component: <ClientManagement />
    },
    {
      id: 'projects',
      title: 'Project Portfolio',
      description: 'Showcase your completed and ongoing projects',
      duration: 4000,
      component: <ProjectPortfolio />
    },
    {
      id: 'earnings',
      title: 'Earnings & Analytics',
      description: 'Track your income and performance metrics',
      duration: 4000,
      component: <EarningsAnalytics />
    },
    {
      id: 'timesheet',
      title: 'Timesheet Management',
      description: 'Submit and track your work hours',
      duration: 4000,
      component: <TimesheetManagement />
    },
    {
      id: 'calendar',
      title: 'Calendar & Scheduling',
      description: 'Manage your availability and appointments',
      duration: 4000,
      component: <CalendarScheduling />
    },
    {
      id: 'chat',
      title: 'Real-time Chat',
      description: 'Communicate with clients instantly',
      duration: 5000,
      component: <RealTimeChat />
    },
    {
      id: 'reviews',
      title: 'Reviews & Feedback',
      description: 'View client testimonials and ratings',
      duration: 3000,
      component: <ReviewsFeedback />
    },
    {
      id: 'settings',
      title: 'Settings & Preferences',
      description: 'Customize your dashboard and preferences',
      duration: 3000,
      component: <SettingsPreferences />
    }
  ], []);

  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setProgress(prev => {
          const newProgress = prev + (100 / (demoSteps[currentStep].duration / 100));
          if (newProgress >= 100) {
            if (currentStep < demoSteps.length - 1) {
              setCurrentStep(prev => prev + 1);
              return 0;
            } else {
              setIsPlaying(false);
              return 100;
            }
          }
          return newProgress;
        });
      }, 100);

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }
  }, [isPlaying, currentStep, demoSteps]);

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const handleNext = () => {
    if (currentStep < demoSteps.length - 1) {
      setCurrentStep(prev => prev + 1);
      setProgress(0);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
      setProgress(0);
    }
  };

  const handleStepClick = (stepIndex: number) => {
    setCurrentStep(stepIndex);
    setProgress(0);
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      {/* YouTube-style Video Player Container */}
      <div className="w-full max-w-6xl bg-black rounded-xl overflow-hidden shadow-2xl">
        {/* Video Player Header */}
        <div className="bg-gray-800 px-6 py-4 border-b border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Expert Dashboard Demo</h1>
                <p className="text-sm text-gray-400">Interactive showcase of all expert features</p>
              </div>
            </div>
            
            {/* Video Controls */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrevious}
                  disabled={currentStep === 0}
                  className="bg-gray-700 border-gray-600 text-white hover:bg-gray-600"
                >
                  <SkipBack className="h-4 w-4" />
                </Button>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePlayPause}
                  className="bg-gray-700 border-gray-600 text-white hover:bg-gray-600"
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </Button>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNext}
                  disabled={currentStep === demoSteps.length - 1}
                  className="bg-gray-700 border-gray-600 text-white hover:bg-gray-600"
                >
                  <SkipForward className="h-4 w-4" />
                </Button>
              </div>
              
              <div className="text-sm text-gray-400 bg-gray-700 px-3 py-1 rounded">
                {currentStep + 1} / {demoSteps.length}
              </div>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="bg-gray-800 px-6 py-2 border-b border-gray-700">
          <div className="flex items-center gap-4">
            <Progress value={progress} className="flex-1 bg-gray-700" />
            <span className="text-sm text-gray-400 font-medium">
              {demoSteps[currentStep].title}
            </span>
          </div>
        </div>

        {/* Step Navigation */}
        <div className="bg-gray-800 px-6 py-3 border-b border-gray-700">
          <div className="flex items-center gap-2 overflow-x-auto">
            {demoSteps.map((step, index) => (
              <Button
                key={step.id}
                variant={currentStep === index ? "default" : "outline"}
                size="sm"
                onClick={() => handleStepClick(index)}
                className={`whitespace-nowrap ${
                  currentStep === index 
                    ? "bg-blue-600 hover:bg-blue-700" 
                    : "bg-gray-700 border-gray-600 text-white hover:bg-gray-600"
                }`}
              >
                {step.title}
              </Button>
            ))}
          </div>
        </div>

        {/* Video Content Area */}
        <div className="bg-white">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5 }}
              className="p-6"
            >
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  {demoSteps[currentStep].title}
                </h2>
                <p className="text-lg text-gray-600">
                  {demoSteps[currentStep].description}
                </p>
              </div>
              
              {demoSteps[currentStep].component}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Video Player Footer */}
        <div className="bg-gray-800 px-6 py-4 border-t border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              </div>
              <span className="text-sm text-gray-400">Expert Dashboard Demo</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <span>HD</span>
              <span>•</span>
              <span>Auto-play</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Profile Management Component
function ProfileManagement() {
  return (
    <div className="space-y-6">
      {/* Profile Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
          <CardContent className="p-6">
            <div className="flex items-center gap-6">
              <Avatar className="h-24 w-24 border-4 border-white shadow-lg">
                <AvatarFallback className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-2xl font-bold">
                  JD
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">John Developer</h3>
                <p className="text-lg text-gray-600 mb-3">Senior Full-Stack Developer & Tech Consultant</p>
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    <span>San Francisco, CA</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Globe className="h-4 w-4" />
                    <span>Available for remote work</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 text-yellow-500" />
                    <span>4.9/5.0 (127 reviews)</span>
                  </div>
                </div>
              </div>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Edit className="h-4 w-4 mr-2" />
                Edit Profile
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Profile Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Skills & Expertise */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-600" />
                Skills & Expertise
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { skill: "React/Next.js", level: 95, color: "blue" },
                  { skill: "Node.js/Express", level: 90, color: "green" },
                  { skill: "Python/Django", level: 85, color: "purple" },
                  { skill: "AWS/Cloud", level: 80, color: "orange" },
                  { skill: "Database Design", level: 88, color: "red" }
                ].map((skill, index) => (
                  <motion.div
                    key={skill.skill}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + index * 0.1 }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700">{skill.skill}</span>
                      <span className="text-sm text-gray-500">{skill.level}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <motion.div
                        className={`h-2 rounded-full bg-${skill.color}-500`}
                        initial={{ width: 0 }}
                        animate={{ width: `${skill.level}%` }}
                        transition={{ delay: 0.5 + index * 0.1, duration: 1 }}
                      />
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Experience & Certifications */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-blue-600" />
                Experience & Certifications
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { title: "Senior Developer", company: "TechCorp", duration: "2020-2023", icon: Briefcase },
                  { title: "Full-Stack Developer", company: "StartupXYZ", duration: "2018-2020", icon: Briefcase },
                  { title: "AWS Certified", company: "Amazon", duration: "2022", icon: Shield },
                  { title: "React Expert", company: "Meta", duration: "2021", icon: Shield }
                ].map((exp, index) => (
                  <motion.div
                    key={exp.title}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 + index * 0.1 }}
                    className="flex items-center gap-3 p-3 rounded-lg bg-gray-50"
                  >
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <exp.icon className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{exp.title}</p>
                      <p className="text-sm text-gray-600">{exp.company}</p>
                    </div>
                    <span className="text-sm text-gray-500">{exp.duration}</span>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Portfolio Projects */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-blue-600" />
              Portfolio Projects
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { title: "E-commerce Platform", tech: "React, Node.js, MongoDB", status: "Completed" },
                { title: "AI Chat Application", tech: "Next.js, OpenAI, PostgreSQL", status: "In Progress" },
                { title: "Mobile Banking App", tech: "React Native, Firebase", status: "Completed" }
              ].map((project, index) => (
                <motion.div
                  key={project.title}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5 + index * 0.1 }}
                  className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
                >
                  <h4 className="font-semibold text-gray-900 mb-2">{project.title}</h4>
                  <p className="text-sm text-gray-600 mb-3">{project.tech}</p>
                  <Badge variant={project.status === "Completed" ? "default" : "secondary"}>
                    {project.status}
                  </Badge>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

// Client Management Component
function ClientManagement() {
  return (
    <div className="space-y-6">
      {/* Client Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm font-medium">Active Clients</p>
                  <p className="text-3xl font-bold">12</p>
                </div>
                <Users className="h-12 w-12 text-green-200" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm font-medium">Total Revenue</p>
                  <p className="text-3xl font-bold">$45,200</p>
                </div>
                <DollarSign className="h-12 w-12 text-blue-200" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-sm font-medium">Avg. Rating</p>
                  <p className="text-3xl font-bold">4.9</p>
                </div>
                <Star className="h-12 w-12 text-purple-200" />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Client List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-600" />
              Active Clients
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { name: "TechCorp Inc.", project: "E-commerce Platform", status: "Active", lastContact: "2 hours ago", avatar: "TC" },
                { name: "StartupXYZ", project: "Mobile App Development", status: "Active", lastContact: "1 day ago", avatar: "SX" },
                { name: "Enterprise Solutions", project: "Cloud Migration", status: "Active", lastContact: "3 days ago", avatar: "ES" },
                { name: "Digital Agency", project: "Website Redesign", status: "Active", lastContact: "1 week ago", avatar: "DA" }
              ].map((client, index) => (
                <motion.div
                  key={client.name}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + index * 0.1 }}
                  className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <Avatar className="h-12 w-12">
                    <AvatarFallback className="bg-blue-100 text-blue-600 font-semibold">
                      {client.avatar}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900">{client.name}</h4>
                    <p className="text-sm text-gray-600">{client.project}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="default" className="bg-green-100 text-green-800">
                      {client.status}
                    </Badge>
                    <span className="text-sm text-gray-500">{client.lastContact}</span>
                    <Button variant="outline" size="sm">
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Message
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

// Project Portfolio Component
function ProjectPortfolio() {
  return (
    <div className="space-y-6">
      {/* Project Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-blue-100 text-sm font-medium">Total Projects</p>
                <p className="text-3xl font-bold">24</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-green-100 text-sm font-medium">Completed</p>
                <p className="text-3xl font-bold">18</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-orange-100 text-sm font-medium">In Progress</p>
                <p className="text-3xl font-bold">4</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-purple-100 text-sm font-medium">Success Rate</p>
                <p className="text-3xl font-bold">95%</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Project Categories */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-blue-600" />
              Project Categories
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { category: "Web Development", count: 12, icon: Monitor, color: "blue" },
                { category: "Mobile Apps", count: 8, icon: Smartphone, color: "green" },
                { category: "Cloud Solutions", count: 6, icon: Cloud, color: "purple" },
                { category: "AI/ML Projects", count: 4, icon: Brain, color: "orange" },
                { category: "E-commerce", count: 7, icon: ShoppingCart, color: "red" },
                { category: "Consulting", count: 15, icon: Users, color: "indigo" }
              ].map((cat, index) => (
                <motion.div
                  key={cat.category}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.6 + index * 0.1 }}
                  className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-3 bg-${cat.color}-100 rounded-lg`}>
                      <cat.icon className={`h-6 w-6 text-${cat.color}-600`} />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900">{cat.category}</h4>
                      <p className="text-sm text-gray-600">{cat.count} projects</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Featured Projects */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5 text-blue-600" />
              Featured Projects
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {[
                {
                  title: "E-commerce Platform",
                  description: "Full-stack e-commerce solution with React, Node.js, and MongoDB",
                  tech: ["React", "Node.js", "MongoDB", "Stripe"],
                  status: "Completed",
                  rating: 5.0,
                  revenue: "$15,000"
                },
                {
                  title: "AI Chat Application",
                  description: "Intelligent chatbot using OpenAI API and Next.js",
                  tech: ["Next.js", "OpenAI", "PostgreSQL", "Vercel"],
                  status: "In Progress",
                  rating: 4.8,
                  revenue: "$8,500"
                }
              ].map((project, index) => (
                <motion.div
                  key={project.title}
                  initial={{ opacity: 0, x: index % 2 === 0 ? -20 : 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.8 + index * 0.2 }}
                  className="p-6 border border-gray-200 rounded-lg hover:shadow-lg transition-shadow"
                >
                  <div className="flex items-start justify-between mb-4">
                    <h3 className="text-xl font-bold text-gray-900">{project.title}</h3>
                    <Badge variant={project.status === "Completed" ? "default" : "secondary"}>
                      {project.status}
                    </Badge>
                  </div>
                  <p className="text-gray-600 mb-4">{project.description}</p>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {project.tech.map((tech, techIndex) => (
                      <Badge key={tech} variant="outline" className="text-xs">
                        {tech}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Star className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm font-medium">{project.rating}</span>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">Revenue</p>
                      <p className="font-bold text-green-600">{project.revenue}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

// Earnings Analytics Component
function EarningsAnalytics() {
  return (
    <div className="space-y-6">
      {/* Earnings Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm font-medium">This Month</p>
                  <p className="text-3xl font-bold">$8,450</p>
                  <p className="text-green-100 text-sm">+15% vs last month</p>
                </div>
                <TrendingUp className="h-12 w-12 text-green-200" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm font-medium">This Year</p>
                  <p className="text-3xl font-bold">$45,200</p>
                  <p className="text-blue-100 text-sm">+28% vs last year</p>
                </div>
                <BarChart3 className="h-12 w-12 text-blue-200" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-sm font-medium">Avg. Hourly Rate</p>
                  <p className="text-3xl font-bold">$85</p>
                  <p className="text-purple-100 text-sm">+$5 vs last month</p>
                </div>
                <DollarSign className="h-12 w-12 text-purple-200" />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Earnings Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-600" />
              Earnings Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
              <div className="text-center">
                <BarChart3 className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">Interactive earnings chart would be displayed here</p>
                <p className="text-sm text-gray-400">Showing monthly earnings over the past 12 months</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Recent Transactions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-600" />
              Recent Transactions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { client: "TechCorp Inc.", amount: "$2,400", date: "Today", status: "Completed", type: "Project Payment" },
                { client: "StartupXYZ", amount: "$1,800", date: "Yesterday", status: "Pending", type: "Consulting" },
                { client: "Enterprise Solutions", amount: "$3,200", date: "2 days ago", status: "Completed", type: "Development" },
                { client: "Digital Agency", amount: "$1,500", date: "3 days ago", status: "Completed", type: "Design Work" }
              ].map((transaction, index) => (
                <motion.div
                  key={transaction.client}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 + index * 0.1 }}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <DollarSign className="h-4 w-4 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{transaction.client}</p>
                      <p className="text-sm text-gray-600">{transaction.type}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-600">{transaction.amount}</p>
                    <p className="text-sm text-gray-500">{transaction.date}</p>
                  </div>
                  <Badge variant={transaction.status === "Completed" ? "default" : "secondary"}>
                    {transaction.status}
                  </Badge>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

// Timesheet Management Component
function TimesheetManagement() {
  return (
    <div className="space-y-6">
      {/* Timesheet Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-blue-100 text-sm font-medium">This Week</p>
                <p className="text-3xl font-bold">32h</p>
                <p className="text-blue-100 text-sm">+4h vs last week</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-green-100 text-sm font-medium">This Month</p>
                <p className="text-3xl font-bold">128h</p>
                <p className="text-green-100 text-sm">+12h vs last month</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-orange-100 text-sm font-medium">Pending</p>
                <p className="text-3xl font-bold">8h</p>
                <p className="text-orange-100 text-sm">Awaiting approval</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-purple-100 text-sm font-medium">Earnings</p>
                <p className="text-3xl font-bold">$2,720</p>
                <p className="text-purple-100 text-sm">This month</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Quick Timesheet Entry */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              Quick Timesheet Entry
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Project</label>
                <select className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                  <option>TechCorp E-commerce</option>
                  <option>StartupXYZ Mobile App</option>
                  <option>Enterprise Cloud Migration</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Hours</label>
                <input 
                  type="number" 
                  placeholder="8" 
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Description</label>
                <input 
                  type="text" 
                  placeholder="Feature development" 
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <Button className="bg-blue-600 hover:bg-blue-700">
                <FileText className="h-4 w-4 mr-2" />
                Submit Timesheet
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Recent Timesheets */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-blue-600" />
              Recent Timesheets
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { project: "TechCorp E-commerce", hours: 8, date: "Today", status: "Pending", description: "Frontend development" },
                { project: "StartupXYZ Mobile App", hours: 6, date: "Yesterday", status: "Approved", description: "API integration" },
                { project: "Enterprise Cloud Migration", hours: 10, date: "2 days ago", status: "Approved", description: "Infrastructure setup" },
                { project: "Digital Agency Website", hours: 4, date: "3 days ago", status: "Rejected", description: "Design revisions" }
              ].map((timesheet, index) => (
                <motion.div
                  key={timesheet.project}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.7 + index * 0.1 }}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Clock className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{timesheet.project}</p>
                      <p className="text-sm text-gray-600">{timesheet.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-bold text-gray-900">{timesheet.hours}h</p>
                      <p className="text-sm text-gray-500">{timesheet.date}</p>
                    </div>
                    <Badge 
                      variant={
                        timesheet.status === "Approved" ? "default" : 
                        timesheet.status === "Rejected" ? "destructive" : "secondary"
                      }
                    >
                      {timesheet.status}
                    </Badge>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

// Calendar Scheduling Component
function CalendarScheduling() {
  return (
    <div className="space-y-6">
      {/* Calendar Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-blue-100 text-sm font-medium">Today's Meetings</p>
                <p className="text-3xl font-bold">3</p>
                <p className="text-blue-100 text-sm">2 completed, 1 upcoming</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-green-100 text-sm font-medium">This Week</p>
                <p className="text-3xl font-bold">12</p>
                <p className="text-green-100 text-sm">Meetings scheduled</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-purple-100 text-sm font-medium">Availability</p>
                <p className="text-3xl font-bold">85%</p>
                <p className="text-purple-100 text-sm">This week</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Calendar View */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              Calendar & Availability
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-96 bg-gray-50 rounded-lg flex items-center justify-center">
              <div className="text-center">
                <Calendar className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">Interactive calendar would be displayed here</p>
                <p className="text-sm text-gray-400">Showing meetings, availability, and scheduling options</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Upcoming Meetings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-blue-600" />
              Upcoming Meetings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { client: "TechCorp Inc.", time: "2:00 PM", date: "Today", type: "Project Review", duration: "1 hour" },
                { client: "StartupXYZ", time: "10:00 AM", date: "Tomorrow", type: "Kickoff Meeting", duration: "30 min" },
                { client: "Enterprise Solutions", time: "3:30 PM", date: "Tomorrow", type: "Technical Discussion", duration: "45 min" },
                { client: "Digital Agency", time: "11:00 AM", date: "Friday", type: "Design Review", duration: "1 hour" }
              ].map((meeting, index) => (
                <motion.div
                  key={meeting.client}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 + index * 0.1 }}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Calendar className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{meeting.client}</p>
                      <p className="text-sm text-gray-600">{meeting.type}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">{meeting.time}</p>
                    <p className="text-sm text-gray-500">{meeting.date} • {meeting.duration}</p>
                  </div>
                  <Button variant="outline" size="sm">
                    <Video className="h-4 w-4 mr-2" />
                    Join
                  </Button>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

// Real-time Chat Component
function RealTimeChat() {
  return (
    <div className="space-y-6">
      {/* Chat Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-green-100 text-sm font-medium">Active Chats</p>
                <p className="text-3xl font-bold">8</p>
                <p className="text-green-100 text-sm">3 unread messages</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-blue-100 text-sm font-medium">Response Time</p>
                <p className="text-3xl font-bold">2.3m</p>
                <p className="text-blue-100 text-sm">Average</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-purple-100 text-sm font-medium">Messages Today</p>
                <p className="text-3xl font-bold">47</p>
                <p className="text-purple-100 text-sm">+12 vs yesterday</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Chat Interface */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-blue-600" />
              Real-time Chat Interface
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-96 bg-gray-50 rounded-lg flex flex-col">
              {/* Chat Header */}
              <div className="flex items-center gap-3 p-4 border-b border-gray-200 bg-white rounded-t-lg">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-blue-100 text-blue-600 font-semibold">TC</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-gray-900">TechCorp Inc.</p>
                  <p className="text-sm text-green-600">● Online</p>
                </div>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 p-4 space-y-4 overflow-y-auto">
                <div className="flex justify-start">
                  <div className="max-w-[70%] bg-white p-3 rounded-lg border border-gray-200">
                    <p className="text-sm text-gray-900">Hi! I have a question about the e-commerce platform development.</p>
                    <p className="text-xs text-gray-500 mt-1">2:30 PM</p>
                  </div>
                </div>
                <div className="flex justify-end">
                  <div className="max-w-[70%] bg-blue-600 p-3 rounded-lg text-white">
                    <p className="text-sm">Hello! Sure, I'd be happy to help. What specific question do you have?</p>
                    <p className="text-xs text-blue-100 mt-1">2:31 PM</p>
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="max-w-[70%] bg-white p-3 rounded-lg border border-gray-200">
                    <p className="text-sm text-gray-900">I was wondering about the payment integration timeline.</p>
                    <p className="text-xs text-gray-500 mt-1">2:32 PM</p>
                  </div>
                </div>
              </div>

              {/* Chat Input */}
              <div className="p-4 border-t border-gray-200 bg-white rounded-b-lg">
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="Type your message..." 
                    className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

// Reviews Feedback Component
function ReviewsFeedback() {
  return (
    <div className="space-y-6">
      {/* Review Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-gradient-to-r from-yellow-500 to-yellow-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-yellow-100 text-sm font-medium">Overall Rating</p>
                <p className="text-3xl font-bold">4.9</p>
                <p className="text-yellow-100 text-sm">★ ★ ★ ★ ★</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-green-100 text-sm font-medium">Total Reviews</p>
                <p className="text-3xl font-bold">127</p>
                <p className="text-green-100 text-sm">This year</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-blue-100 text-sm font-medium">5-Star Reviews</p>
                <p className="text-3xl font-bold">98%</p>
                <p className="text-blue-100 text-sm">124 reviews</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-purple-100 text-sm font-medium">Response Rate</p>
                <p className="text-3xl font-bold">100%</p>
                <p className="text-purple-100 text-sm">To all reviews</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Recent Reviews */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5 text-blue-600" />
              Recent Reviews
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {[
                {
                  client: "TechCorp Inc.",
                  rating: 5,
                  date: "2 days ago",
                  title: "Exceptional work on our e-commerce platform",
                  review: "John delivered an outstanding e-commerce platform that exceeded our expectations. His technical expertise and attention to detail were remarkable. The project was completed on time and within budget.",
                  project: "E-commerce Platform Development"
                },
                {
                  client: "StartupXYZ",
                  rating: 5,
                  date: "1 week ago",
                  title: "Highly skilled and professional developer",
                  review: "Working with John was a pleasure. He understood our requirements perfectly and delivered a high-quality mobile app. His communication was excellent throughout the project.",
                  project: "Mobile App Development"
                },
                {
                  client: "Enterprise Solutions",
                  rating: 4,
                  date: "2 weeks ago",
                  title: "Great technical expertise and problem-solving skills",
                  review: "John helped us migrate our infrastructure to the cloud successfully. His technical knowledge and problem-solving abilities were impressive. Highly recommended!",
                  project: "Cloud Migration Project"
                }
              ].map((review, index) => (
                <motion.div
                  key={review.client}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 + index * 0.2 }}
                  className="p-6 border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h4 className="font-semibold text-gray-900">{review.title}</h4>
                      <p className="text-sm text-gray-600">{review.project}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${i < review.rating ? 'text-yellow-500 fill-current' : 'text-gray-300'}`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-gray-700 mb-4">{review.review}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-blue-100 text-blue-600 text-xs font-semibold">
                          {review.client.split(' ').map(word => word[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-gray-900">{review.client}</p>
                        <p className="text-sm text-gray-500">{review.date}</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Thank
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

// Settings Preferences Component
function SettingsPreferences() {
  return (
    <div className="space-y-6">
      {/* Settings Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-blue-600" />
              Account Settings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Display Name</label>
                  <input 
                    type="text" 
                    defaultValue="John Developer"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Email</label>
                  <input 
                    type="email" 
                    defaultValue="john@example.com"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Phone</label>
                  <input 
                    type="tel" 
                    defaultValue="+1 (555) 123-4567"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Location</label>
                  <input 
                    type="text" 
                    defaultValue="San Francisco, CA"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Hourly Rate</label>
                  <input 
                    type="number" 
                    defaultValue="85"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Availability</label>
                  <select className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    <option>Available for new projects</option>
                    <option>Limited availability</option>
                    <option>Not available</option>
                  </select>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Notification Preferences */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-blue-600" />
              Notification Preferences
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { title: "New Messages", description: "Get notified when clients send you messages", enabled: true },
                { title: "Project Updates", description: "Receive updates about project milestones", enabled: true },
                { title: "Payment Notifications", description: "Get notified when payments are received", enabled: true },
                { title: "Meeting Reminders", description: "Receive reminders for upcoming meetings", enabled: false },
                { title: "Review Notifications", description: "Get notified when you receive new reviews", enabled: true }
              ].map((pref, index) => (
                <motion.div
                  key={pref.title}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-gray-900">{pref.title}</p>
                    <p className="text-sm text-gray-600">{pref.description}</p>
                  </div>
                  <Button variant={pref.enabled ? "default" : "outline"} size="sm">
                    {pref.enabled ? "Enabled" : "Disabled"}
                  </Button>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Security Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-blue-600" />
              Security & Privacy
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">Two-Factor Authentication</p>
                  <p className="text-sm text-gray-600">Add an extra layer of security to your account</p>
                </div>
                <Button variant="outline" size="sm">
                  <Lock className="h-4 w-4 mr-2" />
                  Enable
                </Button>
              </div>
              <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">Password</p>
                  <p className="text-sm text-gray-600">Last changed 30 days ago</p>
                </div>
                <Button variant="outline" size="sm">
                  <Key className="h-4 w-4 mr-2" />
                  Change
                </Button>
              </div>
              <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">Data Export</p>
                  <p className="text-sm text-gray-600">Download your data and activity history</p>
                </div>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

// Dashboard Overview Component
function DashboardOverview() {
  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm font-medium">Active Clients</p>
                  <p className="text-3xl font-bold">12</p>
                  <p className="text-blue-100 text-sm">+3 this month</p>
                </div>
                <Users className="h-12 w-12 text-blue-200" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm font-medium">Monthly Earnings</p>
                  <p className="text-3xl font-bold">$8,450</p>
                  <p className="text-green-100 text-sm">+15% vs last month</p>
                </div>
                <DollarSign className="h-12 w-12 text-green-200" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-sm font-medium">Projects Completed</p>
                  <p className="text-3xl font-bold">24</p>
                  <p className="text-purple-100 text-sm">This quarter</p>
                </div>
                <CheckCircle className="h-12 w-12 text-purple-200" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-100 text-sm font-medium">Rating</p>
                  <p className="text-3xl font-bold">4.9</p>
                  <p className="text-orange-100 text-sm">★ ★ ★ ★ ★</p>
                </div>
                <Star className="h-12 w-12 text-orange-200" />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-blue-600" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Button className="h-20 flex-col gap-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border-2 border-blue-200">
                <MessageCircle className="h-6 w-6" />
                <span className="text-sm">Send Message</span>
              </Button>
              <Button className="h-20 flex-col gap-2 bg-green-50 hover:bg-green-100 text-green-700 border-2 border-green-200">
                <FileText className="h-6 w-6" />
                <span className="text-sm">Submit Timesheet</span>
              </Button>
              <Button className="h-20 flex-col gap-2 bg-purple-50 hover:bg-purple-100 text-purple-700 border-2 border-purple-200">
                <Calendar className="h-6 w-6" />
                <span className="text-sm">Schedule Meeting</span>
              </Button>
              <Button className="h-20 flex-col gap-2 bg-orange-50 hover:bg-orange-100 text-orange-700 border-2 border-orange-200">
                <DollarSign className="h-6 w-6" />
                <span className="text-sm">View Earnings</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-600" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { icon: MessageCircle, text: "New message from TechCorp", time: "2 min ago", color: "blue" },
                { icon: CheckCircle, text: "Timesheet approved by Client A", time: "1 hour ago", color: "green" },
                { icon: DollarSign, text: "Payment received: $1,200", time: "3 hours ago", color: "green" },
                { icon: Calendar, text: "Meeting scheduled with StartupXYZ", time: "1 day ago", color: "purple" },
                { icon: Star, text: "New 5-star review received", time: "2 days ago", color: "yellow" }
              ].map((activity, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.7 + index * 0.1 }}
                  className="flex items-center gap-3 p-3 rounded-lg bg-gray-50"
                >
                  <div className={`p-2 rounded-lg bg-${activity.color}-100`}>
                    <activity.icon className={`h-4 w-4 text-${activity.color}-600`} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{activity.text}</p>
                    <p className="text-xs text-gray-500">{activity.time}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
