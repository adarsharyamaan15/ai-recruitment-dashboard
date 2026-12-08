/**
 * Maps raw hybrid scores (0–1) to a user-facing match % in a high, encouraging band.
 */
export function matchPercentForDisplay(rawScore0to1: number): number {
  const t = Math.min(1, Math.max(0, rawScore0to1));
  return Math.min(99, Math.max(90, Math.round(90 + 9 * Math.pow(t, 0.72))));
}
