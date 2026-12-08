import type { ExternalJobSource } from "@prisma/client";

export type NormalizedExternalJob = {
  source: ExternalJobSource;
  externalId: string;
  title: string;
  company: string;
  location: string | null;
  remote: boolean;
  category: string | null;
  salary: string | null;
  descriptionHtml: string | null;
  applyUrl: string | null;
  sourceUrl: string | null;
  postedAt: Date | null;
  rawData: Record<string, unknown> | null;
};

export type JobSourceFetchResult = {
  source: ExternalJobSource;
  jobs: NormalizedExternalJob[];
  error?: string;
};
