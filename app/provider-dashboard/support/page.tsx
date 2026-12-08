"use client";

import { BRAND } from "@/lib/brand";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  MessageSquare,
  Mail,
  Phone,
  Clock,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  Send,
  Search,
  FileImage,
  MessageCircle,
  User,
  Calendar,
  Loader2,
  ExternalLink,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";

const faqs = [
  {
    question: "How do I get paid for my services?",
    answer:
      "Payments are processed automatically through our secure payment system. You'll receive payments within 5-7 business days after project completion. You can set up your preferred payment method in your account settings.",
  },
  {
    question: "What happens if a client cancels a project?",
    answer:
      "If a client cancels a project, our cancellation policy will be applied based on the project stage. You'll be compensated for the work completed up to that point. Please refer to our Service Provider Agreement for detailed information.",
  },
  {
    question: "How can I increase my visibility on the platform?",
    answer:
      "To increase your visibility, ensure your profile is complete with detailed information about your expertise, update your portfolio regularly, maintain a high rating through quality service delivery, and actively engage with the community through our forums.",
  },
  {
    question: "How do I update my profile information?",
    answer:
      "Go to your Profile Settings in the dashboard. You can update your bio, experience, skills, and contact information. Make sure to save your changes and keep your profile up to date for better visibility.",
  },
  {
    question: "What support is available for technical issues?",
    answer:
      "We provide 24/7 technical support through our help center, email support, and live chat. For urgent issues, you can contact our support team directly through the contact form on this page.",
  },
  {
    question: "How do I track my project progress?",
    answer:
      "Use the Projects section in your dashboard to track all ongoing projects. You can update progress, communicate with clients, and manage deliverables all in one place.",
  },
];

interface SupportQuery {
  id: string;
  subject: string;
  message: string;
  status: "PENDING" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  response: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
}

