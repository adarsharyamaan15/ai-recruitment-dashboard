/**
 * Detects when the user wants to save the current AI match as a project (typed in the composer).
 */
const SAVE_AS_PROJECT_REGEXES: RegExp[] = [
  /turn\s+(?:this|it|that)\s+into\s+a\s+project(?:\s+for\s+me)?/i,
  /save\s+(?:this|it)\s+as\s+a\s+project/i,
  /make\s+(?:this|it)\s+a\s+project/i,
  /create\s+a\s+project\s+(?:from\s+this|for\s+me)/i,
  /save\s+this\s+match\s+as\s+a\s+project/i,
  /save\s+it\s+to\s+my\s+work/i,
];

export function matchesSaveAsProjectIntent(text: string): boolean {
  const t = text.trim();
  if (t.length < 10) return false;
  return SAVE_AS_PROJECT_REGEXES.some((re) => re.test(t));
}
