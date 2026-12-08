import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getExternalJobById } from "@/lib/jobs/queries";
import { JobDetailView } from "@/components/jobs/jobDetailView";

export const dynamic = "force-dynamic";

export default async function RemoteJobDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const { id } = await params;
  const { from } = await searchParams;
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect(`/login?from=${encodeURIComponent(`/jobs/${id}`)}`);
  }

  const job = await getExternalJobById(id);

  if (!job) {
    notFound();
  }

  const backHref =
    from === "provider" ? "/provider-dashboard/jobs" : "/client-jobs";

  return <JobDetailView job={job} backHref={backHref} />;
}
