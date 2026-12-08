"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, Plus, MapPin, Briefcase, IndianRupee, Tag } from "lucide-react";
import { useRouter } from "next/navigation";

export default function DraftJobsPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    const res = await fetch(`/api/jobs?mine=true&status=DRAFT`);
    const data = res.ok ? await res.json() : [];
    setJobs(data);
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    (async () => {
      const res = await fetch(`/api/jobs?mine=true&status=DRAFT`);
      const data = res.ok ? await res.json() : [];
      if (active) {
        setJobs(data);
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  async function publishJob(id: string) {
    if (!confirm("Publish this job?")) return;
    await fetch(`/api/jobs/${id}/publish`, { method: "POST" });
    await refresh();
  }

  async function deleteJob(id: string) {
    if (!confirm("Delete this draft? This cannot be undone.")) return;
    await fetch(`/api/jobs/${id}`, { method: "DELETE" });
    await refresh();
  }

  return (
    <div className="container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">Job Drafts</h1>
          <p className="text-gray-600">Continue editing and publish when ready</p>
        </div>
        <span className="px-3 py-1 rounded-full bg-violet-50 text-violet-700 text-sm border border-violet-200">{jobs.length} Drafts</span>
      </div>
      <div>
        <Button variant="outline" onClick={() => router.back()}>Back</Button>
      </div>
      {loading ? (
        <div>Loading…</div>
      ) : jobs.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/30 p-10 flex flex-col items-center justify-center text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center">
            <FileText className="h-7 w-7 text-gray-400" />
          </div>
          <div className="space-y-1">
            <div className="font-medium text-gray-900">No drafts saved</div>
            <div className="text-sm text-gray-600">Create a draft now and publish whenever you're ready.</div>
          </div>
          <Button onClick={() => (window.location.href = "/consumer-dashboard/jobs/post")}>
            <Plus className="h-4 w-4 mr-2" /> Create a Draft
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {jobs.map((j) => {
            const budget = j.engagementModel === "FIXED"
              ? (j.budgetFixedAmount ? `₹${j.budgetFixedAmount}` : "—")
              : ((j.hourlyMinRate||j.hourlyMaxRate) ? `₹${j.hourlyMinRate||0}–₹${j.hourlyMaxRate||0}/hr` : "—");
            const skills = Array.isArray(j.skills) ? j.skills.slice(0,6) : [];
            return (
              <Card key={j.id} className="rounded-2xl border border-violet-100 bg-gradient-to-b from-violet-50/60 to-white shadow-sm">
                <CardContent className="p-6 space-y-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-2xl font-bold tracking-tight">{j.title || 'Untitled draft'}</div>
                      <div className="mt-1 text-lg text-gray-600">{j.category || '—'}</div>
                    </div>
                    <Badge variant="secondary">Draft</Badge>
                  </div>

                  {/* Basics */}
                  <div className="space-y-1">
                    <div className="font-semibold text-gray-900">Basics</div>
                    <div className="text-gray-700">{j.description || '—'}</div>
                    <div className="flex flex-wrap items-center gap-6 text-gray-700 pt-1">
                      <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4" /> {j.location || 'Remote / Flexible'}</span>
                      <span className="inline-flex items-center gap-2"><Briefcase className="h-4 w-4" /> {j.projectType || '—'}</span>
                      <span className="inline-flex items-center gap-2"><IndianRupee className="h-4 w-4" /> {budget}</span>
                    </div>
                    <div className="text-gray-700">Category: {j.category || '—'}</div>
                    <div className="text-gray-700">Seniority: {j.seniority || '—'}</div>
                  </div>

                  {/* Scope & Skills */}
                  <div className="space-y-2">
                    <div className="font-semibold text-gray-900">Scope & Skills</div>
                    {Array.isArray(j.deliverables) && j.deliverables.length>0 ? (
                      <ul className="list-disc list-inside text-gray-700">
                        {j.deliverables.map((d: string) => (<li key={d}>{d}</li>))}
                      </ul>
                    ) : (<div className="text-gray-500">No deliverables added</div>)}
                    {skills.length>0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {skills.map((s: string) => (
                          <span key={s} className="inline-flex items-center gap-1 text-sm px-3 py-1 rounded-full bg-white border text-gray-700"><Tag className="h-3 w-3" />{s}</span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Budget & Timing */}
                  <div className="space-y-1">
                    <div className="font-semibold text-gray-900">Budget & Timing</div>
                    <div className="text-gray-700">Engagement: {j.engagementModel || '—'}</div>
                    <div className="text-gray-700">Expected Duration: {j.expectedDuration || '—'}</div>
                    <div className="text-gray-700">Scope Size: {j.scopeSize || '—'}</div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <Link href={`/consumer-dashboard/jobs/post?draftId=${j.id}`}><Button size="sm">Edit</Button></Link>
                    <Button size="sm" variant="outline" onClick={() => publishJob(j.id)}>Publish</Button>
                    <Button size="sm" variant="destructive" onClick={() => deleteJob(j.id)}>Delete</Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}


