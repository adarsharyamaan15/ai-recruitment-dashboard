import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Technology Consulting Services",
  description: "Expert technology consulting services including software development, cloud migration, DevOps, and digital transformation. Connect with top tech experts.",
  keywords: [
    "technology consulting",
    "software development",
    "cloud migration",
    "DevOps consulting",
    "digital transformation",
    "tech experts",
    "IT consulting",
    "software architecture",
    "technology strategy"
  ],
  openGraph: {
    title: "Technology Consulting Services",
    description: "Expert technology consulting services including software development, cloud migration, DevOps, and digital transformation.",
    url: "/technology",
    images: ["/og-image.png"],
  },
  alternates: {
    canonical: "/technology",
  },
};

export default function TechnologyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
