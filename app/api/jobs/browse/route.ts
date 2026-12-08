import { NextRequest, NextResponse } from "next/server";
import {
  browseUnifiedJobs,
  getDistinctBrowseCategories,
  getDistinctBrowseLocations,
} from "@/lib/jobs/browse";
import { ensureExternalJobsSynced } from "@/lib/jobs/ensureSynced";

export async function GET(request: NextRequest) {
  try {
    await ensureExternalJobsSynced();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const type = searchParams.get("type") as "all" | "client" | "remote" | null;

    const result = await browseUnifiedJobs({
      q: searchParams.get("q") ?? undefined,
      type: type && ["all", "client", "remote"].includes(type) ? type : "all",
      source: searchParams.get("source") ?? undefined,
      location: searchParams.get("location") ?? undefined,
      category: searchParams.get("category") ?? undefined,
      page: Number.isNaN(page) ? 1 : page,
    });

    const [categories, locations] = await Promise.all([
      getDistinctBrowseCategories(),
      getDistinctBrowseLocations(),
    ]);

    return NextResponse.json({ ...result, categories, locations }, { status: 200 });
  } catch (error) {
    console.error("Failed to browse jobs", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
