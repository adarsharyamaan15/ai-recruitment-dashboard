/**
 * Date-only helpers for `<input type="date">` using the user's local calendar.
 */

/** Today at local midnight. */
export function startOfTodayLocal(): Date {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return t;
}

/** `yyyy-mm-dd` for a local calendar date. */
export function toLocalDateInputString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayLocalDateInputString(): string {
  return toLocalDateInputString(startOfTodayLocal());
}

/** Parse `yyyy-mm-dd` as a local date; invalid calendar days return null. */
export function parseLocalDateInput(value: string): Date | null {
  const t = value.trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (!m) return null;
  const y = parseInt(m[1], 10);
  const mo = parseInt(m[2], 10) - 1;
  const d = parseInt(m[3], 10);
  const dt = new Date(y, mo, d);
  if (
    dt.getFullYear() !== y ||
    dt.getMonth() !== mo ||
    dt.getDate() !== d
  ) {
    return null;
  }
  dt.setHours(0, 0, 0, 0);
  return dt;
}

/** Compare two `yyyy-mm-dd` strings (valid format). Returns negative if a < b. */
export function compareDateInputStrings(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export type ProjectScheduleDateValidation =
  | { ok: true; startYmd: string | null; endYmd: string | null }
  | { ok: false; message: string };

export type ValidateProjectScheduleOptions = {
  /**
   * When true (default), start/end cannot be before the viewer's local today.
   * Use false on the server where "today" is ambiguous across time zones.
   */
  enforceNotPast?: boolean;
};

/**
 * Validates optional start/end for AI match → project (end ≥ start; optional “not past”).
 */
export function validateProjectScheduleDates(
  input: {
    startDate: string | null | undefined;
    endDate: string | null | undefined;
  },
  options?: ValidateProjectScheduleOptions
): ProjectScheduleDateValidation {
  const enforceNotPast = options?.enforceNotPast !== false;
  const today = todayLocalDateInputString();
  const sRaw = input.startDate?.trim() ?? "";
  const eRaw = input.endDate?.trim() ?? "";
  const s = sRaw || null;
  const e = eRaw || null;

  if (s) {
    if (!parseLocalDateInput(s)) {
      return { ok: false, message: "Invalid start date." };
    }
    if (enforceNotPast && compareDateInputStrings(s, today) < 0) {
      return { ok: false, message: "Start date cannot be in the past." };
    }
  }
  if (e) {
    if (!parseLocalDateInput(e)) {
      return { ok: false, message: "Invalid end date." };
    }
    if (enforceNotPast && compareDateInputStrings(e, today) < 0) {
      return { ok: false, message: "End date cannot be in the past." };
    }
  }
  if (s && e && compareDateInputStrings(e, s) < 0) {
    return { ok: false, message: "End date cannot be before start date." };
  }

  return { ok: true, startYmd: s, endYmd: e };
}
