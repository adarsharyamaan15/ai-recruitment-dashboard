import { Suspense } from "react";
import { ensureExternalJobsSynced } from "@/lib/jobs/ensureSynced";
import { ClientJobsListingSection } from "@/components/jobs/clientJobsListingSection";

export const dynamic = "force-dynamic";

export default async function RemoteJobsPage() {
  await ensureExternalJobsSynced();

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#05060c] via-[#090b14] to-[#0b0f1d] text-white">
      <ClientJobsListingSection basePath="/jobs" detailPathPrefix="/jobs" />
    </div>
  );
}
