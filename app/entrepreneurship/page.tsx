"use client";

import { motion } from "framer-motion";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AnimatedBackground } from "@/components/ui/animated-background";
import Link from "next/link";
import {
  Rocket,
  Target,
  Users,
  TrendingUp,
  DollarSign,
  Lightbulb,
  Zap,
  Star,
  ArrowRight,
  CheckCircle,
  Building,
  Globe,
  Award,
  Clock,
  Shield,
  BarChart3,
  Briefcase,
  Heart,
  MessageSquare,
  Eye,
  Flag,
  Compass,
  MapPin,
  Calendar,
  PieChart
} from "lucide-react";

export default function EntrepreneurshipPage() {
  const entrepreneurshipServices = [
    {
      icon: Rocket,
      title: "Startup Strategy & Business Model Design",
      description: "Develop winning strategies and scalable business models that position your startup for success in competitive markets.",
      features: ["Business model canvas", "Market positioning", "Competitive analysis", "Value proposition design"]
    },
    {
      icon: Target,
      title: "MVP Development & Product Strategy",
      description: "Build and launch minimum viable products that validate your ideas and attract early adopters and investors.",
      features: ["MVP planning", "Product roadmap", "Feature prioritization", "User feedback integration"]
    },
    {
      icon: Flag,
      title: "Go-to-Market Strategy & Launch Planning",
      description: "Execute successful product launches with comprehensive go-to-market strategies that drive adoption and growth.",
      features: ["GTM strategy", "Launch planning", "Channel strategy", "Customer acquisition"]
    },
    {
      icon: DollarSign,
      title: "Fundraising & Investor Relations",
      description: "Secure funding and build strong relationships with investors through compelling pitches and strategic positioning.",
      features: ["Pitch deck creation", "Investor outreach", "Due diligence prep", "Term sheet negotiation"]
    },
    {
      icon: TrendingUp,
      title: "Scaling Strategy & Growth Hacking",
      description: "Scale your business efficiently with proven growth strategies and data-driven optimization techniques.",
      features: ["Growth strategy", "Scaling frameworks", "Performance optimization", "Market expansion"]
    },
    {
      icon: Users,
      title: "Team Building & Culture Development",
      description: "Build high-performing teams and cultivate a strong company culture that drives innovation and retention.",
      features: ["Hiring strategy", "Culture development", "Leadership training", "Team dynamics"]
    },
    {
      icon: Building,
      title: "Exit Strategy & M&A Planning",
      description: "Plan for successful exits through strategic M&A planning and positioning for maximum value creation.",
      features: ["Exit planning", "M&A strategy", "Valuation optimization", "Deal structuring"]
    },
    {
      icon: Lightbulb,
      title: "Innovation Management",
      description: "Foster innovation within your organization and develop processes that drive continuous improvement and creativity.",
      features: ["Innovation frameworks", "R&D strategy", "Process optimization", "Creative problem solving"]
    }
  ];

  const entrepreneurshipExpertise = [
    {
      icon: Rocket,
      title: "Startup Launch",
      description: "From idea to market-ready product"
    },
    {
      icon: Target,
      title: "Business Strategy",
      description: "Strategic planning and market positioning"
    },
    {
      icon: DollarSign,
      title: "Fundraising",
      description: "Capital raising and investor relations"
    },
    {
      icon: TrendingUp,
      title: "Growth & Scaling",
      description: "Sustainable growth and market expansion"
    },
    {
      icon: Users,
      title: "Team Development",
      description: "Building and managing high-performing teams"
    },
    {
      icon: Building,
      title: "Exit Planning",
      description: "Strategic exit and M&A preparation"
    }
  ];



  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="pt-20 pb-16 bg-gradient-to-br from-orange-50 via-red-50 to-yellow-50 relative overflow-hidden">
        <AnimatedBackground color="#EA580C" opacity={0.04} />
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-4xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-orange-100 text-orange-700 rounded-full text-sm font-medium mb-6">
              <Rocket className="h-4 w-4" />
              Startup Excellence
            </div>
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
              Entrepreneurship Services That
              <span className="bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent"> Launch & Scale</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Transform your startup vision into reality with expert entrepreneurship services. From ideation to exit, 
              our startup specialists guide you through every stage of your entrepreneurial journey.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" className="bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700">
                <Link href="/experts?query=entrepreneurship">
                  Find Startup Experts
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/signup/provider">
                  Join as Startup Expert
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
              Entrepreneurship Services & Expertise
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Comprehensive entrepreneurship solutions that cover every aspect of startup development, 
              from ideation to exit, helping you build and scale successful businesses.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {entrepreneurshipServices.map((service, index) => (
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
                      <div className="p-3 bg-orange-100 rounded-lg">
                        <service.icon className="h-6 w-6 text-orange-600" />
                      </div>
                      <CardTitle className="text-lg font-semibold text-gray-900">
                        {service.title}
                      </CardTitle>
                    </div>
                    <p className="text-gray-600 mb-4">{service.description}</p>
                    <div className="space-y-2">
                      {service.features.map((feature, featureIndex) => (
                        <div key={featureIndex} className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-orange-600 flex-shrink-0" />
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
        <AnimatedBackground color="#EA580C" opacity={0.015} />
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Entrepreneurship Expertise Areas
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Specialized entrepreneurship expertise across multiple disciplines to deliver 
              comprehensive solutions for your startup and business development needs.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {entrepreneurshipExpertise.map((expertise, index) => (
              <motion.div
                key={expertise.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card className="h-full border border-gray-200 hover:border-orange-300 transition-all duration-300">
                  <CardContent className="p-6 text-center">
                    <div className="flex justify-center mb-4">
                      <div className="p-4 bg-orange-100 rounded-full">
                        <expertise.icon className="h-8 w-8 text-orange-600" />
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
      <section className="py-20 bg-gradient-to-r from-orange-600 to-red-600 relative overflow-hidden">
        <AnimatedBackground color="#FFFFFF" opacity={0.05} />
        <div className="container mx-auto px-4 text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-bold text-white mb-4">
              Ready to Launch Your Startup?
            </h2>
            <p className="text-xl text-orange-100 mb-8 max-w-2xl mx-auto">
              Connect with our entrepreneurship experts and turn your startup vision into reality with 
              proven strategies and guidance that drive success.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" variant="secondary">
                <Link href="/experts?query=entrepreneurship">
                  Browse Startup Experts
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-white text-white hover:bg-white hover:text-orange-600">
                <Link href="/signup/provider">
                  Join as Startup Expert
                </Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
