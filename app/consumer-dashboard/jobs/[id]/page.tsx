"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tag, IndianRupee, Clock, Shield, User2, Mail, Eye, Globe, Calendar, Briefcase, Layers, Paperclip, Pencil, Repeat, Lock, Trash2, MapPin, User, Building2, FileText, Download } from "lucide-react";

export default function ClientJobDetailsPage() {
	const router = useRouter();
	const routeParams = useParams<{ id: string }>();
	const id = routeParams?.id as string;
	const [job, setJob] = useState<any>(null);
	const [applications, setApplications] = useState<any[]>([]);
	const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"ALL" | "SHORTLISTED" | "MESSAGED" | "ARCHIVED">("ALL");
  const [view, setView] = useState<"JOB" | "PROPOSALS">("JOB");
  // profile modal removed; navigating to profile page instead
  const [sheetOpen, setSheetOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<any | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<any | null>(null);
  const [providerLoading, setProviderLoading] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);

  async function openApplicantSheet(app: any) {
    // Ensure we are in the proposals view and open immediately
    setView("PROPOSALS");
    setSelectedApp(app);
    setSelectedProvider(null);
    setSheetOpen(true);
    setSheetKey((k)=>k+1);
  }

  useEffect(() => {
    let active = true;
    (async () => {
      if (!sheetOpen || !selectedApp) return;
      setProviderLoading(true);
      try {
        const res = await fetch(`/api/providers/${selectedApp.expertId}`);
        const data = res.ok ? await res.json() : null;
        if (active) setSelectedProvider(data);
      } catch {}
      finally { if (active) setProviderLoading(false); }
    })();
    return () => { active = false; };
  }, [sheetOpen, selectedApp]);
  const [copied, setCopied] = useState(false);

  function formatRelative(dateString?: string | null) {
    if (!dateString) return "—";
    const d = new Date(dateString);
    const diffMs = Date.now() - d.getTime();
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (days <= 0) return "today";
    if (days === 1) return "yesterday";
    return `${days} days ago`;
  }

	useEffect(() => {
		let active = true;
		(async () => {
			try {
				console.log('Fetching job and applications for job ID:', id);
				const [jobRes, appsRes] = await Promise.all([
					fetch(`/api/jobs/${id}`),
					fetch(`/api/jobs/${id}/applications`),
				]);
			const jobData = jobRes.ok ? await jobRes.json() : null;
			const appsData = appsRes.ok ? await appsRes.json() : [];
			console.log('Job data:', jobData);
			console.log('Applications data:', appsData);
			if (!active) return;
			setJob(jobData);
			setApplications(Array.isArray(appsData) ? appsData : []);
		} catch (error) {
			console.error('Error fetching job data:', error);
		}
		finally { if (active) setLoading(false); }
		})();
		return () => { active = false; };
	}, [id]);

  async function updateApplicationStatus(applicationId: string, status: "SHORTLISTED" | "REJECTED") {
    try {
      const res = await fetch(`/api/jobs/${id}/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) return;
      setApplications((prev) => prev.map((a) => a.id === applicationId ? { ...a, status } : a));
    } catch {}
  }

  const visibleApplications = useMemo(() => {
    if (tab === "ALL") return applications;
    if (tab === "SHORTLISTED") return applications.filter(a => a.status === "SHORTLISTED");
    if (tab === "ARCHIVED") return applications.filter(a => a.status === "REJECTED");
    return applications; // MESSAGED placeholder
  }, [applications, tab]);

	if (loading) {
		return <div className="container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-6">Loading…</div>;
	}
	if (!job) {
		return (
			<div className="container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-6 space-y-4">
				<Button variant="outline" onClick={() => router.back()}>Back</Button>
				<Card>
					<CardContent className="p-6">Job not found.</CardContent>
				</Card>
			</div>
		);
	}

	const preferredSkills = Array.isArray(job.preferredSkills) ? job.preferredSkills : (Array.isArray(job.skills) ? job.skills : []);
	const compensation = job.compensationMin && job.compensationMax
		? `₹${job.compensationMin.toLocaleString()} - ₹${job.compensationMax.toLocaleString()} per annum`
		: job.compensationMin
		? `₹${job.compensationMin.toLocaleString()}+ per annum`
		: "—";

	return (
		<div className="min-h-screen bg-gradient-to-br from-zinc-950 via-black to-zinc-900">
      <div className="container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
			{/* Top actions */}
			<div className="w-full flex flex-wrap items-center gap-3">
				<Button
					size="lg"
					variant={view === "JOB" ? "default" : "outline"}
					className={`${view === "JOB" ? "bg-sky-500/20 text-sky-100 border-sky-400/60 hover:bg-sky-500/30" : "bg-zinc-900 text-sky-200 border-sky-700/60 hover:bg-zinc-800"} rounded-full shadow-sm md:px-6 transition-colors`}
					aria-label="View job post"
					onClick={() => setView("JOB")}
				>
					<Eye className="h-4 w-4 mr-2" />
					<span className="text-sm md:text-base">View job post</span>
				</Button>
				<Button
					size="lg"
					variant={view === "PROPOSALS" ? "default" : "outline"}
					className={`${view === "PROPOSALS" ? "bg-violet-500/20 text-violet-100 border-violet-400/60 hover:bg-violet-500/30" : "bg-zinc-900 text-violet-200 border-violet-700/60 hover:bg-zinc-800"} rounded-full shadow-sm md:px-6 transition-colors`}
					aria-label="Review proposals"
					onClick={() => setView("PROPOSALS")}
				>
					<Mail className="h-4 w-4 mr-2" />
					<span className="text-sm md:text-base">Review proposals ({applications.length})</span>
				</Button>
			</div>

			<div className="rounded-2xl border border-sky-500/40 bg-sky-950/40 px-4 py-3 flex items-center justify-between">
				<div>
					<h1 className="text-2xl md:text-3xl font-bold text-white">{job.title}</h1>
					<p className="text-zinc-300">{job.category}{job.subcategory? ` / ${job.subcategory}`: ''}</p>
					<div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-zinc-400">
						<span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />Posted {formatRelative(job.postedAt)}</span>
						<span className="inline-flex items-center gap-1"><Globe className="h-3 w-3" />{job.visibility}</span>
					</div>
				</div>
				<div className="flex items-center gap-2">
					<Badge variant="secondary">{job.status}</Badge>
					<Button variant="outline" onClick={() => router.back()}>Back</Button>
				</div>
			</div>

            <div className={`grid gap-6 ${view === "PROPOSALS" ? "lg:grid-cols-1" : "lg:grid-cols-3"}`}>
                <div className={`${view === "PROPOSALS" ? "lg:col-span-1" : "lg:col-span-2"} space-y-6`}>
					{view === "JOB" && (
						<Card className="rounded-2xl bg-zinc-900/80 border border-white/10">
							<CardContent className="p-6 space-y-8">
								{/* Top summary chips */}
								<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
									<div className="flex items-start gap-3 p-3 rounded-xl border bg-emerald-900/40 border-emerald-500/60">
										<IndianRupee className="h-5 w-5 text-emerald-300 mt-0.5" />
										<div>
											<div className="font-medium text-white">{compensation}</div>
											<div className="text-xs text-emerald-200">Annual compensation</div>
										</div>
									</div>
										{job.location && (
										<div className="flex items-start gap-3 p-3 rounded-xl border bg-amber-900/40 border-amber-500/60">
											<MapPin className="h-5 w-5 text-amber-300 mt-0.5" />
											<div>
												<div className="font-medium text-white">{job.location}</div>
												<div className="text-xs text-amber-200">Location</div>
											</div>
										</div>
									)}
									{job.yearsOfExperience && (
										<div className="flex items-start gap-3 p-3 rounded-xl border bg-sky-900/40 border-sky-500/60">
											<User className="h-5 w-5 text-sky-300 mt-0.5" />
											<div>
												<div className="font-medium text-white">{job.yearsOfExperience} years</div>
												<div className="text-xs text-sky-200">Experience required</div>
											</div>
										</div>
									)}
									{job.ndaRequired && (
										<div className="flex items-start gap-3 p-3 rounded-xl border bg-slate-900/40 border-slate-500/60">
											<Shield className="h-5 w-5 text-slate-300 mt-0.5" />
											<div>
												<div className="font-medium text-white">NDA Required</div>
												<div className="text-xs text-slate-200">Confidential project</div>
											</div>
										</div>
									)}
								</div>

								{/* Job Description */}
								<div className="space-y-3">
									<div className="font-semibold text-white">Job Description</div>
									<p className="text-zinc-200 whitespace-pre-wrap">{job.description}</p>
								</div>

								{/* Preferred Skills */}
								{preferredSkills.length>0 && (
									<div className="space-y-2">
										<div className="font-semibold text-white">Preferred Skills</div>
										<div className="flex flex-wrap gap-2">
											{preferredSkills.map((s:string)=>(<span key={s} className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-zinc-900 border border-zinc-700 text-xs text-zinc-200"><Tag className="h-3 w-3" />{s}</span>))}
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
												<a key={idx} href={file.url || '#'} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-blue-300 hover:underline">
													<Paperclip className="h-4 w-4" /> {file.name || file.url || 'Attachment'}
												</a>
											))}
										</div>
									</div>
								)}

								{/* Screening Questions */}
								{Array.isArray(job.screeningQuestions) && job.screeningQuestions.length>0 && (
									<div className="space-y-2">
										<div className="font-semibold text-white">Screening questions</div>
										<ol className="list-decimal list-inside text-zinc-200 space-y-1">
											{(job.screeningQuestions as any[]).map((q:any, idx:number) => (<li key={idx}>{typeof q === 'string' ? q : q?.question || ''}</li>))}
										</ol>
									</div>
								)}

								{/* Activity */}
								<div className="space-y-2">
									<div className="font-semibold text-white">Activity on this job</div>
									<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-sm text-zinc-200">
										<div>Proposals: <span className="font-medium">{applications.length}</span></div>
										<div>Shortlisted: <span className="font-medium">{applications.filter(a=>a.status==='SHORTLISTED').length}</span></div>
										<div>Archived: <span className="font-medium">{applications.filter(a=>a.status==='REJECTED').length}</span></div>
									</div>
								</div>
							</CardContent>
						</Card>
					)}

					{view === "PROPOSALS" && (
						<Card className="rounded-2xl">
							<CardHeader>
								<CardTitle>Proposals</CardTitle>
							</CardHeader>
							<CardContent className="p-6 space-y-4">
								{/* Tabs */}
								<div className="flex items-center gap-2">
										<Button variant={tab==="ALL"?"default":"outline"} size="sm" onClick={()=>setTab("ALL")}>All ({applications.length})</Button>
									<Button variant={tab==="SHORTLISTED"?"default":"outline"} size="sm" onClick={()=>setTab("SHORTLISTED")}>Shortlisted ({applications.filter(a=>a.status==="SHORTLISTED").length})</Button>
									<Button variant={tab==="ARCHIVED"?"default":"outline"} size="sm" onClick={()=>setTab("ARCHIVED")}>Archived</Button>
								</div>

                            {visibleApplications.length === 0 ? (
                                <div className="text-gray-600">No applications yet.</div>
                            ) : (
                                <div className="space-y-4">
                                    {visibleApplications.map((a:any) => (
                                        <Card key={a.id} className="rounded-2xl border">
                                            <CardContent className="p-5 space-y-4">
                                                {/* Header */}
                                                <div className="flex items-start justify-between">
                                                    <div className="space-y-1">
                                                        <div className="font-semibold text-gray-900 flex items-center gap-2"><User2 className="h-4 w-4" />{a.expert?.name || 'Applicant'}</div>
                                                        <div className="text-xs text-gray-600">Applied {a.createdAt ? new Date(a.createdAt).toLocaleDateString() : ''}</div>
                                                    </div>
										<div className="flex items-center gap-2">
											<Link href={`/consumer-dashboard/jobs/${id}/applications/${a.id}`}><Button type="button" size="sm" variant="outline"><Eye className="h-4 w-4 mr-1" />View Profile</Button></Link>
                                                        <Button size="sm" onClick={()=>updateApplicationStatus(a.id, "SHORTLISTED")}>Shortlist</Button>
                                                        <Button size="sm" variant="secondary" onClick={()=>updateApplicationStatus(a.id, "REJECTED")}>Archive</Button>
                                                    </div>
                                                </div>

                                                {/* Cover letter */}
                                                <div className="space-y-1">
                                                    <div className="font-medium text-gray-900">Why they’re a fit</div>
                                                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{a.coverLetter}</p>
                                                </div>

                                                {/* Compact skills row */}
                                                {(() => {
                                                    const providerProfile = a?.expert?.providerProfile;
                                                    const sourceSkills = Array.isArray(providerProfile?.skills)
                                                        ? providerProfile.skills
                                                        : (typeof providerProfile?.expertise === 'string'
                                                            ? providerProfile.expertise.split(',').map((x:string)=>x.trim()).filter(Boolean)
                                                            : (Array.isArray(providerProfile?.subSpecialities)
                                                                ? providerProfile.subSpecialities
                                                                : []));
                                                    return sourceSkills.length ? (
                                                        <div className="flex flex-wrap gap-2">
                                                            {sourceSkills.slice(0, 8).map((sk:string) => (
                                                                <span key={sk} className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white border text-xs text-gray-700">
                                                                    <Tag className="h-3 w-3" />{sk}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    ) : null;
                                                })()}

                                                {/* Offer / Bid */}
                                                {(typeof a.bid === 'number' || typeof a.proposedRate === 'number') && (
                                                    <div className="text-sm font-medium text-gray-900">Proposed rate: ₹{(a.bid ?? a.proposedRate)}</div>
                                                )}

                                                {/* Links */}
                                                {Array.isArray(a.links) && a.links.length>0 && (
                                                    <div className="text-sm text-gray-700">
                                                        <div className="font-medium">Links</div>
                                                        <ul className="list-disc list-inside">
                                                            {a.links.map((l:string, i:number)=> (<li key={i}><a className="text-blue-600 hover:underline" href={l} target="_blank" rel="noreferrer">{l}</a></li>))}
                                                        </ul>
                                                    </div>
                                                )}

                                                {/* Attachments (supports singular or array, and database files) */}
                                                {(() => {
                                                    // Handle both old format (attachment JSON) and new format (files array from database)
                                                    const legacyAttachments = Array.isArray(a.attachments) 
                                                        ? a.attachments 
                                                        : a.attachment 
                                                            ? [a.attachment] 
                                                            : [];
                                                    
                                                    // Convert database files to attachment format
                                                    const dbFiles = Array.isArray(a.files) 
                                                        ? a.files.map((f: any) => ({
                                                            name: f.fileName,
                                                            url: f.fileUrl,
                                                            type: f.fileType,
                                                            size: f.fileSize,
                                                            fileId: f.id,
                                                          }))
                                                        : [];
                                                    
                                                    // Merge both sources, prioritizing database files
                                                    const attachmentList = [...dbFiles, ...legacyAttachments.filter((a: any) => !a.fileId)];
                                                    
                                                    if (attachmentList.length === 0) return null;
                                                    
                                                    return (
                                                        <div className="text-sm text-gray-700 space-y-2">
                                                            <div className="font-medium">Attachments</div>
                                                            <div className="space-y-2">
                                                                {attachmentList.map((file:any, idx:number)=> {
                                                                    // Use fileId if available (new database storage), otherwise use url (legacy)
                                                                    const fileId = file.fileId;
                                                                    const fileUrl = fileId ? `/api/job-application-files/${fileId}` : (file.url || '#');
                                                                    const fileName = file.name || file.url || 'Attachment';
                                                                    const isPdf = file.type === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');
                                                                    const fileSize = file.size ? `(${(file.size / 1024).toFixed(1)} KB)` : '';
                                                                
                                                                return (
                                                                    <div key={idx} className="flex items-center gap-2 p-2 border rounded-lg hover:bg-gray-50">
                                                                        <FileText className="h-4 w-4 text-gray-500" />
                                                                        <a 
                                                                            className="flex-1 text-blue-600 hover:underline inline-flex items-center gap-2" 
                                                                            href={fileUrl}
                                                                            target="_blank" 
                                                                            rel="noreferrer noopener"
                                                                        >
                                                                            <span className="font-medium">{fileName}</span>
                                                                            {isPdf && <Badge variant="outline" className="text-xs">PDF</Badge>}
                                                                            {fileSize && <span className="text-xs text-gray-500">{fileSize}</span>}
                                                                        </a>
                                                                        <Button
                                                                            size="sm"
                                                                            variant="ghost"
                                                                            onClick={async () => {
                                                                                try {
                                                                                    const url = fileId 
                                                                                        ? `/api/job-application-files/${fileId}`
                                                                                        : (fileUrl.startsWith('http') ? fileUrl : fileUrl.startsWith('/') ? fileUrl : `/${fileUrl}`);
                                                                                    
                                                                                    const response = await fetch(url);
                                                                                    if (!response.ok) throw new Error('Failed to fetch file');
                                                                                    
                                                                                    const blob = await response.blob();
                                                                                    const downloadUrl = window.URL.createObjectURL(blob);
                                                                                    const link = document.createElement('a');
                                                                                    link.href = downloadUrl;
                                                                                    link.download = fileName;
                                                                                    document.body.appendChild(link);
                                                                                    link.click();
                                                                                    document.body.removeChild(link);
                                                                                    window.URL.revokeObjectURL(downloadUrl);
                                                                                } catch (error) {
                                                                                    console.error('Error downloading file:', error);
                                                                                    // Fallback to direct link
                                                                                    window.open(fileUrl, '_blank');
                                                                                }
                                                                            }}
                                                                        >
                                                                            <Download className="h-3 w-3" />
                                                                        </Button>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                    );
                                                })()}
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            )}
						</CardContent>
						</Card>
					)}
                </div>

                {/* Sidebar hidden in PROPOSALS view */}
                {view !== "PROPOSALS" && (
                <div className="space-y-4 lg:sticky lg:top-4 h-max">
                    <Card className="rounded-2xl">
                        <CardHeader>
                            <CardTitle>Summary</CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 space-y-2 text-sm">
                            <div className="flex items-center gap-2 font-medium text-gray-900"><IndianRupee className="h-4 w-4 text-gray-500" />{compensation}</div>
                            {job.location && (
                                <div className="flex items-center gap-2 text-gray-700"><MapPin className="h-4 w-4" />{job.location}</div>
                            )}
                            {job.yearsOfExperience && (
                                <div className="flex items-center gap-2 text-gray-700"><User className="h-4 w-4" />{job.yearsOfExperience} years experience</div>
                            )}
                            {job.ndaRequired && <div className="flex items-center gap-2 text-gray-700"><Shield className="h-4 w-4" />NDA Required</div>}
                            <div className="text-gray-700"><span className="font-medium">Category:</span> {job.category || '—'}</div>
                            {preferredSkills.length > 0 && (
                                <div className="text-gray-700"><span className="font-medium">Skills:</span> {preferredSkills.length} preferred skills</div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Actions */}
                    <Card className="rounded-2xl">
                        <CardHeader>
                            <CardTitle>Actions</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4">
                            <div className="flex flex-col gap-2">
                                <Button variant="ghost" className="justify-start gap-2 hover:bg-emerald-50 text-emerald-700" onClick={()=> router.push(`/consumer-dashboard/jobs/post?draftId=${id}`)}><Pencil className="h-4 w-4" />Edit posting</Button>
                                <Button variant="ghost" className="justify-start gap-2 hover:bg-violet-50 text-violet-700" onClick={()=> router.push(`/consumer-dashboard/jobs/post?reuse=${id}`)}><Repeat className="h-4 w-4" />Reuse posting</Button>
                                <Button variant="ghost" className="justify-start gap-2 hover:bg-rose-50 text-rose-700" onClick={async()=>{
                                    if (!confirm('Delete this posting? This action cannot be undone.')) return;
                                    try {
                                        const res = await fetch(`/api/jobs/${id}`, { method: 'DELETE' });
                                        if (res.ok) { router.push('/consumer-dashboard/jobs'); }
                                    } catch {}
                                }}><Trash2 className="h-4 w-4" />Delete posting</Button>
                                <Button variant="ghost" className="justify-start gap-2 hover:bg-slate-50 text-slate-500" disabled><Lock className="h-4 w-4" />Make private (soon)</Button>
                            </div>
            {/* Profile modal removed in favor of redirecting to profile page */}
                        </CardContent>
                    </Card>
                </div>
                )}
            </div>
			</div>
		</div>
	);
}
