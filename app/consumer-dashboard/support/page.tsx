"use client";

import { BRAND } from "@/lib/brand";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { 
  HelpCircle, 
  MessageSquare, 
  Phone, 
  Mail, 
  Search, 
  BookOpen, 
  Video, 
  FileText, 
  Users, 
  Send, 
  Loader2,
  CheckCircle,
  AlertCircle,
  Star,
  ThumbsUp,
  ThumbsDown,
  Calendar,
  MapPin,
  Building,
  Sparkles,
  MessageCircle,
  BookOpenCheck,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

interface SupportTicket {
  id: string;
  title: string;
  description: string;
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category: string;
  createdAt: Date;
  updatedAt: Date;
}

interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: string;
  helpful: number;
  notHelpful: number;
}

export default function ConsumerSupportPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("help");
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [faqs, setFaqs] = useState<FAQ[]>([]);

  const [newTicket, setNewTicket] = useState({
    title: "",
    description: "",
    category: "",
    priority: "medium" as const,
  });

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  useEffect(() => {
    if (status === "authenticated") {
      loadSupportData();
    }
  }, [status]);

  const loadSupportData = async () => {
    try {
      setIsLoading(true);
      
      // Mock data for now
      const mockFaqs: FAQ[] = [
        {
          id: "1",
          question: "How do I find the right expert for my project?",
          answer: "You can use our AI matchmaking feature to get personalized recommendations, or browse our expert directory by category and expertise level.",
          category: "Getting Started",
          helpful: 45,
          notHelpful: 2,
        },
        {
          id: "2",
          question: "What are the different engagement models available?",
          answer: "We offer hourly, weekly, project-based, and contractor models. You can choose based on your project needs and budget.",
          category: "Billing",
          helpful: 32,
          notHelpful: 1,
        },
        {
          id: "3",
          question: "How do I communicate with my assigned expert?",
          answer: "Once matched, you can use our built-in chat system to communicate directly with your expert. Video calls and file sharing are also available.",
          category: "Communication",
          helpful: 28,
          notHelpful: 0,
        },
        {
          id: "4",
          question: "What if I'm not satisfied with the expert's work?",
          answer: "We have a satisfaction guarantee. If you're not happy with the work, we'll help you find a replacement or provide a refund.",
          category: "Quality",
          helpful: 38,
          notHelpful: 3,
        },
      ];

      const mockTickets: SupportTicket[] = [
        {
          id: "1",
          title: "Payment processing issue",
          description: "Having trouble with payment processing for my recent project.",
          status: "open",
          priority: "medium",
          category: "Billing",
          createdAt: new Date("2024-01-15"),
          updatedAt: new Date("2024-01-15"),
        },
      ];

      setFaqs(mockFaqs);
      setTickets(mockTickets);
    } catch (error) {
      console.error("Error loading support data:", error);
      toast.error("Failed to load support data");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitTicket = async () => {
    if (!newTicket.title || !newTicket.description || !newTicket.category) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      setIsSubmitting(true);
      
      // Mock API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const ticket: SupportTicket = {
        id: Date.now().toString(),
        ...newTicket,
        status: "open",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      setTickets(prev => [ticket, ...prev]);
      setNewTicket({
        title: "",
        description: "",
        category: "",
        priority: "medium",
      });
      
      toast.success("Support ticket submitted successfully");
      setActiveTab("tickets");
    } catch (error) {
      console.error("Error submitting ticket:", error);
      toast.error("Failed to submit ticket");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredFaqs = faqs.filter(faq =>
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
    faq.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (status === "loading" || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] bg-black">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center shadow-[0_0_24px_rgba(59,130,246,0.6)]">
            <Loader2 className="w-8 h-8 animate-spin text-white" />
          </div>
          <p className="text-lg font-semibold text-white">Loading support center...</p>
          <p className="text-sm text-zinc-400 mt-2">Preparing help resources</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-8 text-white">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-600 shadow-lg shadow-cyan-500/40">
            <HelpCircle className="h-8 w-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
              Support & Help Center
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Get help, find answers, and contact our support team
            </p>
          </div>
        </div>
      </motion.div>

      {/* Quick Contact Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        <Card className="border border-white/10 bg-zinc-900/80 shadow-lg hover:shadow-xl transition-shadow cursor-pointer group">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 group-hover:scale-110 transition-transform duration-300 shadow-md shadow-emerald-500/40">
                <MessageSquare className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Live chat</h3>
                <p className="text-sm text-zinc-300">Get instant help</p>
                <p className="text-xs text-zinc-500">Available 24/7</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-white/10 bg-zinc-900/80 shadow-lg hover:shadow-xl transition-shadow cursor-pointer group">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 group-hover:scale-110 transition-transform duration-300 shadow-md shadow-blue-500/40">
                <Mail className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-white">GitHub Issues</h3>
                <a href={BRAND.issuesUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-zinc-300 hover:text-white underline-offset-2 hover:underline">
                  Report a bug or ask a question
                </a>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="help" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Help center
          </TabsTrigger>
          <TabsTrigger value="faq" className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4" />
            FAQ
          </TabsTrigger>
          <TabsTrigger value="tickets" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            My tickets
          </TabsTrigger>
          <TabsTrigger value="contact" className="flex items-center gap-2">
            <Send className="h-4 w-4" />
            Contact us
          </TabsTrigger>
        </TabsList>

        {/* Help Center Tab */}
        <TabsContent value="help" className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="border border-white/10 bg-zinc-900/80 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <BookOpen className="h-5 w-5 text-blue-300" />
                  Getting started guide
                </CardTitle>
                <CardDescription className="text-zinc-400">
                  Learn how to make the most of our platform
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="font-semibold text-white">Getting started</h3>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-blue-500/10 border border-blue-500/40">
                        <div className="p-2 rounded-lg bg-blue-600/80">
                          <Sparkles className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <p className="font-medium text-blue-200">Use AI matchmaking</p>
                          <p className="text-sm text-zinc-300">Get personalized expert recommendations</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/40">
                        <div className="p-2 rounded-lg bg-emerald-600/80">
                          <Search className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <p className="font-medium text-emerald-200">Browse experts</p>
                          <p className="text-sm text-zinc-300">Explore our expert directory</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-purple-500/10 border border-purple-500/40">
                        <div className="p-2 rounded-lg bg-purple-600/80">
                          <MessageCircle className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <p className="font-medium text-purple-200">Start communication</p>
                          <p className="text-sm text-zinc-300">Connect and collaborate with experts</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h3 className="font-semibold text-white">Resources</h3>
                    <div className="space-y-3">
                      <Button variant="outline" className="w-full justify-start border-zinc-700 text-zinc-200 hover:bg-zinc-900">
                        <Video className="h-4 w-4 mr-2" />
                        Video tutorials
                      </Button>
                      <Button variant="outline" className="w-full justify-start border-zinc-700 text-zinc-200 hover:bg-zinc-900">
                        <FileText className="h-4 w-4 mr-2" />
                        Documentation
                      </Button>
                      <Button variant="outline" className="w-full justify-start border-zinc-700 text-zinc-200 hover:bg-zinc-900">
                        <Users className="h-4 w-4 mr-2" />
                        Community forum
                      </Button>
                      <Button variant="outline" className="w-full justify-start border-zinc-700 text-zinc-200 hover:bg-zinc-900">
                        <BookOpenCheck className="h-4 w-4 mr-2" />
                        Best practices
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        {/* FAQ Tab */}
        <TabsContent value="faq" className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="border border-white/10 bg-zinc-900/80 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <HelpCircle className="h-5 w-5 text-emerald-300" />
                  Frequently asked questions
                </CardTitle>
                <CardDescription className="text-zinc-400">
                  Find answers to common questions
                </CardDescription>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-500" />
                  <Input
                    placeholder="Search FAQs..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-zinc-950 border-white/10 text-white placeholder:text-zinc-500"
                  />
                </div>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="space-y-4">
                  {filteredFaqs.map((faq, index) => (
                    <motion.div
                      key={faq.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.1 }}
                    >
                      <AccordionItem value={faq.id} className="border border-white/10 rounded-lg px-4 bg-zinc-900/80">
                        <AccordionTrigger className="text-left text-zinc-100">
                          <div className="flex items-center gap-3">
                            <Badge variant="secondary" className="text-xs bg-zinc-800 text-zinc-100 border-zinc-600">
                              {faq.category}
                            </Badge>
                            <span className="font-medium">{faq.question}</span>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="pt-4">
                          <div className="space-y-4">
                            <p className="text-zinc-200 leading-relaxed">{faq.answer}</p>
                            <div className="flex items-center gap-4 pt-2 border-t border-white/10">
                              <div className="flex items-center gap-2">
                                <Button variant="ghost" size="sm" className="h-8 px-2 text-zinc-300 hover:bg-zinc-800">
                                  <ThumbsUp className="h-4 w-4 mr-1" />
                                  {faq.helpful}
                                </Button>
                                <Button variant="ghost" size="sm" className="h-8 px-2 text-zinc-300 hover:bg-zinc-800">
                                  <ThumbsDown className="h-4 w-4 mr-1" />
                                  {faq.notHelpful}
                                </Button>
                              </div>
                            </div>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    </motion.div>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        {/* My Tickets Tab */}
        <TabsContent value="tickets" className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="border border-white/10 bg-zinc-900/80 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <FileText className="h-5 w-5 text-orange-300" />
                  My support tickets
                </CardTitle>
                <CardDescription className="text-zinc-400">
                  Track the status of your support requests
                </CardDescription>
              </CardHeader>
              <CardContent>
                {tickets.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-zinc-900 flex items-center justify-center border border-zinc-700">
                      <FileText className="h-6 w-6 text-zinc-400" />
                    </div>
                    <p className="text-zinc-300">No support tickets yet</p>
                    <p className="text-sm text-zinc-500">Create your first ticket to get help</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {tickets.map((ticket) => (
                      <div key={ticket.id} className="p-4 border rounded-lg border-white/10 bg-zinc-900/80">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-semibold text-white">{ticket.title}</h4>
                          <Badge 
                            variant={ticket.status === 'open' ? 'default' : 'secondary'}
                            className="capitalize bg-zinc-800 text-zinc-100 border-zinc-600"
                          >
                            {ticket.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-zinc-300 mb-2">{ticket.description}</p>
                        <div className="flex items-center gap-4 text-xs text-zinc-500">
                          <span>Category: {ticket.category}</span>
                          <span>Priority: {ticket.priority}</span>
                          <span>Created: {ticket.createdAt.toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        {/* Contact Us Tab */}
        <TabsContent value="contact" className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Submit Ticket Form */}
              <Card className="border border-white/10 shadow-lg bg-zinc-900/80">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Send className="h-5 w-5 text-blue-300" />
                    Submit a ticket
                  </CardTitle>
                  <CardDescription className="text-zinc-400">
                    Create a new support ticket
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title" className="text-sm text-zinc-200">Title</Label>
                    <Input
                      id="title"
                      value={newTicket.title}
                      onChange={(e) => setNewTicket(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="Brief description of your issue"
                      className="bg-zinc-950 border-white/10 text-white placeholder:text-zinc-500"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category" className="text-sm text-zinc-200">Category</Label>
                    <select
                      id="category"
                      value={newTicket.category}
                      onChange={(e) => setNewTicket(prev => ({ ...prev, category: e.target.value }))}
                      className="w-full px-3 py-2 border border-white/10 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-zinc-950 text-white"
                    >
                      <option value="">Select category</option>
                      <option value="Technical">Technical Issue</option>
                      <option value="Billing">Billing & Payment</option>
                      <option value="Account">Account & Access</option>
                      <option value="General">General Inquiry</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="priority" className="text-sm text-zinc-200">Priority</Label>
                    <select
                      id="priority"
                      value={newTicket.priority}
                      onChange={(e) => setNewTicket(prev => ({ ...prev, priority: e.target.value as any }))}
                      className="w-full px-3 py-2 border border-white/10 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-zinc-950 text-white"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description" className="text-sm text-zinc-200">Description</Label>
                    <Textarea
                      id="description"
                      value={newTicket.description}
                      onChange={(e) => setNewTicket(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Please provide detailed information about your issue..."
                      rows={4}
                      className="bg-zinc-950 border-white/10 text-white placeholder:text-zinc-500"
                    />
                  </div>
                  <Button 
                    onClick={handleSubmitTicket}
                    disabled={isSubmitting}
                    className="w-full bg-white text-black hover:bg-zinc-200"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Submit ticket
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* Contact Information */}
              <Card className="border border-white/10 shadow-lg bg-zinc-900/80">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <MessageSquare className="h-5 w-5 text-emerald-300" />
                    Contact information
                  </CardTitle>
                  <CardDescription className="text-zinc-400">
                    Get in touch with our support team
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/40">
                      <div className="p-2 rounded-lg bg-emerald-600/80">
                        <MessageSquare className="h-4 w-4 text-white" />
                      </div>
                      <div>
                        <p className="font-medium text-emerald-200">Live chat</p>
                        <p className="text-sm text-zinc-300">Message your experts from My Chats</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-blue-500/10 border border-blue-500/40">
                      <div className="p-2 rounded-lg bg-blue-600/80">
                        <Mail className="h-4 w-4 text-white" />
                      </div>
                      <div>
                        <p className="font-medium text-blue-200">GitHub Issues</p>
                        <a href={BRAND.issuesUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-zinc-300 hover:text-white">Open an issue</a>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <h4 className="font-semibold text-white">Support hours</h4>
                    <div className="space-y-2 text-sm text-zinc-300">
                      <div className="flex justify-between">
                        <span>Monday - Friday</span>
                        <span>9:00 AM - 6:00 PM EST</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Saturday</span>
                        <span>10:00 AM - 4:00 PM EST</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Sunday</span>
                        <span>Closed</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  );
} 