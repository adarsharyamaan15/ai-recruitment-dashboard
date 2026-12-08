import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Finance Consulting Services",
  description: "Expert finance consulting services including financial planning, investment strategy, M&A advisory, and risk management. Connect with top finance experts.",
  keywords: [
    "finance consulting",
    "financial planning",
    "investment strategy",
    "M&A advisory",
    "risk management",
    "finance experts",
    "financial analysis",
    "capital raising",
    "financial advisory"
  ],
  openGraph: {
    title: "Finance Consulting Services",
    description: "Expert finance consulting services including financial planning, investment strategy, M&A advisory, and risk management.",
    url: "/finance",
    images: ["/og-image.png"],
  },
  alternates: {
    canonical: "/finance",
  },
};

export default function FinanceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
