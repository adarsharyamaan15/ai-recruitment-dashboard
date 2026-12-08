import { sanitizeJobHtml } from "@/lib/jobs/sanitizeHtml";

type JobDescriptionProps = {
  html: string | null;
  className?: string;
};

export function JobDescription({ html, className }: JobDescriptionProps) {
  if (!html) {
    return (
      <p className="text-sm text-zinc-400">
        No description available for this listing.
      </p>
    );
  }

  const safe = sanitizeJobHtml(html);

  return (
    <div
      className={`prose prose-invert prose-sm max-w-none prose-headings:text-white prose-p:text-zinc-300 prose-a:text-cyan-300 prose-li:text-zinc-300 ${className ?? ""}`}
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
}
