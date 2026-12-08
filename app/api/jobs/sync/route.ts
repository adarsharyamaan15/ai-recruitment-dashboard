import { NextRequest, NextResponse } from "next/server";
import { syncExternalJobs } from "@/lib/jobs/syncJobs";
import { requireAdminOrCron } from "@/lib/api-auth";

/**
 * Sync aggregated remote jobs from public APIs into ExternalJob.
 * Recommended cadence: a few times per day (per provider terms).
 * Callable by administrators, or by a scheduler sending `Authorization: Bearer $CRON_SECRET`.
 */
export async function POST(request: NextRequest) {
  const auth = await requireAdminOrCron(request);
  if (auth.response) return auth.response;

  try {
    const result = await syncExternalJobs();
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Failed to sync external jobs", error);
    return NextResponse.json(
      { error: "Sync failed", message: "Unable to sync remote jobs at this time." },
      { status: 500 }
    );
  }
}
