const MONTH_LABELS: string[] = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * Format a date into "Mon D YYYY" (e.g. "Jan 5 2023").
 * Accepts ISO strings, "YYYY-MM", or Date objects.
 * Falls back to the original string if parsing fails.
 */
export function formatMonthDayYear(
  input: string | Date | null | undefined
): string {
  if (!input) return "";

  // Normalize to string where needed
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return "";
    const month = MONTH_LABELS[input.getMonth()] ?? "";
    const day = input.getDate();
    const year = input.getFullYear();
    if (!month || !year) return "";
    return `${month} ${day} ${year}`;
  }

  const value = String(input).trim();
  if (!value) return "";

  // Handle "YYYY-MM" (from <input type="month" />)
  if (/^\d{4}-\d{2}$/.test(value)) {
    const [yearStr, monthStr] = value.split("-");
    const year = Number(yearStr);
    const monthIndex = Number(monthStr) - 1;
    if (!Number.isFinite(year) || monthIndex < 0 || monthIndex > 11) {
      return value;
    }
    const month = MONTH_LABELS[monthIndex] ?? "";
    if (!month) return value;
    // Default day to 1 when only year and month are known
    return `${month} 1 ${year}`;
  }

  // Fallback: try to parse as generic date string
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  const month = MONTH_LABELS[parsed.getMonth()] ?? "";
  const day = parsed.getDate();
  const year = parsed.getFullYear();
  if (!month || !year) return value;

  return `${month} ${day} ${year}`;
}














