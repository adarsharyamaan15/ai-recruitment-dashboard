"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Briefcase, IndianRupee, Tag, Building2, User } from "lucide-react";

export default function ReviewJobPage() {
  const params = useParams();
  const id = params?.id as string;
  const router = useRouter();
  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/jobs/${id}`);
        if (res.ok) {
          const j = await res.json();
          if (active) setJob(j);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  async function publish() {
    setPublishing(true);
    try {
      const res = await fetch(`/api/jobs/${id}/publish`, { method: "POST" });
      if (res.ok) {
        router.push("/consumer-dashboard/jobs");
      }
    } finally {
      setPublishing(false);
    }
  }

  if (loading) return <div className="container mx-auto px-4 py-6">Loading…</div>;
  if (!job) return <div className="container mx-auto px-4 py-6">Not found</div>;

  const preferredSkills = Array.isArray(job.preferredSkills) ? job.preferredSkills : (Array.isArray(job.skills) ? job.skills : []);

  return (
    <div className="container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <Card className="rounded-2xl border border-purple-100 bg-gradient-to-b from-purple-50/50 to-white">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-2xl">{job.title || 'Untitled draft'}</CardTitle>
                <div className="mt-1 text-gray-600">{job.category}</div>
              </div>
              <Badge variant="secondary">{job.status}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Description */}
            <div className="space-y-2">
              <div className="font-semibold text-gray-900">Job Description</div>
              <p className="text-gray-800 whitespace-pre-wrap">{job.description || '—'}</p>
            </div>

            {/* Preferred Skills */}
            {preferredSkills.length > 0 && (
              <div className="space-y-2">
                <div className="font-semibold text-gray-900">Preferred Skills</div>
                <div className="flex flex-wrap gap-2">
                  {preferredSkills.map((s: string) => (
                    <span key={s} className="inline-flex items-center gap-1 text-sm px-3 py-1 rounded-full bg-white border text-gray-700">
                      <Tag className="h-3 w-3" />{s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Meta Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
              <div className="flex items-start gap-3">
                <IndianRupee className="h-5 w-5 text-gray-500 mt-0.5" />
                <div>
                  <div className="font-medium text-gray-900">Compensation</div>
                  <div className="text-sm text-gray-700">
                    {job.compensationMin && job.compensationMax 
                      ? `₹${job.compensationMin.toLocaleString()} - ₹${job.compensationMax.toLocaleString()} per annum`
                      : '—'}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-gray-500 mt-0.5" />
                <div>
                  <div className="font-medium text-gray-900">Location</div>
                  <div className="text-sm text-gray-700">{job.location || '—'}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <User className="h-5 w-5 text-gray-500 mt-0.5" />
                <div>
                  <div className="font-medium text-gray-900">Years of Experience</div>
                  <div className="text-sm text-gray-700">{job.yearsOfExperience ? `${job.yearsOfExperience} years` : '—'}</div>
                </div>
              </div>
              {job.aboutCompany && (
                <div className="flex items-start gap-3">
                  <Building2 className="h-5 w-5 text-gray-500 mt-0.5" />
                  <div>
                    <div className="font-medium text-gray-900">About Company</div>
                    <div className="text-sm text-gray-700 line-clamp-2">{job.aboutCompany}</div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
      <div className="space-y-4">
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>Summary</CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-2">
            <div><strong>Status:</strong> {job.status}</div>
            <div><strong>Category:</strong> {job.category || '—'}</div>
            <div><strong>Compensation:</strong> {job.compensationMin && job.compensationMax ? `₹${job.compensationMin.toLocaleString()}-${job.compensationMax.toLocaleString()}/year` : '—'}</div>
            <div><strong>Location:</strong> {job.location || '—'}</div>
            <div><strong>Experience:</strong> {job.yearsOfExperience ? `${job.yearsOfExperience} years` : '—'}</div>
            <div><strong>Skills:</strong> {preferredSkills.length} preferred skills</div>
          </CardContent>
        </Card>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => router.back()}>Back</Button>
          <Button variant="outline" onClick={() => router.push(`/consumer-dashboard/jobs/post?draftId=${id}`)}>Edit Draft</Button>
          <Button onClick={publish} disabled={publishing}>Publish Job</Button>
        </div>
      </div>
    </div>
  );
}
