"use client";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface JobDetailsMessageProps {
  job: any;
  isOwnMessage?: boolean;
}

export default function JobDetailsMessage({ job, isOwnMessage = false }: JobDetailsMessageProps) {
  const engagement = job?.engagementModel || "";
  const budget = engagement === "FIXED" ? job?.budgetFixedAmount : job?.hourlyMaxRate;
  const skills: string[] = Array.isArray(job?.skills) ? job.skills : [];
  const deliverables: string[] = Array.isArray(job?.deliverables) ? job.deliverables : [];

  return (
    <Card className={`max-w-xl ${isOwnMessage ? "ml-auto" : "mr-auto"} border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100`}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Project Details</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {job?.title && <div className="text-sm font-medium text-gray-900">{job.title}</div>}
        {job?.description && (
          <div className="text-sm text-gray-700 whitespace-pre-wrap">{job.description}</div>
        )}

        <div className="flex flex-wrap gap-2 text-xs text-gray-700">
          {engagement && <Badge variant="outline">{engagement}</Badge>}
          {typeof budget === "number" && <Badge variant="secondary">Budget: ₹{budget}</Badge>}
          {job?.expectedDuration && <Badge variant="outline">Duration: {job.expectedDuration}</Badge>}
          {job?.timeZonePref && <Badge variant="outline">TZ: {job.timeZonePref}</Badge>}
        </div>

        {skills.length > 0 && (
          <div className="space-y-1">
            <div className="text-xs font-semibold text-gray-800">Skills</div>
            <div className="flex flex-wrap gap-1.5">
              {skills.slice(0, 12).map((s) => (
                <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
              ))}
            </div>
          </div>
        )}

        {deliverables.length > 0 && (
          <div className="space-y-1">
            <div className="text-xs font-semibold text-gray-800">Deliverables</div>
            <ul className="list-disc list-inside text-xs text-gray-700">
              {deliverables.slice(0, 6).map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}


