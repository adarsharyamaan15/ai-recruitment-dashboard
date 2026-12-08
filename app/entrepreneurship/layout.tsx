import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Entrepreneurship Services",
  description: "Expert entrepreneurship services including startup consulting, business development, funding strategy, and growth planning. Connect with top startup experts.",
  keywords: [
    "entrepreneurship services",
    "startup consulting",
    "business development",
    "funding strategy",
    "growth planning",
    "startup experts",
    "business planning",
    "venture consulting",
    "entrepreneurial support"
  ],
  openGraph: {
    title: "Entrepreneurship Services",
    description: "Expert entrepreneurship services including startup consulting, business development, funding strategy, and growth planning.",
    url: "/entrepreneurship",
    images: ["/og-image.png"],
  },
  alternates: {
    canonical: "/entrepreneurship",
  },
};

export default function EntrepreneurshipLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
