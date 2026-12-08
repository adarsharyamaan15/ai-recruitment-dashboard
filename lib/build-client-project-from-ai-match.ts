import type { QueryInsights } from "@/types/ai-matchmaking";
import type { AiMatchResultSnapshot } from "@/types/ai-match-session";

function firstLine(text: string, maxLen: number): string {
  const line = text.split(/[.\n]/)[0]?.trim() || text.trim();
  if (line.length <= maxLen) return line || "AI match project";
  return `${line.slice(0, maxLen - 1)}…`;
}

function pickStringForm(fd: Record<string, unknown> | undefined, key: string): string | undefined {
  if (!fd) return undefined;
  const v = fd[key];
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

/** `yyyy-mm-dd` for `<input type="date" />`, or empty. */
export function dateInputFromUnknown(value: unknown): string {
  if (value == null) return "";
  const s = typeof value === "string" ? value.trim() : "";
  if (!s) return "";
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

function parseOptionalDate(value: string | null | undefined): Date | null {
  if (value == null || typeof value !== "string" || !value.trim()) return null;
  const d = new Date(value.trim());
  return Number.isNaN(d.getTime()) ? null : d;
}

export type ClientProjectCreateFromSnapshotInput = {
  snapshot: AiMatchResultSnapshot;
  /** Required: one positive whole number (e.g. INR), from the user. */
  budget: number;
  startDate?: string | null;
  endDate?: string | null;
};

/**
 * Maps an AI match snapshot into ClientProject `create` data (Prisma).
 */
export function buildClientProjectDataFromAiMatchSnapshot(
  input: ClientProjectCreateFromSnapshotInput
) {
  const { snapshot, budget, startDate, endDate } = input;
  const brief = snapshot.mergedBrief?.trim() || "";
  const insights: QueryInsights = snapshot.queryInsights;
  const fd = snapshot.formData;

  const titleBase = firstLine(brief, 72);
  const title = `${titleBase} · AI match`;

  const summary = insights.summary?.trim() || "";
  const description =
    summary.length > 0 ? summary.slice(0, 4000) : brief.slice(0, 4000) || titleBase;

  const deliverables =
    Array.isArray(insights.suggestedDeliverables) &&
    insights.suggestedDeliverables.length > 0
      ? insights.suggestedDeliverables
          .map((d) => d.trim())
          .filter(Boolean)
          .slice(0, 24)
      : undefined;

  const techStack =
    insights.detectedThemes?.length > 0
      ? insights.detectedThemes.join(", ").slice(0, 2000)
      : undefined;

  const constraintsParts: string[] = [];
  if (insights.marketAnalysis?.trim()) {
    constraintsParts.push(insights.marketAnalysis.trim());
  }
  if (insights.marketTrends?.length) {
    constraintsParts.push(`Trends: ${insights.marketTrends.slice(0, 8).join(" · ")}`);
  }
  const constraints =
    constraintsParts.length > 0 ? constraintsParts.join("\n\n").slice(0, 4000) : undefined;

  if (typeof budget !== "number" || !Number.isFinite(budget) || budget <= 0) {
    throw new Error("Client project budget must be a positive number");
  }
  const budgetAmount = Math.min(Math.round(budget), 9_999_999_999);
  /** Prisma `budget` is String; store digits only (one fixed amount). */
  const budgetStr = String(budgetAmount);

  const start =
    parseOptionalDate(startDate) ?? parseOptionalDate(pickStringForm(fd, "startDate"));
  const end =
    parseOptionalDate(endDate) ?? parseOptionalDate(pickStringForm(fd, "endDate"));

  const domains = insights.inferredDomain ? [insights.inferredDomain] : [];

  return {
    title: title.slice(0, 120),
    description,
    projectDescription: brief.slice(0, 12000) || description,
    deliverables: deliverables as unknown as object | undefined,
    primaryGoals: summary || description.slice(0, 2000),
    targetAudience: pickStringForm(fd, "targetAudience"),
    techStack,
    constraints,
    links: pickStringForm(fd, "links"),
    companyName: pickStringForm(fd, "companyName"),
    companyRole: pickStringForm(fd, "companyRole"),
    companyWebsite: pickStringForm(fd, "companyWebsite"),
    companyStage: pickStringForm(fd, "companyStage"),
    serviceType: insights.suggestedEngagement?.trim() || pickStringForm(fd, "serviceType"),
    startDate: start,
    endDate: end,
    budget: budgetStr,
    domains,
    domain: domains[0] ?? null,
    roles: [] as string[],
  };
}
