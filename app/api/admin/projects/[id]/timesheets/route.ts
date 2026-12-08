import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const querySchema = z.object({
  page: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 1)),
  pageSize: z
    .string()
    .optional()
    .transform((v) => (v ? Math.min(parseInt(v, 10), 100) : 20)),
  status: z.string().optional(),
  submittedBy: z.string().optional(), // 'provider' | 'client' specific id isn't needed; we'll filter by providerId/clientId if provided
  providerId: z.string().optional(),
  clientId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if ((session.user as any).role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: "Missing project id" }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const parsed = querySchema.safeParse(Object.fromEntries(searchParams));
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid query" }, { status: 400 });
    }

    const { page, pageSize, status, providerId, clientId, startDate, endDate } = parsed.data;

    const where: any = { projectId: id };
    if (status) where.status = status;
    if (providerId) where.providerId = providerId;
    if (clientId) where.clientId = clientId;
    if (startDate || endDate) {
      where.createdAt = {} as any;
      if (startDate) (where.createdAt as any).gte = new Date(startDate);
      if (endDate) (where.createdAt as any).lte = new Date(endDate);
    }

    const skip = (page! - 1) * pageSize!;

    const [total, items] = await Promise.all([
      prisma.timesheet.count({ where }),
      prisma.timesheet.findMany({
        where,
        include: {
          provider: { select: { id: true, name: true, email: true, uniqueId: true } },
          client: { select: { id: true, name: true, email: true, uniqueId: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize!,
      }),
    ]);

    return NextResponse.json({ total, page, pageSize, items });
  } catch (error) {
    console.error("Admin project timesheets GET error", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}


