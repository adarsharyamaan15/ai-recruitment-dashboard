import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Strategy Consulting Services",
  description: "Expert business strategy consulting including growth strategy, M&A advisory, market entry, and organizational transformation. Connect with top strategy experts.",
  keywords: [
    "strategy consulting",
    "business strategy",
    "growth strategy",
    "M&A advisory",
    "market entry",
    "organizational transformation",
    "strategic planning",
    "business transformation",
    "strategy experts"
  ],
  openGraph: {
    title: "Strategy Consulting Services",
    description: "Expert business strategy consulting including growth strategy, M&A advisory, market entry, and organizational transformation.",
    url: "/strategy",
    images: ["/og-image.png"],
  },
  alternates: {
    canonical: "/strategy",
  },
};

export default function StrategyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