export default function SupportPage() {
  const { data: session, status: sessionStatus } = useSession();
  const [searchQuery, setSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingQueries, setIsLoadingQueries] = useState(true);
  const [myQueries, setMyQueries] = useState<SupportQuery[]>([]);
  const [formData, setFormData] = useState({
    subject: "",
    message: ""
  });

  // Fetch user's support queries
  useEffect(() => {
    const fetchMyQueries = async () => {
      if (!session?.user) return;
      
      setIsLoadingQueries(true);
      try {
        const response = await fetch("/api/support/my-queries");
        if (!response.ok) {
          throw new Error("Failed to fetch support queries");
        }
        const data = await response.json();
        setMyQueries(data);
      } catch (error) {
        console.error("Error fetching support queries:", error);
        toast.error("Failed to load your support queries");
      } finally {
        setIsLoadingQueries(false);
      }
    };

    fetchMyQueries();
  }, [session]);

  if (sessionStatus === "loading") {
    return (
      <div className="bg-black min-h-screen flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-white border-t-transparent" />
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="bg-black min-h-screen flex h-full items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-white mb-2">Access Denied</h2>
          <p className="text-zinc-400">Please log in to access support.</p>
        </div>
      </div>
    );
  }

  const filteredFaqs = faqs.filter((faq) =>
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case "RESOLVED":
        return "bg-green-500/20 text-green-300 border-green-500/30";
      case "IN_PROGRESS":
        return "bg-blue-500/20 text-blue-300 border-blue-500/30";
      case "PENDING":
        return "bg-yellow-500/20 text-yellow-300 border-yellow-500/30";
      default:
        return "bg-white/10 text-zinc-300 border-white/10";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "RESOLVED":
        return <CheckCircle className="h-4 w-4" />;
      case "IN_PROGRESS":
        return <Clock className="h-4 w-4" />;
      case "PENDING":
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <MessageSquare className="h-4 w-4" />;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (!formData.subject.trim() || !formData.message.trim()) {
      toast.error("Please fill in all required fields");
      setIsSubmitting(false);
      return;
    }

    if (formData.message.trim().length < 10) {
      toast.error("Message must be at least 10 characters long");
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subject: formData.subject.trim(),
          message: formData.message.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to submit support query");
      }

      // Clear form
      setFormData({ subject: "", message: "" });

      // Refresh queries
      const queriesResponse = await fetch("/api/support/my-queries");
      if (queriesResponse.ok) {
        const queriesData = await queriesResponse.json();
        setMyQueries(queriesData);
      }

      toast.success("Support query submitted successfully!");
    } catch (error) {
      console.error("Error submitting support query:", error);
      toast.error(error instanceof Error ? error.message : "Failed to submit support query");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-black p-4 lg:p-8">
      <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 2xl:px-16">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl lg:text-4xl font-bold text-white font-[var(--font-space-grotesk)] mb-2">Help & Support</h1>
          <p className="text-lg text-zinc-400">Get help with your account, projects, and more</p>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Left Column - My Support Queries */}
          <div className="space-y-6">
            <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl text-white">
                  <MessageSquare className="h-6 w-6 text-blue-400" />
                  My Support Queries
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {isLoadingQueries ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="p-4 bg-zinc-800 rounded-lg animate-pulse">
                        <div className="h-4 bg-zinc-700 rounded w-3/4 mb-2"></div>
                        <div className="h-3 bg-zinc-700 rounded w-1/2 mb-2"></div>
                        <div className="h-3 bg-zinc-700 rounded w-full"></div>
                      </div>
                    ))}
                  </div>
                ) : myQueries.length > 0 ? (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {myQueries.map((query) => (
                      <div key={query.id} className="p-4 bg-white/5 border border-white/10 rounded-lg hover:border-white/20 transition-all">
                        <div className="flex items-start justify-between mb-3">
                          <h3 className="font-semibold text-white line-clamp-1">{query.subject}</h3>
                          <Badge className={`text-xs font-medium border ${getStatusColor(query.status)} flex items-center gap-1`}>
                            {getStatusIcon(query.status)}
                            {query.status.replace('_', ' ')}
                          </Badge>
                        </div>
                        
                        <p className="text-sm text-zinc-400 line-clamp-2 mb-3">{query.message}</p>
                        
                        {query.response && (
                          <div className="mt-3 p-3 bg-blue-500/20 rounded-lg border border-blue-500/30">
                            <p className="text-sm font-medium text-blue-300 mb-1">Admin Response:</p>
                            <p className="text-sm text-blue-200">{query.response}</p>
                          </div>
                        )}
                        
                        <div className="flex items-center gap-4 mt-3 text-xs text-zinc-500">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(query.createdAt).toLocaleDateString()}
                          </div>
                          {query.resolvedAt && (
                            <div className="flex items-center gap-1 text-green-400">
                              <CheckCircle className="h-3 w-3" />
                              Resolved {new Date(query.resolvedAt).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <MessageCircle className="h-12 w-12 text-zinc-500 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-white mb-2">No support queries yet</h3>
                    <p className="text-zinc-400">When you submit a support query, it will appear here.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Contact Support */}
          <div className="space-y-6">
            <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl text-white">
                  <Send className="h-6 w-6 text-blue-400" />
                  Contact Support
                </CardTitle>
                <p className="text-sm text-zinc-400">Submit a new support query and we'll get back to you</p>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="subject" className="text-sm font-medium text-white">
                      Subject <span className="text-red-400">*</span>
                    </Label>
                    <Input 
                      id="subject" 
                      placeholder="What's your question about?"
                      value={formData.subject}
                      onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                      required
                      className="mt-1 bg-zinc-800/50 text-white border-white/10"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="message" className="text-sm font-medium text-white">
                      Message <span className="text-red-400">*</span>
                    </Label>
                    <Textarea
                      id="message"
                      placeholder="Describe your issue in detail..."
                      rows={6}
                      value={formData.message}
                      onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                      required
                      className="mt-1 bg-zinc-800/50 text-white border-white/10"
                    />
                    <p className="text-xs text-zinc-500 mt-1">
                      Minimum 10 characters required
                    </p>
                  </div>
                  
                  <Button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="w-full bg-white text-black hover:bg-zinc-200 rounded-2xl"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="animate-spin h-4 w-4 mr-2" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Send Message
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Contact Channels */}
            <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg text-white">
                  <MessageCircle className="h-5 w-5 text-blue-400" />
                  Other Ways to Reach Us
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-lg">
                  <div className="p-2 bg-blue-500/20 border border-blue-500/30 rounded-lg">
                    <Mail className="h-5 w-5 text-blue-400" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-white">GitHub Issues</p>
                    <p className="text-sm text-zinc-400">Report bugs or ask questions about the project</p>
                  </div>
                  <Button variant="ghost" size="sm" className="text-white hover:bg-white/10" asChild>
                    <a href={BRAND.issuesUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* FAQ Section */}
        <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl text-white">
              <HelpCircle className="h-6 w-6 text-blue-400" />
              Frequently Asked Questions
            </CardTitle>
            <p className="text-sm text-zinc-400">Find quick answers to common questions</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
              <Input
                placeholder="Search FAQs..."
                className="pl-9 bg-zinc-800/50 text-white border-white/10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <Accordion type="single" collapsible className="w-full">
              {filteredFaqs.map((faq, index) => (
                <AccordionItem key={index} value={`item-${index}`} className="border-white/10">
                  <AccordionTrigger className="text-left text-white hover:text-zinc-300">{faq.question}</AccordionTrigger>
                  <AccordionContent className="text-zinc-400 leading-relaxed">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            
            {filteredFaqs.length === 0 && searchQuery && (
              <div className="text-center py-8">
                <Search className="h-8 w-8 text-zinc-500 mx-auto mb-2" />
                <p className="text-zinc-400">No FAQs found matching your search.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Submission Guidelines */}
        <Card className="bg-blue-500/20 border border-blue-500/30 rounded-3xl">
          <CardContent className="p-6">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-blue-400 mt-0.5" />
              <div>
                <h3 className="font-semibold text-blue-300 mb-2">💡 Tips for Faster Support</h3>
                <ul className="text-sm text-blue-200 space-y-1">
                  <li>• Include screenshots if your issue involves the dashboard or payments</li>
                  <li>• Be specific about error messages or unexpected behavior</li>
                  <li>• Mention your browser and device type for technical issues</li>
                  <li>• Check the FAQs above before submitting a new query</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 