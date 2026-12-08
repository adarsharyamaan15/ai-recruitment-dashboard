"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { CalendarIcon, Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "react-hot-toast";

const sectors = [
  "Web Development",
  "Mobile Development",
  "UI/UX Design",
  "Data Science",
  "Machine Learning",
  "DevOps",
  "Cloud Computing",
  "Cybersecurity",
  "Blockchain",
  "Game Development",
  "AI/ML",
  "Product Management",
];

const expertiseOptions = [
  { value: "Technology", label: "Technology" },
  { value: "Strategy", label: "Strategy" },
  { value: "Financial", label: "Financial" },
  { value: "Marketing", label: "Marketing" },
  { value: "Data and Analytics", label: "Data and Analytics" },
];

const subdomainOptions: Record<string, { value: string; label: string }[]> = {
  Technology: [
    { value: "Tech Stack Selection & Architecture Planning", label: "Tech Stack Selection & Architecture Planning" },
    { value: "DevOps Strategy", label: "DevOps Strategy" },
    { value: "Platform Scalability", label: "Platform Scalability" },
    { value: "Custom Software Planning", label: "Custom Software Planning" },
    { value: "Cloud Migration & Infra Setup", label: "Cloud Migration & Infra Setup" },
    { value: "Application Services & Modernisation", label: "Application Services & Modernisation" },
    { value: "Artificial Intelligence (AI)", label: "Artificial Intelligence (AI)" },
    { value: "Emergin Tech", label: "Emergin Tech" },
    { value: "UI/UX Design", label: "UI/UX Design" },
    { value: "Software Dev", label: "Software Dev" },
  ],
  Strategy: [
    { value: "Business Strategy (Growth, Marketing, competitive Positioning)", label: "Business Strategy (Growth, Marketing, competitive Positioning)" },
    { value: "Corporate Strategy (M&A; JV; Diversification)", label: "Corporate Strategy (M&A; JV; Diversification)" },
    { value: "Startup Strategy (MVP Planning; GTM; Product Market Fit)", label: "Startup Strategy (MVP Planning; GTM; Product Market Fit)" },
    { value: "Turnaround / Restructuring", label: "Turnaround / Restructuring" },
    { value: "Business Model Innovation", label: "Business Model Innovation" },
    { value: "People & Organisation Management", label: "People & Organisation Management" },
    { value: "Customer Experience Consulting", label: "Customer Experience Consulting" },
  ],
  Financial: [
    { value: "Fundraising Strategy ( Pitch deck, Term Sheet Review )", label: "Fundraising Strategy ( Pitch deck, Term Sheet Review )" },
    { value: "Valuation & Financial Modeling", label: "Valuation & Financial Modeling" },
    { value: "Due Diligence ( for investment or Acquisition)", label: "Due Diligence ( for investment or Acquisition)" },
    { value: "Virtual CFO Services", label: "Virtual CFO Services" },
    { value: "Cash Flow & Unit Economics Advisory", label: "Cash Flow & Unit Economics Advisory" },
    { value: "Equity Structuring & Caap Table Advisory", label: "Equity Structuring & Caap Table Advisory" },
    { value: "Audit Preparation & Compliance", label: "Audit Preparation & Compliance" },
    { value: "Budgeting & Forecasting", label: "Budgeting & Forecasting" },
  ],
  Marketing: [
    { value: "Digital Strategy & Performance Marketing", label: "Digital Strategy & Performance Marketing" },
    { value: "SEO/ASO Strategy", label: "SEO/ASO Strategy" },
    { value: "Growth Hacking & Retention GTM Planning (Launch & Relaunch)", label: "Growth Hacking & Retention GTM Planning (Launch & Relaunch)" },
    { value: "Funnel Optimization", label: "Funnel Optimization" },
    { value: "Email & Lifecycle Marketing", label: "Email & Lifecycle Marketing" },
    { value: "Influencer & Affiliate Strategy", label: "Influencer & Affiliate Strategy" },
  ],
  "Data and Analytics": [
    { value: "Data Engineering [ETL, pipelines, warehouse]", label: "Data Engineering [ETL, pipelines, warehouse]" },
    { value: "Business Intelligence [Dashboard & KPIs]", label: "Business Intelligence [Dashboard & KPIs]" },
    { value: "Advanced Analytics [Forecasting, Optimization]", label: "Advanced Analytics [Forecasting, Optimization]" },
    { value: "Machine Learning [Model Learning]", label: "Machine Learning [Model Learning]" },
    { value: "Customer Insight & Segmentation", label: "Customer Insight & Segmentation" },
    { value: "Data Governance & Quality Audits", label: "Data Governance & Quality Audits" },
    { value: "AWS Consulting", label: "AWS Consulting" },
    { value: "Cybersecurity Consulting Services", label: "Cybersecurity Consulting Services" },
  ],
};

