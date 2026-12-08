"use client";

import { Analytics } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";
import React from "react";

const DASHBOARD_PREFIXES: string[] = [
  "/consumer-dashboard",
  "/provider-dashboard",
  "/admin-dashboard",
];

const ConditionalAnalytics: React.FC = () => {
  const pathname = usePathname();

  const isDashboardRoute =
    typeof pathname === "string" &&
    DASHBOARD_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (isDashboardRoute) {
    return null;
  }

  return <Analytics />;
};

export default ConditionalAnalytics;
