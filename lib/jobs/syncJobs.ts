import { ExternalJobSource, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { fetchArbeitnowJobs } from "./sources/arbeitnow";
import { fetchJobicyJobs } from "./sources/jobicy";
import { fetchRemotiveJobs } from "./sources/remotive";
import { fetchRemoteOkJobs } from "./sources/remoteok";
import type { JobSourceFetchResult, NormalizedExternalJob } from "./types";

const SOURCE_FETCHERS: Record<
  ExternalJobSource,
  () => Promise<NormalizedExternalJob[]>
> = {
  [ExternalJobSource.REMOTIVE]: fetchRemotiveJobs,
  [ExternalJobSource.JOBICY]: fetchJobicyJobs,
  [ExternalJobSource.REMOTEOK]: fetchRemoteOkJobs,
  [ExternalJobSource.ARBEITNOW]: fetchArbeitnowJobs,
};

export type SyncJobsResult = {
  totalFetched: number;
  totalUpserted: number;
  perSourceCounts: Record<string, number>;
  failedSources: string[];
};

async function fetchFromSource(
  source: ExternalJobSource
): Promise<JobSourceFetchResult> {
  try {
    const jobs = await SOURCE_FETCHERS[source]();
    return { source, jobs };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return { source, jobs: [], error: message };
  }
}

export async function syncExternalJobs(): Promise<SyncJobsResult> {
  const sources = Object.values(ExternalJobSource);
  const results = await Promise.all(sources.map(fetchFromSource));

  const perSourceCounts: Record<string, number> = {};
  const failedSources: string[] = [];
  let totalFetched = 0;
  let totalUpserted = 0;

  for (const result of results) {
    perSourceCounts[result.source] = result.jobs.length;
    totalFetched += result.jobs.length;

    if (result.error) {
      failedSources.push(result.source);
      continue;
    }

    for (const job of result.jobs) {
      const rawData = job.rawData
        ? (job.rawData as Prisma.InputJsonValue)
        : undefined;

      await prisma.externalJob.upsert({
        where: {
          source_externalId: {
            source: job.source,
            externalId: job.externalId,
          },
        },
        create: {
          source: job.source,
          externalId: job.externalId,
          title: job.title,
          company: job.company,
          location: job.location,
          remote: job.remote,
          category: job.category,
          salary: job.salary,
          descriptionHtml: job.descriptionHtml,
          applyUrl: job.applyUrl,
          sourceUrl: job.sourceUrl,
          postedAt: job.postedAt,
          rawData,
        },
        update: {
          title: job.title,
          company: job.company,
          location: job.location,
          remote: job.remote,
          category: job.category,
          salary: job.salary,
          descriptionHtml: job.descriptionHtml,
          applyUrl: job.applyUrl,
          sourceUrl: job.sourceUrl,
          postedAt: job.postedAt,
          rawData,
        },
      });
      totalUpserted += 1;
    }
  }

  return {
    totalFetched,
    totalUpserted,
    perSourceCounts,
    failedSources,
  };
}
