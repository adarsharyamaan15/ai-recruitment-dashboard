import type { LucideIcon } from "lucide-react";

type JobDetailMetaRowProps = {
  icon: LucideIcon;
  label: string;
  value: string;
  iconClassName?: string;
};

export function JobDetailMetaRow({
  icon: Icon,
  label,
  value,
  iconClassName = "text-zinc-400",
}: JobDetailMetaRowProps) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconClassName}`} />
      <div className="min-w-0">
        <p className="text-xs text-zinc-500">{label}</p>
        <p className="font-medium text-white break-words">{value}</p>
      </div>
    </div>
  );
}
