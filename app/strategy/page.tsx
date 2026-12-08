"use client";

import { motion } from "framer-motion";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AnimatedBackground } from "@/components/ui/animated-background";
import Link from "next/link";
import {
  Lightbulb,
  Target,
  TrendingUp,
  Users,
  Building,
  Globe,
  Star,
  ArrowRight,
  CheckCircle,
  Award,
  Clock,
  Shield,
  Zap,
  BarChart3,
  Briefcase,
  Heart,
  MessageSquare,
  Eye,
  Flag,
  Compass,
  MapPin,
  Calendar,
  PieChart,
  Rocket
} from "lucide-react";

export default function StrategyPage() {
  const strategyServices = [
    {
      icon: Target,
      title: "Business Strategy (Growth, Marketing, Competitive Positioning)",
      description: "Develop comprehensive business strategies that drive growth, enhance market positioning, and create sustainable competitive advantages.",
      features: ["Market analysis and positioning", "Growth strategy development", "Competitive intelligence"]
    },
    {
      icon: Building,
      title: "Corporate Strategy (M&A; JV; Diversification)",
      description: "Navigate complex corporate decisions with expert guidance on mergers, acquisitions, joint ventures, and strategic diversification.",
      features: ["M&A strategy and execution", "Joint venture planning", "Diversification strategy"]
    },
    {
      icon: Rocket,
      title: "Startup Strategy (MVP Planning; GTM; Product Market Fit)",
      description: "Build winning startup strategies from MVP development to go-to-market execution and achieving product-market fit.",
      features: ["MVP planning and development", "Go-to-market strategy", "Product-market fit optimization"]
    },
    {
      icon: TrendingUp,
      title: "Turnaround / Restructuring",
      description: "Transform struggling businesses with strategic turnaround plans and organizational restructuring for sustainable recovery.",
      features: ["Turnaround strategy development", "Organizational restructuring", "Performance optimization"]
    },
    {
      icon: Lightbulb,
      title: "Business Model Innovation",
      description: "Innovate and evolve your business model to stay ahead of market changes and create new revenue opportunities.",
      features: ["Business model canvas", "Innovation frameworks", "Revenue model optimization"]
    },
    {
      icon: Users,
      title: "People & Organisation Management",
      description: "Optimize your organizational structure and people management strategies to drive performance and employee engagement.",
      features: ["Organizational design", "Change management", "Performance optimization"]
    },
    {
      icon: Heart,
      title: "Customer Experience Consulting",
      description: "Design exceptional customer experiences that drive loyalty, satisfaction, and business growth across all touchpoints.",
      features: ["Customer journey mapping", "Experience design", "Loyalty program development"]
    }
  ];

  const strategyExpertise = [
    {
      icon: Target,
      title: "Strategic Planning",
      description: "Comprehensive strategic planning and execution"
    },
    {
      icon: TrendingUp,
      title: "Growth Strategy",
      description: "Sustainable growth and market expansion strategies"
    },
    {
      icon: Building,
      title: "Corporate Development",
      description: "M&A, partnerships, and corporate restructuring"
    },
    {
      icon: Users,
      title: "Organizational Design",
      description: "Optimize structure and people management"
    },
    {
      icon: Globe,
      title: "Market Entry",
      description: "Strategic market entry and expansion planning"
    },
    {
      icon: Lightbulb,
      title: "Innovation Strategy",
      description: "Business model and process innovation"
    }
  ];



  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="pt-20 pb-16 bg-gradient-to-br from-yellow-50 via-orange-50 to-amber-50 relative overflow-hidden">
        <AnimatedBackground color="#EAB308" opacity={0.04} />
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-4xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-100 text-yellow-700 rounded-full text-sm font-medium mb-6">
              <Lightbulb className="h-4 w-4" />
              Strategic Excellence
            </div>
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
              Strategy Services That
              <span className="bg-gradient-to-r from-yellow-600 to-orange-600 bg-clip-text text-transparent"> Navigate & Grow</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Navigate change and growth with proven strategies. Strategic planning, market entry, 
              and transformation led by industry veterans who understand your business challenges.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" className="bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700">
                <Link href="/experts?query=strategy">
                  Find Strategy Experts
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/signup/provider">
                  Join as Strategy Expert
                </Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>



      {/* Services Section */}
      <section className="py-20 bg-gray-50 relative overflow-hidden">
        <AnimatedBackground color="#6B7280" opacity={0.02} />
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Strategy Services & Expertise
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Comprehensive strategic solutions that cover every aspect of business transformation, 
              from planning to execution, helping you navigate complex challenges and achieve sustainable growth.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {strategyServices.map((service, index) => (
              <motion.div
                key={service.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card className="h-full border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-3 bg-yellow-100 rounded-lg">
                        <service.icon className="h-6 w-6 text-yellow-600" />
                      </div>
                      <CardTitle className="text-lg font-semibold text-gray-900">
                        {service.title}
                      </CardTitle>
                    </div>
                    <p className="text-gray-600 mb-4">{service.description}</p>
                    <div className="space-y-2">
                      {service.features.map((feature, featureIndex) => (
                        <div key={featureIndex} className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-yellow-600 flex-shrink-0" />
                          <span className="text-sm text-gray-700">{feature}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Expertise Areas */}
      <section className="py-20 bg-white relative overflow-hidden">
        <AnimatedBackground color="#EAB308" opacity={0.015} />
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Strategy Expertise Areas
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Specialized strategic expertise across multiple disciplines to deliver 
              comprehensive solutions for your business transformation and growth needs.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {strategyExpertise.map((expertise, index) => (
              <motion.div
                key={expertise.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card className="h-full border border-gray-200 hover:border-yellow-300 transition-all duration-300">
                  <CardContent className="p-6 text-center">
                    <div className="flex justify-center mb-4">
                      <div className="p-4 bg-yellow-100 rounded-full">
                        <expertise.icon className="h-8 w-8 text-yellow-600" />
                      </div>
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      {expertise.title}
                    </h3>
                    <p className="text-gray-600">{expertise.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-yellow-600 to-orange-600 relative overflow-hidden">
        <AnimatedBackground color="#FFFFFF" opacity={0.05} />
        <div className="container mx-auto px-4 text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-bold text-white mb-4">
              Ready to Transform Your Business Strategy?
            </h2>
            <p className="text-xl text-yellow-100 mb-8 max-w-2xl mx-auto">
              Connect with our strategy experts and navigate your business challenges with 
              proven strategic solutions that drive sustainable growth.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" variant="secondary">
                <Link href="/experts?query=strategy">
                  Browse Strategy Experts
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-white text-white hover:bg-white hover:text-yellow-600">
                <Link href="/signup/provider">
                  Join as Strategy Expert
                </Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
} 