import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import crypto from "crypto";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id ?? null;

    let body: { query?: unknown; placement?: string; landingPath?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 }
      );
    }
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Body must be an object" },
        { status: 400 }
      );
    }

    const { query, placement, landingPath } = body;
    const trimmedQuery = (query != null ? String(query) : "").trim();
    if (!trimmedQuery) {
      return NextResponse.json({ error: "Query is required" }, { status: 400 });
    }

    const ua = request.headers.get("user-agent") ?? undefined;
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

    const ipHash =
      ip != null && ip !== ""
        ? crypto.createHash("sha256").update(ip).digest("hex")
        : null;

    const lead = await prisma.landingSearchLead.create({
      data: {
        query: trimmedQuery,
        placement: placement || "landing_hero",
        landingPath: landingPath || request.nextUrl.pathname,
        userId,
        userAgent: ua,
        ipHash,
      },
    });

    return NextResponse.json({ lead }, { status: 201 });
  } catch (error) {
    console.error("Error logging landing search lead:", error);
    return NextResponse.json(
      { error: "Failed to log search lead" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const limitParam = searchParams.get("limit");
    const placement = searchParams.get("placement") || undefined;
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");

    const limit = limitParam ? Math.min(Number(limitParam) || 50, 500) : 200;

    const where: any = {};

    if (placement && placement !== "all") {
      where.placement = placement;
    }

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

    const leads = await prisma.landingSearchLead.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return NextResponse.json({ leads });
  } catch (error) {
    console.error("Error fetching landing search leads:", error);
    return NextResponse.json(
      { error: "Failed to fetch search leads" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { ids } = await request.json();
    if (!Array.isArray(ids) || !ids.length) {
      return NextResponse.json(
        { error: "No lead ids provided" },
        { status: 400 }
      );
    }

    await prisma.landingSearchLead.deleteMany({
      where: {
        id: { in: ids },
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting landing search leads:", error);
    return NextResponse.json(
      { error: "Failed to delete landing search leads" },
      { status: 500 }
    );
  }
}

