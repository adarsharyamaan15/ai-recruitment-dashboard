"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Sparkles, Tag, IndianRupee, MapPin, Building2, ChevronUp, ChevronDown } from "lucide-react";

export default function PostJobPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const draftId = searchParams?.get("draftId") || "";
  const reuseId = searchParams?.get("reuse") || "";
  
  // New fields
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [description, setDescription] = useState("");
  const [preferredSkills, setPreferredSkills] = useState<string[]>([]);
  const [skillDraft, setSkillDraft] = useState("");
  const [compensationMin, setCompensationMin] = useState("");
  const [compensationMax, setCompensationMax] = useState("");
  const [location, setLocation] = useState("");
  const [aboutCompany, setAboutCompany] = useState("");
  const [yearsOfExperience, setYearsOfExperience] = useState("");
  const [visibility, setVisibility] = useState<"PUBLIC" | "INVITE_ONLY" | "">("PUBLIC");
  const [submitting, setSubmitting] = useState(false);
  const [ndaRequired, setNdaRequired] = useState(false);
  const [requireCvPortfolio, setRequireCvPortfolio] = useState(false);
  const [attachments, setAttachments] = useState<{ name: string; type: string; size: number; url: string }[]>([]);
  const autosaveTimer = useRef<any>(null);
  
  const completedCount = useMemo(() => {
    let c = 0;
    if (title) c++;
    if (category) c++;
    if (description) c++;
    if (preferredSkills.length) c++;
    if (compensationMin && compensationMax) c++;
    if (location) c++;
    if (aboutCompany) c++;
    if (yearsOfExperience) c++;
    return c;
  }, [title, category, description, preferredSkills, compensationMin, compensationMax, location, aboutCompany, yearsOfExperience]);
  const totalCount = 8;

  // Load draft for editing or reuse
  useEffect(() => {
    if (draftId) {
      (async () => {
        try {
          const res = await fetch(`/api/jobs/${draftId}`);
          if (res.ok) {
            const j = await res.json();
            setTitle(j.title || "");
            setCategory(j.category || "");
            setSubcategory(j.subcategory || "");
            setDescription(j.description || "");
            setPreferredSkills(Array.isArray(j.preferredSkills) ? j.preferredSkills : Array.isArray(j.skills) ? j.skills : []);
            setCompensationMin(j.compensationMin ? String(j.compensationMin) : "");
            setCompensationMax(j.compensationMax ? String(j.compensationMax) : "");
            setLocation(j.location || "");
            setAboutCompany(j.aboutCompany || "");
            setYearsOfExperience(j.yearsOfExperience ? String(j.yearsOfExperience) : "");
            setVisibility(j.visibility || "PUBLIC");
            setNdaRequired(j.ndaRequired || false);
            setRequireCvPortfolio(j.requireCvPortfolio || false);
          }
        } catch {}
      })();
      return;
    }
    if (reuseId) {
      (async () => {
        try {
          const res = await fetch(`/api/jobs/${reuseId}`);
          if (res.ok) {
            const j = await res.json();
            setTitle(j.title || "");
            setCategory(j.category || "");
            setSubcategory(j.subcategory || "");
            setDescription(j.description || "");
            setPreferredSkills(Array.isArray(j.preferredSkills) ? j.preferredSkills : Array.isArray(j.skills) ? j.skills : []);
            setCompensationMin(j.compensationMin ? String(j.compensationMin) : "");
            setCompensationMax(j.compensationMax ? String(j.compensationMax) : "");
            setLocation(j.location || "");
            setAboutCompany(j.aboutCompany || "");
            setYearsOfExperience(j.yearsOfExperience ? String(j.yearsOfExperience) : "");
            setVisibility(j.visibility || "PUBLIC");
          }
        } catch {}
      })();
      try { localStorage.removeItem("post-job-draft"); } catch {}
      return;
    }
    try { localStorage.removeItem("post-job-draft"); } catch {}
  }, [draftId, reuseId]);

  // Autosave edits in real time when editing an existing draft/job
  useEffect(() => {
    if (!draftId) return;
    const payload = {
      title,
      category,
      subcategory,
      description,
      preferredSkills,
      compensationMin: compensationMin ? Number(compensationMin) : null,
      compensationMax: compensationMax ? Number(compensationMax) : null,
      location,
      aboutCompany,
      yearsOfExperience: yearsOfExperience ? Number(yearsOfExperience) : null,
      visibility,
    } as any;

    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(async () => {
      try {
        await fetch(`/api/jobs/${draftId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } catch {}
    }, 600);

    return () => { if (autosaveTimer.current) clearTimeout(autosaveTimer.current); };
  }, [draftId, title, category, subcategory, description, preferredSkills, compensationMin, compensationMax, location, aboutCompany, yearsOfExperience, visibility]);

  function addSkill() {
    if (!skillDraft.trim()) return;
    setPreferredSkills((s) => Array.from(new Set([...s, skillDraft.trim()])));
    setSkillDraft("");
  }

  function removeSkill(skill: string) {
    setPreferredSkills((s) => s.filter((sk) => sk !== skill));
  }

  const isValid = useMemo(() => {
    const minComp = Number(compensationMin) || 0;
    const maxComp = Number(compensationMax) || 0;
    const compensationValid = compensationMin && compensationMax && minComp < maxComp;
    return title && category && description && preferredSkills.length > 0 && compensationValid && location && aboutCompany && yearsOfExperience;
  }, [title, category, description, preferredSkills, compensationMin, compensationMax, location, aboutCompany, yearsOfExperience]);

  async function handleSubmit(status: "DRAFT" | "ACTIVE" | undefined) {
    if (!isValid && status === "ACTIVE") {
      toast.error("Please fill in all required fields");
      return;
    }
    setSubmitting(true);
    try {
      const isEditing = Boolean(draftId);
      const endpoint = isEditing ? `/api/jobs/${draftId}` : "/api/jobs";
      const method = isEditing ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          subcategory,
          description,
          preferredSkills,
          compensationMin: compensationMin ? Number(compensationMin) : null,
          compensationMax: compensationMax ? Number(compensationMax) : null,
          location,
          aboutCompany,
          yearsOfExperience: yearsOfExperience ? Number(yearsOfExperience) : null,
          visibility,
          ndaRequired,
          requireCvPortfolio,
          attachments,
          status,
        }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.details || "Failed to save job");
      }
      const job = await res.json();
      if (status === "ACTIVE") {
        toast.success(isEditing ? "Job published" : "Job created");
        router.push(`/consumer-dashboard/jobs/${job.id || draftId}`);
      } else {
        toast.success(status === "DRAFT" ? "Draft saved" : (isEditing ? "Draft updated" : "Draft created. Review next"));
        router.push(`/consumer-dashboard/jobs/review/${job.id || draftId}`);
      }
    } catch (e: any) {
      const errorMessage = e?.message || "Could not save job. Please try again.";
      console.error("Error saving job:", e);
      toast.error(errorMessage);
    } finally {
      setSubmitting(false);
    }
  }

  const charCount = description.length;

  return (
    <div className="relative min-h-screen bg-black text-white">
      {/* Soft background accents */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-cyan-500/20 blur-3xl" />
      </div>

      {/* Hero heading */}
      <div className="container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 pt-6 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 shadow-[0_0_30px_rgba(34,197,235,0.5)]">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Post a job</h1>
            <p className="text-sm text-zinc-400">Create a clear, comprehensive job posting. You can always edit later.</p>
          </div>
        </div>
        <div className="mt-4 h-2 w-full rounded-full bg-zinc-900 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-cyan-500"
            style={{ width: `${Math.min(100, Math.round((completedCount / totalCount) * 100))}%` }}
          />
        </div>
      </div>

      <div className="container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 pb-2">
        <Button
          variant="outline"
          onClick={() => router.back()}
          className="border-zinc-700 text-zinc-200 hover:bg-zinc-900"
        >
          Back
        </Button>
      </div>

      <div className="container mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 pb-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            <Card className="bg-zinc-900/80 backdrop-blur-xl shadow-lg rounded-2xl border border-blue-500/30">
              <CardHeader>
                <CardTitle className="text-2xl text-white">Job details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="title" className="text-sm text-zinc-200">Job title *</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Senior Full Stack Developer"
                    className="bg-zinc-950 border-white/10 text-white placeholder:text-zinc-500"
                  />
                  <p className="text-xs text-zinc-400 mt-1">Make it specific and searchable.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm text-zinc-200">Category *</Label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger className="border-white/15 bg-zinc-900 text-white">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Technology">Technology</SelectItem>
                        <SelectItem value="Finance">Finance</SelectItem>
                        <SelectItem value="Marketing">Marketing</SelectItem>
                        <SelectItem value="Creative">Creative</SelectItem>
                        <SelectItem value="Entrepreneurship">Entrepreneurship</SelectItem>
                        <SelectItem value="Strategy">Strategy</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="description" className="text-sm text-zinc-200">Job description *</Label>
                  <Textarea 
                    id="description" 
                    value={description} 
                    onChange={(e) => setDescription(e.target.value)} 
                    placeholder="Provide a detailed job description (200-600 characters)..." 
                    rows={12}
                    className="bg-zinc-950 border-white/10 text-white placeholder:text-zinc-500"
                  />
                  <p className="text-xs text-zinc-400 mt-1">
                    {charCount} characters
                  </p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: 0.05 }}>
            <Card className="bg-zinc-900/80 backdrop-blur-xl shadow-lg rounded-2xl border border-violet-500/30">
              <CardHeader>
                <CardTitle className="text-2xl text-white">Skills &amp; experience</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm text-zinc-200">Preferred skills *</Label>
                  <div className="flex gap-2">
                    <Input 
                      value={skillDraft} 
                      onChange={(e)=>setSkillDraft(e.target.value)} 
                      placeholder="Type a skill and press Enter" 
                      onKeyDown={(e)=>{if(e.key==='Enter'){e.preventDefault();addSkill();}}} 
                      className="bg-zinc-950 border-white/10 text-white"
                    />
                    <Button type="button" onClick={addSkill} className="bg-white text-black hover:bg-zinc-200">Add</Button>
                  </div>
                  {preferredSkills.length>0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {preferredSkills.map((s) => (
                        <span key={s} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-zinc-800 border border-zinc-600 text-sm text-zinc-100">
                          <Tag className="h-3 w-3 text-zinc-300" />
                          {s}
                          <button 
                            type="button"
                            onClick={() => removeSkill(s)}
                            className="ml-1 hover:text-red-600"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <Label className="text-sm text-zinc-200">Years of experience required *</Label>
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 border-zinc-700 text-zinc-200 hover:bg-zinc-900"
                        onClick={() => {
                          const current = Number(yearsOfExperience) || 0;
                          setYearsOfExperience(String(Math.max(0, current + 1)));
                        }}
                      >
                        <ChevronUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 border-zinc-700 text-zinc-200 hover:bg-zinc-900"
                        onClick={() => {
                          const current = Number(yearsOfExperience) || 0;
                          setYearsOfExperience(String(Math.max(0, current - 1)));
                        }}
                      >
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-center h-12 border border-white/10 rounded-lg bg-zinc-900">
                        <span className="text-2xl font-semibold text-white">
                          {yearsOfExperience || "0"}
                        </span>
                        <span className="ml-2 text-sm text-zinc-400">
                          {Number(yearsOfExperience) === 1 ? "year" : "years"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">Minimum years of experience needed.</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: 0.1 }}>
            <Card className="bg-zinc-900/80 backdrop-blur-xl shadow-lg rounded-2xl border border-emerald-500/30">
              <CardHeader>
                <CardTitle className="text-2xl text-white">Compensation &amp; location</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm text-zinc-200">Compensation (per annum) *</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="compensationMin" className="text-xs text-zinc-400">Minimum (Rs)</Label>
                      <div className="relative">
                        <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                        <Input 
                          id="compensationMin"
                          type="number" 
                          inputMode="numeric" 
                          min="0"
                          value={compensationMin} 
                          onChange={(e)=>{
                            const val = e.target.value;
                            if (val === '' || (!isNaN(Number(val)) && Number(val) >= 0)) {
                              setCompensationMin(val);
                            }
                          }} 
                          placeholder="500000" 
                          className={`pl-9 bg-zinc-950 border-white/10 text-white ${compensationMin && compensationMax && Number(compensationMin) >= Number(compensationMax) ? 'border-red-500' : ''}`}
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="compensationMax" className="text-xs text-zinc-400">Maximum (Rs)</Label>
                      <div className="relative">
                        <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                        <Input 
                          id="compensationMax"
                          type="number" 
                          inputMode="numeric" 
                          min="0"
                          value={compensationMax} 
                          onChange={(e)=>{
                            const val = e.target.value;
                            if (val === '' || (!isNaN(Number(val)) && Number(val) >= 0)) {
                              setCompensationMax(val);
                            }
                          }} 
                          placeholder="800000" 
                          className={`pl-9 bg-zinc-950 border-white/10 text-white ${compensationMin && compensationMax && Number(compensationMin) >= Number(compensationMax) ? 'border-red-500' : ''}`}
                        />
                      </div>
                    </div>
                  </div>
                  {compensationMin && compensationMax && Number(compensationMin) >= Number(compensationMax) && (
                    <p className="text-xs text-red-400 mt-1">Minimum must be less than maximum.</p>
                  )}
                  {compensationMin && compensationMax && Number(compensationMin) < Number(compensationMax) && (
                    <p className="text-xs text-zinc-400 mt-1">Annual compensation range in Indian Rupees.</p>
                  )}
                  {(!compensationMin || !compensationMax) && (
                    <p className="text-xs text-zinc-400 mt-1">Annual compensation range in Indian Rupees.</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="location" className="text-sm text-zinc-200">Location / remote *</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                    <Input 
                      id="location"
                      value={location} 
                      onChange={(e) => setLocation(e.target.value)} 
                      placeholder="e.g., Remote, Mumbai, Bangalore, Hybrid" 
                      className="pl-9 bg-zinc-950 border-white/10 text-white" 
                    />
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">Specify if remote, on-site, or hybrid.</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: 0.15 }}>
            <Card className="bg-zinc-900/80 backdrop-blur-xl shadow-lg rounded-2xl border border-amber-500/30">
              <CardHeader>
                <CardTitle className="text-2xl text-white">About company</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="aboutCompany" className="text-sm text-zinc-200">About company / company URL *</Label>
                  <Textarea 
                    id="aboutCompany" 
                    value={aboutCompany} 
                    onChange={(e) => setAboutCompany(e.target.value)} 
                    placeholder="Tell candidates about your company, culture, and what makes you unique. You can also include your company website URL here..." 
                    rows={6}
                    className="bg-zinc-950 border-white/10 text-white placeholder:text-zinc-500"
                  />
                  <p className="text-xs text-zinc-400 mt-1">Help candidates understand your organization. Include company website URL if applicable.</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        <div className="lg:sticky lg:top-4 h-max space-y-4">
          <Card className="bg-zinc-900/80 backdrop-blur-xl shadow-lg rounded-2xl border border-blue-500/30">
            <CardHeader>
              <CardTitle className="text-white">Live summary</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-2 text-zinc-200">
              <div><span className="font-semibold text-zinc-100">Title:</span> {title || "—"}</div>
              <div><span className="font-semibold text-zinc-100">Category:</span> {category || "—"}</div>
              <div><span className="font-semibold text-zinc-100">Compensation:</span> {compensationMin && compensationMax ? `₹${compensationMin}-${compensationMax} per annum` : "—"}</div>
              <div><span className="font-semibold text-zinc-100">Location:</span> {location || "—"}</div>
              <div><span className="font-semibold text-zinc-100">Years of experience:</span> {yearsOfExperience ? `${yearsOfExperience} years` : "—"}</div>
              <div className="flex flex-wrap gap-1">
                <span className="mr-1 font-semibold text-zinc-100">Preferred skills:</span>
                {preferredSkills.length
                  ? preferredSkills.slice(0, 6).map((s) => (
                      <span
                        key={s}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-800 border border-zinc-600 text-xs text-zinc-100"
                      >
                        <Tag className="h-3 w-3" />
                        {s}
                      </span>
                    ))
                  : '—'}
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-100">Description:</span>
                  <span className="text-xs text-zinc-400">
                    {charCount} characters
                  </span>
                </div>
                {description ? (
                  <p className="text-xs text-zinc-300 whitespace-pre-wrap break-words">{description}</p>
                ) : (
                  <p className="text-xs text-zinc-500">—</p>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1 border-zinc-700 text-zinc-200 hover:bg-zinc-900"
              disabled={submitting}
              onClick={() => handleSubmit("DRAFT")}
            >
              Save draft
            </Button>
            <Button
              className="flex-1 bg-white text-black hover:bg-zinc-200"
              disabled={submitting || !isValid}
              onClick={() => handleSubmit("ACTIVE")}
            >
              Publish
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
