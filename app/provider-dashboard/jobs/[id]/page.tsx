"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Tag, IndianRupee, Shield, Globe, Paperclip, MapPin, User, Building2, Clock } from "lucide-react";

export default function JobDetailsForExpertPage() {
  const params = useParams();
  const id = params?.id as string;
  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [coverLetter, setCoverLetter] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [ndaAccepted, setNdaAccepted] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [applyOpen, setApplyOpen] = useState(false);
  const [bidAmount, setBidAmount] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await fetch(`/api/jobs/${id}`);
      const data = res.ok ? await res.json() : null;
      if (active) {
        setJob(data);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  async function apply() {
    if (coverLetter.length < 50) return;
    if (job?.ndaRequired && !ndaAccepted) return;
    setSubmitting(true);
    try {
      // Use FormData to properly send files
      const formData = new FormData();
      formData.append("coverLetter", coverLetter);
      formData.append("ndaAccepted", ndaAccepted ? "true" : "false");
      if (bidAmount) {
        formData.append("bidAmount", bidAmount);
      }
      
      // Handle file uploads
      if (Array.isArray(attachments) && attachments.length > 0) {
        const file = attachments[0];
        if (file instanceof File) {
          formData.append("file", file);
        }
      }

      const res = await fetch(`/api/jobs/${id}/apply`, {
        method: "POST",
        body: formData, // FormData automatically sets Content-Type with boundary
      });
      if (res.ok) {
        setApplyOpen(false);
        const btn = document.getElementById('applyBtn');
        if (btn) { btn.textContent = 'Applied'; btn.setAttribute('data-applied','true'); }
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="container mx-auto px-4 py-6 text-white">Loading…</div>;
  if (!job) return <div className="container mx-auto px-4 py-6 text-white">Not found</div>;

  const preferredSkills = Array.isArray(job.preferredSkills) ? job.preferredSkills : (Array.isArray(job.skills) ? job.skills : []);
  const compensation = job.compensationMin && job.compensationMax 
    ? `₹${job.compensationMin.toLocaleString()} - ₹${job.compensationMax.toLocaleString()} per annum`
    : job.compensationMin
    ? `₹${job.compensationMin.toLocaleString()}+ per annum`
    : "Compensation not specified";

  return (
    <div className="container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header band with Apply */}
      <div className="rounded-2xl border border-violet-500/40 bg-violet-950/60 px-4 py-3 flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white">{job.title}</h1>
          <p className="text-sm text-violet-100">
            {job.category}{job.subcategory? ` / ${job.subcategory}`: ''}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-zinc-300">
            {job.postedAt && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />Posted {new Date(job.postedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </span>
            )}
            {job.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" />{job.location}
              </span>
            )}
            {job.yearsOfExperience && (
              <span className="inline-flex items-center gap-1">
                <User className="h-3 w-3" />{job.yearsOfExperience} years experience
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Globe className="h-3 w-3" />{job.visibility}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button id="applyBtn" className="rounded-full bg-violet-600 hover:bg-violet-700 text-white data-[applied=true]:bg-emerald-600" onClick={()=>setApplyOpen(true)}>Apply</Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="rounded-2xl bg-zinc-900/60 border border-white/10 backdrop-blur">
            <CardContent className="p-6 space-y-8 text-zinc-100">
              {/* Summary chips */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="flex items-start gap-3 p-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10">
                  <IndianRupee className="h-5 w-5 text-emerald-300 mt-0.5" />
                  <div>
                    <div className="font-medium text-emerald-100">{compensation}</div>
                    <div className="text-xs text-emerald-200/80">Annual compensation</div>
                  </div>
                </div>
                {job.location && (
                  <div className="flex items-start gap-3 p-3 rounded-xl border border-amber-400/40 bg-amber-500/10">
                    <MapPin className="h-5 w-5 text-amber-200 mt-0.5" />
                    <div>
                      <div className="font-medium text-amber-50">{job.location}</div>
                      <div className="text-xs text-amber-100/80">Location</div>
                    </div>
                  </div>
                )}
                {job.yearsOfExperience && (
                  <div className="flex items-start gap-3 p-3 rounded-xl border border-sky-400/40 bg-sky-500/10">
                    <User className="h-5 w-5 text-sky-200 mt-0.5" />
                    <div>
                      <div className="font-medium text-sky-50">{job.yearsOfExperience} years</div>
                      <div className="text-xs text-sky-100/80">Experience required</div>
                    </div>
                  </div>
                )}
                {job.ndaRequired && (
                  <div className="flex items-start gap-3 p-3 rounded-xl border border-slate-500/40 bg-slate-800/60">
                    <Shield className="h-5 w-5 text-slate-200 mt-0.5" />
                    <div>
                      <div className="font-medium text-slate-50">NDA Required</div>
                      <div className="text-xs text-slate-200/80">Confidential project</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Description */}
              <div className="space-y-3">
                <div className="font-semibold text-white">Job Description</div>
                <p className="text-zinc-200 whitespace-pre-wrap">{job.description}</p>
              </div>

              {/* Preferred Skills */}
              {preferredSkills.length>0 && (
                <div className="space-y-2">
                  <div className="font-semibold text-white">Preferred Skills</div>
                  <div className="flex flex-wrap gap-2">
                    {preferredSkills.map((s:string)=>(
                      <span
                        key={s}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-zinc-800 border border-zinc-600 text-xs text-zinc-100"
                      >
                        <Tag className="h-3 w-3" />
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* About Company */}
              {job.aboutCompany && (
                <div className="space-y-2">
                  <div className="font-semibold text-white flex items-center gap-2">
                    <Building2 className="h-4 w-4" />About Company
                  </div>
                  <p className="text-zinc-200 whitespace-pre-wrap">{job.aboutCompany}</p>
                </div>
              )}

              {/* Attachments */}
              {Array.isArray(job.attachments) && job.attachments.length>0 && (
                <div className="space-y-2">
                  <div className="font-semibold text-white">Attachments</div>
                  <div className="flex flex-col gap-2">
                    {(job.attachments as any[]).map((file:any, idx:number) => (
                      <a
                        key={idx}
                        href={file.url || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 text-sm text-blue-300 hover:text-blue-200 hover:underline"
                      >
                        <Paperclip className="h-4 w-4" /> {file.name || file.url || 'Attachment'}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4 lg:sticky lg:top-4 h-max">
          <Card className="rounded-2xl bg-zinc-900/60 border border-white/10 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-white">Summary</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-2 text-sm text-zinc-200">
              <div className="flex items-center gap-2 font-medium text-white">
                <IndianRupee className="h-4 w-4 text-zinc-300" />
                {compensation}
              </div>
              {job.location && (
                <div className="flex items-center gap-2 text-zinc-300">
                  <MapPin className="h-4 w-4" />{job.location}
                </div>
              )}
              {job.yearsOfExperience && (
                <div className="flex items-center gap-2 text-zinc-300">
                  <User className="h-4 w-4" />{job.yearsOfExperience} years experience
                </div>
              )}
              {job.ndaRequired && (
                <div className="flex items-center gap-2 text-zinc-300">
                  <Shield className="h-4 w-4" />NDA Required
                </div>
              )}
              <div className="text-zinc-300"><span className="font-medium text-white">Category:</span> {job.category || '—'}</div>
              <div className="text-zinc-300"><span className="font-medium text-white">Visibility:</span> {job.visibility || '—'}</div>
              {preferredSkills.length > 0 && (
                <div className="text-zinc-300"><span className="font-medium text-white">Skills:</span> {preferredSkills.length} preferred skills</div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Apply dialog */}
      <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
        <DialogContent className="sm:max-w-2xl bg-zinc-900 text-zinc-100 border border-white/10 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">Apply to this job</DialogTitle>
            <DialogDescription className="text-zinc-300">
              Write a brief note and attach any supporting documents.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {job.ndaRequired && (
              <label className="flex items-center gap-2 text-sm text-zinc-200">
                <input
                  type="checkbox"
                  checked={ndaAccepted}
                  onChange={(e)=>setNdaAccepted(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-600 bg-zinc-900"
                />
                I accept the NDA requirement
              </label>
            )}
            <Textarea
              value={coverLetter}
              onChange={(e)=>setCoverLetter(e.target.value)}
              placeholder="Explain why you're a great fit (min 50 chars)"
              rows={8}
              className="bg-zinc-900 border-zinc-700 text-zinc-100 placeholder:text-zinc-500"
            />
            <div>
              <div className="text-sm font-medium text-zinc-100 mb-1 flex items-center justify-between">
                <span>Your bid (optional)</span>
                {job.compensationMin && job.compensationMax && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={()=> setBidAmount(String(job.compensationMax))}
                    className="border-zinc-600 text-zinc-100 hover:bg-zinc-800"
                  >
                    Match max compensation
                  </Button>
                )}
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-sm">₹</span>
                <Input
                  type="number"
                  inputMode="numeric"
                  value={bidAmount}
                  onChange={(e)=>setBidAmount(e.target.value)}
                  className="pl-7 bg-zinc-900 border-zinc-700 text-zinc-100 placeholder:text-zinc-500"
                  placeholder="Propose annual compensation"
                />
              </div>
              <div className="text-xs text-zinc-400 mt-1">
                Propose your annual compensation (optional).
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-sm font-medium text-zinc-100">
                Upload CV or supporting files
              </div>
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.zip"
                onChange={(e)=>{
                  const files = Array.from(e.target.files || []);
                  setAttachments(files);
                }}
              />
              {attachments.length>0 && (
                <ul className="list-disc list-inside text-xs text-zinc-300">
                  {attachments.map((a, idx)=> (<li key={idx}>{a.name}</li>))}
                </ul>
              )}
              {job.requireCvPortfolio && (
                <div className="text-xs text-zinc-400">
                  CV/portfolio is required for this job.
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={()=>setApplyOpen(false)}
              className="border-zinc-600 text-zinc-100 hover:bg-zinc-800"
            >
              Cancel
            </Button>
            <Button
              onClick={apply}
              disabled={submitting || coverLetter.length < 50 || (job.ndaRequired && !ndaAccepted)}
              className="bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-60"
            >
              Submit application
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
