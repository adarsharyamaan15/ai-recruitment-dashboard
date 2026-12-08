import { ExternalJobSource, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { JOBS_PAGE_SIZE } from "./constants";

export type ExternalJobListParams = {
  q?: string;
  source?: string;
  location?: string;
  category?: string;
  page?: number;
};

export function buildExternalJobWhere(
  params: ExternalJobListParams
): Prisma.ExternalJobWhereInput {
  const where: Prisma.ExternalJobWhereInput = {};
  const q = params.q?.trim();

  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { company: { contains: q, mode: "insensitive" } },
      { descriptionHtml: { contains: q, mode: "insensitive" } },
    ];
  }

  if (params.source && params.source !== "all") {
    const sourceKey = params.source.toUpperCase() as ExternalJobSource;
    if (Object.values(ExternalJobSource).includes(sourceKey)) {
      where.source = sourceKey;
    }
  }

  if (params.location?.trim() && params.location !== "all") {
    where.location = { equals: params.location.trim(), mode: "insensitive" };
  }

  if (params.category?.trim() && params.category !== "all") {
    where.category = { contains: params.category.trim(), mode: "insensitive" };
  }

  return where;
}

export async function listExternalJobs(params: ExternalJobListParams) {
  const page = Math.max(1, params.page ?? 1);
  const where = buildExternalJobWhere(params);
  const skip = (page - 1) * JOBS_PAGE_SIZE;

  const [jobs, total] = await Promise.all([
    prisma.externalJob.findMany({
      where,
      orderBy: [{ postedAt: "desc" }, { createdAt: "desc" }],
      skip,
      take: JOBS_PAGE_SIZE,
      select: {
        id: true,
        source: true,
        externalId: true,
        title: true,
        company: true,
        location: true,
        remote: true,
        category: true,
        salary: true,
        applyUrl: true,
        sourceUrl: true,
        postedAt: true,
        createdAt: true,
      },
    }),
    prisma.externalJob.count({ where }),
  ]);

  return {
    jobs,
    pagination: {
      page,
      pageSize: JOBS_PAGE_SIZE,
      total,
      totalPages: Math.max(1, Math.ceil(total / JOBS_PAGE_SIZE)),
    },
  };
}

export async function getExternalJobById(id: string) {
  return prisma.externalJob.findUnique({ where: { id } });
}

export async function getDistinctCategories(limit = 30) {
  const rows = await prisma.externalJob.findMany({
    where: { category: { not: null } },
    distinct: ["category"],
    select: { category: true },
    take: limit,
    orderBy: { category: "asc" },
  });
  return rows
    .map((r) => r.category)
    .filter((c): c is string => Boolean(c));
}
