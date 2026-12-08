import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProjectStatus } from "@prisma/client";
import { z } from "zod";

const querySchema = z.object({
  search: z.string().optional(),
  status: z
    .string()
    .optional()
    .transform((val) => (val ? val.split(",") : undefined)),
  page: z
    .string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : 1)),
  pageSize: z
    .string()
    .optional()
    .transform((v) => (v ? Math.min(parseInt(v, 10), 100) : 20)),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if ((session.user as any).role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const parsed = querySchema.safeParse(Object.fromEntries(searchParams));
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid query" }, { status: 400 });
    }

    const { search, status, page, pageSize } = parsed.data;

    // Map incoming statuses to valid enum values
    const normalizeStatus = (s: string): ProjectStatus => {
      const upper = s.toUpperCase();
      if (upper === "ACTIVE") return ProjectStatus.IN_PROGRESS;
      if (upper === "IN_PROGRESS") return ProjectStatus.IN_PROGRESS;
      if (upper === "ON_HOLD") return ProjectStatus.ON_HOLD;
      // fallback for unsupported values
      return ProjectStatus.IN_PROGRESS;
    };

    const statusFilters: ProjectStatus[] = (status || ["IN_PROGRESS"]).map(
      normalizeStatus
    );

    const where: any = {
      status: { in: Array.from(new Set(statusFilters)) },
    };
    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { client: { name: { contains: search, mode: "insensitive" } } },
        { provider: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    const skip = (page! - 1) * pageSize!;

    const [total, projects] = await Promise.all([
      prisma.project.count({ where }),
      prisma.project.findMany({
        where,
        include: {
          client: { select: { id: true, name: true, email: true, uniqueId: true } },
          provider: { select: { id: true, name: true, email: true, uniqueId: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize!,
      }),
    ]);

    const projectIds = projects.map((p) => p.id);
    let latestByProject: Record<string, any[]> = {};
    if (projectIds.length > 0) {
      const recentTimesheets = await prisma.timesheet.findMany({
        where: { projectId: { in: projectIds } },
        include: {
          provider: { select: { id: true, name: true, email: true, uniqueId: true } },
          client: { select: { id: true, name: true, email: true, uniqueId: true } },
        },
        orderBy: { createdAt: "desc" },
        take: Math.max(100, projectIds.length * 5),
      });
      for (const ts of recentTimesheets) {
        const pid = ts.projectId as string;
        if (!latestByProject[pid]) latestByProject[pid] = [];
        if (latestByProject[pid].length < 5) latestByProject[pid].push(ts);
      }
    }

    const items = projects.map((p: any) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      status: p.status,
      startDate: p.startDate,
      endDate: p.endDate,
      budget: p.budget,
      progress: p.progress,
      clientUniqueId: p.clientUniqueId,
      expertUniqueId: p.expertUniqueId,
      client: p.client,
      expert: p.provider,
      latestTimesheets: latestByProject[p.id] || [],
    }));

    return NextResponse.json({
      total,
      page,
      pageSize,
      items,
    });
  } catch (error) {
    console.error("Admin ongoing projects GET error", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}


