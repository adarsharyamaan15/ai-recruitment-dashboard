"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tag, IndianRupee, Clock, MapPin, GraduationCap, Briefcase, Star, CheckCircle, Award, FileText, Download } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export default function ApplicationDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string; applicationId: string }>();
  const jobId = params?.id as string;
  const applicationId = params?.applicationId as string;
  const [application, setApplication] = useState<any | null>(null);
  const [job, setJob] = useState<any | null>(null);
  const [provider, setProvider] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        // Fetch job for bid fallback
        try {
          const jobRes = await fetch(`/api/jobs/${jobId}`);
          const jobData = jobRes.ok ? await jobRes.json() : null;
          if (active) setJob(jobData);
        } catch {}

        // Fetch single application (no fallbacks)
        const appRes = await fetch(`/api/jobs/${jobId}/applications/${applicationId}`);
        const appData = appRes.ok ? await appRes.json() : null;
        if (!active) return;
        setApplication(appData);
        // The provider profile is already included in the application data
        if (appData?.expert?.providerProfile) {
          setProvider(appData.expert.providerProfile);
        }
      } catch {}
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [jobId, applicationId]);

  async function updateStatus(status: "SHORTLISTED" | "REJECTED") {
    try {
      await fetch(`/api/jobs/${jobId}/applications/${applicationId}`, { method: "PATCH", headers: {"Content-Type":"application/json"}, body: JSON.stringify({ status }) });
      router.back();
    } catch {}
  }

  if (loading) return <div className="container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-6">Loading…</div>;
  if (!application) return <div className="container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-6">Application not found.</div>;

  const skills = Array.isArray(provider?.skills) ? provider.skills : (typeof provider?.subSpecialities === 'string' ? provider.subSpecialities.split(',').map((s:string)=>s.trim()).filter(Boolean) : (typeof application?.expert?.expertise === 'string' ? application.expert.expertise.split(',').map((s:string)=>s.trim()).filter(Boolean) : []));
  const languages = Array.isArray((provider as any)?.languages) ? (provider as any).languages : [];

  const achievements = Array.isArray((provider as any)?.topExperiences) ? (provider as any).topExperiences : [];
  const coreCapability = (provider as any)?.coreCapability || 'Core Capability not specified';
  
  // Function to expand domain abbreviations to full names
  const expandDomainName = (domain: string) => {
    const domainMap: { [key: string]: string } = {
      'tech': 'TECHNOLOGY',
      'creative': 'CREATIVE',
      'finance': 'FINANCE',
      'marketing': 'MARKETING',
      'strategy': 'STRATEGY',
      'data': 'DATA ANALYTICS',
      'entrepreneurship': 'ENTREPRENEURSHIP'
    };
    return domainMap[domain?.toLowerCase()] || domain?.toUpperCase() || 'TECHNOLOGY';
  };
  
  const domain = (provider as any)?.mainDomain || 'tech';
  const bidAmount = typeof application?.bidAmount === 'number' ? application.bidAmount : (typeof (application as any)?.bid === 'number' ? (application as any).bid : undefined);
  // Handle both old format (attachment JSON) and new format (files array from database)
  const legacyAttachments = Array.isArray((application as any)?.attachments) 
    ? (application as any).attachments 
    : (application as any)?.attachment 
      ? [(application as any).attachment] 
      : [];
  
  // Convert database files to attachment format
  const dbFiles = Array.isArray((application as any)?.files) 
    ? (application as any).files.map((f: any) => ({
        name: f.fileName,
        url: f.fileUrl,
        type: f.fileType,
        size: f.fileSize,
        fileId: f.id,
      }))
    : [];
  
  // Merge both sources, prioritizing database files
  const attachmentList = [...dbFiles, ...legacyAttachments.filter((a: any) => !a.fileId)];
  const experienceArray = Array.isArray((provider as any)?.experience) ? (provider as any).experience : [];

  return (
    <div className="container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-bold">{application.expert?.name || 'Applicant'}</h1>
          <div className="text-xs text-gray-600">Applied {application.createdAt ? new Date(application.createdAt).toLocaleDateString() : ''}</div>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={()=>updateStatus("SHORTLISTED")}>Shortlist</Button>
          <Button variant="secondary" onClick={()=>updateStatus("REJECTED")}>Archive</Button>
          <Button variant="outline" onClick={()=>setConfirmOpen(true)}>Hire</Button>
        </div>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left sidebar */}
        <div className="md:col-span-1">
          <Card className="rounded-2xl">
            <CardContent className="p-6 space-y-4">
              <div className="flex flex-col items-center text-center gap-3">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={(provider as any)?.profileImageUrl || (provider as any)?.image || ""} alt={application.expert?.name || "Expert"} />
                  <AvatarFallback>{(application.expert?.name || "").split(' ').map((n: string)=>n[0]).join('').toUpperCase()}</AvatarFallback>
                </Avatar>
                <div>
                  <div className="text-lg font-semibold text-gray-900">{application.expert?.name || 'Expert'}</div>
                  <div className="mt-2">
                    <span className="inline-block bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1 rounded-full">
                      {expandDomainName(domain)}
                    </span>
                  </div>
                </div>
              </div>
              {/* Quick stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="border rounded-xl p-3 text-center">
                  <div className="text-xl font-semibold">{typeof (provider as any)?.yearsOfExperience === 'number' ? `${(provider as any).yearsOfExperience}+` : '0+'}</div>
                  <div className="text-xs text-gray-600">Years<br/>Experience</div>
                </div>
                <div className="border rounded-xl p-3 text-center">
                  <div className="text-xl font-semibold">{typeof (provider as any)?.reviewCount === 'number' ? `${(provider as any).reviewCount}+` : '0+'}</div>
                  <div className="text-xs text-gray-600">Projects</div>
                </div>
              </div>
              <div className="space-y-3 text-sm text-gray-700">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  <span className="inline-block bg-green-100 text-green-800 text-sm font-bold px-3 py-1 rounded-full">
                    {(provider as any)?.location || 'NOT SPECIFIED'}
                  </span>
                </div>
                {languages.length>0 && <div className="flex items-center gap-2"><span className="font-medium">Languages:</span> {languages.slice(0,3).join(', ')}</div>}
                <div className="flex items-center gap-2 font-medium">
                  <IndianRupee className="h-4 w-4" />
                  <span>
                    Bid: ₹{(typeof bidAmount === 'number' ? bidAmount : (job?.engagementModel === 'FIXED' ? job?.budgetFixedAmount : job?.hourlyMaxRate)) || 0}
                  </span>
                </div>
                {(provider as any)?.generalAvailability && (
                  <div className="flex items-center gap-2">
                    <span className="inline-block bg-blue-100 text-blue-800 text-sm font-bold px-3 py-1 rounded-full">
                      {(provider as any).generalAvailability.toUpperCase()}
                    </span>
                  </div>
                )}
                {(provider as any)?.timeCommitment && <div className="text-xs text-gray-600">Commitment: {(provider as any).timeCommitment}</div>}
                {(provider as any)?.engagementType && <div className="text-xs text-gray-600">Engagement: {(provider as any).engagementType}</div>}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right detail column merged */}
        <div className="md:col-span-2">
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle>Proposal & Expert Details</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-8">

              <section className="space-y-3">
                <h3 className="font-medium text-gray-900">Why they’re a fit</h3>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{application.coverLetter || ''}</p>
                {Array.isArray(application.links) && application.links.length>0 && (
                  <div className="text-sm text-gray-700">
                    <div className="font-medium">Links</div>
                    <ul className="list-disc list-inside">
                      {application.links.map((l:string, i:number)=> (<li key={i}><a className="text-blue-600 hover:underline" href={l} target="_blank" rel="noreferrer">{l}</a></li>))}
                    </ul>
                  </div>
                )}
                {attachmentList.length>0 && (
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
                )}
              </section>

              <section className="space-y-3">
                <h3 className="font-medium text-gray-900">About Us</h3>
                {(provider as any)?.positioningStatement && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="text-sm font-medium text-blue-900 mb-2">Positioning Statement</div>
                    <p className="text-sm text-blue-800 italic">"{String((provider as any).positioningStatement)}"</p>
                  </div>
                )}
                {(provider as any)?.bio && (
                  <div className="space-y-2">
                    <div className="text-sm font-medium text-gray-700">Bio</div>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{String((provider as any).bio)}</p>
                  </div>
                )}
              </section>

              {Array.isArray((provider as any)?.education) && (provider as any).education.length>0 && (
                <section className="space-y-2">
                  <h3 className="font-medium text-gray-900 flex items-center gap-2"><GraduationCap className="h-4 w-4" />Education</h3>
                  <ul className="list-disc list-inside text-sm text-gray-700">
                    {(provider as any).education.slice(0,3).map((e:any, i:number)=> (
                      <li key={i}>{e.degree || e.title || 'Education'}{e.institution? ` • ${e.institution}`:''}</li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border p-4 space-y-1">
                  <div className="font-medium text-gray-900">Location</div>
                  <div className="text-sm text-gray-700">{(provider as any)?.location || ''}</div>
                </div>
                <div className="rounded-xl border p-4 space-y-1">
                  <div className="font-medium text-gray-900">Availability</div>
                  <div className="text-sm text-gray-700">{(provider as any)?.generalAvailability || ''}</div>
                  <div className="text-xs text-gray-500">{(provider as any)?.engagementType || ''}</div>
                </div>
              </section>

              {(provider as any)?.expertise && (
                <section className="space-y-2">
                  <h3 className="font-medium text-gray-900 flex items-center gap-2"><Briefcase className="h-4 w-4" />Core Expertise</h3>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-sm text-blue-900 font-medium">{String((provider as any).expertise)}</p>
                  </div>
                </section>
              )}

              {skills.length>0 && (
                <section className="space-y-2">
                  <h3 className="font-medium text-gray-900 flex items-center gap-2"><Star className="h-4 w-4" />Technical Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {skills.slice(0,24).map((s:string)=> (
                      <Badge key={s} variant="secondary" className="px-3 py-1 text-xs bg-green-50 text-green-800 border-green-200">{s}</Badge>
                    ))}
                  </div>
                </section>
              )}

              {Array.isArray((provider as any)?.industryExpertise) && (provider as any).industryExpertise.length>0 && (
                <section className="space-y-2">
                  <h3 className="font-medium text-gray-900">Industry Expertise</h3>
                  <div className="flex flex-wrap gap-2">
                    {(provider as any).industryExpertise.slice(0,24).map((s:string)=> (
                      <Badge key={s} variant="outline" className="px-3 py-1 text-xs bg-orange-50 text-orange-800 border-orange-200">{s}</Badge>
                    ))}
                  </div>
                </section>
              )}

              {experienceArray.length > 0 && (
                <section className="space-y-6">
                  <h3 className="font-medium text-gray-900">Work Experience</h3>
                  <div className="space-y-6">
                    {experienceArray.slice(0,5).map((exp:any, index:number)=> (
                      <div key={index} className="relative pl-6">
                        {index < experienceArray.length - 1 && (<div className="absolute left-2 top-8 w-0.5 h-full bg-gray-300" />)}
                        <div className="absolute left-0 top-2 w-4 h-4 bg-gray-400 rounded-full" />
                        <div className="bg-white border border-gray-200 rounded-lg p-4">
                          <div className="flex flex-col md:flex-row md:items-start md:justify-between mb-2">
                            <div className="flex-1">
                              <h4 className="text-sm md:text-base font-semibold text-gray-900">{exp.position || exp.title || exp.jobTitle || ''}</h4>
                              <p className="text-xs md:text-sm text-gray-600">{exp.company || exp.organization || exp.employer || ''}</p>
                            </div>
                            <span className="text-xs md:text-sm text-gray-500 mt-1 md:mt-0">{exp.startDate && exp.endDate ? `${String(exp.startDate)} - ${String(exp.endDate)}` : (exp.duration || exp.period || '')}</span>
                          </div>
                          {exp.description && (
                            <div className="text-xs md:text-sm text-gray-700 mt-2">
                              {String(exp.description).split('\n').map((line:string, i:number)=> (<p key={i} className={i>0? 'mt-2':''}>{line}</p>))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {achievements.length>0 && (
                <section>
                  <h3 className="font-medium text-gray-900">Highlights</h3>
                  <ul className="list-disc list-inside text-sm text-gray-700">
                    {achievements.slice(0,6).map((a:any,i:number)=> (<li key={i}>{String(a)}</li>))}
                  </ul>
                </section>
              )}

              {Array.isArray((provider as any)?.certifications) && (provider as any).certifications.length>0 && (
                <section className="space-y-2">
                  <h3 className="font-medium text-gray-900 flex items-center gap-2"><Award className="h-4 w-4" />Certifications</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(provider as any).certifications.slice(0,6).map((cert:any, i:number)=> (
                      <div key={i} className="bg-green-50 border border-green-200 rounded-lg p-3">
                        <div className="text-sm font-medium text-green-900">{cert.name || cert.title || cert.certification || 'Certification'}</div>
                        {cert.issuer && <div className="text-xs text-green-700">{cert.issuer}</div>}
                        {cert.date && <div className="text-xs text-green-600">{cert.date}</div>}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {Array.isArray((provider as any)?.projectDetails) && (provider as any).projectDetails.length>0 && (
                <section className="space-y-2">
                  <h3 className="font-medium text-gray-900">Notable Projects</h3>
                  <div className="space-y-3">
                    {(provider as any).projectDetails.slice(0,4).map((project:any, i:number)=> (
                      <div key={i} className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <div className="text-sm font-medium text-blue-900">{project.title || project.name || 'Project'}</div>
                        {project.description && <div className="text-xs text-blue-700 mt-1">{project.description}</div>}
                        {project.technologies && <div className="text-xs text-blue-600 mt-1">Tech: {Array.isArray(project.technologies) ? project.technologies.join(', ') : project.technologies}</div>}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border p-4 space-y-1">
                  <div className="font-medium text-gray-900">Time Commitment</div>
                  <div className="text-sm text-gray-700">{(provider as any)?.timeCommitment || 'Not specified'}</div>
                </div>
                <div className="rounded-xl border p-4 space-y-1">
                  <div className="font-medium text-gray-900">Travel Willingness</div>
                  <div className="text-sm text-gray-700">{(provider as any)?.travelWillingness || 'Not specified'}</div>
                </div>
              </section>

              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border p-4 space-y-1">
                  <div className="font-medium text-gray-900">Engagement Type</div>
                  <div className="text-sm text-gray-700">{(provider as any)?.engagementType || 'Not specified'}</div>
                </div>
                <div className="rounded-xl border p-4 space-y-1">
                  <div className="font-medium text-gray-900">Availability</div>
                  <div className="text-sm text-gray-700">{(provider as any)?.generalAvailability || 'Not specified'}</div>
                </div>
              </section>

              {(provider as any)?.tonePreference && (
                <section className="space-y-2">
                  <h3 className="font-medium text-gray-900">Communication Style</h3>
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                    <div className="text-sm font-medium text-purple-900">Tone Preference</div>
                    <div className="text-sm text-purple-800">{String((provider as any).tonePreference)}</div>
                  </div>
                </section>
              )}

              {Array.isArray((provider as any)?.advisoryTypes) && (provider as any).advisoryTypes.length>0 && (
                <section className="space-y-2">
                  <h3 className="font-medium text-gray-900">Advisory Types</h3>
                  <div className="flex flex-wrap gap-2">
                    {(provider as any).advisoryTypes.slice(0,8).map((type:string, i:number)=> (
                      <Badge key={i} variant="outline" className="px-3 py-1 text-xs bg-purple-50 text-purple-800 border-purple-200">{type}</Badge>
                    ))}
                  </div>
                </section>
              )}

              {Array.isArray((provider as any)?.engagementModels) && (provider as any).engagementModels.length>0 && (
                <section className="space-y-2">
                  <h3 className="font-medium text-gray-900">Preferred Engagement Models</h3>
                  <div className="flex flex-wrap gap-2">
                    {(provider as any).engagementModels.slice(0,6).map((model:string, i:number)=> (
                      <Badge key={i} variant="secondary" className="px-3 py-1 text-xs bg-indigo-50 text-indigo-800 border-indigo-200">{model}</Badge>
                    ))}
                  </div>
                </section>
              )}

              <div className="flex items-center gap-2 text-gray-700"><Clock className="h-4 w-4" />Member since {provider?.createdAt ? new Date(provider.createdAt).toLocaleDateString() : ''}</div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 justify-end">
        <Button variant="outline" onClick={()=>router.back()}>Back</Button>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle>Hire this expert?</DialogTitle>
            <DialogDescription>
              Hiring will delete this job so it no longer appears to other experts. We’ll open a chat and send the job details as the first message so you can start immediately.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={()=>setConfirmOpen(false)}>Cancel</Button>
            <Button onClick={async ()=>{
              try {
                // Create/get conversation
                const convRes = await fetch('/api/conversations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expertId: application.expertId }) });
                const conv = convRes.ok ? await convRes.json() : null;
                // Send job details as first message
                if (conv?.id && job) {
                  const jobSummary = {
                    title: job.title,
                    description: job.description,
                    preferredSkills: job.preferredSkills,
                    compensationMin: job.compensationMin,
                    compensationMax: job.compensationMax,
                    location: job.location,
                    aboutCompany: job.aboutCompany,
                    yearsOfExperience: job.yearsOfExperience,
                  };
                  await fetch('/api/send-message', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ receiverId: application.expertId, content: JSON.stringify({ type: 'job-details', job: jobSummary }), type: 'job' }) });
                }
                // Delete job
                await fetch(`/api/jobs/${jobId}`, { method: 'DELETE' });
                setConfirmOpen(false);
                // Navigate to unified chat
                if (conv?.id) {
                  router.push(`/consumer-dashboard/chats?conversation=${encodeURIComponent(conv.id)}`);
                } else {
                  router.push('/consumer-dashboard/chats');
                }
              } catch {}
            }}>Confirm hire</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}


