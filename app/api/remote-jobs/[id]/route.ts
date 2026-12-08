import { NextRequest, NextResponse } from "next/server";
import { getExternalJobById } from "@/lib/jobs/queries";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const job = await getExternalJobById(id);

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    return NextResponse.json(job, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch remote job", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
