"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, Plus, MapPin, Briefcase, IndianRupee, Tag, Clock } from "lucide-react";
import { useRouter } from "next/navigation";

export default function ActiveJobsPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    (async () => {
      const res = await fetch(`/api/jobs?mine=true&status=ACTIVE`);
      const data = res.ok ? await res.json() : [];
      if (active) {
        setJobs(data);
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  return (
    <div className="container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">Active Jobs</h1>
          <p className="text-gray-600">Manage your published job listings</p>
        </div>
        <span className="px-3 py-1 rounded-full bg-pink-50 text-pink-700 text-sm border border-pink-200">{jobs.length} Active</span>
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
            <div className="font-medium text-gray-900">No active jobs</div>
            <div className="text-sm text-gray-600">Post a job to start receiving proposals.</div>
          </div>
          <Button onClick={() => (window.location.href = "/consumer-dashboard/jobs/post")}>
            <Plus className="h-4 w-4 mr-2" /> Post a Job
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {jobs.map((j) => {
            const compensation = j.compensationMin && j.compensationMax
              ? `₹${j.compensationMin.toLocaleString()}–₹${j.compensationMax.toLocaleString()}/year`
              : j.compensationMin
              ? `₹${j.compensationMin.toLocaleString()}+/year`
              : "—";
            const preferredSkills = Array.isArray(j.preferredSkills) ? j.preferredSkills : (Array.isArray(j.skills) ? j.skills : []);
            const skills = preferredSkills.slice(0,6);
            return (
              <Card key={j.id} className="rounded-2xl border border-pink-100 bg-gradient-to-b from-pink-50/60 to-white shadow-sm">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-2xl font-bold tracking-tight">{j.title || 'Untitled role'}</div>
                      <div className="mt-1 text-lg text-gray-600">{j.category} {j.subcategory ? `/ ${j.subcategory}` : ''}</div>
                    </div>
                    <Badge variant="secondary">Active</Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-6 text-gray-700">
                    {j.postedAt && (
                      <span className="inline-flex items-center gap-2"><Clock className="h-4 w-4" /> Posted {new Date(j.postedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                    )}
                    {j.location && (
                      <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4" /> {j.location}</span>
                    )}
                    {j.yearsOfExperience && (
                      <span className="inline-flex items-center gap-2"><Briefcase className="h-4 w-4" /> {j.yearsOfExperience} years exp.</span>
                    )}
                    <span className="inline-flex items-center gap-2"><IndianRupee className="h-4 w-4" /> {compensation}</span>
                  </div>
                  <hr className="border-gray-200" />
                  <p className="text-base text-gray-800">{(j.description || '').slice(0,140)}{(j.description && j.description.length>140)?'…':''}</p>
                  {skills.length>0 && (
                    <div className="flex flex-wrap gap-2">
                      {skills.map((s: string) => (
                        <span key={s} className="inline-flex items-center gap-1 text-sm px-3 py-1 rounded-full bg-white border text-gray-700"><Tag className="h-3 w-3" />{s}</span>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2 pt-2">
                    <Link href={`/consumer-dashboard/jobs/${j.id}`}><Button size="sm" variant="outline">View</Button></Link>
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


