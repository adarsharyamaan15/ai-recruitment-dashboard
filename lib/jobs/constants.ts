import { ExternalJobSource } from "@prisma/client";

export const SOURCE_LABELS: Record<ExternalJobSource, string> = {
  [ExternalJobSource.REMOTIVE]: "Remotive",
  [ExternalJobSource.JOBICY]: "Jobicy",
  [ExternalJobSource.REMOTEOK]: "Remote OK",
  [ExternalJobSource.ARBEITNOW]: "Arbeitnow",
};

export const JOBS_PAGE_SIZE = 12;
