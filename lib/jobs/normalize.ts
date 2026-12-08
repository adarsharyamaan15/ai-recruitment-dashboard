import type { NormalizedExternalJob } from "./types";

export function asString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  return s.length > 0 ? s : null;
}

export function parseDate(value: unknown): Date | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") {
    const ms = value > 1e12 ? value : value * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function buildSalary(parts: Array<string | null | undefined>): string | null {
  const joined = parts.filter(Boolean).join(" ").trim();
  return joined.length > 0 ? joined : null;
}

export function sanitizeHtml(html: string | null): string | null {
  if (!html) return null;
  return html;
}

export function toRawData(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object") return null;
  return value as Record<string, unknown>;
}

export function dedupeNormalized(jobs: NormalizedExternalJob[]): NormalizedExternalJob[] {
  const seen = new Set<string>();
  return jobs.filter((job) => {
    const key = `${job.source}:${job.externalId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
