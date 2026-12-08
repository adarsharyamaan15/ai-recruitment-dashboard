import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Matchmaking",
  description:
    "See how the platform pairs you with vetted experts using multi-signal AI matchmaking. Try a free interactive demo with sample results.",
};

export default function AiMatchmakingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
