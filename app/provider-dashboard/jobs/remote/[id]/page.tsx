import { notFound } from "next/navigation";
import { getExternalJobById } from "@/lib/jobs/queries";
import { JobDetailView } from "@/components/jobs/jobDetailView";

export const dynamic = "force-dynamic";

export default async function ProviderRemoteJobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const job = await getExternalJobById(id);

  if (!job) {
    notFound();
  }

  return (
    <JobDetailView
      job={job}
      backHref="/provider-dashboard/jobs"
    />
  );
}
