import { prisma } from "@/lib/prisma";
import { syncExternalJobs } from "./syncJobs";

const STALE_MS = 6 * 60 * 60 * 1000; // 6 hours — aligns with public API guidance

let syncInFlight: Promise<void> | null = null;

/**
 * Ensures external API jobs exist in the database.
 * Syncs when empty or stale; dedupes concurrent sync requests.
 */
export async function ensureExternalJobsSynced(): Promise<void> {
  const [count, latest] = await Promise.all([
    prisma.externalJob.count(),
    prisma.externalJob.findFirst({
      orderBy: { updatedAt: "desc" },
      select: { updatedAt: true },
    }),
  ]);

  const isStale =
    !latest || Date.now() - latest.updatedAt.getTime() > STALE_MS;
  const needsSync = count === 0 || isStale;

  if (!needsSync) return;

  if (syncInFlight) {
    await syncInFlight;
    return;
  }

  syncInFlight = syncExternalJobs()
    .then(() => undefined)
    .catch((error) => {
      console.error("Background external jobs sync failed", error);
    })
    .finally(() => {
      syncInFlight = null;
    });

  // Block when empty so first visitors see listings
  if (count === 0) {
    await syncInFlight;
  }
}
