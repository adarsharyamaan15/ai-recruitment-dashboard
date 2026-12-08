import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/api-auth";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  try {
    const { searchParams } = request.nextUrl;
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");
    const placement = searchParams.get("placement") || undefined;

    const where: any = {};

    if (startDateParam || endDateParam) {
      where.createdAt = {};
      if (startDateParam) {
        where.createdAt.gte = new Date(startDateParam);
      }
      if (endDateParam) {
        const end = new Date(endDateParam);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    if (placement && placement !== "all") {
      where.placement = placement;
    }

    const leads = await prisma.landingSearchLead.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    const header = [
      "id",
      "query",
      "placement",
      "landingPath",
      "userId",
      "createdAt",
      "userAgent",
    ];

    const rows = leads.map((lead) => [
      lead.id,
      lead.query.replace(/"/g, '""'),
      lead.placement ?? "",
      lead.landingPath ?? "",
      lead.userId ?? "",
      lead.createdAt.toISOString(),
      (lead.userAgent ?? "").replace(/"/g, '""'),
    ]);

    const csvLines = [
      header.join(","),
      ...rows.map((row) => row.map((v) => `"${v}"`).join(",")),
    ];

    const csv = csvLines.join("\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="landing-search-leads.csv"',
      },
    });
  } catch (error) {
    console.error("Error exporting landing search leads:", error);
    return NextResponse.json(
      { error: "Failed to export landing search leads" },
      { status: 500 }
    );
  }
}

