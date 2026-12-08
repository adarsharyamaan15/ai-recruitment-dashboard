"use client";
import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import MCQCardSelector, { MCQOption } from "@/components/ui/MCQCardSelector";
import DomainDropdownSelector, { DomainOption } from "@/components/ui/DomainDropdownSelector";
import { Briefcase, Code2, DollarSign, HeartPulse, GraduationCap, Megaphone, Palette, Users, Wrench, Database, Monitor, Globe, MapPin, Clock, Home, Cloud, UserCheck, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import React from "react";

const DOMAIN_OPTIONS: DomainOption[] = [
  { 
    label: "Technology", 
    value: "tech", 
    icon: <Code2 /> as React.ReactElement, 
    description: "Software development, infrastructure, and digital transformation",
    color: "from-blue-600 to-indigo-600",
    helpText: "Build scalable, secure software solutions",
    benefits: [
      "Build scalable, secure software solutions",
      "Modernize legacy systems and infrastructure", 
      "Implement best practices and code quality standards"
    ],
    services: [
      "Custom software development and architecture design",
      "Cloud migration and infrastructure optimization",
      "Code reviews and technical debt reduction",
      "Security audits and compliance implementation",
      "Performance optimization and scalability planning"
    ]
  },
  { 
    label: "Strategy & Growth", 
    value: "strategy", 
    icon: <Briefcase /> as React.ReactElement, 
    description: "Roadmaps, growth, and go-to-market strategies",
    color: "from-yellow-600 to-orange-600",
    helpText: "Develop comprehensive growth strategies",
    benefits: [
      "Develop comprehensive growth strategies",
      "Create actionable roadmaps for market expansion",
      "Build sustainable competitive advantages"
    ],
    services: [
      "Market analysis and competitive positioning",
      "Growth strategy development and implementation",
      "Go-to-market planning and execution",
      "Business model optimization and pivoting",
      "Strategic planning and goal setting"
    ]
  },
  { 
    label: "Finances", 
    value: "finance", 
    icon: <DollarSign /> as React.ReactElement, 
    description: "Budgeting, runway, and financial planning",
    color: "from-green-600 to-emerald-600",
    helpText: "Optimize financial structure and cash flow",
    benefits: [
      "Optimize financial structure and cash flow",
      "Develop funding strategies and investor relations",
      "Create sustainable financial models and forecasts"
    ],
    services: [
      "Financial modeling and forecasting",
      "Budget optimization and cost management",
      "Fundraising strategy and investor preparation",
      "Financial risk assessment and mitigation",
      "Cash flow management and runway planning"
    ]
  },
  { 
    label: "Marketing", 
    value: "marketing", 
    icon: <Megaphone /> as React.ReactElement, 
    description: "Campaigns, SEO, and content marketing",
    color: "from-pink-600 to-rose-600",
    helpText: "Reach and engage your target audience effectively",
    benefits: [
      "Reach and engage your target audience effectively",
      "Develop data-driven marketing strategies",
      "Build brand awareness and customer acquisition"
    ],
    services: [
      "Digital marketing strategy and campaign development",
      "SEO optimization and content marketing",
      "Social media strategy and community building",
      "Marketing analytics and ROI optimization",
      "Brand positioning and messaging development"
    ]
  },
  { 
    label: "Entrepreneurship", 
    value: "entrepreneurship", 
    icon: <Users /> as React.ReactElement, 
    description: "Startup guidance and business building",
    color: "from-orange-600 to-red-600",
    helpText: "Validate business ideas and achieve product-market fit",
    benefits: [
      "Validate business ideas and achieve product-market fit",
      "Scale operations and build sustainable growth",
      "Navigate funding and investor relationships"
    ],
    services: [
      "Business model validation and refinement",
      "Product-market fit analysis and optimization",
      "Scaling strategy and operational excellence",
      "Investor pitch preparation and fundraising",
      "Team building and leadership development"
    ]
  },
  { 
    label: "Creative", 
    value: "creative", 
    icon: <Palette /> as React.ReactElement, 
    description: "Branding, UI/UX, and creative design",
    color: "from-purple-600 to-pink-600",
    helpText: "Build strong brand identity and visual presence",
    benefits: [
      "Build strong brand identity and visual presence",
      "Create engaging user experiences and interfaces",
      "Develop creative campaigns and content strategies"
    ],
    services: [
      "Brand identity development and visual design",
      "User experience and interface design",
      "Creative campaign development and execution",
      "Content strategy and creative direction",
      "Brand positioning and messaging design"
    ]
  },
];

const ROLE_OPTIONS = {
  tech: [
    "Full Stack Developer", "Tech Strategist", "Tech Architect", "DevOps Strategist", "Cloud Infra Architect", "Custom Software Expert", "AI/ML Specialist", "Interim CTO", "UI/UX Expert", "Cybersecurity Expert", "Emerging Tech Advisor", "Software Development Advisor", "Platform Scalability Expert"
  ],
  strategy: [
    "Chief Strategy Expert", "Startup Strategy Advisor", "Growth Strategy Expert", "Business Model Innovation Expert", "Turnaround Strategist", "People & Org Expert", "Customer Experience Expert", "Project Delivery Expert", "Venture Strategy Expert"
  ],
  finance: [
    "Fundraising Strategy Expert", "Financial Modeling Expert", "Valuation Advisor", "Intrim CFO", "Equity & Cap Table Expert", "Due Diligence Specialist", "Budgeting & Forecasting Analyst", "Audit & Compliance Expert", "Unit Economics Analyst"
  ],
  marketing: [
    "Digital Strategy Expert", "Performance Marketing Expert", "SEO / ASO Expert", "Growth Marketing Strategist", "Email & Lifecycle Marketing Expert", "Influencer & Affiliate Strategist", "Intrim CMO", "Funnel Optimization Expert", "Retention & Re-engagement Expert"
  ],
  entrepreneurship: [
    "Startup Strategy & Business Model Design",
    "MVP Development & Product Strategy", 
    "Go-to-Market Strategy & Launch Planning",
    "Fundraising & Investor Relations",
    "Scaling Strategy & Growth Hacking",
    "Team Building & Culture Development",
    "Exit Strategy & M&A Planning",
    "Innovation Management"
  ],
  creative: [
    "Brand Strategy & Identity Design", "Creative Direction & Visual Design", "Content Strategy & Copywriting", "User Experience (UX) Design", "Digital Marketing & Social Media", "Video Production & Animation", "Photography & Visual Storytelling", "Creative Consulting & Workshops"
  ]
};

const TOOL_SUGGESTIONS = [
  "Figma", "React", "Node.js", "Docker", "GitHub", "PostgreSQL", "AWS", "Azure", "Terraform", "JIRA", "Asana", "Excel", "Pitch.com", "Carta", "Crunchbase", "Looker", "Power BI", "Google Analytics", "HubSpot", "SEMrush", "Mixpanel", "dbt", "Airflow", "BigQuery", "TensorFlow", "Scikit-learn", "Jupyter", "Mailchimp", "ActiveCampaign", "Unbounce", "Hotjar", "Tableau", "R", "RapidMiner", "Typeform", "Zendesk", "VDRs", "CapIQ", "Canva"
];
const SKILL_SUGGESTIONS = [
  "Fundraising Strategy", "Market Research", "Tech Roadmap", "Infra Planning", "Scenario Modeling", "Conversion Rate Optimization", "Customer Journey Mapping", "GTM Planning", "Churn Analysis", "AI Model Development", "Data Governance", "Crisis Management", "Investor Outreach", "SEO Planning", "System Design", "Leadership & Hiring", "Predictive Modeling", "Valuation Techniques", "Dashboarding & KPIs"
];

const steps = [
  {
    key: "domains",
    label: "What do you need help with?",
    options: DOMAIN_OPTIONS,
    multi: false,
    pillStyle: true,
  },
];

const LOCAL_KEY = "client-intake-form";
const COOKIE_KEY = "client_intake_form";
const COOKIE_MAX_AGE_DAYS = 30;

interface ClientIntakeFormProps {
  initialData?: any;
  onSubmit?: (data: any) => void;
  hideSubmit?: boolean;
  hideSkip?: boolean;
  submitLabel?: string;
}

// Map industry value to talentType options
const talentTypeOptionsByIndustry: Record<string, MCQOption[]> = {
  tech: [
    { label: "Tech Stack Selection & Architecture Planning", value: "tech-stack-architecture", icon: <Code2 /> as React.ReactElement },
    { label: "DevOps Strategy", value: "devops-strategy", icon: <Wrench /> as React.ReactElement },
    { label: "Platform Scalability", value: "platform-scalability", icon: <Cloud /> as React.ReactElement },
    { label: "Custom Software Planning", value: "custom-software-planning", icon: <Code2 /> as React.ReactElement },
    { label: "Cloud Migration & Infra Setup", value: "cloud-migration-infra", icon: <Cloud /> as React.ReactElement },
    { label: "Application Services & Modernisation", value: "app-services-modernisation", icon: <Code2 /> as React.ReactElement },
    { label: "Artificial Intelligence (AI)", value: "ai", icon: <Database /> as React.ReactElement },
    { label: "Emerging Tech", value: "emerging-tech", icon: <Code2 /> as React.ReactElement },
    { label: "UI/UX Design", value: "ui-ux-design", icon: <Palette /> as React.ReactElement },
    { label: "Software Dev", value: "software-dev", icon: <Code2 /> as React.ReactElement },
    { label: "ML Engineers", value: "ml-engineers", icon: <Database /> as React.ReactElement },
    { label: "Prompt Engineers", value: "prompt-engineers", icon: <Database /> as React.ReactElement },
    { label: "AI Strategists", value: "ai-strategists", icon: <Database /> as React.ReactElement },
    { label: "Shopify/ONDC Engineers", value: "shopify-ondc-engineers", icon: <Code2 /> as React.ReactElement },
    { label: "IoT Experts", value: "iot-experts", icon: <Wrench /> as React.ReactElement },
    { label: "ERP Specialists", value: "erp-specialists", icon: <Database /> as React.ReactElement },
    { label: "Unity Developers", value: "unity-developers", icon: <Code2 /> as React.ReactElement },
    { label: "GIS Analysts", value: "gis-analysts", icon: <Database /> as React.ReactElement },
    { label: "BIM Experts", value: "bim-experts", icon: <Wrench /> as React.ReactElement },
    { label: "CRM Architects", value: "crm-architects", icon: <Database /> as React.ReactElement },
    { label: "Platform Product Managers", value: "platform-product-managers", icon: <Users /> as React.ReactElement },
  ],
  strategy: [
    { label: "Business Strategy (Growth, Marketing, competitive Positioning)", value: "business-strategy", icon: <Briefcase /> as React.ReactElement },
    { label: "Corporate Strategy (M&A; JV; Diversification)", value: "corporate-strategy", icon: <Briefcase /> as React.ReactElement },
    { label: "Startup Strategy (MVP Planning; GTM; Product Market Fit)", value: "startup-strategy", icon: <Users /> as React.ReactElement },
    { label: "Turnaround / Restructuring", value: "turnaround-restructuring", icon: <Briefcase /> as React.ReactElement },
    { label: "Business Model Innovation", value: "business-model-innovation", icon: <TrendingUp /> as React.ReactElement },
    { label: "People & Organisation Management", value: "people-org-management", icon: <Users /> as React.ReactElement },
    { label: "Customer Experience Consulting", value: "customer-experience-consulting", icon: <Users /> as React.ReactElement },
    { label: "GTM Consultants", value: "gtm-consultants", icon: <Megaphone /> as React.ReactElement },
    { label: "Pricing Experts", value: "pricing-experts", icon: <DollarSign /> as React.ReactElement },
    { label: "SaaS Growth Experts", value: "saas-growth-experts", icon: <TrendingUp /> as React.ReactElement },
    { label: "B2B Growth Strategists", value: "b2b-growth-strategists", icon: <TrendingUp /> as React.ReactElement },
    { label: "Digital Monetization Consultants", value: "digital-monetization-consultants", icon: <DollarSign /> as React.ReactElement },
    { label: "Brand Strategists", value: "brand-strategists", icon: <Palette /> as React.ReactElement },
  ],
  finance: [
    { label: "Fundraising Strategy (Pitch deck, Term Sheet Review)", value: "fundraising-strategy", icon: <DollarSign /> as React.ReactElement },
    { label: "Valuation & Financial Modeling", value: "valuation-financial-modeling", icon: <DollarSign /> as React.ReactElement },
    { label: "Due Diligence (for investment or Acquisition)", value: "due-diligence", icon: <DollarSign /> as React.ReactElement },
    { label: "Virtual CFO Services", value: "virtual-cfo-services", icon: <UserCheck /> as React.ReactElement },
    { label: "Cash Flow & Unit Economics Advisory", value: "cash-flow-unit-economics", icon: <DollarSign /> as React.ReactElement },
    { label: "Equity Structuring & Cap Table Advisory", value: "equity-structuring-cap-table", icon: <DollarSign /> as React.ReactElement },
    { label: "Audit Preparation & Compliance", value: "audit-preparation-compliance", icon: <DollarSign /> as React.ReactElement },
    { label: "Budgeting & Forecasting", value: "budgeting-forecasting", icon: <DollarSign /> as React.ReactElement },
    { label: "Project Finance Consultants", value: "project-finance-consultants", icon: <DollarSign /> as React.ReactElement },
    { label: "PPA Negotiators", value: "ppa-negotiators", icon: <DollarSign /> as React.ReactElement },
    { label: "Insurance Product Consultants", value: "insurance-product-consultants", icon: <DollarSign /> as React.ReactElement },
    { label: "IRDAI Advisors", value: "irdai-advisors", icon: <DollarSign /> as React.ReactElement },
    { label: "Contract Experts", value: "contract-experts", icon: <Briefcase /> as React.ReactElement },
  ],
  marketing: [
    { label: "Digital Strategy & Performance Marketing", value: "digital-strategy-performance", icon: <Megaphone /> as React.ReactElement },
    { label: "SEO/ASO Strategy", value: "seo-aso-strategy", icon: <Megaphone /> as React.ReactElement },
    { label: "Growth Hacking & Retention GTM Planning (Launch & Relaunch)", value: "growth-hacking-retention", icon: <TrendingUp /> as React.ReactElement },
    { label: "Funnel Optimization", value: "funnel-optimization", icon: <TrendingUp /> as React.ReactElement },
    { label: "Email & Lifecycle Marketing", value: "email-lifecycle-marketing", icon: <Megaphone /> as React.ReactElement },
    { label: "Influencer & Affiliate Strategy", value: "influencer-affiliate-strategy", icon: <Megaphone /> as React.ReactElement },
    { label: "Growth Hackers", value: "growth-hackers", icon: <TrendingUp /> as React.ReactElement },
    { label: "Operations Designers", value: "operations-designers", icon: <Users /> as React.ReactElement },
    { label: "Fashion Operations Leads", value: "fashion-operations-leads", icon: <Users /> as React.ReactElement },
    { label: "Merchandisers", value: "merchandisers", icon: <Users /> as React.ReactElement },
    { label: "D2C Brand Managers", value: "d2c-brand-managers", icon: <Users /> as React.ReactElement },
  ],
  entrepreneurship: [
    { label: "Startup Strategy & Business Model Design", value: "startup-strategy", icon: <Users /> as React.ReactElement },
    { label: "MVP Development & Product Strategy", value: "mvp-development", icon: <Briefcase /> as React.ReactElement },
    { label: "Go-to-Market Strategy & Launch Planning", value: "gtm-strategy", icon: <Megaphone /> as React.ReactElement },
    { label: "Fundraising & Investor Relations", value: "fundraising", icon: <DollarSign /> as React.ReactElement },
    { label: "Scaling Strategy & Growth Hacking", value: "scaling-strategy", icon: <TrendingUp /> as React.ReactElement },
    { label: "Team Building & Culture Development", value: "team-building", icon: <Users /> as React.ReactElement },
    { label: "Exit Strategy & M&A Planning", value: "exit-strategy", icon: <DollarSign /> as React.ReactElement },
    { label: "Innovation Management", value: "innovation-management", icon: <Briefcase /> as React.ReactElement },
  ],
  creative: [
    { label: "Brand Strategy & Identity Design", value: "brand-strategy", icon: <Palette /> as React.ReactElement },
    { label: "Creative Direction & Visual Design", value: "creative-direction", icon: <Palette /> as React.ReactElement },
    { label: "Content Strategy & Copywriting", value: "content-strategy", icon: <Megaphone /> as React.ReactElement },
    { label: "User Experience (UX) Design", value: "ux-design", icon: <Palette /> as React.ReactElement },
    { label: "Digital Marketing & Social Media", value: "digital-marketing", icon: <Megaphone /> as React.ReactElement },
    { label: "Video Production & Animation", value: "video-production", icon: <Monitor /> as React.ReactElement },
    { label: "Photography & Visual Storytelling", value: "photography", icon: <Monitor /> as React.ReactElement },
    { label: "Creative Consulting & Workshops", value: "creative-consulting", icon: <Briefcase /> as React.ReactElement },
  ],
};

// Map industry/talentType to skills options
const skillsOptionsByIndustryAndRole: Record<string, Record<string, MCQOption[]>> = {
  tech: {
    "software-engineer": [
      { label: "React", value: "react", icon: <Code2 /> as React.ReactElement },
      { label: "Node.js", value: "nodejs", icon: <Code2 /> as React.ReactElement },
      { label: "AWS", value: "aws", icon: <Cloud /> as React.ReactElement },
      { label: "SQL", value: "sql", icon: <Database /> as React.ReactElement },
      { label: "TypeScript", value: "typescript", icon: <Code2 /> as React.ReactElement },
    ],
    "data-scientist": [
      { label: "Python", value: "python", icon: <Code2 /> as React.ReactElement },
      { label: "Machine Learning", value: "ml", icon: <Database /> as React.ReactElement },
      { label: "SQL", value: "sql", icon: <Database /> as React.ReactElement },
      { label: "TensorFlow", value: "tensorflow", icon: <Database /> as React.ReactElement },
    ],
    "devops-engineer": [
      { label: "AWS", value: "aws", icon: <Cloud /> as React.ReactElement },
      { label: "Docker", value: "docker", icon: <Wrench /> as React.ReactElement },
      { label: "Kubernetes", value: "kubernetes", icon: <Wrench /> as React.ReactElement },
      { label: "CI/CD", value: "cicd", icon: <Wrench /> as React.ReactElement },
    ],
    "ui-ux-designer": [
      { label: "Figma", value: "figma", icon: <Palette /> as React.ReactElement },
      { label: "Adobe XD", value: "adobe-xd", icon: <Palette /> as React.ReactElement },
      { label: "User Research", value: "user-research", icon: <Palette /> as React.ReactElement },
    ],
    "project-manager": [
      { label: "Agile", value: "agile", icon: <Users /> as React.ReactElement },
      { label: "Scrum", value: "scrum", icon: <Users /> as React.ReactElement },
      { label: "Jira", value: "jira", icon: <Users /> as React.ReactElement },
    ],
  },
  finance: {
    "financial-analyst": [
      { label: "Excel", value: "excel", icon: <DollarSign /> as React.ReactElement },
      { label: "Financial Modeling", value: "financial-modeling", icon: <DollarSign /> as React.ReactElement },
      { label: "Valuation", value: "valuation", icon: <DollarSign /> as React.ReactElement },
    ],
    "accountant": [
      { label: "QuickBooks", value: "quickbooks", icon: <DollarSign /> as React.ReactElement },
      { label: "Tax Prep", value: "tax-prep", icon: <DollarSign /> as React.ReactElement },
      { label: "GAAP", value: "gaap", icon: <DollarSign /> as React.ReactElement },
    ],
    "cfo": [
      { label: "Financial Strategy", value: "financial-strategy", icon: <UserCheck /> as React.ReactElement },
      { label: "Fundraising", value: "fundraising", icon: <UserCheck /> as React.ReactElement },
    ],
    "data-scientist": [
      { label: "Python", value: "python", icon: <Code2 /> as React.ReactElement },
      { label: "SQL", value: "sql", icon: <Database /> as React.ReactElement },
    ],
    "project-manager": [
      { label: "Budgeting", value: "budgeting", icon: <DollarSign /> as React.ReactElement },
      { label: "Forecasting", value: "forecasting", icon: <DollarSign /> as React.ReactElement },
    ],
  },
  // ...add mappings for other industries/roles as needed
};

// Fix index signature for MINIMAL_ROLE_OPTIONS
type MinimalRoleOptions = { [key: string]: string[] };
const MINIMAL_ROLE_OPTIONS: MinimalRoleOptions = {
  tech: [
    "Tech Stack Selection & Architecture Planning",
    "DevOps Strategy",
    "Platform Scalability",
    "Custom Software Planning",
    "Cloud Migration & Infra Setup",
    "Application Services & Modernisation",
    "Artificial Intelligence (AI)",
    "Emerging Tech",
    "UI/UX Design",
    "Software Dev",
    "ML Engineers",
    "Prompt Engineers",
    "AI Strategists",
    "Shopify/ONDC Engineers",
    "IoT Experts",
    "ERP Specialists",
    "Unity Developers",
    "GIS Analysts",
    "BIM Experts",
    "CRM Architects",
    "Platform Product Managers"
  ],
  strategy: [
    "Business Strategy (Growth, Marketing, competitive Positioning)",
    "Corporate Strategy (M&A; JV; Diversification)",
    "Startup Strategy (MVP Planning; GTM; Product Market Fit)",
    "Turnaround / Restructuring",
    "Business Model Innovation",
    "People & Organisation Management",
    "Customer Experience Consulting",
    "GTM Consultants",
    "Pricing Experts",
    "SaaS Growth Experts",
    "B2B Growth Strategists",
    "Digital Monetization Consultants",
    "Brand Strategists"
  ],
  finance: [
    "Fundraising Strategy (Pitch deck, Term Sheet Review)",
    "Valuation & Financial Modeling",
    "Due Diligence (for investment or Acquisition)",
    "Virtual CFO Services",
    "Cash Flow & Unit Economics Advisory",
    "Equity Structuring & Cap Table Advisory",
    "Audit Preparation & Compliance",
    "Budgeting & Forecasting",
    "Project Finance Consultants",
    "PPA Negotiators",
    "Insurance Product Consultants",
    "IRDAI Advisors",
    "Contract Experts"
  ],
  marketing: [
    "Digital Strategy & Performance Marketing",
    "SEO/ASO Strategy",
    "Growth Hacking & Retention GTM Planning (Launch & Relaunch)",
    "Funnel Optimization",
    "Email & Lifecycle Marketing",
    "Influencer & Affiliate Strategy",
    "Growth Hackers",
    "Operations Designers",
    "Fashion Operations Leads",
    "Merchandisers",
    "D2C Brand Managers"
  ],
  entrepreneurship: [
    "Startup Strategy & Business Model Design",
    "MVP Development & Product Strategy", 
    "Go-to-Market Strategy & Launch Planning",
    "Fundraising & Investor Relations",
    "Scaling Strategy & Growth Hacking",
    "Team Building & Culture Development",
    "Exit Strategy & M&A Planning",
    "Innovation Management"
  ],
  creative: [
    "Brand Strategy & Identity Design",
    "Creative Direction & Visual Design",
    "Content Strategy & Copywriting",
    "User Experience (UX) Design",
    "Digital Marketing & Social Media",
    "Video Production & Animation",
    "Photography & Visual Storytelling",
    "Creative Consulting & Workshops"
  ]
};
const MINIMAL_TOOL_SKILL_SUGGESTIONS = [
  // Technology
  "React", "Node.js", "AWS", "Docker", "Figma",
  // Strategy
  "Notion", "PowerPoint", "Jira", "Mixpanel",
  // Finance
  "Excel", "Google Sheets", "QuickBooks", "Carta",
  // Marketing
  "SEMrush", "HubSpot", "Google Ads", "Mailchimp",
  // Data & Analytics
  "Tableau", "Power BI", "Python", "dbt", "BigQuery",
  // Creative
  "Adobe Creative Suite", "Canva", "Figma", "Sketch", "InVision", "After Effects", "Premiere Pro", "Photoshop", "Illustrator", "Cinema 4D", "Blender", "Final Cut Pro", "DaVinci Resolve"
];

export default function ClientIntakeForm({
  initialData = {},
  onSubmit,
  hideSubmit = false,
  hideSkip = false,
  submitLabel = "Submit and Sign Up",
}: ClientIntakeFormProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<any>(initialData);
  const [skillTags, setSkillTags] = useState<string[]>([]);
  const [roleTags, setRoleTags] = useState<string[]>([]);
  const [roleInputValue, setRoleInputValue] = useState("");
  const [skillInputValue, setSkillInputValue] = useState("");
  const router = useRouter();

  // For the overall 5-step signup flow, this page is step 1 → 20%
  const progressValue = 20;

  useEffect(() => {
    // Check if initialData has meaningful content (not just empty object)
    const hasInitialData = initialData && Object.keys(initialData).length > 0 && Object.values(initialData).some(val => val !== null && val !== undefined && val !== '');
    
    if (hasInitialData) {
      setAnswers(initialData);
      return;
    }
    
    // Try to hydrate from localStorage first (more reliable)
    try {
      const localData = localStorage.getItem(LOCAL_KEY);
      if (localData) {
        const parsed = JSON.parse(localData);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          setAnswers(parsed);
          return;
        }
      }
    } catch {}
    
    // Fallback to cookie if localStorage is empty
    try {
      const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_KEY}=([^;]*)`));
      if (match) {
        const decoded = decodeURIComponent(match[1]);
        const parsed = JSON.parse(decoded);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          setAnswers(parsed);
        }
      }
    } catch {}
  }, [initialData]);

  useEffect(() => {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(answers));
    try {
      const expires = new Date(Date.now() + COOKIE_MAX_AGE_DAYS * 24 * 60 * 60 * 1000).toUTCString();
      const value = encodeURIComponent(JSON.stringify(answers));
      document.cookie = `${COOKIE_KEY}=${value}; expires=${expires}; path=/; SameSite=Lax`;
    } catch {}
  }, [answers]);

  const handleChange = (val: string | string[]) => {
    const key = steps[step].key;
    setAnswers((prev: any) => ({ ...prev, [key]: val }));
  };

  const handleTagInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    try {
      if (
        e.key === "Enter" &&
        skillInputValue.trim()
      ) {
        setSkillTags((prev) => Array.from(new Set([...prev, skillInputValue.trim()])));
        setAnswers((prev: any) => ({ ...prev, skills: Array.from(new Set([...(prev.skills || []), skillInputValue.trim()])) }));
        setSkillInputValue("");
      }
    } catch (err) {
      console.error("Error in handleTagInput:", err);
    }
  };

  const handleRemoveTag = (tag: string) => {
    setSkillTags((prev) => prev.filter((t) => t !== tag));
    setAnswers((prev: any) => ({ ...prev, skills: (prev.skills || []).filter((t: string) => t !== tag) }));
  };

  const handleRoleTagInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    try {
      if (
        e.key === "Enter" &&
        roleInputValue.trim()
      ) {
        setRoleTags((prev) => Array.from(new Set([...prev, roleInputValue.trim()])));
        setAnswers((prev: any) => ({ ...prev, roles: Array.from(new Set([...(prev.roles || []), roleInputValue.trim()])) }));
        setRoleInputValue("");
      }
    } catch (err) {
      console.error("Error in handleRoleTagInput:", err);
    }
  };
  const handleRemoveRoleTag = (tag: string) => {
    setRoleTags((prev) => prev.filter((t) => t !== tag));
    setAnswers((prev: any) => ({ ...prev, roles: (prev.roles || []).filter((t: string) => t !== tag) }));
  };

  const nextStep = () => setStep((s) => Math.min(s + 1, steps.length - 1));
  const prevStep = () => setStep((s) => Math.max(s - 1, 0));

  const skip = () => router.push("/signup/consumer");
  const submit = () => {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(answers));
    if (onSubmit) {
      onSubmit(answers);
    } else {
      const hasProjectDetails = Boolean(
        (answers.companyName && String(answers.companyName).trim()) ||
        (answers.companyWebsite && String(answers.companyWebsite).trim()) ||
        (answers.companyRole && String(answers.companyRole).trim())
      );
      const companyStepIndex = steps.findIndex(s => s.key === "companyDetails");
      const isAtOrPastCompanyStep = step >= companyStepIndex && companyStepIndex !== -1;

      if (isAtOrPastCompanyStep && hasProjectDetails) {
        const queryText = [
          ...(answers.roles || []),
          ...(answers.skills || []),
          ...(answers.domains || [])
        ].filter(Boolean).join(' ');
        const nextUrl = "/signup/consumer";
        const url = `/finding-experts?source=intake&next=${encodeURIComponent(nextUrl)}${queryText ? `&query=${encodeURIComponent(queryText)}` : ''}`;
        router.push(url);
      } else {
        router.push("/signup/consumer");
      }
    }
  };

  const current = steps[step];
  let options = current.options;
  // No dynamic options required; only domains step remains
  const value = answers[current.key] || (current.multi ? [] : "");

  const isStepValid = (() => {
    if (current.multi) return Array.isArray(value) && value.length > 0;
    return Boolean(value);
  })();

  const getRoleIcon = (domain: string, role: string) => {
    switch (domain) {
      case "tech":
        return <Code2 />;
      case "strategy":
        return <Briefcase />;
      case "finance":
        return <DollarSign />;
      case "marketing":
        return <Megaphone />;
      case "entrepreneurship":
        return <Users />;
      case "creative":
        return <Palette />;
      default:
        return <Users />; // Fallback icon
    }
  };

  const getRoleDescription = (domain: string, role: string) => {
    // Return a brief description based on the role name
    if (role.toLowerCase().includes('strategy')) return 'Strategic planning and execution';
    if (role.toLowerCase().includes('development') || role.toLowerCase().includes('dev')) return 'Development and implementation';
    if (role.toLowerCase().includes('design')) return 'Design and creative work';
    if (role.toLowerCase().includes('marketing')) return 'Marketing and promotion';
    if (role.toLowerCase().includes('finance') || role.toLowerCase().includes('fundraising')) return 'Financial planning and management';
    if (role.toLowerCase().includes('ai') || role.toLowerCase().includes('ml')) return 'Artificial Intelligence and Machine Learning';
    if (role.toLowerCase().includes('consulting')) return 'Consulting and advisory services';
    if (role.toLowerCase().includes('management')) return 'Management and leadership';
    if (role.toLowerCase().includes('engineering')) return 'Engineering and technical expertise';
    if (role.toLowerCase().includes('analysis')) return 'Analysis and insights';
    if (role.toLowerCase().includes('planning')) return 'Planning and strategy';
    if (role.toLowerCase().includes('optimization')) return 'Optimization and improvement';
    if (role.toLowerCase().includes('growth')) return 'Growth and scaling';
    if (role.toLowerCase().includes('creative')) return 'Creative and artistic work';
    if (role.toLowerCase().includes('product')) return 'Product development and management';
    if (role.toLowerCase().includes('team')) return 'Team building and culture';
    if (role.toLowerCase().includes('exit')) return 'Exit strategy and M&A';
    if (role.toLowerCase().includes('innovation')) return 'Innovation and R&D';
    if (role.toLowerCase().includes('compliance')) return 'Compliance and regulatory';
    if (role.toLowerCase().includes('audit')) return 'Audit and review';
    if (role.toLowerCase().includes('valuation')) return 'Valuation and assessment';
    if (role.toLowerCase().includes('due diligence')) return 'Due diligence and investigation';
    if (role.toLowerCase().includes('cfo')) return 'Chief Financial Officer services';
    if (role.toLowerCase().includes('crm')) return 'Customer Relationship Management';
    if (role.toLowerCase().includes('erp')) return 'Enterprise Resource Planning';
    if (role.toLowerCase().includes('iot')) return 'Internet of Things';
    if (role.toLowerCase().includes('gis')) return 'Geographic Information Systems';
    if (role.toLowerCase().includes('bim')) return 'Building Information Modeling';
    if (role.toLowerCase().includes('unity')) return 'Unity game development';
    if (role.toLowerCase().includes('shopify')) return 'Shopify and e-commerce';
    if (role.toLowerCase().includes('ondc')) return 'ONDC platform development';
    if (role.toLowerCase().includes('prompt')) return 'Prompt engineering and AI';
    if (role.toLowerCase().includes('seo')) return 'Search Engine Optimization';
    if (role.toLowerCase().includes('aso')) return 'App Store Optimization';
    if (role.toLowerCase().includes('funnel')) return 'Funnel optimization and conversion';
    if (role.toLowerCase().includes('email')) return 'Email marketing and automation';
    if (role.toLowerCase().includes('influencer')) return 'Influencer and affiliate marketing';
    if (role.toLowerCase().includes('operations')) return 'Operations and process management';
    if (role.toLowerCase().includes('fashion')) return 'Fashion industry expertise';
    if (role.toLowerCase().includes('merchandising')) return 'Merchandising and retail';
    if (role.toLowerCase().includes('d2c')) return 'Direct-to-Consumer strategy';
    if (role.toLowerCase().includes('brand')) return 'Brand strategy and identity';
    if (role.toLowerCase().includes('content')) return 'Content strategy and creation';
    if (role.toLowerCase().includes('copywriting')) return 'Copywriting and messaging';
    if (role.toLowerCase().includes('ux')) return 'User Experience design';
    if (role.toLowerCase().includes('video')) return 'Video production and editing';
    if (role.toLowerCase().includes('animation')) return 'Animation and motion graphics';
    if (role.toLowerCase().includes('photography')) return 'Photography and visual storytelling';
    if (role.toLowerCase().includes('workshop')) return 'Workshops and training';
    
    return role; // Fallback to role name
  };

  const getDomainColor = (domain: string) => {
    switch (domain) {
      case "tech":
        return "from-blue-600 to-indigo-600";
      case "strategy":
        return "from-yellow-600 to-orange-600";
      case "finance":
        return "from-green-600 to-emerald-600";
      case "marketing":
        return "from-pink-600 to-rose-600";
      case "entrepreneurship":
        return "from-orange-600 to-red-600";
      case "creative":
        return "from-purple-600 to-pink-600";
      default:
        return "from-gray-600 to-gray-700"; // Fallback color
    }
  };

  return (
    <main className="w-full">
      <div className="mx-auto flex max-w-4xl flex-col items-center px-4 pb-8 pt-8 md:pt-10">
        {/* Progress Bar */}
        <div className="w-full max-w-md mb-5">
          <Progress
            value={progressValue}
            className="h-2 bg-white/10 [&>div]:bg-gradient-to-r [&>div]:from-[#E76F51] [&>div]:via-[#f4a261] [&>div]:to-sky-400"
          />
        </div>
        
        {/* Title */}
        <h1
          className="text-balance mt-4 text-center text-2xl md:text-3xl font-semibold tracking-tight text-neutral-50 animate-in fade-in-0 duration-700"
          aria-live="polite"
        >
          {current.label}
        </h1>

        {/* Note for domain selection */}
        {current.key === "domains" && (
          <div className="mt-3 text-center">
            <p className="text-sm text-neutral-400">
              Choose one to continue. You can refine later.
            </p>
          </div>
        )}

        {/* MCQ Selector */}
        <AnimatePresence mode="wait">
          <motion.div
            key={current.key}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.4 }}
            className="w-full mt-8"
          >
            {current.options && current.key === "domains" ? (
              <DomainDropdownSelector
                options={current.options as DomainOption[]}
                selectedValue={value}
                onSelect={handleChange}
                variant="dark"
              />
            ) : current.options ? (
              <MCQCardSelector
                options={current.options || []}
                value={value}
                onChange={handleChange}
                multi={current.multi}
              />
            ) : null}
            
            {/* Only domains step remains */}
          </motion.div>
        </AnimatePresence>
        
        {/* Action */}
        {!hideSubmit && (
          <div className="mt-8 flex w-full max-w-2xl items-center justify-end">
            <NeonButton onClick={submit} disabled={!isStepValid}>
              {submitLabel}
            </NeonButton>
          </div>
        )}
        
        {!hideSkip && (
          <button
            className="mt-3 text-xs text-neutral-400 hover:text-neutral-200 hover:underline transition-colors"
            onClick={skip}
          >
            Skip for now
          </button>
        )}
      </div>
    </main>
  );
}

function NeonButton({ className, disabled, ...props }: React.ComponentProps<typeof Button>) {
  return (
    <Button
      {...props}
      disabled={disabled}
      className={cn(
        // Base
        "relative overflow-hidden rounded-xl px-6 py-3 text-sm md:text-base font-semibold",
        "transition-all duration-300",
        "bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-600 text-white",
        // Glow and rings
        "shadow-[0_0_0_1px_rgba(56,189,248,0.35),0_10px_30px_rgba(56,189,248,0.30)]",
        "hover:shadow-[0_0_0_1px_rgba(56,189,248,0.55),0_16px_42px_rgba(56,189,248,0.45)]",
        "hover:-translate-y-0.5 active:translate-y-0",
        // Disabled
        "disabled:opacity-40 disabled:cursor-not-allowed",
        className,
      )}
    />
  )
} 