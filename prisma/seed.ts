/**
 * Synthetic demonstration data for local development.
 *
 *   npm run db:seed
 *
 * Creates one account per role plus a small, fully fictional expert network
 * and a handful of open jobs. Every person, company and email address below is
 * invented; emails use the reserved `.test` TLD so they can never reach a real
 * inbox. The script is idempotent: re-running it updates the same records.
 */
import "dotenv/config";
import { PrismaClient, type Prisma } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || "demo-password";

if (process.env.NODE_ENV === "production" && process.env.ALLOW_PRODUCTION_SEED !== "true") {
  console.error("Refusing to seed demo accounts with a shared password in production.");
  console.error("Set ALLOW_PRODUCTION_SEED=true if you really want this.");
  process.exit(1);
}

type ExpertSeed = {
  name: string;
  email: string;
  avatar: number;
  coreCapability: string;
  positioningStatement: string;
  bio: string;
  subSpecialities: string[];
  industries: string[];
  skills: string[];
  location: string;
  years: number;
  rate: [number, number];
  languages: string[];
  experience: { company: string; position: string; startDate: string; endDate?: string; description: string }[];
  status?: "APPROVED" | "PENDING";
};

const experts: ExpertSeed[] = [
  {
    name: "Maya Chen",
    email: "expert@demo.test",
    avatar: 1,
    coreCapability: "Technology",
    positioningStatement: "Platform architect who takes early products from prototype to reliable, observable production systems.",
    bio: "Twelve years building B2B SaaS platforms. Led migrations from monoliths to services, introduced SLOs and on-call practices, and mentored teams of 4-15 engineers.",
    subSpecialities: ["Tech Stack Selection & Architecture Planning", "Platform Scalability", "Cloud Migration & Infra Setup"],
    industries: ["Enterprise SaaS", "Fintech"],
    skills: ["TypeScript", "Node.js", "PostgreSQL", "AWS", "Kubernetes", "Terraform"],
    location: "Singapore",
    years: 12,
    rate: [90, 140],
    languages: ["English", "Mandarin"],
    experience: [
      { company: "Lumen Ledger (fictional)", position: "Principal Engineer", startDate: "2019-03-01", description: "Re-architected the payments platform for 10x transaction volume." },
      { company: "Brightwave Systems (fictional)", position: "Senior Backend Engineer", startDate: "2014-06-01", endDate: "2019-02-28", description: "Built the multi-tenant API layer and data retention tooling." },
    ],
  },
  {
    name: "Jordan Okafor",
    email: "jordan.okafor@experts.demo.test",
    avatar: 2,
    coreCapability: "Data and Analytics",
    positioningStatement: "Analytics lead who turns messy event data into trusted KPIs and experiment-ready dashboards.",
    bio: "Designs warehouse models, metric layers and experimentation frameworks for consumer and marketplace products.",
    subSpecialities: ["Data Engineering [ETL, pipelines, warehouse]", "Business Intelligence [Dashboard & KPIs]"],
    industries: ["E-Commerce & D2C", "B2B Marketplaces"],
    skills: ["SQL", "dbt", "BigQuery", "Python", "Looker", "A/B testing"],
    location: "Lagos, Nigeria",
    years: 8,
    rate: [60, 95],
    languages: ["English"],
    experience: [
      { company: "Cartwheel Commerce (fictional)", position: "Head of Analytics", startDate: "2020-01-01", description: "Built the company-wide metric layer and self-serve dashboards." },
    ],
  },
  {
    name: "Elena Vasquez",
    email: "elena.vasquez@experts.demo.test",
    avatar: 3,
    coreCapability: "Marketing",
    positioningStatement: "Lifecycle and performance marketer focused on retention-driven growth for subscription businesses.",
    bio: "Runs acquisition and lifecycle programmes end to end: positioning, paid channels, onboarding journeys and win-back campaigns.",
    subSpecialities: ["Digital Strategy & Performance Marketing", "Email & Lifecycle Marketing", "Funnel Optimization"],
    industries: ["Content & Creator Economy", "Enterprise SaaS"],
    skills: ["Lifecycle marketing", "Paid social", "SEO", "Attribution", "Customer research"],
    location: "Madrid, Spain",
    years: 10,
    rate: [70, 110],
    languages: ["English", "Spanish"],
    experience: [
      { company: "Northlight Media (fictional)", position: "Growth Marketing Lead", startDate: "2018-09-01", description: "Grew paid subscribers through onboarding and pricing-page experiments." },
    ],
  },
  {
    name: "Samir Patel",
    email: "samir.patel@experts.demo.test",
    avatar: 4,
    coreCapability: "Financial",
    positioningStatement: "Fractional CFO for seed to Series B startups: models, fundraising readiness and unit economics.",
    bio: "Former investment banker turned startup finance lead. Builds driver-based models, board packs and cash runway plans.",
    subSpecialities: ["Valuation & Financial Modeling", "Fundraising Strategy (Pitch deck, Term Sheet Review)", "Virtual CFO Services"],
    industries: ["Fintech", "Banking & Financial Services"],
    skills: ["Financial modelling", "FP&A", "Fundraising", "Cap tables", "Unit economics"],
    location: "Mumbai, India",
    years: 14,
    rate: [80, 130],
    languages: ["English", "Hindi", "Gujarati"],
    experience: [
      { company: "Cedar Capital Partners (fictional)", position: "Vice President", startDate: "2012-07-01", endDate: "2018-12-31", description: "Advised on growth equity transactions in financial services." },
    ],
  },
  {
    name: "Riley Brooks",
    email: "riley.brooks@experts.demo.test",
    avatar: 5,
    coreCapability: "Strategy",
    positioningStatement: "Go-to-market strategist who helps B2B teams find their first repeatable sales motion.",
    bio: "Works with founders on ICP definition, pricing and packaging, and the sales playbook for the first ten customers.",
    subSpecialities: ["Startup Strategy (MVP Planning; GTM; Product Market Fit)", "GTM Consultants", "Pricing Experts"],
    industries: ["Enterprise SaaS", "B2B Marketplaces"],
    skills: ["Go-to-market", "Pricing", "Sales playbooks", "Customer discovery"],
    location: "Austin, United States",
    years: 11,
    rate: [100, 160],
    languages: ["English"],
    experience: [
      { company: "Fieldstone Software (fictional)", position: "VP Revenue Strategy", startDate: "2017-02-01", description: "Defined pricing tiers and the enterprise sales motion." },
    ],
  },
  {
    name: "Priya Raman",
    email: "priya.raman@experts.demo.test",
    avatar: 6,
    coreCapability: "Technology",
    positioningStatement: "Applied ML engineer shipping LLM features with evaluation, guardrails and cost controls.",
    bio: "Builds retrieval-augmented assistants, classification pipelines and offline evaluation suites for production ML.",
    subSpecialities: ["Artificial Intelligence (AI)", "ML Engineers", "Prompt Engineers"],
    industries: ["AI & Machine Learning", "EdTech & Skilling"],
    skills: ["Python", "PyTorch", "LLM evaluation", "RAG", "Vector databases", "MLOps"],
    location: "Bengaluru, India",
    years: 7,
    rate: [70, 120],
    languages: ["English", "Tamil"],
    experience: [
      { company: "Quillstack (fictional)", position: "Senior ML Engineer", startDate: "2021-04-01", description: "Shipped an AI tutor with automated answer-quality evaluation." },
    ],
  },
  {
    name: "Lucas Meyer",
    email: "lucas.meyer@experts.demo.test",
    avatar: 7,
    coreCapability: "Technology",
    positioningStatement: "Product-minded UI/UX designer and front-end engineer for complex B2B workflows.",
    bio: "Designs and builds dashboards, admin consoles and design systems that make dense data usable.",
    subSpecialities: ["UI/UX Design", "Software Dev"],
    industries: ["Enterprise SaaS", "Cybersecurity & Infra Risk"],
    skills: ["Figma", "React", "Design systems", "Accessibility", "Usability testing"],
    location: "Berlin, Germany",
    years: 9,
    rate: [65, 100],
    languages: ["English", "German"],
    experience: [
      { company: "Ironleaf Security (fictional)", position: "Lead Product Designer", startDate: "2019-10-01", description: "Redesigned the alert triage console used by SOC analysts." },
    ],
  },
  {
    name: "Aisha Bello",
    email: "aisha.bello@experts.demo.test",
    avatar: 8,
    coreCapability: "Strategy",
    positioningStatement: "Operations and organisation designer for teams scaling from 20 to 200 people.",
    bio: "Helps leadership teams set operating cadence, OKRs, hiring plans and cross-functional decision rights.",
    subSpecialities: ["People & Organisation Management", "Business Model Innovation"],
    industries: ["Healthcare & Wellness", "E-Commerce & D2C"],
    skills: ["Org design", "OKRs", "Operating cadence", "Change management"],
    location: "London, United Kingdom",
    years: 13,
    rate: [95, 150],
    languages: ["English", "Yoruba"],
    experience: [
      { company: "Harbor Health (fictional)", position: "Chief of Staff", startDate: "2016-05-01", description: "Introduced quarterly planning and a scaled hiring process." },
    ],
  },
  {
    name: "Tomás Herrera",
    email: "tomas.herrera@experts.demo.test",
    avatar: 9,
    coreCapability: "Data and Analytics",
    positioningStatement: "Forecasting and optimisation specialist for supply chain and pricing decisions.",
    bio: "Builds demand forecasts, inventory optimisation and price-elasticity models that operations teams actually use.",
    subSpecialities: ["Advanced Analytics [Forecasting, Optimization]", "Machine Learning [Model Learning]"],
    industries: ["Automotive & Transportation", "E-Commerce & D2C"],
    skills: ["Time-series forecasting", "Optimisation", "Python", "Pricing analytics"],
    location: "Mexico City, Mexico",
    years: 10,
    rate: [70, 115],
    languages: ["English", "Spanish"],
    experience: [
      { company: "Meridian Logistics (fictional)", position: "Lead Data Scientist", startDate: "2018-01-01", description: "Cut stock-outs with a weekly demand forecasting pipeline." },
    ],
  },
  {
    name: "Hannah Kim",
    email: "hannah.kim@experts.demo.test",
    avatar: 10,
    coreCapability: "Marketing",
    positioningStatement: "Brand strategist who aligns positioning, messaging and launch plans for new products.",
    bio: "Runs positioning workshops, message testing and launch campaigns for B2B and consumer brands.",
    subSpecialities: ["Brand Strategists", "Growth Hacking & Retention GTM Planning (Launch & Relaunch)"],
    industries: ["Fashion & Beauty D2C", "Content & Creator Economy"],
    skills: ["Positioning", "Messaging", "Launch planning", "Brand research"],
    location: "Seoul, South Korea",
    years: 9,
    rate: [60, 95],
    languages: ["English", "Korean"],
    experience: [
      { company: "Petal & Pine (fictional)", position: "Brand Director", startDate: "2019-03-01", description: "Repositioned the brand ahead of an international launch." },
    ],
  },
  {
    name: "Ines Duarte",
    email: "ines.duarte@experts.demo.test",
    avatar: 12,
    coreCapability: "Financial",
    positioningStatement: "Finance operations lead for audit readiness, budgeting and month-end close.",
    bio: "Sets up close processes, controls and budgeting cycles for venture-backed companies preparing for audits.",
    subSpecialities: ["Audit Preparation & Compliance", "Budgeting & Forecasting", "Cash Flow & Unit Economics Advisory"],
    industries: ["Enterprise SaaS", "Energy"],
    skills: ["Month-end close", "Budgeting", "Internal controls", "NetSuite"],
    location: "Lisbon, Portugal",
    years: 11,
    rate: [55, 90],
    languages: ["English", "Portuguese"],
    experience: [
      { company: "Solstice Grid (fictional)", position: "Finance Controller", startDate: "2017-08-01", description: "Prepared the company for its first external audit." },
    ],
  },
  {
    // Left PENDING so the admin approval queue has something to review.
    name: "Daniel Novak",
    email: "daniel.novak@experts.demo.test",
    avatar: 11,
    coreCapability: "Technology",
    positioningStatement: "DevOps engineer focused on CI/CD, infrastructure as code and developer experience.",
    bio: "Automates build, test and deploy pipelines and reduces cloud spend for small engineering teams.",
    subSpecialities: ["DevOps Strategy", "Cloud Migration & Infra Setup"],
    industries: ["Enterprise SaaS"],
    skills: ["GitHub Actions", "Terraform", "AWS", "Docker", "Observability"],
    location: "Prague, Czech Republic",
    years: 6,
    rate: [50, 85],
    languages: ["English", "Czech"],
    experience: [
      { company: "Orbital Apps (fictional)", position: "DevOps Engineer", startDate: "2020-02-01", description: "Moved deployments from manual scripts to a reviewed CI/CD pipeline." },
    ],
    status: "PENDING",
  },
];

