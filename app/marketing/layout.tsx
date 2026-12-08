import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Marketing Consulting Services",
  description: "Expert marketing consulting services including digital marketing, SEO, growth hacking, and brand strategy. Connect with top marketing experts.",
  keywords: [
    "marketing consulting",
    "digital marketing",
    "SEO consulting",
    "growth hacking",
    "brand strategy",
    "marketing experts",
    "digital strategy",
    "performance marketing",
    "marketing automation"
  ],
  openGraph: {
    title: "Marketing Consulting Services",
    description: "Expert marketing consulting services including digital marketing, SEO, growth hacking, and brand strategy.",
    url: "/marketing",
    images: ["/og-image.png"],
  },
  alternates: {
    canonical: "/marketing",
  },
};

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
