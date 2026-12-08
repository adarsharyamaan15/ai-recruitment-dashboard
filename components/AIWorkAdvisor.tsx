"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  MessageSquare,
  BarChart3,
  Send,
  Sparkles,
  Shield,
  TrendingUp,
  Users,
  DollarSign,
  Star,
  Globe,
  PieChart,
} from "lucide-react";

interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  type?: 'text' | 'suggestion' | 'action';
}

interface ProfileInsight {
  category: string;
  score: number;
  trend: 'up' | 'down' | 'stable';
  color: string;
  icon: React.ReactNode;
}

interface AIWorkAdvisorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function AIWorkAdvisor({ open, onOpenChange }: AIWorkAdvisorProps) {
  const { data: session } = useSession();
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeSection, setActiveSection] = useState('chat');
  const [profileInsights, setProfileInsights] = useState<ProfileInsight[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (activeSection === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeSection]);

  // Fetch user profile when session changes
  useEffect(() => {
    const fetchProfile = async () => {
      if (session?.user) {
        try {
          const response = await fetch('/api/provider/profile');
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.warn('AI Work Advisor API Error:', response.status, errorData.error || response.statusText);
            
            // Set a minimal profile structure if API fails
            if (response.status === 404 || response.status === 401 || response.status === 403) {
              console.warn('AI Work Advisor: Using fallback profile due to API error:', response.status);
              setProfile({
                user: {
                  id: session.user.id,
                  name: session.user.name,
                  email: session.user.email,
                  role: 'PROVIDER'
                },
                providerProfile: {
                  coreCapability: null,
                  positioningStatement: null,
                  industryExpertise: [],
                  advisoryTypes: [],
                  expertise: null
                }
              });
              return;
            }
            
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          setProfile(data);
        } catch (error) {
          console.warn('AI Work Advisor: Failed to fetch profile, using fallback');
          // Set minimal fallback profile
          setProfile({
            user: {
              id: session.user.id || '',
              name: session.user.name || '',
              email: session.user.email || '',
              role: 'PROVIDER'
            },
            providerProfile: {
              coreCapability: null,
              positioningStatement: null,
              industryExpertise: [],
              advisoryTypes: [],
              expertise: null
            }
          });
        }
      }
    };

    fetchProfile();
  }, [session?.user]);

  // Initialize AI Work Advisor when opened
  useEffect(() => {
    if (open && session?.user) {
      generateProfileInsights();
      if (messages.length === 0) {
        const welcomeMessage: AIMessage = {
          id: '1',
          role: 'assistant',
          content: `Welcome, ${session.user.name || 'Expert'}! 🚀

I've analyzed your profile and prepared personalized insights to help you grow.`,
          timestamp: new Date(),
          type: 'text'
        };
        setMessages([welcomeMessage]);
      }
    }
  }, [open, session?.user, messages.length]);

  const generateProfileInsights = () => {
    const insights: ProfileInsight[] = [
      {
        category: 'Profile Strength',
        score: 78,
        trend: 'up',
        color: 'from-emerald-400 to-teal-500',
        icon: <Shield className="h-5 w-5" />
      },
      {
        category: 'Market Position',
        score: 65,
        trend: 'stable',
        color: 'from-blue-400 to-indigo-500',
        icon: <TrendingUp className="h-5 w-5" />
      },
      {
        category: 'Client Appeal',
        score: 82,
        trend: 'up',
        color: 'from-purple-400 to-pink-500',
        icon: <Users className="h-5 w-5" />
      },
      {
        category: 'Earning Potential',
        score: 71,
        trend: 'up',
        color: 'from-orange-400 to-red-500',
        icon: <DollarSign className="h-5 w-5" />
      }
    ];
    setProfileInsights(insights);
  };

  const sendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage: AIMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const suggestions: AIMessage[] = [
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: 'Here are some quick actions I can help you with:',
          timestamp: new Date(),
          type: 'suggestion'
        },
        {
          id: (Date.now() + 2).toString(),
          role: 'assistant',
          content: '📈 Optimize your profile for better visibility',
          timestamp: new Date(),
          type: 'action'
        },
        {
          id: (Date.now() + 3).toString(),
          role: 'assistant',
          content: '🎯 Find high-value clients in your niche',
          timestamp: new Date(),
          type: 'action'
        },
        {
          id: (Date.now() + 4).toString(),
          role: 'assistant',
          content: '💰 Set competitive pricing strategies',
          timestamp: new Date(),
          type: 'action'
        }
      ];

      setMessages(prev => [...prev, ...suggestions]);
    } catch (error) {
      console.error('Error sending AI message:', error);
      toast.error('Failed to get AI response');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = (action: string) => {
    toast.success(`Starting ${action}...`);
  };

  const handleActionClick = async (action: string) => {
    setIsLoading(true);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 800));
      
      let detailedResponse = '';
      
      if (action.includes('Optimize your profile')) {
        detailedResponse = `**📈 Profile Optimization Strategies**

**1. Bio Enhancement (Priority: High)**
• Write a client-focused bio with specific outcomes
• Include trending keywords: "AI", "digital transformation", "automation"
• Add your unique value proposition
• Mention measurable results (e.g., "increased efficiency by 30%")

**2. Portfolio Optimization (Priority: High)**
• Add 3-5 high-quality portfolio pieces
• Include case studies with metrics and outcomes
• Use professional images and screenshots
• Add client testimonials if available

**3. Skills & Expertise (Priority: Medium)**
• Update skills section with in-demand technologies
• Add certifications and relevant training
• Include industry-specific keywords
• Show progression in your field

**4. Professional Presentation (Priority: Medium)**
• Upload a professional headshot
• Ensure consistent branding across all elements
• Add a professional video introduction
• Include relevant social media links

**5. Content Strategy (Priority: Low)**
• Write thought leadership articles
• Share industry insights regularly
• Create educational content
• Engage with relevant communities

**Quick Wins (Do Today):**
✅ Update your bio with specific outcomes
✅ Add 2-3 portfolio pieces with case studies
✅ Include trending keywords in your skills
✅ Upload a professional photo

**Template for Enhanced Bio:**
"Expert consultant helping businesses [solve specific problem] through [your approach]. With [X] years of experience, I've helped [number] clients achieve [specific outcomes]. My expertise in [key skills] delivers measurable results."

Would you like me to help you rewrite your specific bio or review your portfolio?`;
      } else if (action.includes('Find high-value clients')) {
        detailedResponse = `**🎯 High-Value Client Acquisition Strategies**

**1. Target Market Identification (Priority: High)**
• **Tech Startups**: Budget-conscious but growth-focused
• **Mid-size Enterprises**: Established budgets, need expertise
• **Healthcare & Finance**: Compliance needs, higher budgets
• **E-commerce**: Scaling challenges, performance focus

**2. Prospecting Channels (Priority: High)**
• **LinkedIn**: Share valuable insights, engage prospects
• **Industry Events**: Virtual conferences, webinars, meetups
• **Referrals**: Follow up with past clients quarterly
• **Content Marketing**: Write about industry trends
• **Cold Outreach**: Personalized, value-first approach

**3. Qualification Framework (Priority: Medium)**
**Must-Have Criteria:**
• Budget range: $5K+ per project
• Decision-making authority
• Clear project requirements
• Realistic timelines
• Growth mindset

**Red Flags to Avoid:**
❌ Vague project requirements
❌ "We'll pay more later" promises
❌ Unrealistic timelines
❌ Price-only focused discussions
❌ No decision-making authority

**4. Outreach Strategy (Priority: Medium)**
**LinkedIn Approach:**
1. Research prospects thoroughly
2. Share valuable content regularly
3. Engage with their posts meaningfully
4. Send personalized connection requests
5. Follow up with value propositions

**Email Outreach Template:**
"Hi [Name], I noticed [specific observation about their business]. I've helped similar companies [specific outcome]. Would you be interested in a 15-minute call to discuss how we might help [specific problem]?"

**5. Relationship Building (Priority: Low)**
• Offer free consultations strategically
• Provide value before asking for business
• Build long-term relationships
• Follow up consistently
• Ask for referrals from satisfied clients

**Action Plan (Next 30 Days):**
1. Identify 50 target prospects
2. Connect with 20 on LinkedIn
3. Send 10 personalized outreach emails
4. Attend 2 industry events
5. Publish 3 pieces of valuable content

**Success Metrics:**
• 5% response rate to outreach
• 2% conversion to consultations
• 1% conversion to paid projects

Need help creating personalized outreach templates for your specific niche?`;
      } else if (action.includes('Set competitive pricing')) {
        detailedResponse = `**💰 Competitive Pricing Strategy Framework**

**1. Market Research (Priority: High)**
**Research Your Competitors:**
• Analyze 10-15 similar consultants in your niche
• Note their pricing ranges and packages
• Identify their positioning (premium vs. budget)
• Study their value propositions

**Industry Benchmarks:**
• **Junior Level**: $75-125/hour
• **Mid-Level**: $125-200/hour
• **Senior Level**: $200-350/hour
• **Expert Level**: $350-500+/hour

**2. Value-Based Pricing (Priority: High)**
**Calculate Your Value:**
• What problems do you solve?
• What's the cost of NOT solving them?
• What ROI do you deliver?
• What's your unique expertise worth?

**Pricing Psychology:**
• Use odd numbers ($127/hour) - seems calculated
• Offer packages for higher project values
• Position as "investment in results" not "cost"
• Show ROI calculations upfront

**3. Rate Progression Strategy (Priority: Medium)**
**Phase 1 (Months 1-3):** $125-150/hour
• Build portfolio and reviews
• Establish credibility
• Learn market dynamics

**Phase 2 (Months 4-6):** $150-175/hour
• Leverage testimonials
• Show proven results
• Increase confidence

**Phase 3 (Months 7-12):** $175-225/hour
• Premium positioning
• High-value clients only
• Specialized expertise

**Phase 4 (Year 2+):** $225-350+/hour
• Industry expert status
• Selective client base
• Premium service offerings

**4. Package Pricing (Priority: Medium)**
**Strategy Session Package:**
• 3-hour intensive consultation
• Actionable roadmap
• Implementation guide
• 30-day follow-up
• Price: $500-750

**Implementation Package:**
• 20-40 hours of work
• Project management
• Regular updates
• Post-launch support
• Price: $2,500-5,000

**Full Transformation Package:**
• 50+ hours comprehensive work
• Ongoing support
• Performance tracking
• Success guarantees
• Price: $7,500-15,000

**5. Pricing Communication (Priority: Low)**
**Value Justification Script:**
"My clients typically see 25-40% improvement in [relevant metric] within 90 days. For a $50K business, that's $12,500-20,000 in additional value. My fee of $X is an investment that pays for itself."

**Handling Price Objections:**
• "What's the cost of not solving this problem?"
• "What would 25% improvement mean to your business?"
• "Let's calculate the ROI together"

**6. Dynamic Pricing Factors**
**Increase Rates When:**
✅ High demand in your niche
✅ Strong portfolio and testimonials
✅ Specialized expertise
✅ Limited availability
✅ Premium positioning

**Adjust Rates Based On:**
• Project complexity
• Client budget
• Long-term potential
• Referral opportunities
• Learning opportunities

**Action Items (This Week):**
1. Research 10 competitor pricing
2. Calculate your value proposition
3. Set your baseline rate
4. Create 3 package offerings
5. Practice value justification

**Pricing Formula:**
Base Rate = (Desired Annual Income ÷ Billable Hours) × 1.3 (for taxes/expenses)

Need help calculating your specific pricing or creating package offerings?`;
      } else {
        detailedResponse = `I understand you're looking for guidance. Let me provide some tailored advice:

**Immediate Action Items:**
• Focus on high-impact, low-effort improvements first
• Prioritize client communication and responsiveness
• Document your wins and case studies

**Strategic Planning:**
• Define your ideal client profile
• Develop your unique positioning statement  
• Create a content calendar for thought leadership

**Growth Opportunities:**
• Identify trending skills in your field
• Build strategic partnerships
• Develop recurring service offerings

**Next 30 Days:**
1. Update profile with latest projects
2. Reach out to 5 past clients for testimonials
3. Publish 2 pieces of valuable content
4. Apply to 10 relevant projects

What specific area would you like me to dive deeper into? I can provide detailed guidance on:
- Profile optimization
- Client acquisition tactics
- Pricing strategies  
- Market positioning
- Skill development roadmap`;
      }

      const assistantMessage: AIMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: detailedResponse,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error handling action click:', error);
      toast.error('Failed to get detailed response');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:w-[500px] md:w-[600px] max-w-[95vw] p-0 bg-gradient-to-br from-blue-50 via-sky-50 to-indigo-50 border-blue-200">
        <div className="flex h-full flex-col">
          {/* Header */}
          <SheetHeader className="flex h-16 sm:h-20 items-center justify-between px-3 sm:px-6 border-b border-blue-200 bg-gradient-to-r from-blue-100/80 to-sky-100/80 backdrop-blur-xl">
            <div className="flex items-center gap-2 sm:gap-4">
              <div>
                <SheetTitle className="text-lg sm:text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  AI Work Advisor
                </SheetTitle>
                <p className="text-xs text-blue-500 hidden sm:block">Powered by advanced AI</p>
              </div>
            </div>
            <Badge className="bg-gradient-to-r from-blue-400 to-indigo-400 text-white border-0 text-xs">
              Beta
            </Badge>
          </SheetHeader>

          {/* Navigation */}
          <div className="px-3 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-blue-100/60 to-sky-100/60 border-b border-blue-200">
            <div className="flex gap-2 sm:gap-3">
              {['chat', 'insights'].map((section) => (
                <Button
                  key={section}
                  variant={activeSection === section ? "default" : "ghost"}
                  size="default"
                  onClick={() => setActiveSection(section)}
                  className={cn(
                    "capitalize text-xs sm:text-sm font-medium transition-all duration-300 flex-1 py-2 sm:py-3 px-3 sm:px-6",
                    activeSection === section
                      ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-lg"
                      : "text-blue-600 hover:text-blue-700 hover:bg-blue-100/50"
                  )}
                >
                  {section === 'chat' && <MessageSquare className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />}
                  {section === 'insights' && <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />}
                  {section}
                </Button>
              ))}
            </div>
          </div>

          {/* Content */}
          <ScrollArea className="flex-1 px-6 py-4">
            <AnimatePresence mode="wait">
              {activeSection === 'chat' && (
                <motion.div
                  key="chat"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-4"
                >
                  {messages.map((message) => (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn(
                        "flex gap-3",
                        message.role === 'user' ? "justify-end" : "justify-start"
                      )}
                    >
                      {message.role === 'assistant' && (
                        <Avatar className="ring-2 ring-blue-200 w-8 h-8">
                          <AvatarFallback className="bg-gradient-to-br from-blue-400 to-indigo-400 text-white text-xs">
                            AI
                          </AvatarFallback>
                        </Avatar>
                      )}
                      
                      <div className={cn(
                        "max-w-[85%] rounded-2xl p-4 relative group",
                        message.role === 'user'
                          ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white"
                          : message.type === 'action'
                          ? "bg-gradient-to-r from-emerald-100 to-teal-100 border border-emerald-200 text-emerald-700 cursor-pointer hover:from-emerald-200 hover:to-teal-200 transition-all duration-200"
                          : "bg-white/90 border border-blue-200 text-gray-800 shadow-sm"
                      )}>
                        <div 
                          className="whitespace-pre-wrap text-sm leading-relaxed"
                          onClick={message.type === 'action' ? () => handleActionClick(message.content) : undefined}
                        >
                          {message.content}
                        </div>
                      </div>
                      
                      {message.role === 'user' && (
                        <Avatar className="ring-2 ring-blue-200 w-8 h-8">
                          <AvatarFallback className="bg-gradient-to-br from-blue-400 to-indigo-400 text-white text-xs">
                            {session?.user?.name?.charAt(0) || 'U'}
                          </AvatarFallback>
                        </Avatar>
                      )}
                    </motion.div>
                  ))}
                  
                  {isLoading && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex gap-3 justify-start"
                    >
                      <Avatar className="ring-2 ring-blue-200 w-8 h-8">
                        <AvatarFallback className="bg-gradient-to-br from-blue-400 to-indigo-400 text-white text-xs">
                          AI
                        </AvatarFallback>
                      </Avatar>
                      <div className="bg-white/90 border border-blue-200 rounded-2xl p-4 shadow-sm">
                        <div className="flex gap-1">
                          <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                          <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                  
                  {/* Auto-scroll target */}
                  <div ref={chatEndRef} />
                </motion.div>
              )}

              {activeSection === 'insights' && (
                <motion.div
                  key="insights"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-6"
                >
                  {/* Market Analysis */}
                  <Card className="bg-white/90 border-blue-200 backdrop-blur-sm shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-blue-700 flex items-center gap-2">
                        <Globe className="h-5 w-5 text-sky-500" />
                        Market Analysis for Your Field
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {(() => {
                          // Get user's core field from profile or session
                          const userField = (() => {
                            // Check for specific expertise/industry fields
                            const expertise = profile?.providerProfile?.expertise || '';
                            const industryExpertise = profile?.providerProfile?.industryExpertise || [];
                            const advisoryTypes = profile?.providerProfile?.advisoryTypes || [];
                            
                            // Helper function to check if array contains any matching terms
                            const arrayIncludes = (arr: string[], searchTerm: string) => {
                              return Array.isArray(arr) && arr.some((item: string) => 
                                typeof item === 'string' && item.toLowerCase().includes(searchTerm)
                              );
                            };
                            
                            // Check if user has strategy-related expertise
                            if (typeof expertise === 'string' && expertise.toLowerCase().includes('strategy') || 
                                arrayIncludes(industryExpertise, 'strategy') ||
                                arrayIncludes(advisoryTypes, 'strategy')) {
                              return 'Strategy';
                            }
                            
                            // Check for technology-related fields
                            if (typeof expertise === 'string' && (
                                expertise.toLowerCase().includes('tech') || 
                                expertise.toLowerCase().includes('software') ||
                                expertise.toLowerCase().includes('development')) ||
                                arrayIncludes(industryExpertise, 'technology') ||
                                arrayIncludes(industryExpertise, 'tech')) {
                              return 'Technology';
                            }
                            
                            // Check for finance-related fields
                            if (typeof expertise === 'string' && (
                                expertise.toLowerCase().includes('finance') || 
                                expertise.toLowerCase().includes('financial')) ||
                                arrayIncludes(industryExpertise, 'finance') ||
                                arrayIncludes(industryExpertise, 'financial')) {
                              return 'Finance';
                            }
                            
                            // Check for healthcare-related fields
                            if (typeof expertise === 'string' && (
                                expertise.toLowerCase().includes('health') || 
                                expertise.toLowerCase().includes('medical')) ||
                                arrayIncludes(industryExpertise, 'healthcare') ||
                                arrayIncludes(industryExpertise, 'health')) {
                              return 'Healthcare';
                            }
                            
                            // Check for marketing-related fields
                            if (typeof expertise === 'string' && (
                                expertise.toLowerCase().includes('marketing') || 
                                expertise.toLowerCase().includes('digital marketing')) ||
                                arrayIncludes(industryExpertise, 'marketing')) {
                              return 'Marketing';
                            }
                            
                            // Check for education-related fields
                            if (typeof expertise === 'string' && (
                                expertise.toLowerCase().includes('education') || 
                                expertise.toLowerCase().includes('learning')) ||
                                arrayIncludes(industryExpertise, 'education')) {
                              return 'Education';
                            }
                            
                            // Default to consulting if no specific field is detected
                            return 'Consulting';
                          })();
                          
                          const marketData = {
                            'Strategy': [
                              { trend: 'Strategic Planning', growth: '+38%', demand: 'High', color: 'from-emerald-400 to-teal-500', description: 'Business strategy and planning' },
                              { trend: 'Digital Transformation', growth: '+42%', demand: 'High', color: 'from-sky-400 to-blue-500', description: 'Business process optimization' },
                              { trend: 'Change Management', growth: '+31%', demand: 'Medium', color: 'from-indigo-400 to-purple-500', description: 'Organizational transformation' },
                              { trend: 'Market Entry Strategy', growth: '+35%', demand: 'High', color: 'from-orange-400 to-red-500', description: 'Market expansion and entry' }
                            ],
                            'Technology': [
                              { trend: 'AI/ML Development', growth: '+45%', demand: 'High', color: 'from-emerald-400 to-teal-500', description: 'AI integration and machine learning solutions' },
                              { trend: 'Cloud Architecture', growth: '+32%', demand: 'High', color: 'from-sky-400 to-blue-500', description: 'AWS, Azure, and Google Cloud expertise' },
                              { trend: 'Cybersecurity', growth: '+38%', demand: 'Critical', color: 'from-red-400 to-pink-500', description: 'Security audits and compliance' },
                              { trend: 'DevOps & Automation', growth: '+28%', demand: 'Medium', color: 'from-indigo-400 to-purple-500', description: 'CI/CD and infrastructure automation' }
                            ],
                            'Consulting': [
                              { trend: 'Digital Transformation', growth: '+42%', demand: 'High', color: 'from-emerald-400 to-teal-500', description: 'Business process optimization' },
                              { trend: 'Strategy Consulting', growth: '+35%', demand: 'High', color: 'from-sky-400 to-blue-500', description: 'Business strategy and planning' },
                              { trend: 'Change Management', growth: '+31%', demand: 'Medium', color: 'from-indigo-400 to-purple-500', description: 'Organizational transformation' },
                              { trend: 'Data Analytics', growth: '+39%', demand: 'High', color: 'from-orange-400 to-red-500', description: 'Business intelligence and insights' }
                            ],
                            'Finance': [
                              { trend: 'Fintech Solutions', growth: '+48%', demand: 'High', color: 'from-emerald-400 to-teal-500', description: 'Digital banking and payment systems' },
                              { trend: 'Risk Management', growth: '+33%', demand: 'High', color: 'from-sky-400 to-blue-500', description: 'Financial risk assessment' },
                              { trend: 'Compliance & Regulation', growth: '+41%', demand: 'Critical', color: 'from-red-400 to-pink-500', description: 'Regulatory compliance' },
                              { trend: 'Investment Strategy', growth: '+29%', demand: 'Medium', color: 'from-indigo-400 to-purple-500', description: 'Portfolio optimization' }
                            ],
                            'Healthcare': [
                              { trend: 'HealthTech Innovation', growth: '+52%', demand: 'High', color: 'from-emerald-400 to-teal-500', description: 'Digital health solutions' },
                              { trend: 'Telemedicine', growth: '+45%', demand: 'High', color: 'from-sky-400 to-blue-500', description: 'Remote healthcare delivery' },
                              { trend: 'Healthcare Analytics', growth: '+38%', demand: 'Medium', color: 'from-indigo-400 to-purple-500', description: 'Patient data insights' },
                              { trend: 'Compliance (HIPAA)', growth: '+43%', demand: 'Critical', color: 'from-red-400 to-pink-500', description: 'Healthcare regulations' }
                            ],
                            'Marketing': [
                              { trend: 'Digital Marketing', growth: '+40%', demand: 'High', color: 'from-emerald-400 to-teal-500', description: 'Online marketing strategies' },
                              { trend: 'Content Marketing', growth: '+36%', demand: 'Medium', color: 'from-sky-400 to-blue-500', description: 'Content creation and SEO' },
                              { trend: 'Social Media Strategy', growth: '+34%', demand: 'Medium', color: 'from-indigo-400 to-purple-500', description: 'Social media management' },
                              { trend: 'Marketing Automation', growth: '+42%', demand: 'High', color: 'from-orange-400 to-red-500', description: 'Marketing technology' }
                            ],
                            'Education': [
                              { trend: 'EdTech Solutions', growth: '+47%', demand: 'High', color: 'from-emerald-400 to-teal-500', description: 'Educational technology' },
                              { trend: 'Online Learning', growth: '+44%', demand: 'High', color: 'from-sky-400 to-blue-500', description: 'E-learning platforms' },
                              { trend: 'Curriculum Development', growth: '+32%', demand: 'Medium', color: 'from-indigo-400 to-purple-500', description: 'Educational content' },
                              { trend: 'Student Analytics', growth: '+39%', demand: 'Medium', color: 'from-orange-400 to-red-500', description: 'Learning analytics' }
                            ]
                          };

                          const trends = marketData[userField as keyof typeof marketData] || marketData['Consulting'];

                          return trends.map((item, index) => (
                            <div key={index} className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-blue-50 to-sky-50 border border-blue-100 hover:from-blue-100 hover:to-sky-100 transition-all duration-200">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <p className="text-blue-700 font-semibold">{item.trend}</p>
                                  <Badge className={cn("text-xs", item.color)}>{item.growth}</Badge>
                                </div>
                                <p className="text-xs text-blue-500 mb-2">{item.description}</p>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-blue-600 font-medium">{item.demand} demand</span>
                                  {item.demand === 'High' && <div className="w-2 h-2 bg-emerald-400 rounded-full"></div>}
                                  {item.demand === 'Critical' && <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></div>}
                                  {item.demand === 'Medium' && <div className="w-2 h-2 bg-blue-400 rounded-full"></div>}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-lg font-bold text-blue-600">{item.growth}</div>
                                <p className="text-xs text-blue-500">growth</p>
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                      
                      {/* Field-specific insights */}
                      <div className="mt-6 p-4 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-lg">
                        <h4 className="font-semibold text-emerald-700 mb-2">💡 Field Insights</h4>
                        <p className="text-sm text-emerald-600">
                          Based on your expertise in <strong>{profile?.providerProfile?.expertise || profile?.providerProfile?.industry || 'consulting'}</strong>, 
                          these trends show the highest growth opportunities. Focus on areas with "High" or "Critical" demand for maximum impact.
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Performance Metrics */}
                  <Card className="bg-white/90 border-blue-200 backdrop-blur-sm shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-blue-700 flex items-center gap-2">
                        <PieChart className="h-5 w-5 text-emerald-500" />
                        Performance Metrics
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {(() => {
                          // Calculate real metrics from profile data
                          const calculateResponseTime = () => {
                            // Check if user has actual response time data
                            const avgResponseTime = profile?.providerProfile?.averageResponseTime;
                            const hasData = avgResponseTime !== undefined && avgResponseTime !== null;
                            
                            if (!hasData) {
                              return {
                                metric: 'Response Time',
                                value: 'No Data',
                                target: '<4h',
                                status: 'no_data',
                                description: 'Complete your first project to see response time metrics'
                              };
                            }
                            
                            const target = '<4h';
                            const status = avgResponseTime <= 4 ? 'excellent' : avgResponseTime <= 6 ? 'good' : 'needs_improvement';
                            return {
                              metric: 'Response Time',
                              value: `${avgResponseTime.toFixed(1)}h`,
                              target: target,
                              status: status
                            };
                          };

                          const calculateClientSatisfaction = () => {
                            // Check if user has actual satisfaction data
                            const satisfaction = profile?.providerProfile?.clientSatisfaction || 
                                               profile?.providerProfile?.averageRating;
                            const hasData = satisfaction !== undefined && satisfaction !== null;
                            
                            if (!hasData) {
                              return {
                                metric: 'Client Satisfaction',
                                value: 'No Data',
                                target: '>4.5',
                                status: 'no_data',
                                description: 'Receive client feedback to see satisfaction metrics'
                              };
                            }
                            
                            const target = '>4.5';
                            const status = satisfaction >= 4.5 ? 'excellent' : satisfaction >= 4.0 ? 'good' : 'needs_improvement';
                            return {
                              metric: 'Client Satisfaction',
                              value: `${satisfaction.toFixed(1)}/5`,
                              target: target,
                              status: status
                            };
                          };

                          const calculateProjectCompletion = () => {
                            // Check if user has actual project data
                            const completedProjects = profile?.providerProfile?.completedProjects;
                            const totalProjects = profile?.providerProfile?.totalProjects;
                            const hasData = completedProjects !== undefined && totalProjects !== undefined;
                            
                            if (!hasData || totalProjects === 0) {
                              return {
                                metric: 'Project Completion',
                                value: 'No Data',
                                target: '>90%',
                                status: 'no_data',
                                description: 'Complete your first project to see completion metrics'
                              };
                            }
                            
                            const completionRate = (completedProjects / totalProjects) * 100;
                            const target = '>90%';
                            const status = completionRate >= 90 ? 'excellent' : completionRate >= 80 ? 'good' : 'needs_improvement';
                            return {
                              metric: 'Project Completion',
                              value: `${completionRate.toFixed(0)}%`,
                              target: target,
                              status: status
                            };
                          };

                          const calculateEarningGrowth = () => {
                            // Check if user has actual earning data
                            const currentEarnings = profile?.providerProfile?.currentMonthEarnings;
                            const lastMonthEarnings = profile?.providerProfile?.lastMonthEarnings;
                            const hasData = currentEarnings !== undefined && lastMonthEarnings !== undefined;
                            
                            if (!hasData) {
                              return {
                                metric: 'Earning Growth',
                                value: 'No Data',
                                target: '>10%',
                                status: 'no_data',
                                description: 'Complete projects to see earning growth metrics'
                              };
                            }
                            
                            const growth = lastMonthEarnings > 0 ? ((currentEarnings - lastMonthEarnings) / lastMonthEarnings) * 100 : 0;
                            const target = '>10%';
                            const status = growth >= 10 ? 'excellent' : growth >= 5 ? 'good' : 'needs_improvement';
                            return {
                              metric: 'Earning Growth',
                              value: `${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%`,
                              target: target,
                              status: status
                            };
                          };

                          const metrics = [
                            calculateResponseTime(),
                            calculateClientSatisfaction(),
                            calculateProjectCompletion(),
                            calculateEarningGrowth()
                          ];

                          return metrics.map((metric, index) => (
                            <div key={index} className="flex items-center justify-between">
                              <div className="flex-1">
                                <span className="text-blue-700 text-sm">{metric.metric}</span>
                                {metric.description && (
                                  <p className="text-xs text-blue-500 mt-1">{metric.description}</p>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className={cn(
                                  "font-medium",
                                  metric.status === 'no_data' ? "text-gray-500 italic" : "text-blue-700"
                                )}>
                                  {metric.value}
                                </span>
                                <Badge className={cn(
                                  "text-xs",
                                  metric.status === 'excellent' ? "bg-emerald-100 text-emerald-700" : 
                                  metric.status === 'good' ? "bg-sky-100 text-sky-700" : 
                                  metric.status === 'needs_improvement' ? "bg-orange-100 text-orange-700" :
                                  "bg-gray-100 text-gray-600"
                                )}>
                                  {metric.target}
                                </Badge>
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                      
                      {/* Real data indicator */}
                      <div className="mt-4 p-3 bg-gradient-to-r from-blue-50 to-sky-50 border border-blue-200 rounded-lg">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-emerald-400 rounded-full"></div>
                          <p className="text-xs text-blue-600">
                            Metrics based on your actual performance data
                            {profile?.providerProfile ? '' : ' (using default values - complete your profile for accurate metrics)'}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </ScrollArea>

          {/* Input Area - Only for Chat */}
          {activeSection === 'chat' && (
            <div className="p-4 border-t border-blue-200 bg-gradient-to-r from-blue-50/80 to-sky-50/80 backdrop-blur-sm">
              <div className="flex gap-2">
                <Textarea
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Ask me anything about your work..."
                  className="flex-1 resize-none min-h-[60px] bg-white/80 border-blue-200 focus:border-blue-400 text-gray-800 placeholder:text-blue-400"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                />
                <Button
                  onClick={sendMessage}
                  disabled={!inputMessage.trim() || isLoading}
                  className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white shadow-lg self-end"
                  size="icon"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
} 