const jobs: Omit<Prisma.JobUncheckedCreateInput, "clientId" | "visibility">[] = [
  {
    title: "Fractional platform architect for a payments API",
    category: "Technology",
    subcategory: "Architecture",
    description:
      "We are a ten-person fintech team preparing for our first enterprise customers. We need an experienced architect for 8-10 weeks to review our Node.js/PostgreSQL platform, define an SLO and observability baseline, and plan the move to multi-region hosting.",
    preferredSkills: ["Node.js", "PostgreSQL", "AWS", "Observability", "Architecture reviews"],
    compensationMin: 90,
    compensationMax: 140,
    location: "Remote (UTC+0 to UTC+8)",
    aboutCompany: "Northwind Labs (fictional) builds payment orchestration APIs for marketplaces.",
    yearsOfExperience: 8,
  },
  {
    title: "Analytics engineer to build our metric layer",
    category: "Data & Analytics",
    subcategory: "Data Engineering",
    description:
      "Model our product events in the warehouse, define core metrics (activation, retention, revenue) in dbt, and ship three self-serve dashboards for the leadership team.",
    preferredSkills: ["SQL", "dbt", "BigQuery", "Looker"],
    compensationMin: 60,
    compensationMax: 95,
    location: "Remote",
    aboutCompany: "Northwind Labs (fictional) builds payment orchestration APIs for marketplaces.",
    yearsOfExperience: 5,
  },
  {
    title: "Lifecycle marketing lead (3-month engagement)",
    category: "Marketing",
    subcategory: "Lifecycle",
    description:
      "Design onboarding, activation and win-back journeys for our self-serve plan. Success means a measurable lift in trial-to-paid conversion within one quarter.",
    preferredSkills: ["Lifecycle marketing", "Email", "Experimentation", "Customer research"],
    compensationMin: 60,
    compensationMax: 100,
    location: "Remote (Europe preferred)",
    aboutCompany: "Northwind Labs (fictional) builds payment orchestration APIs for marketplaces.",
    yearsOfExperience: 6,
  },
  {
    title: "Fractional CFO for Series A fundraise",
    category: "Financial",
    subcategory: "Fundraising",
    description:
      "Build a driver-based operating model, prepare the data room and support the founders through a Series A process over roughly twelve weeks.",
    preferredSkills: ["Financial modelling", "Fundraising", "Board reporting"],
    compensationMin: 80,
    compensationMax: 130,
    location: "Remote / Mumbai",
    aboutCompany: "Northwind Labs (fictional) builds payment orchestration APIs for marketplaces.",
    yearsOfExperience: 10,
  },
  {
    title: "Applied ML engineer for document classification",
    category: "Technology",
    subcategory: "AI",
    description:
      "Prototype and productionise an LLM-assisted classifier for inbound support documents, including an offline evaluation set and cost monitoring.",
    preferredSkills: ["Python", "LLM evaluation", "RAG", "MLOps"],
    compensationMin: 70,
    compensationMax: 120,
    location: "Remote",
    aboutCompany: "Northwind Labs (fictional) builds payment orchestration APIs for marketplaces.",
    yearsOfExperience: 4,
  },
];

