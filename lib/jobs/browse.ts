import { ExternalJobSource, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { JOBS_PAGE_SIZE, SOURCE_LABELS } from "./constants";
import { buildExternalJobWhere } from "./queries";

export type JobListingKind = "client" | "remote";

export type UnifiedJobListing = {
  id: string;
  kind: JobListingKind;
  title: string;
  company: string;
  location: string | null;
  remote: boolean;
  category: string | null;
  salary: string | null;
  excerpt: string | null;
  postedAt: string | null;
  source: ExternalJobSource | null;
  sourceLabel: string | null;
  ndaRequired: boolean;
  yearsOfExperience: number | null;
};

export type BrowseJobsParams = {
  q?: string;
  type?: "all" | "client" | "remote";
  source?: string;
  location?: string;
  category?: string;
  page?: number;
};

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function buildClientWhere(params: BrowseJobsParams): Prisma.JobWhereInput {
  const where: Prisma.JobWhereInput = {
    status: "ACTIVE",
    visibility: "PUBLIC",
  };
  const q = params.q?.trim();
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { category: { contains: q, mode: "insensitive" } },
      { companyName: { contains: q, mode: "insensitive" } },
    ];
  }
  if (params.category?.trim() && params.category !== "all") {
    where.category = { contains: params.category.trim(), mode: "insensitive" };
  }
  if (params.location?.trim() && params.location !== "all") {
    where.location = { equals: params.location.trim(), mode: "insensitive" };
  }
  return where;
}

function formatClientSalary(min: number | null, max: number | null): string | null {
  if (min && max) return `₹${min.toLocaleString("en-IN")}–₹${max.toLocaleString("en-IN")} / yr`;
  if (min) return `₹${min.toLocaleString("en-IN")}+ / yr`;
  return null;
}

function toUnifiedClient(job: {
  id: string;
  title: string;
  category: string;
  description: string;
  location: string | null;
  compensationMin: number | null;
  compensationMax: number | null;
  postedAt: Date | null;
  createdAt: Date;
  companyName: string | null;
  yearsOfExperience: number | null;
  ndaRequired: boolean;
}): UnifiedJobListing {
  return {
    id: job.id,
    kind: "client",
    title: job.title,
    company: job.companyName || "Direct client",
    location: job.location,
    remote: true,
    category: job.category,
    salary: formatClientSalary(job.compensationMin, job.compensationMax),
    excerpt: job.description.slice(0, 220),
    postedAt: (job.postedAt ?? job.createdAt).toISOString(),
    source: null,
    sourceLabel: "Direct client",
    ndaRequired: job.ndaRequired,
    yearsOfExperience: job.yearsOfExperience,
  };
}

function toUnifiedRemote(job: {
  id: string;
  source: ExternalJobSource;
  title: string;
  company: string;
  location: string | null;
  remote: boolean;
  category: string | null;
  salary: string | null;
  descriptionHtml: string | null;
  postedAt: Date | null;
  createdAt: Date;
}): UnifiedJobListing {
  const excerpt = job.descriptionHtml
    ? stripHtml(job.descriptionHtml).slice(0, 220)
    : null;
  return {
    id: job.id,
    kind: "remote",
    title: job.title,
    company: job.company,
    location: job.location,
    remote: job.remote,
    category: job.category,
    salary: job.salary,
    excerpt,
    postedAt: (job.postedAt ?? job.createdAt).toISOString(),
    source: job.source,
    sourceLabel: SOURCE_LABELS[job.source],
    ndaRequired: false,
    yearsOfExperience: null,
  };
}

const MERGE_CAP = 400;

