import { ExternalJobSource } from "@prisma/client";
import { asString, parseDate, toRawData } from "../normalize";
import type { NormalizedExternalJob } from "../types";

const ARBEITNOW_API = "https://www.arbeitnow.com/api/job-board-api";

type ArbeitnowJob = {
  slug?: string;
  title?: string;
  company_name?: string;
  location?: string;
  description?: string;
  url?: string;
  remote?: boolean;
  tags?: string[];
  created_at?: number;
};

export async function fetchArbeitnowJobs(): Promise<NormalizedExternalJob[]> {
  const res = await fetch(ARBEITNOW_API, {
    headers: { Accept: "application/json" },
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Arbeitnow API failed: ${res.status}`);
  }

  const data = (await res.json()) as { data?: ArbeitnowJob[] };
  const items = Array.isArray(data.data) ? data.data : [];

  return items
    .map((job): NormalizedExternalJob | null => {
      const externalId = asString(job.slug);
      const title = asString(job.title);
      const company = asString(job.company_name);
      if (!externalId || !title || !company) return null;

      const sourceUrl = asString(job.url);
      const category = Array.isArray(job.tags) ? job.tags.join(", ") : null;

      return {
        source: ExternalJobSource.ARBEITNOW,
        externalId,
        title,
        company,
        location: asString(job.location),
        remote: job.remote !== false,
        category: category || null,
        salary: null,
        descriptionHtml: asString(job.description),
        applyUrl: sourceUrl,
        sourceUrl,
        postedAt: parseDate(job.created_at),
        rawData: toRawData(job),
      };
    })
    .filter((j): j is NormalizedExternalJob => j !== null);
}
