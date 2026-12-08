"use client";

import { motion } from "framer-motion";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AnimatedBackground } from "@/components/ui/animated-background";
import Link from "next/link";
import {
  Palette,
  PenTool,
  Camera,
  Video,
  Type,
  Layout,
  Users,
  Sparkles,
  Target,
  Zap,
  Star,
  ArrowRight,
  CheckCircle,
  Lightbulb,
  Eye,
  Heart,
  MessageSquare,
  TrendingUp,
  Award,
  Globe,
  Smartphone,
  Monitor,
  Tablet
} from "lucide-react";

export default function CreativePage() {
  const creativeServices = [
    {
      icon: Palette,
      title: "Brand Strategy & Identity Design",
      description: "Create compelling brand identities that resonate with your audience and differentiate your business in the market.",
      features: ["Brand positioning", "Visual identity design", "Brand guidelines", "Logo design"]
    },
    {
      icon: PenTool,
      title: "Creative Direction & Visual Design",
      description: "Expert creative direction to ensure your visual communications are impactful and aligned with your brand vision.",
      features: ["Creative strategy", "Visual design systems", "Art direction", "Design leadership"]
    },
    {
      icon: Type,
      title: "Content Strategy & Copywriting",
      description: "Engaging content that tells your story and connects with your audience across all platforms and mediums.",
      features: ["Content strategy", "Copywriting", "Content planning", "Brand voice development"]
    },
    {
      icon: Layout,
      title: "User Experience (UX) Design",
      description: "Intuitive and user-centered design that creates seamless digital experiences for your customers.",
      features: ["User research", "Wireframing", "Prototyping", "Usability testing"]
    },
    {
      icon: Smartphone,
      title: "User Interface (UI) Design",
      description: "Beautiful and functional interface designs that enhance user engagement and drive conversions.",
      features: ["Interface design", "Design systems", "Responsive design", "Interactive elements"]
    },
    {
      icon: MessageSquare,
      title: "Digital Marketing & Social Media",
      description: "Strategic digital marketing and social media campaigns that build brand awareness and drive engagement.",
      features: ["Social media strategy", "Digital campaigns", "Content creation", "Community management"]
    },
    {
      icon: Video,
      title: "Video Production & Animation",
      description: "High-quality video content and animations that bring your brand story to life and captivate your audience.",
      features: ["Video production", "Animation", "Motion graphics", "Video editing"]
    },
    {
      icon: Camera,
      title: "Photography & Visual Storytelling",
      description: "Professional photography and visual storytelling that captures your brand essence and connects with viewers.",
      features: ["Product photography", "Brand photography", "Visual storytelling", "Photo editing"]
    },
    {
      icon: Users,
      title: "Creative Consulting & Workshops",
      description: "Expert guidance and workshops to develop your team's creative capabilities and enhance your brand strategy.",
      features: ["Creative workshops", "Brand consulting", "Team training", "Strategy sessions"]
    }
  ];

  const creativeExpertise = [
    {
      icon: Target,
      title: "Brand Development",
      description: "Complete brand development from concept to execution"
    },
    {
      icon: Eye,
      title: "Visual Identity",
      description: "Comprehensive visual identity systems and guidelines"
    },
    {
      icon: Heart,
      title: "User-Centered Design",
      description: "Design thinking and user experience optimization"
    },
    {
      icon: Zap,
      title: "Digital Innovation",
      description: "Cutting-edge digital design and technology integration"
    },
    {
      icon: Star,
      title: "Creative Strategy",
      description: "Strategic creative direction and brand positioning"
    },
    {
      icon: Globe,
      title: "Multi-Platform Design",
      description: "Consistent design across all platforms and devices"
    }
  ];



  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="pt-20 pb-16 bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 relative overflow-hidden">
        <AnimatedBackground color="#A855F7" opacity={0.04} />
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-4xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-100 text-purple-700 rounded-full text-sm font-medium mb-6">
              <Sparkles className="h-4 w-4" />
              Creative Excellence
            </div>
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
              Creative Services That
              <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent"> Inspire & Engage</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Transform your brand with expert creative services. From brand strategy to digital design, 
              our creative professionals bring your vision to life with innovative solutions that drive results.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700">
                <Link href="/experts?query=creative">
                  Find Creative Experts
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/signup/provider">
                  Join as Creative Expert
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
              Creative Services & Expertise
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Comprehensive creative solutions that cover every aspect of brand development, 
              design, and digital innovation to help your business stand out.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {creativeServices.map((service, index) => (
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
                      <div className="p-3 bg-purple-100 rounded-lg">
                        <service.icon className="h-6 w-6 text-purple-600" />
                      </div>
                      <CardTitle className="text-lg font-semibold text-gray-900">
                        {service.title}
                      </CardTitle>
                    </div>
                    <p className="text-gray-600 mb-4">{service.description}</p>
                    <div className="space-y-2">
                      {service.features.map((feature, featureIndex) => (
                        <div key={featureIndex} className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-purple-600 flex-shrink-0" />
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
        <AnimatedBackground color="#A855F7" opacity={0.015} />
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Creative Expertise Areas
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Specialized creative expertise across multiple disciplines to deliver 
              comprehensive solutions for your brand and business needs.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {creativeExpertise.map((expertise, index) => (
              <motion.div
                key={expertise.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card className="h-full border border-gray-200 hover:border-purple-300 transition-all duration-300">
                  <CardContent className="p-6 text-center">
                    <div className="flex justify-center mb-4">
                      <div className="p-4 bg-purple-100 rounded-full">
                        <expertise.icon className="h-8 w-8 text-purple-600" />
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
      <section className="py-20 bg-gradient-to-r from-purple-600 to-pink-600 relative overflow-hidden">
        <AnimatedBackground color="#FFFFFF" opacity={0.05} />
        <div className="container mx-auto px-4 text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-bold text-white mb-4">
              Ready to Transform Your Brand?
            </h2>
            <p className="text-xl text-purple-100 mb-8 max-w-2xl mx-auto">
              Connect with our creative experts and bring your vision to life with 
              innovative design solutions that drive real business results.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" variant="secondary">
                <Link href="/experts?query=creative">
                  Browse Creative Experts
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-white text-white hover:bg-white hover:text-purple-600">
                <Link href="/signup/provider">
                  Join as Creative Expert
                </Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
