"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import BrandMark from "@/components/BrandMark";
import { DEMO_ACCOUNTS, isDemoModeEnabled, isDemoRole } from "@/lib/demo";

/**
 * Signs the visitor in as one of the seeded demo accounts and forwards them
 * to that role's dashboard. Linked from the "Live demo" menu and login page.
 */
export default function DemoSignInPage() {
  const params = useParams<{ role: string }>();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  const role = params?.role;
  const account = isDemoRole(role) ? DEMO_ACCOUNTS[role] : null;

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (!isDemoModeEnabled()) {
      setError("Demo accounts are turned off on this deployment.");
      return;
    }
    if (!account || !isDemoRole(role)) {
      setError("That demo account does not exist.");
      return;
    }

    signIn("demo", { role, redirect: false })
      .then((result) => {
        if (!result || result.error) {
          setError(result?.error || "Could not start the demo session.");
          return;
        }
        router.replace(account.dashboard);
        router.refresh();
      })
      .catch(() => setError("Could not start the demo session."));
  }, [account, role, router]);

  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center px-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(231,111,81,0.12),transparent_40%),radial-gradient(circle_at_80%_80%,rgba(59,130,246,0.10),transparent_40%)]" />
      <div className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center backdrop-blur">
        <BrandMark className="mx-auto h-9 w-9 text-white" />
        {error ? (
          <>
            <h1 className="mt-6 text-lg font-medium">Demo unavailable</h1>
            <p className="mt-2 text-sm text-neutral-400">{error}</p>
            <Link
              href="/"
              className="mt-6 inline-flex rounded-full bg-white px-5 py-2 text-sm text-black hover:bg-white/90"
            >
              Back to home
            </Link>
          </>
        ) : (
          <>
            <h1 className="mt-6 text-lg font-medium">
              Opening the {account?.label.toLowerCase() ?? "demo"} workspace
            </h1>
            <p className="mt-2 text-sm text-neutral-400">Signing you in with sample data…</p>
            <div className="mx-auto mt-6 h-1 w-24 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-1/2 animate-[demoBar_1.1s_ease-in-out_infinite] rounded-full bg-[#E76F51]" />
            </div>
            <style>{`@keyframes demoBar{0%{transform:translateX(-100%)}100%{transform:translateX(200%)}}`}</style>
          </>
        )}
      </div>
    </main>
  );
}
