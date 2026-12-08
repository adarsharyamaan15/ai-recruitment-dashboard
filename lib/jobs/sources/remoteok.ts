import { ExternalJobSource } from "@prisma/client";
import { asString, buildSalary, parseDate, toRawData } from "../normalize";
import type { NormalizedExternalJob } from "../types";

const REMOTEOK_API = "https://remoteok.com/api";

type RemoteOkJob = {
  id?: string | number;
  slug?: string;
  position?: string;
  company?: string;
  location?: string;
  description?: string;
  apply_url?: string;
  url?: string;
  date?: string;
  salary_min?: number;
  salary_max?: number;
  tags?: string[];
};

function isRemoteOkJob(row: Record<string, unknown>): row is RemoteOkJob {
  return Boolean(row.id && (row.position || row.company));
}

export async function fetchRemoteOkJobs(): Promise<NormalizedExternalJob[]> {
  const res = await fetch(REMOTEOK_API, {
    headers: {
      Accept: "application/json",
      "User-Agent": "ai-recruitment-dashboard/1.0 (+https://github.com/adarsharyamaan15/ai-recruitment-dashboard)",
    },
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Remote OK API failed: ${res.status}`);
  }

  const data = (await res.json()) as Array<Record<string, unknown>>;
  const items = Array.isArray(data) ? data.filter(isRemoteOkJob) : [];

  return items
    .map((job): NormalizedExternalJob | null => {
      const externalId = asString(job.id) ?? asString(job.slug);
      const title = asString(job.position);
      const company = asString(job.company);
      if (!externalId || !title || !company) return null;

      const applyUrl = asString(job.apply_url) ?? asString(job.url);
      const sourceUrl = asString(job.url) ?? applyUrl;
      const category = Array.isArray(job.tags) ? job.tags.slice(0, 3).join(", ") : null;
      const salary = buildSalary([
        job.salary_min != null && job.salary_max != null
          ? `${job.salary_min}–${job.salary_max}`
          : null,
      ]);

      return {
        source: ExternalJobSource.REMOTEOK,
        externalId,
        title,
        company,
        location: asString(job.location),
        remote: true,
        category,
        salary,
        descriptionHtml: asString(job.description),
        applyUrl,
        sourceUrl,
        postedAt: parseDate(job.date),
        rawData: toRawData(job),
      };
    })
    .filter((j): j is NormalizedExternalJob => j !== null);
}
