import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ClientJobsListingSection } from "@/components/jobs/clientJobsListingSection";
import { ensureExternalJobsSynced } from "@/lib/jobs/ensureSynced";
import { ArrowUpRight } from "lucide-react";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export default async function ClientJobsPage() {
  await ensureExternalJobsSynced();

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#05060c] via-[#090b14] to-[#0b0f1d] text-white">
      <section
        data-nav-theme="dark"
        className="relative overflow-hidden border-b border-white/10 bg-gradient-to-br from-slate-950 via-[#0d1022] to-black"
      >
        <div className="absolute inset-0 opacity-60">
          <div className="pointer-events-none absolute -left-10 top-10 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="pointer-events-none absolute right-[-5%] top-20 h-72 w-72 rounded-full bg-purple-500/25 blur-3xl" />
          <div className="pointer-events-none absolute bottom-[-10%] left-[35%] h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
        </div>

        <div className="relative container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-12 py-14 md:py-18">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-4 md:max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white">
                Jobs · Client roles & remote listings worldwide
              </div>
              <h1 className="font-light text-2xl sm:text-3xl md:text-4xl lg:text-5xl text-white leading-[1.1] tracking-tight">
                Find your next role.
                <span className="block bg-gradient-to-r from-cyan-300 via-emerald-300 to-blue-400 bg-clip-text text-transparent">
                  Sign in to view details and apply.
                </span>
              </h1>
              <p className="text-lg text-zinc-300 max-w-3xl">
                One board for client briefs posted here and curated remote jobs from Remotive, Jobicy,
                Remote OK, and Arbeitnow.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Button asChild className="bg-white text-black hover:bg-zinc-200">
                  <Link href="/login?from=/client-jobs">Sign in</Link>
                </Button>
                <Button asChild variant="outline" className="border-white/30 text-white hover:bg-white/10">
                  <Link href="/signup/provider?source=client-jobs-hero">
                    Create expert account
                    <ArrowUpRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ClientJobsListingSection />

      <section className="container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-12 pb-14">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <p className="text-sm uppercase tracking-[0.3em] text-zinc-400">Why experts choose us</p>
              <h3 className="text-2xl font-semibold text-white">One account. Every opportunity.</h3>
              <p className="text-zinc-300 max-w-2xl">
                Client jobs include full briefs from hiring companies. Remote jobs redirect you to
                the original employer after we save your application here.
              </p>
            </div>
            <Button asChild className="bg-white text-black hover:bg-zinc-200">
              <Link href="/signup/provider?source=client-jobs-bottom">Start expert sign up</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
