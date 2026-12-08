import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Creative Services",
  description: "Expert creative services including graphic design, branding, content creation, and digital design. Connect with top creative professionals.",
  keywords: [
    "creative services",
    "graphic design",
    "branding",
    "content creation",
    "digital design",
    "creative professionals",
    "visual design",
    "brand identity",
    "creative consulting"
  ],
  openGraph: {
    title: "Creative Services",
    description: "Expert creative services including graphic design, branding, content creation, and digital design.",
    url: "/creative",
    images: ["/og-image.png"],
  },
  alternates: {
    canonical: "/creative",
  },
};

export default function CreativeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