export async function browseUnifiedJobs(params: BrowseJobsParams) {
  const page = Math.max(1, params.page ?? 1);
  const type = params.type ?? "all";
  const skip = (page - 1) * JOBS_PAGE_SIZE;

  if (type === "client") {
    const where = buildClientWhere(params);
    const [rows, total] = await Promise.all([
      prisma.job.findMany({
        where,
        orderBy: [{ postedAt: "desc" }, { createdAt: "desc" }],
        skip,
        take: JOBS_PAGE_SIZE,
        select: {
          id: true,
          title: true,
          category: true,
          description: true,
          location: true,
          compensationMin: true,
          compensationMax: true,
          postedAt: true,
          createdAt: true,
          companyName: true,
          yearsOfExperience: true,
          ndaRequired: true,
        },
      }),
      prisma.job.count({ where }),
    ]);
    return {
      jobs: rows.map(toUnifiedClient),
      pagination: {
        page,
        pageSize: JOBS_PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / JOBS_PAGE_SIZE)),
      },
    };
  }

  if (type === "remote") {
    const where = buildExternalJobWhere({
      q: params.q,
      source: params.source,
      location: params.location,
      category: params.category,
    });
    const [rows, total] = await Promise.all([
      prisma.externalJob.findMany({
        where,
        orderBy: [{ postedAt: "desc" }, { createdAt: "desc" }],
        skip,
        take: JOBS_PAGE_SIZE,
        select: {
          id: true,
          source: true,
          title: true,
          company: true,
          location: true,
          remote: true,
          category: true,
          salary: true,
          descriptionHtml: true,
          postedAt: true,
          createdAt: true,
        },
      }),
      prisma.externalJob.count({ where }),
    ]);
    return {
      jobs: rows.map(toUnifiedRemote),
      pagination: {
        page,
        pageSize: JOBS_PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / JOBS_PAGE_SIZE)),
      },
    };
  }

  const clientWhere = buildClientWhere(params);
  const remoteWhere = buildExternalJobWhere({
    q: params.q,
    source: params.source,
    location: params.location,
    category: params.category,
  });

  const [clients, remotes, clientTotal, remoteTotal] = await Promise.all([
    prisma.job.findMany({
      where: clientWhere,
      orderBy: [{ postedAt: "desc" }, { createdAt: "desc" }],
      take: MERGE_CAP,
      select: {
        id: true,
        title: true,
        category: true,
        description: true,
        location: true,
        compensationMin: true,
        compensationMax: true,
        postedAt: true,
        createdAt: true,
        companyName: true,
        yearsOfExperience: true,
        ndaRequired: true,
      },
    }),
    prisma.externalJob.findMany({
      where: remoteWhere,
      orderBy: [{ postedAt: "desc" }, { createdAt: "desc" }],
      take: MERGE_CAP,
      select: {
        id: true,
        source: true,
        title: true,
        company: true,
        location: true,
        remote: true,
        category: true,
        salary: true,
        descriptionHtml: true,
        postedAt: true,
        createdAt: true,
      },
    }),
    prisma.job.count({ where: clientWhere }),
    prisma.externalJob.count({ where: remoteWhere }),
  ]);

  const merged = [
    ...clients.map(toUnifiedClient),
    ...remotes.map(toUnifiedRemote),
  ].sort((a, b) => {
    const ta = a.postedAt ? new Date(a.postedAt).getTime() : 0;
    const tb = b.postedAt ? new Date(b.postedAt).getTime() : 0;
    return tb - ta;
  });

  const total = clientTotal + remoteTotal;
  const jobs = merged.slice(skip, skip + JOBS_PAGE_SIZE);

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

export async function getDistinctBrowseCategories(): Promise<string[]> {
  const [clientCats, remoteCats] = await Promise.all([
    prisma.job.findMany({
      where: { status: "ACTIVE", visibility: "PUBLIC" },
      distinct: ["category"],
      select: { category: true },
      take: 20,
    }),
    prisma.externalJob.findMany({
      where: { category: { not: null } },
      distinct: ["category"],
      select: { category: true },
      take: 20,
    }),
  ]);
  return [...new Set([...clientCats.map((c) => c.category), ...remoteCats.map((c) => c.category).filter(Boolean) as string[]])]
    .filter(Boolean)
    .sort()
    .slice(0, 30);
}

export async function getDistinctBrowseLocations(): Promise<string[]> {
  const [clientLocs, remoteLocs] = await Promise.all([
    prisma.job.findMany({
      where: { status: "ACTIVE", visibility: "PUBLIC", location: { not: null } },
      distinct: ["location"],
      select: { location: true },
      take: 40,
    }),
    prisma.externalJob.findMany({
      where: { location: { not: null } },
      distinct: ["location"],
      select: { location: true },
      take: 40,
    }),
  ]);

  return [
    ...new Set([
      ...clientLocs.map((r) => r.location).filter(Boolean) as string[],
      ...remoteLocs.map((r) => r.location).filter(Boolean) as string[],
    ]),
  ]
    .sort((a, b) => a.localeCompare(b))
    .slice(0, 40);
}
