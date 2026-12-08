import { ExternalJobSource } from "@prisma/client";
import { asString, buildSalary, parseDate, toRawData } from "../normalize";
import type { NormalizedExternalJob } from "../types";

const JOBICY_API = "https://jobicy.com/api/v2/remote-jobs";

type JobicyJob = {
  id?: number | string;
  url?: string;
  jobTitle?: string;
  companyName?: string;
  jobGeo?: string;
  jobIndustry?: string[];
  jobDescription?: string;
  pubDate?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  salaryPeriod?: string;
};

export async function fetchJobicyJobs(): Promise<NormalizedExternalJob[]> {
  const res = await fetch(JOBICY_API, {
    headers: { Accept: "application/json" },
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Jobicy API failed: ${res.status}`);
  }

  const data = (await res.json()) as { jobs?: JobicyJob[] };
  const items = Array.isArray(data.jobs) ? data.jobs : [];

  return items
    .map((job): NormalizedExternalJob | null => {
      const externalId = asString(job.id);
      const title = asString(job.jobTitle);
      const company = asString(job.companyName);
      if (!externalId || !title || !company) return null;

      const sourceUrl = asString(job.url);
      const category = Array.isArray(job.jobIndustry)
        ? job.jobIndustry.map(String).join(", ")
        : null;

      const salary = buildSalary([
        job.salaryMin != null && job.salaryMax != null
          ? `${job.salaryMin}–${job.salaryMax}`
          : job.salaryMin != null
            ? String(job.salaryMin)
            : null,
        job.salaryCurrency,
        job.salaryPeriod,
      ]);

      return {
        source: ExternalJobSource.JOBICY,
        externalId,
        title,
        company,
        location: asString(job.jobGeo),
        remote: true,
        category: category || null,
        salary,
        descriptionHtml: asString(job.jobDescription),
        applyUrl: sourceUrl,
        sourceUrl,
        postedAt: parseDate(job.pubDate),
        rawData: toRawData(job),
      };
    })
    .filter((j): j is NormalizedExternalJob => j !== null);
}
