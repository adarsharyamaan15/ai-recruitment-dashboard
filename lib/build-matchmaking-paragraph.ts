/**
 * Merge structured intake (e.g. from signup localStorage) into one paragraph for quick match.
 */
export function buildParagraphFromStoredIntake(raw: Record<string, unknown>): string {
  const lines: string[] = [];

  const push = (label: string, value: unknown) => {
    if (typeof value !== "string") return;
    const t = value.trim();
    if (!t) return;
    lines.push(label ? `${label}: ${t}` : t);
  };

  push("", raw.projectDescription);
  push("Goals", raw.primaryGoals);
  push("Target audience", raw.targetAudience);
  push("Tech / tools", raw.techStack);
  push("Constraints", raw.constraints);
  push("Timeline", raw.endDate);
  push("Budget", raw.budget ?? raw.budgetInr);

  const domain = typeof raw.domain === "string" ? raw.domain.trim() : "";
  if (domain && domain !== "general") {
    lines.unshift(`Domain focus: ${domain}.`);
  }

  return lines.join("\n\n").trim();
}
