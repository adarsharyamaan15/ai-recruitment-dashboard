import { NextRequest, NextResponse } from "next/server";
import { listExternalJobs } from "@/lib/jobs/queries";
import { ensureExternalJobsSynced } from "@/lib/jobs/ensureSynced";

/**
 * Paginated remote jobs from ExternalJob (aggregated public APIs).
 * Native client-posted jobs remain at GET /api/jobs?status=ACTIVE.
 */
export async function GET(request: NextRequest) {
  try {
    await ensureExternalJobsSynced();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1", 10);

    const result = await listExternalJobs({
      q: searchParams.get("q") ?? undefined,
      source: searchParams.get("source") ?? undefined,
      location: searchParams.get("location") ?? undefined,
      category: searchParams.get("category") ?? undefined,
      page: Number.isNaN(page) ? 1 : page,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Failed to list remote jobs", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
