import { ExternalJobSource } from "@prisma/client";
import { asString, parseDate, toRawData } from "../normalize";
import type { NormalizedExternalJob } from "../types";

const REMOTIVE_API = "https://remotive.com/api/remote-jobs";

type RemotiveJob = {
  id?: number | string;
  url?: string;
  title?: string;
  company_name?: string;
  category?: string;
  candidate_required_location?: string;
  salary?: string;
  description?: string;
  publication_date?: string;
  job_type?: string;
};

export async function fetchRemotiveJobs(): Promise<NormalizedExternalJob[]> {
  const res = await fetch(REMOTIVE_API, {
    headers: { Accept: "application/json" },
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Remotive API failed: ${res.status}`);
  }

  const data = (await res.json()) as { jobs?: RemotiveJob[] };
  const items = Array.isArray(data.jobs) ? data.jobs : [];

  return items
    .map((job): NormalizedExternalJob | null => {
      const externalId = asString(job.id);
      const title = asString(job.title);
      const company = asString(job.company_name);
      if (!externalId || !title || !company) return null;

      const sourceUrl = asString(job.url);
      return {
        source: ExternalJobSource.REMOTIVE,
        externalId,
        title,
        company,
        location: asString(job.candidate_required_location),
        remote: true,
        category: asString(job.category),
        salary: asString(job.salary),
        descriptionHtml: asString(job.description),
        applyUrl: sourceUrl,
        sourceUrl,
        postedAt: parseDate(job.publication_date),
        rawData: toRawData(job),
      };
    })
    .filter((j): j is NormalizedExternalJob => j !== null);
}
