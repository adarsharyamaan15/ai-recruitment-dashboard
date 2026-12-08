/**
 * Minimal HTML sanitization for third-party job descriptions.
 * Prefer a dedicated library if requirements grow (e.g. DOMPurify).
 */
export function sanitizeJobHtml(html: string): string {
  let safe = html;
  safe = safe.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "");
  safe = safe.replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "");
  safe = safe.replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  safe = safe.replace(/javascript:/gi, "");
  return safe;
}