async function upsertUser(data: { email: string; name: string; role: "ADMIN" | "CONSUMER" | "PROVIDER"; companyName?: string }, password: string) {
  return prisma.user.upsert({
    where: { email: data.email },
    update: { name: data.name, role: data.role, companyName: data.companyName ?? null },
    create: { ...data, password },
  });
}

async function main() {
  const password = await hash(DEMO_PASSWORD, 10);

  await upsertUser({ email: "admin@demo.test", name: "Demo Admin", role: "ADMIN" }, password);
  const client = await upsertUser(
    { email: "client@demo.test", name: "Alex Morgan", role: "CONSUMER", companyName: "Northwind Labs" },
    password
  );

  for (const e of experts) {
    const user = await upsertUser({ email: e.email, name: e.name, role: "PROVIDER" }, password);
    const approved = (e.status ?? "APPROVED") === "APPROVED";
    const profile = {
      bio: e.bio,
      expertise: e.coreCapability,
      location: e.location,
      yearsOfExperience: e.years,
      experience: e.experience,
      socials: [{ platform: "LinkedIn", url: "https://www.linkedin.com/" }],
      industry: e.industries,
      coreCapability: e.coreCapability,
      positioningStatement: e.positioningStatement,
      tonePreference: "analytical",
      mainDomain: e.coreCapability.toUpperCase(),
      subSpecialities: e.subSpecialities,
      industryExpertise: e.industries,
      skills: e.skills,
      advisoryTypes: ["Strategic Advisory", "Technical Implementation"],
      engagementModels: ["hourly", "turnkey"],
      languages: e.languages,
      generalAvailability: "part-time",
      timeCommitment: "10-20 hours/week",
      engagementType: "remote",
      travelWillingness: "remote-only",
      rateRange: { min: e.rate[0], max: e.rate[1], currency: "USD" },
      profileImageUrl: `/images/demo/expert-${String(e.avatar).padStart(2, "0")}.png`,
      ndaAccepted: true,
      infoAccuracyAccepted: true,
      vettingStep: 4,
      status: approved ? ("APPROVED" as const) : ("PENDING" as const),
      isApproved: approved,
    };
    await prisma.providerProfile.upsert({
      where: { userId: user.id },
      update: profile,
      create: { userId: user.id, ...profile },
    });
  }

  for (const job of jobs) {
    const existing = await prisma.job.findFirst({ where: { clientId: client.id, title: job.title } });
    const data = {
      ...job,
      clientId: client.id,
      companyName: "Northwind Labs",
      status: "ACTIVE" as const,
      visibility: "PUBLIC" as const,
      postedAt: new Date(),
    };
    if (existing) await prisma.job.update({ where: { id: existing.id }, data });
    else await prisma.job.create({ data });
  }

  console.log("Seeded demo data:");
  console.log(`  admin   admin@demo.test   (sign in at /login/admin)`);
  console.log(`  client  client@demo.test`);
  console.log(`  expert  expert@demo.test`);
  console.log(`  ${experts.length} experts (1 pending approval), ${jobs.length} open jobs`);
  console.log(
    process.env.SEED_DEMO_PASSWORD
      ? "  password: value of SEED_DEMO_PASSWORD"
      : '  password: "demo-password" (override with SEED_DEMO_PASSWORD)'
  );
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
