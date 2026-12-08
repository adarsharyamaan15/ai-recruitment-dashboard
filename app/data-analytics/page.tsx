"use client";
import { Button } from "@/components/ui/button";
import { BarChart2, Database, Brain, Shield, PieChart } from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";

const sections = [
  {
    icon: <Database className="w-7 h-7 text-purple-500" />,
    title: "Data Engineering & Warehousing",
    subtitle: "Build Robust Data Infrastructure",
    desc: "Build robust data infrastructure.",
    extra: "We design and implement scalable data pipelines, ensuring your data is clean, accessible, and ready for analysis at any scale.",
    testimonial: "“Our data team built a warehouse that scaled with our growth.”",
    stat: "1B+ records processed daily",
    imgAlt: "Data engineering illustration",
    imgSrc: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&h=400&fit=crop&crop=center"
  },
  {
    icon: <PieChart className="w-7 h-7 text-purple-500" />,
    title: "Business Intelligence",
    subtitle: "Visualize & Understand Data",
    desc: "Visualize and understand your data.",
    extra: "Our BI solutions turn raw data into interactive dashboards and reports, empowering your team to make informed decisions quickly.",
    testimonial: "“We now make decisions in minutes, not days, thanks to the new dashboards.”",
    stat: "5x faster reporting",
    imgAlt: "Business intelligence illustration",
    imgSrc: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&h=400&fit=crop&crop=center"
  },
  {
    icon: <Brain className="w-7 h-7 text-purple-500" />,
    title: "Advanced Analytics & AI",
    subtitle: "Predict Trends & Automate",
    desc: "Predict trends and automate decisions.",
    extra: "We apply machine learning and AI to uncover patterns, forecast outcomes, and automate complex business processes.",
    testimonial: "“The forecasting models helped us anticipate seasonal sales spikes.”",
    stat: "95% forecast accuracy",
    imgAlt: "Advanced analytics and AI illustration",
    imgSrc: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&h=400&fit=crop&crop=center"
  },
  {
    icon: <Shield className="w-7 h-7 text-purple-500" />,
    title: "Data Governance & Security",
    subtitle: "Keep Data Safe & Compliant",
    desc: "Keep your data safe and compliant.",
    extra: "We establish policies, controls, and monitoring to protect sensitive data and ensure regulatory compliance.",
    testimonial: "“We passed our compliance audit with zero issues after the engagement.”",
    stat: "100% compliance rate",
    imgAlt: "Data governance and security illustration",
    imgSrc: "https://images.unsplash.com/photo-1563986768609-322da13575f3?w=600&h=400&fit=crop&crop=center"
  },
  {
    icon: <BarChart2 className="w-7 h-7 text-purple-500" />,
    title: "Reporting & Dashboarding",
    subtitle: "Real-Time Insights & Reporting",
    desc: "Real-time insights and automated reporting.",
    extra: "We create comprehensive reporting systems that provide real-time visibility into your key metrics and performance indicators.",
    testimonial: "“Our executive team now has clear visibility into all key metrics.”",
    stat: "Real-time data access",
    imgAlt: "Reporting and dashboarding illustration",
    imgSrc: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600&h=400&fit=crop&crop=center"
  },
];

export default function DataAnalyticsPage() {
  return (
    <main className="w-full min-h-screen bg-white">
      {/* Hero Section */}
      <section className="w-full bg-gradient-to-br from-purple-600 via-purple-500 to-purple-400 text-white py-20 px-4 flex flex-col items-center justify-center">
        <div className="max-w-2xl w-full text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 tracking-tight">Data Analytics</h1>
          <h2 className="text-xl md:text-2xl font-medium mb-4 text-purple-100">Turn data into insights and insights into action.</h2>
          <p className="text-lg md:text-xl mb-8 text-purple-100/90">Data scientists, engineers, and analysts to unlock your data's potential.</p>
          <Button asChild className="bg-black hover:bg-gray-800 text-white">
            <Link href="/client-coming-soon">Talk to Our Experts</Link>
          </Button>
        </div>
      </section>
      <div className="w-full flex flex-col gap-0">
        {sections.map((s, i) => (
          <motion.section
            key={s.title}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: i * 0.08 }}
            className={`w-full py-16 md:py-24 px-4 border-b border-purple-100 bg-white flex items-center justify-center`}
          >
            <div className={`max-w-6xl w-full flex flex-col md:flex-row items-center gap-10 md:gap-16 ${i % 2 === 1 ? 'md:flex-row-reverse' : ''}`}>
              {/* Image */}
              <div className="w-full md:w-1/2 flex justify-center items-center mb-8 md:mb-0">
                <div className="w-full max-w-sm h-64 md:h-72 rounded-2xl overflow-hidden shadow-xl">
                  <Image
                    src={s.imgSrc}
                    alt={s.imgAlt}
                    width={400}
                    height={300}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    priority={i < 2}
                  />
                </div>
              </div>
              {/* Text Content */}
              <div className="w-full md:w-1/2 flex flex-col gap-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex items-center justify-center bg-purple-50 rounded-full p-3">
                    {s.icon}
                  </div>
                  <span className="text-base font-semibold text-purple-700 tracking-tight">{s.subtitle}</span>
                </div>
                <h3 className="text-2xl md:text-3xl font-semibold text-gray-900 mb-2">{s.title}</h3>
                <p className="text-gray-600 text-lg leading-relaxed">{s.desc}</p>
                <p className="text-purple-700 text-base mt-2 opacity-80">{s.extra}</p>
                {/* Key Features */}
                <ul className="list-disc pl-6 mt-3 text-purple-800 text-base space-y-1">
                  <li>Advanced analytics and machine learning</li>
                  <li>Scalable data infrastructure and pipelines</li>
                  <li>Interactive dashboards and real-time reporting</li>
                </ul>
                {/* Quote/Testimonial */}
                <div className="mt-4 italic text-purple-900/80 border-l-4 border-purple-200 pl-4 text-base">
                  {s.testimonial}
                </div>
                <div className="mt-3 text-purple-900 font-semibold bg-purple-50 rounded-lg px-4 py-2 w-fit shadow-sm">{s.stat}</div>
              </div>
            </div>
          </motion.section>
        ))}
      </div>
    </main>
  );
} 