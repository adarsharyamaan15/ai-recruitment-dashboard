

"use client";

import { motion } from "framer-motion";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AnimatedBackground } from "@/components/ui/animated-background";
import Link from "next/link";
import {
  Code2,
  Server,
  Cloud,
  Database,
  Cpu,
  Zap,
  Shield,
  Star,
  ArrowRight,
  CheckCircle,
  Target,
  TrendingUp,
  Award,
  Clock,
  Globe,
  Smartphone,
  Monitor,
  Tablet,
  Wrench,
  RefreshCw,
  Layers
} from "lucide-react";

export default function TechnologyPage() {
  const technologyServices = [
    {
      icon: Layers,
      title: "Tech Stack Selection & Architecture Planning",
      description: "Choose the right tools and design future-proof solutions that align with your long-term business goals and growth plans.",
      features: ["Vendor-neutral recommendations", "Cloud-native and on-premise expertise", "Documentation and knowledge transfer"]
    },
    {
      icon: RefreshCw,
      title: "DevOps Strategy",
      description: "Automate your workflows, reduce manual errors, and deploy faster with CI/CD pipelines and infrastructure as code.",
      features: ["CI/CD pipeline setup", "Infrastructure as code", "Monitoring and alerting"]
    },
    {
      icon: TrendingUp,
      title: "Platform Scalability",
      description: "Design and optimize systems for horizontal and vertical scaling, ensuring performance and stability at every stage of growth.",
      features: ["Load balancing and auto-scaling", "Microservices and containerization", "Performance benchmarking"]
    },
    {
      icon: Wrench,
      title: "Custom Software Planning",
      description: "Collaborate closely to plan and prototype custom software aligned with your unique workflows and user expectations.",
      features: ["Detailed requirements gathering", "Wireframing and prototyping", "Agile project management"]
    },
    {
      icon: Cloud,
      title: "Cloud Migration & Infra Setup",
      description: "Migrate your apps and data securely to the cloud with zero downtime and proper architecture setup.",
      features: ["Multi-cloud and hybrid solutions", "Security and compliance", "Cost optimization"]
    },
    {
      icon: Server,
      title: "Application Services & Modernisation",
      description: "Update outdated systems into modern, user-friendly apps with improved performance, security, and maintainability.",
      features: ["Code refactoring and re-platforming", "UI/UX modernization", "API integrations"]
    },
    {
      icon: Cpu,
      title: "Artificial Intelligence (AI)",
      description: "Implement AI solutions that drive business value through machine learning, automation, and intelligent decision-making.",
      features: ["Machine learning models", "AI strategy and implementation", "Data science consulting"]
    },
    {
      icon: Database,
      title: "Emerging Tech",
      description: "Stay ahead with cutting-edge technologies like blockchain, IoT, and edge computing for competitive advantage.",
      features: ["Blockchain development", "IoT solutions", "Edge computing"]
    }
  ];

  const technologyExpertise = [
    {
      icon: Code2,
      title: "Software Development",
      description: "Full-stack development and custom software solutions"
    },
    {
      icon: Cloud,
      title: "Cloud Architecture",
      description: "Scalable cloud infrastructure and migration strategies"
    },
    {
      icon: Shield,
      title: "Cybersecurity",
      description: "Security-first development and infrastructure protection"
    },
    {
      icon: Zap,
      title: "DevOps & Automation",
      description: "Streamlined development and deployment processes"
    },
    {
      icon: Target,
      title: "System Architecture",
      description: "Robust and scalable system design and planning"
    },
    {
      icon: Globe,
      title: "Digital Transformation",
      description: "End-to-end digital modernization and innovation"
    }
  ];



  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="pt-20 pb-16 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 relative overflow-hidden">
        <AnimatedBackground color="#3B82F6" opacity={0.04} />
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-4xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium mb-6">
              <Code2 className="h-4 w-4" />
              Technology Excellence
            </div>
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
              Technology Services That
              <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent"> Build & Scale</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Build, scale, and modernize with top tech expertise. From architecture to DevOps, 
              our technology experts drive digital transformation and innovation for your business.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700">
                <Link href="/experts?query=technology">
                  Find Tech Experts
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/signup/provider">
                  Join as Tech Expert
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
            transition={{ duration: 0.3 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Technology Services & Expertise
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Comprehensive technology solutions that cover every aspect of digital transformation, 
              from architecture to deployment, helping you build and scale successful digital products.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {technologyServices.map((service, index) => (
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
                      <div className="p-3 bg-blue-100 rounded-lg">
                        <service.icon className="h-6 w-6 text-blue-600" />
                      </div>
                      <CardTitle className="text-lg font-semibold text-gray-900">
                        {service.title}
                      </CardTitle>
                    </div>
                    <p className="text-gray-600 mb-4">{service.description}</p>
                    <div className="space-y-2">
                      {service.features.map((feature, featureIndex) => (
                        <div key={featureIndex} className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-blue-600 flex-shrink-0" />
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
        <AnimatedBackground color="#3B82F6" opacity={0.015} />
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Technology Expertise Areas
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Specialized technology expertise across multiple disciplines to deliver 
              comprehensive solutions for your digital transformation and development needs.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {technologyExpertise.map((expertise, index) => (
              <motion.div
                key={expertise.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card className="h-full border border-gray-200 hover:border-blue-300 transition-all duration-300">
                  <CardContent className="p-6 text-center">
                    <div className="flex justify-center mb-4">
                      <div className="p-4 bg-blue-100 rounded-full">
                        <expertise.icon className="h-8 w-8 text-blue-600" />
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
      <section className="py-20 bg-gradient-to-r from-blue-600 to-indigo-600 relative overflow-hidden">
        <AnimatedBackground color="#FFFFFF" opacity={0.05} />
        <div className="container mx-auto px-4 text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-bold text-white mb-4">
              Ready to Build Your Digital Future?
            </h2>
            <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
              Connect with our technology experts and transform your business with 
              innovative digital solutions that drive real results.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" variant="secondary">
                <Link href="/experts?query=technology">
                  Browse Tech Experts
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-white text-white hover:bg-white hover:text-blue-600">
                <Link href="/signup/provider">
                  Join as Tech Expert
                </Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
} 