export default function OnboardingPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [date, setDate] = useState<Date>();
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);
  const [selectedSubdomains, setSelectedSubdomains] = useState<Record<string, string[]>>({});
  const [subdomainLevels, setSubdomainLevels] = useState<Record<string, Record<string, string>>>({});

  const [formData, setFormData] = useState({
    lookingFor: "",
    projectDetails: "",
    timeline: "",
    budgetRange: "",
    expertiseLevel: "MID" as "JUNIOR" | "MID" | "SENIOR",
  });

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!session?.user || (session.user as any).role !== "CONSUMER") {
    router.push("/login");
    return null;
  }

  // Redirect logic: Only redirect to /client-intake?type=client if intake is NOT completed
  const hasCompletedIntake = (session.user as any)?.hasCompletedIntake || (typeof window !== 'undefined' && localStorage.getItem('client-intake-form'));
  if ((session.user as any).role === "CONSUMER" && !hasCompletedIntake) {
    router.replace("/client-intake?type=client");
    return null;
  }

  const handleDomainChange = (domain: string, checked: boolean) => {
    if (checked) {
      setSelectedDomains([...selectedDomains, domain]);
    } else {
      setSelectedDomains(selectedDomains.filter(d => d !== domain));
      // Clear subdomains for this domain
      const newSubdomains = { ...selectedSubdomains };
      delete newSubdomains[domain];
      setSelectedSubdomains(newSubdomains);
      
      // Clear levels for this domain
      const newLevels = { ...subdomainLevels };
      delete newLevels[domain];
      setSubdomainLevels(newLevels);
    }
  };

  const handleSubdomainChange = (domain: string, subdomain: string, checked: boolean) => {
    const currentSubdomains = selectedSubdomains[domain] || [];
    if (checked) {
      setSelectedSubdomains({
        ...selectedSubdomains,
        [domain]: [...currentSubdomains, subdomain]
      });
    } else {
      setSelectedSubdomains({
        ...selectedSubdomains,
        [domain]: currentSubdomains.filter(s => s !== subdomain)
      });
      
      // Clear level for this subdomain
      const newLevels = { ...subdomainLevels };
      if (newLevels[domain]) {
        delete newLevels[domain][subdomain];
      }
      setSubdomainLevels(newLevels);
    }
  };

  const handleLevelChange = (domain: string, subdomain: string, level: string) => {
    setSubdomainLevels({
      ...subdomainLevels,
      [domain]: {
        ...subdomainLevels[domain],
        [subdomain]: level
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
      return;
    }

    setIsSubmitting(true);
    setError("");

    // Get intake fields from localStorage if available
    let intakeFields = {};
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('client-intake-form');
      if (saved) {
        try {
          intakeFields = JSON.parse(saved);
        } catch {}
      }
    }

    try {
      const response = await fetch("/api/consumer/onboarding", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          domains: selectedDomains,
          subdomains: selectedSubdomains,
          subdomainLevels: subdomainLevels,
          startDate: date,
          // Add new intake fields
          ...intakeFields,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to save onboarding data");
      }

      // --- AI MATCHMAKING TRIGGER ---
      // Call the AI matchmaking API with the onboarding data
      try {
        const aiResponse = await fetch("/api/ai-matchmaking", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...formData,
            domains: selectedDomains,
            subdomains: selectedSubdomains,
            subdomainLevels: subdomainLevels,
            startDate: date ? date.toISOString() : undefined,
          }),
        });
        const aiData = await aiResponse.json();
        // Store matches in sessionStorage for dashboard to pick up
        if (aiData.matches) {
          sessionStorage.setItem('aiMatches', JSON.stringify(aiData.matches));
        }
      } catch (err) {
        // Fallback: just redirect
      }
      // --- END AI MATCHMAKING TRIGGER ---

      router.push("/consumer-dashboard?welcome=true&ai-match=1");
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = async () => {
    setIsSubmitting(true);
    try {
      // Update the consumer profile to mark as onboarded without requirements
      const response = await fetch("/api/consumer/onboarding", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          lookingFor: "",
          domains: [],
          subdomains: {},
          subdomainLevels: {},
          projectDetails: "",
          timeline: "",
          budgetRange: "",
          expertiseLevel: "MID",
          startDate: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to skip onboarding");
      }

      router.push("/consumer-dashboard?welcome=true");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to skip onboarding");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <Card className="p-8">
          {/* Progress Steps */}
          <div className="mb-8">
            <div className="flex justify-between">
              {[1, 2, 3].map((step) => (
                <div
                  key={step}
                  className={cn(
                    "flex-1 text-center",
                    step !== 3 && "relative",
                    step !== 3 && "after:content-[''] after:absolute after:top-1/2 after:left-1/2 after:w-full after:h-0.5 after:bg-gray-200"
                  )}
                >
                  <div
                    className={cn(
                      "w-8 h-8 rounded-full mx-auto flex items-center justify-center text-sm font-medium",
                      currentStep >= step
                        ? "bg-blue-600 text-white"
                        : "bg-gray-200 text-gray-600"
                    )}
                  >
                    {step}
                  </div>
                  <div className="mt-2 text-sm font-medium text-gray-600">
                    {step === 1
                      ? "Basic Info"
                      : step === 2
                      ? "Project Details"
                      : "Final Touch"}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <Alert className="border-destructive/50 text-destructive dark:border-destructive mb-6">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {currentStep === 1 && (
              <>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="lookingFor">What are you looking for?</Label>
                    <Textarea
                      id="lookingFor"
                      placeholder="Describe what kind of talent or service you need..."
                      value={formData.lookingFor}
                      onChange={(e) =>
                        setFormData({ ...formData, lookingFor: e.target.value })
                      }
                      required
                      className="min-h-[100px]"
                    />
                  </div>

                  <div>
                    <Label>Preferred Domains</Label>
                    <div className="space-y-4 mt-2">
                      {expertiseOptions.map((option) => (
                        <div key={option.value} className="flex items-center space-x-2">
                          <Checkbox
                            id={option.value}
                            checked={selectedDomains.includes(option.value)}
                            onCheckedChange={(checked) => handleDomainChange(option.value, checked as boolean)}
                          />
                          <Label htmlFor={option.value}>{option.label}</Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {selectedDomains.map((domain) => (
                    <div key={domain} className="mt-6">
                      <Label className="text-lg font-medium">{domain} Skills</Label>
                      <div className="space-y-4 mt-2">
                        {subdomainOptions[domain]?.map((subdomain) => (
                          <div key={subdomain.value} className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <Checkbox
                                id={subdomain.value}
                                checked={selectedSubdomains[domain]?.includes(subdomain.value)}
                                onCheckedChange={(checked) => handleSubdomainChange(domain, subdomain.value, checked as boolean)}
                              />
                              <Label htmlFor={subdomain.value}>{subdomain.label}</Label>
                            </div>
                            
                            {selectedSubdomains[domain]?.includes(subdomain.value) && (
                              <div className="ml-6">
                                <Label className="text-sm text-muted-foreground">Required Experience Level</Label>
                                <RadioGroup
                                  value={subdomainLevels[domain]?.[subdomain.value] || ""}
                                  onValueChange={(value) => handleLevelChange(domain, subdomain.value, value)}
                                  className="flex flex-row gap-4 mt-1"
                                >
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="beginner" id={`${subdomain.value}-beginner`} />
                                    <Label htmlFor={`${subdomain.value}-beginner`}>Beginner</Label>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="intermediate" id={`${subdomain.value}-intermediate`} />
                                    <Label htmlFor={`${subdomain.value}-intermediate`}>Intermediate</Label>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="advanced" id={`${subdomain.value}-advanced`} />
                                    <Label htmlFor={`${subdomain.value}-advanced`}>Advanced</Label>
                                  </div>
                                </RadioGroup>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {currentStep === 2 && (
              <>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="projectDetails">Describe your project</Label>
                    <Textarea
                      id="projectDetails"
                      placeholder="Tell us about your project requirements, goals, and any specific needs..."
                      value={formData.projectDetails}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          projectDetails: e.target.value,
                        })
                      }
                      required
                      className="min-h-[100px]"
                    />
                  </div>

                  <div>
                    <Label htmlFor="timeline">Timeline/Duration</Label>
                    <Input
                      id="timeline"
                      placeholder="e.g., 2 weeks, 1 month, 3 months"
                      value={formData.timeline}
                      onChange={(e) =>
                        setFormData({ ...formData, timeline: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="budgetRange">Budget Range</Label>
                    <Input
                      id="budgetRange"
                      placeholder="e.g., $1000-$5000, $5000-$10000"
                      value={formData.budgetRange}
                      onChange={(e) =>
                        setFormData({ ...formData, budgetRange: e.target.value })
                      }
                      required
                    />
                  </div>
                </div>
              </>
            )}

            {currentStep === 3 && (
              <>
                <div className="space-y-4">
                  <div>
                    <Label>Level of Expertise</Label>
                    <RadioGroup
                      value={formData.expertiseLevel}
                      onValueChange={(value: "JUNIOR" | "MID" | "SENIOR") =>
                        setFormData({ ...formData, expertiseLevel: value })
                      }
                      className="flex flex-col space-y-2 mt-2"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="JUNIOR" id="junior" />
                        <Label htmlFor="junior">Junior</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="MID" id="mid" />
                        <Label htmlFor="mid">Mid-Level</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="SENIOR" id="senior" />
                        <Label htmlFor="senior">Senior</Label>
                      </div>
                    </RadioGroup>
                  </div>

                  <div>
                    <Label>Expected Start Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !date && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="h-4 w-4" />
                          {date ? format(date, "PPP") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={date}
                          onSelect={setDate}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </>
            )}

            <div className="flex justify-between pt-6">
              {currentStep > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCurrentStep(currentStep - 1)}
                >
                  Previous
                </Button>
              )}
              <div className="flex gap-4 ml-auto">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleSkip}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Skipping...
                    </>
                  ) : (
                    "Skip for now"
                  )}
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : currentStep === 3 ? (
                    "Complete"
                  ) : (
                    "Next"
                  )}
                </Button>
              </div>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
} 