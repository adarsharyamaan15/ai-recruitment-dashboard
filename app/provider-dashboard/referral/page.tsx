"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { 
  Gift, 
  Users, 
  DollarSign, 
  Share2, 
  ArrowLeft,
  Clock,
  Sparkles,
  Target,
  Calendar,
  FileText,
  MessageSquare,
  Settings,
  TrendingUp,
  Briefcase,
  Star
} from "lucide-react";
import { useRouter } from "next/navigation";

export default function ReferralProgram() {
  const router = useRouter();

  const dashboardFeatures = [
    {
      title: "Project Management",
      description: "Track progress, manage deliverables, and view your matched project details",
      icon: Briefcase,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      href: "/provider-dashboard/engagements"
    },
    {
      title: "Client Engagements",
      description: "Manage your client relationships, view projects, and access shared resources",
      icon: Users,
      color: "text-green-600",
      bgColor: "bg-green-50",
      href: "/provider-dashboard/clients"
    },
    {
      title: "Earnings & Analytics",
      description: "Track your earnings, view booking history, and analyze your performance",
      icon: TrendingUp,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      href: "/provider-dashboard/earnings"
    },
    {
      title: "Timesheet Management",
      description: "Track and manage your work hours for client projects",
      icon: Clock,
      color: "text-orange-600",
      bgColor: "bg-orange-50",
      href: "/provider-dashboard/timesheet"
    },
    {
      title: "Profile & Settings",
      description: "Complete your profile, manage preferences, and update your information",
      icon: Settings,
      color: "text-indigo-600",
      bgColor: "bg-indigo-50",
      href: "/provider-dashboard/settings"
    },
    {
      title: "Support & Help",
      description: "Get help, contact support, and access resources",
      icon: MessageSquare,
      color: "text-red-600",
      bgColor: "bg-red-50",
      href: "/provider-dashboard/support"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 p-6">
      <div className="max-w-6xl mx-auto space-y-8">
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
            className="h-10 w-10 rounded-xl hover:bg-white/50"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Referral Program
            </h1>
            <p className="text-gray-600 mt-1">Coming Soon - Earn rewards by referring talented experts</p>
          </div>
        </motion.div>

        {/* Coming Soon Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-gradient-to-r from-purple-100 to-pink-100 border-purple-200">
            <CardContent className="p-8 text-center">
              <div className="mx-auto w-20 h-20 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center mb-6">
                <Clock className="h-10 w-10 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Referral Program Coming Soon!
              </h2>
              <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
                We're working hard to bring you an amazing referral program where you can earn rewards 
                by referring talented experts to our platform. Stay tuned for updates!
              </p>
              <Badge className="bg-purple-100 text-purple-700 border-purple-200 px-4 py-2">
                <Sparkles className="h-4 w-4 mr-2" />
                In Development
              </Badge>
            </CardContent>
          </Card>
        </motion.div>

        {/* What to Expect */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Gift className="h-6 w-6 text-purple-600" />
                What to Expect
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-semibold text-gray-900">Referral Rewards</h3>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-sm font-bold text-purple-600">1</span>
                      </div>
                      <p className="text-sm text-gray-600">Share your unique referral code with talented experts</p>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-sm font-bold text-purple-600">2</span>
                      </div>
                      <p className="text-sm text-gray-600">Earn commission on their first 3 months of earnings</p>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-sm font-bold text-purple-600">3</span>
                      </div>
                      <p className="text-sm text-gray-600">Track your referrals and earnings in real-time</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <h3 className="font-semibold text-gray-900">Features Coming</h3>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <Share2 className="h-4 w-4 text-green-600" />
                      </div>
                      <span className="text-sm text-gray-600">Easy referral code sharing</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <DollarSign className="h-4 w-4 text-blue-600" />
                      </div>
                      <span className="text-sm text-gray-600">Commission tracking dashboard</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-purple-100 rounded-lg">
                        <Users className="h-4 w-4 text-purple-600" />
                      </div>
                      <span className="text-sm text-gray-600">Referral management tools</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-orange-100 rounded-lg">
                        <Target className="h-4 w-4 text-orange-600" />
                      </div>
                      <span className="text-sm text-gray-600">Performance analytics</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Explore Other Features */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Star className="h-6 w-6 text-orange-600" />
                Explore Other Dashboard Features
              </CardTitle>
              <p className="text-gray-600 mt-2">
                While we work on the referral program, check out these amazing features that are already available!
              </p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {dashboardFeatures.map((feature, index) => (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 * index }}
                  >
                    <Card 
                      className={`${feature.bgColor} border-0 hover:shadow-lg transition-all duration-300 cursor-pointer`}
                      onClick={() => router.push(feature.href)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start space-x-3">
                          <div className={`p-2 rounded-lg bg-white`}>
                            <feature.icon className={`h-5 w-5 ${feature.color}`} />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900 text-sm mb-1">
                              {feature.title}
                            </h4>
                            <p className="text-xs text-gray-600">
                              {feature.description}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Call to Action */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="border-orange-200 bg-orange-50">
            <CardContent className="p-6">
              <div className="text-center">
                <h3 className="font-semibold text-gray-900 mb-2">
                  Ready to Explore Your Dashboard?
                </h3>
                <p className="text-gray-600 mb-4">
                  Start managing your projects, tracking earnings, and building your client relationships today!
                </p>
                <div className="flex flex-wrap gap-3 justify-center">
                  <Button 
                    variant="default" 
                    className="bg-blue-600 hover:bg-blue-700"
                    onClick={() => router.push('/provider-dashboard')}
                  >
                    Go to Dashboard
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={() => router.push('/provider-dashboard/engagements')}
                  >
                    View Projects
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={() => router.push('/provider-dashboard/earnings')}
                  >
                    Check Earnings
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
} 