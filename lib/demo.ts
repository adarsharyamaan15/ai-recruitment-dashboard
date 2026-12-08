/**
 * One-click demo accounts.
 *
 * When NEXT_PUBLIC_DEMO_MODE is "true", visitors can sign in as the seeded
 * demo client, expert or administrator without a password (see the "demo"
 * provider in lib/auth.ts). The accounts themselves are created by
 * `npm run db:seed` and use the reserved `.test` domain.
 *
 * Leave demo mode off on any deployment that holds real data: the demo admin
 * account has full administrator rights.
 */

export type DemoRole = "client" | "expert" | "admin";

export const DEMO_ACCOUNTS: Record<
  DemoRole,
  { email: string; role: "CONSUMER" | "PROVIDER" | "ADMIN"; label: string; description: string; dashboard: string }
> = {
  client: {
    email: "client@demo.test",
    role: "CONSUMER",
    label: "Client",
    description: "Run AI matchmaking, post jobs and manage engagements.",
    dashboard: "/consumer-dashboard",
  },
  expert: {
    email: "expert@demo.test",
    role: "PROVIDER",
    label: "Expert",
    description: "See the expert workspace, jobs hub, projects and earnings.",
    dashboard: "/provider-dashboard",
  },
  admin: {
    email: "admin@demo.test",
    role: "ADMIN",
    label: "Admin",
    description: "Approve experts, review users, jobs, payments and analytics.",
    dashboard: "/admin-dashboard",
  },
};

export const DEMO_ROLES = Object.keys(DEMO_ACCOUNTS) as DemoRole[];

export const isDemoRole = (value: unknown): value is DemoRole =>
  typeof value === "string" && value in DEMO_ACCOUNTS;

/** Inlined at build time, so the same value is available on server and client. */
export const isDemoModeEnabled = () => process.env.NEXT_PUBLIC_DEMO_MODE === "true";
