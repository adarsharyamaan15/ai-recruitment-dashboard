"use client"

import { useState, Suspense, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { signIn } from "next-auth/react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import BrandLogo from "@/components/BrandLogo"
import { LoadingAnticipation } from "@/components/loadingAnticipation"
import { motion } from "framer-motion"
import { PasswordInput } from "@/components/ui/password-input"
import { validateEmail, validateEmailRealTime } from "@/lib/email-validation"
import { ArrowLeft, User, Mail, Lock, Building2, Phone } from "lucide-react"
import { trackEvent } from "@/lib/metaClientTracking"

function QuickConsumerSignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const expertId = searchParams?.get('expertId');
  const pendingSearch = searchParams?.get('search');
  const journey = searchParams?.get('journey'); // 'search', 'direct', 'intake'
  const intakeData = searchParams?.get('intakeData');
  const from = searchParams?.get('from'); // e.g., 'flow' for multi-step signup

  // All hooks must be called before any conditional returns
  const [signupData, setSignupData] = useState({
    name: "",
    email: "",
    password: "",
    verificationCode: "",
    companyName: "",
    phone: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [emailValidation, setEmailValidation] = useState(validateEmailRealTime(""));
  const [step, setStep] = useState(1);
  const [verificationAttempts, setVerificationAttempts] = useState(0);
  const [showResendPrompt, setShowResendPrompt] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);

  // Countdown timer for resend button
  useEffect(() => {
    if (resendCountdown > 0) {
      const timer = setTimeout(() => {
        setResendCountdown(resendCountdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCountdown]);

  // Check if intake-quick flow is already running to prevent conflicts
  if (typeof window !== 'undefined') {
    const projectCreationInProgress = localStorage.getItem('project-creation-in-progress');
    const createdProjectId = localStorage.getItem('created-project-id');
    const intakeFormData = localStorage.getItem('intake-form-data');
    
    if (projectCreationInProgress === 'true' || createdProjectId || intakeFormData) {
      console.log('Intake-quick flow is running or has completed, redirecting to avoid conflicts');
      router.push('/signup/consumer/intake-quick');
      return null;
    }
  }

  const handleSendVerificationCode = async () => {
    // Validate email before sending verification code
    const emailValidation = validateEmail(signupData.email);
    if (!emailValidation.isValid) {
      setError(emailValidation.errors[0] || "Please enter a valid email address");
      return;
    }

    if (!signupData.email) {
      setError("Please enter your email address first");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: signupData.email
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to send verification code");
      }

      if (data.developmentMode) {
        setSuccess(`Development mode: Verification code is ${data.code}. Check console for details.`);
      } else {
        setSuccess("Verification code sent to your email!");
      }
      setError("");
      setVerificationAttempts(0); // Reset attempts when new code is sent
      setShowResendPrompt(false); // Hide resend prompt
      setCodeSent(true); // Mark that code has been sent
      setResendCountdown(30); // Start 30 second countdown
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send verification code");
      setSuccess("");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!signupData.verificationCode) {
      setError("Please enter the verification code");
      return;
    }

    setIsVerifying(true);
    setError("");

    try {
      // First, verify the email code
      const verifyResponse = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: signupData.email,
          code: signupData.verificationCode
        }),
      });

      const verifyData = await verifyResponse.json();

      if (!verifyResponse.ok) {
        throw new Error(verifyData.message || "Failed to verify code");
      }

      if (verifyData.success) {
        setSuccess("Email verified successfully! Creating your account...");
        setVerificationAttempts(0); // Reset attempts on success
        setShowResendPrompt(false); // Hide resend prompt
        
        // Automatically create the account after email verification
        const signupResponse = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: signupData.name,
            email: signupData.email,
            password: signupData.password,
            role: "CONSUMER",
            companyName: signupData.companyName || null,
            phone: signupData.phone || null
          }),
        });
        
        const signupResponseData = await signupResponse.json();
        if (!signupResponse.ok) throw new Error(signupResponseData.error || "Failed to create account");
        
        // Automatically sign in the user after successful signup
        const signInResult = await signIn("credentials", {
          email: signupData.email,
          password: signupData.password,
          role: "CONSUMER",
          redirect: false,
        });
        
        if (signInResult?.error) {
          throw new Error("Account created but failed to sign in automatically");
        }

        trackEvent("CompleteRegistration", {
          registration_method: "consumer_quick",
          journey: journey ?? "unknown",
        });
        
        // Store journey data in localStorage for dashboard routing
        if (typeof window !== 'undefined') {
          if (expertId) {
            localStorage.setItem('selected-expert-id', expertId);
          }
          if (pendingSearch) {
            localStorage.setItem('pending-search-query', pendingSearch);
          }
          if (journey) {
            localStorage.setItem('signup-journey', journey);
          }
          if (intakeData) {
            localStorage.setItem('intake-form-data', intakeData);
          }
          // Handle multi-step flow handoff
          if (from === 'flow') {
            try {
              const raw = localStorage.getItem('ard_project_data');
              const cookies = document.cookie;
              // Optional cookie fallback for project details
              const cookieMatch = cookies.match(new RegExp('(?:^|; )project_details=([^;]*)'));
              const cookieProject = cookieMatch ? JSON.parse(decodeURIComponent(cookieMatch[1])) : undefined;
              const data = raw ? JSON.parse(raw) : { project: cookieProject };
              const intake = data?.intake || {};
              const companyStage = data?.companyStage || '';
              const workStyle = data?.workStyle || '';
              const project = data?.project || cookieProject || {};

              // Normalize fields for AI matchmaking prefill
              const domain = Array.isArray(intake?.domains) ? (intake.domains[0] || 'general') : (intake?.domains || 'general');
              const serviceType = workStyle || 'advisory';
              const projectDescription = project?.description || '';
              const projectTitle = project?.title || '';
              const deliverables = project?.deliverables || '';
              const budgetInr = project?.budgetInr || '';
              const techStack = Array.isArray(project?.techStack) ? project.techStack.join(', ') : (project?.techStack || '');
              const links = Array.isArray(project?.links) ? project.links.join(', ') : (project?.links || '');
              const startDate = project?.startDate || '';
              const endDate = project?.endDate || '';
              const primaryGoals = project?.goals || '';
              const targetAudience = project?.audience || '';
              const companyName = project?.company?.name || '';

              // Save intake-form-data for AI Match page auto-run
              const aiPrefill = {
                domain,
                companyStage: companyStage || 'early',
                serviceType,
                projectDescription,
                projectTitle,
                deliverables,
                budgetInr,
                primaryGoals,
                targetAudience,
                techStack,
                links,
                startDate,
                endDate,
                companyName,
              };
              localStorage.setItem('intake-form-data', JSON.stringify(aiPrefill));

              // Create first ClientProject (only if not already created)
              const existingProjectId = localStorage.getItem('created-project-id');
              const projectCreationInProgress = localStorage.getItem('project-creation-in-progress');
              
              // Skip project creation if intake-quick flow is running
              if (projectCreationInProgress === 'true') {
                console.log('Intake-quick flow is running, skipping project creation in legacy flow');
                return;
              }
              
              if (!existingProjectId && projectCreationInProgress !== 'true') {
                // Set flag to prevent duplicate project creation
                localStorage.setItem('project-creation-in-progress', 'true');
                
                // Set a timeout to clear the flag in case something goes wrong
                setTimeout(() => {
                  localStorage.removeItem('project-creation-in-progress');
                }, 30000); // 30 seconds timeout
                
              const savedBudgetFlow = (typeof window !== 'undefined') ? (localStorage.getItem('signup-budget') || '') : '';
              let savedDeliverablesFlow: any = undefined;
              try {
                const rawSaved = (typeof window !== 'undefined') ? localStorage.getItem('signup-deliverables') : null;
                if (rawSaved) savedDeliverablesFlow = JSON.parse(rawSaved);
              } catch {}

              const projectPayload = {
                title: projectTitle && projectTitle.trim().length > 0 ? projectTitle : `${companyName || 'My'} Project - ${domain || 'General'}`,
                description: projectDescription || 'Project created from client signup flow',
                projectDescription: projectDescription || undefined,
                domains: domain ? [domain] : [],
                companyName: companyName || undefined,
                companyStage: companyStage || undefined,
                serviceType: serviceType || undefined,
                primaryGoals: primaryGoals || undefined,
                targetAudience: targetAudience || undefined,
                techStack: techStack || undefined,
                links: links || undefined,
                startDate: startDate || undefined,
                endDate: endDate || undefined,
                roles: [],
                budget: (savedBudgetFlow && savedBudgetFlow.trim() !== '') ? savedBudgetFlow
                  : (budgetInr && String(budgetInr).trim() !== '' ? `INR ${budgetInr}` : undefined),
                deliverables: (Array.isArray(savedDeliverablesFlow) ? savedDeliverablesFlow
                  : (Array.isArray(deliverables)
                      ? deliverables
                      : (deliverables
                          ? String(deliverables)
                              .split('\\n')
                              .map((d: string) => d.trim())
                              .filter((d: string) => Boolean(d))
                          : undefined))),
              } as Record<string, any>;

                const createResp = await fetch('/api/consumer/create-project-from-intake', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    title: projectPayload.title,
                    description: projectPayload.description,
                    startDate: projectPayload.startDate,
                    endDate: projectPayload.endDate,
                    budget: projectPayload.budget,
                    budgetInr,
                    deliverables: (() => {
                      try {
                        const saved = (typeof window !== 'undefined') ? localStorage.getItem('signup-deliverables') : null;
                        if (saved) {
                          const arr = JSON.parse(saved);
                          if (Array.isArray(arr)) return arr;
                        }
                      } catch {}
                      return projectPayload.deliverables;
                    })()
                  })
                });
                if (createResp.ok) {
                  const created = await createResp.json();
                  const pj = created;
                  if (pj?.id) {
                    localStorage.setItem('created-project-id', pj.id);
                  }
                }
                // Clear the flag after project creation attempt
                localStorage.removeItem('project-creation-in-progress');
              } else {
                console.log('Project already exists, skipping creation:', existingProjectId);
              }
              // Mark journey for routing fallbacks
              localStorage.setItem('signup-journey', 'intake-flow');
            } catch (e) {
              console.error('Flow handoff failed:', e);
              // Clear the flag on error
              localStorage.removeItem('project-creation-in-progress');
            }
          } else if (journey === 'intake' && intakeData) {
            try {
              const existingProjectId = localStorage.getItem('created-project-id');
              const projectCreationInProgress = localStorage.getItem('project-creation-in-progress');
              
              // Skip project creation if intake-quick flow is running
              if (projectCreationInProgress === 'true') {
                console.log('Intake-quick flow is running, skipping project creation in legacy flow');
                return;
              }
              
              if (!existingProjectId && projectCreationInProgress !== 'true') {
                // Set flag to prevent duplicate project creation
                localStorage.setItem('project-creation-in-progress', 'true');
                
                // Set a timeout to clear the flag in case something goes wrong
                setTimeout(() => {
                  localStorage.removeItem('project-creation-in-progress');
                }, 30000); // 30 seconds timeout
                
                // Decode URL-encoded data before parsing
                const decodedIntakeData = decodeURIComponent(intakeData);
                const parsedIntakeData = JSON.parse(decodedIntakeData);
                // Normalize domains from various shapes: intake.domains | domains | domain
                const rawDomain = (parsedIntakeData && (parsedIntakeData.intake?.domains ?? parsedIntakeData.domains ?? parsedIntakeData.domain)) || null;
                const normalizedDomains = Array.isArray(rawDomain)
                  ? rawDomain.filter((d: any) => typeof d === 'string' && d.trim() !== '')
                  : (typeof rawDomain === 'string' && rawDomain.trim() !== '' ? [rawDomain] : []);
                
              // Create a comprehensive project from the intake form data
                const projectData = {
                  title: parsedIntakeData.projectTitle && parsedIntakeData.projectTitle.trim().length > 0
                    ? parsedIntakeData.projectTitle
                    : `${parsedIntakeData.companyName || 'My'} Project - ${(normalizedDomains[0] || 'General')}`,
                  description: parsedIntakeData.projectDescription || 'Project created from client intake form',
                  projectDescription: parsedIntakeData.projectDescription || undefined,
                  // domains array is what the API expects; also include other details
                  domains: normalizedDomains,
                  companyName: parsedIntakeData.companyName || undefined,
                  companyRole: parsedIntakeData.companyRole || undefined,
                  companyWebsite: parsedIntakeData.companyWebsite || undefined,
                  companyStage: parsedIntakeData.companyStage || 'early',
                  serviceType: parsedIntakeData.serviceType || 'advisory',
                  primaryGoals: parsedIntakeData.primaryGoals || '',
                  targetAudience: parsedIntakeData.targetAudience || '',
                  techStack: parsedIntakeData.techStack || '',
                  constraints: parsedIntakeData.constraints || '',
                  links: parsedIntakeData.links || '',
                  startDate: parsedIntakeData.startDate || '',
                  endDate: parsedIntakeData.endDate || '',
                  budget: parsedIntakeData.budgetInr && String(parsedIntakeData.budgetInr).trim() !== ''
                    ? `INR ${parsedIntakeData.budgetInr}`
                    : (parsedIntakeData.priceRange || undefined),
                  // Preserve objects if provided, otherwise split lines
                  deliverables: Array.isArray(parsedIntakeData.deliverables)
                    ? parsedIntakeData.deliverables
                    : (parsedIntakeData.deliverables
                        ? String(parsedIntakeData.deliverables)
                            .split('\n')
                            .map((d: string) => d.trim())
                            .filter((d: string) => Boolean(d))
                        : undefined),
                  createdAt: new Date().toISOString()
                };
                
                // Before creating, check if a client project already exists for the user
                try {
                  const existingResp = await fetch('/api/projects', { method: 'GET' });
                  if (existingResp.ok) {
                    const existingJson = await existingResp.json();
                    if (Array.isArray(existingJson) && existingJson.length > 0) {
                      localStorage.setItem('created-project-id', existingJson[0].id);
                      localStorage.setItem('intake-form-data', JSON.stringify(parsedIntakeData));
                      localStorage.removeItem('project-creation-in-progress');
                      // Skip creation since one already exists
                      return;
                    }
                  }
                } catch {}

                // Create project via API (Project table) - budget is optional now
                const projectResponse = await fetch('/api/consumer/create-project-from-intake', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    title: projectData.title,
                    description: projectData.description,
                    startDate: projectData.startDate,
                    endDate: projectData.endDate,
                    budget: projectData.budget,
                    budgetInr: parsedIntakeData.budgetInr,
                    priceRange: parsedIntakeData.priceRange,
                    deliverables: projectData.deliverables
                  })
                });
                
                if (projectResponse.ok) {
                  const created = await projectResponse.json();
                  const pj = created;
                  if (pj?.id) {
                    localStorage.setItem('created-project-id', pj.id);
                  }
                  localStorage.setItem('intake-form-data', JSON.stringify(parsedIntakeData));
                }
                // Clear the flag after project creation attempt
                localStorage.removeItem('project-creation-in-progress');
              } else {
                console.log('Project already exists, skipping duplicate creation:', existingProjectId);
              }
            } catch (error) {
              console.error('Error creating project:', error);
              // Clear the flag on error
              localStorage.removeItem('project-creation-in-progress');
            }
          }
          
          // Clear all cookies and localStorage data after successful signup
          // Clear cookies
          document.cookie = 'pending_browse_search=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax';
          document.cookie = 'client_intake_form=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax';
          
          // Clear localStorage items that are no longer needed
          localStorage.removeItem('client-intake-form');
          localStorage.removeItem('pending-project-creation');
        }
        
        // Move to success step
        setStep(2);
        
      } else {
        throw new Error(verifyData.message || "Invalid verification code");
      }
    } catch (err) {
      const newAttempts = verificationAttempts + 1;
      setVerificationAttempts(newAttempts);
      
      if (newAttempts >= 3) {
        setShowResendPrompt(true);
        setError(`Invalid code. You've tried ${newAttempts} times. Please request a new verification code.`);
      } else {
        setError(`${err instanceof Error ? err.message : "Something went wrong"} (Attempt ${newAttempts}/3)`);
      }
      // Don't clear success state - keep the verification box open
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    
    // Validate email before submission
    const emailValidation = validateEmail(signupData.email);
    if (!emailValidation.isValid) {
      setError(emailValidation.errors[0] || "Please enter a valid email address");
      return;
    }

    // If verification code is not provided, send verification code instead
    if (!signupData.verificationCode) {
      await handleSendVerificationCode();
      return;
    }

    // If verification code is provided, verify it
    await handleVerifyCode();
  };

  // Success step with redirect
  if (step === 2) {
    setTimeout(async () => {
      // Handle different signup journeys
      if (journey === 'search' && pendingSearch && pendingSearch.trim().length > 0) {
        // Journey 1: Landing page search → expert popup → match → signup → dashboard with search query
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('isNewUser', 'true');
        }
        router.push(`/consumer-dashboard/browse?search=${encodeURIComponent(pendingSearch.trim())}&newUser=true`);
      } else if (journey === 'intake' && intakeData) {
        // Journey 3: Client intake form → signup → run AI matchmaking immediately
        try {
          // Decode URL-encoded data before parsing
          const decodedIntakeData = decodeURIComponent(intakeData);
          const parsedIntakeData = JSON.parse(decodedIntakeData);
          
          console.log('Running AI matchmaking for intake journey...');
          const matchmakingResponse = await fetch('/api/ai-matchmaking', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              formData: {
                domain: parsedIntakeData.domain || 'general',
                companyStage: parsedIntakeData.companyStage || 'early',
                serviceType: parsedIntakeData.serviceType || 'advisory',
                projectDescription: parsedIntakeData.projectDescription || 'Looking for expert assistance',
                primaryGoals: parsedIntakeData.primaryGoals || '',
                targetAudience: parsedIntakeData.targetAudience || '',
                companyName: parsedIntakeData.companyName || '',
                techStack: parsedIntakeData.techStack || '',
                constraints: parsedIntakeData.constraints || '',
                links: parsedIntakeData.links || '',
                startDate: parsedIntakeData.startDate || '',
                endDate: parsedIntakeData.endDate || ''
              }
            })
          });
          
          if (matchmakingResponse.ok) {
            if (typeof window !== 'undefined') {
              sessionStorage.setItem('isNewUser', 'true');
            }
            router.push('/consumer-dashboard/matched?newUser=true');
          } else {
            if (typeof window !== 'undefined') {
              sessionStorage.setItem('isNewUser', 'true');
            }
            router.push('/consumer-dashboard/ai-match?prefill=true&newUser=true');
          }
        } catch (error) {
          console.error('AI matchmaking failed:', error);
          router.push('/consumer-dashboard/ai-match?prefill=true');
        }
      } else if (from === 'flow') {
        // Multi-step flow → run AI matchmaking immediately
        try {
          console.log('Running AI matchmaking for multi-step flow...');
          const matchmakingResponse = await fetch('/api/ai-matchmaking', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              formData: {
                domain: 'general',
                companyStage: 'early',
                serviceType: 'advisory',
                projectDescription: 'Looking for expert assistance',
                primaryGoals: '',
                targetAudience: '',
                companyName: '',
                techStack: '',
                constraints: '',
                links: '',
                startDate: '',
                endDate: ''
              }
            })
          });
          
          if (matchmakingResponse.ok) {
            if (typeof window !== 'undefined') {
              sessionStorage.setItem('isNewUser', 'true');
            }
            router.push('/consumer-dashboard/matched?newUser=true');
          } else {
            if (typeof window !== 'undefined') {
              sessionStorage.setItem('isNewUser', 'true');
            }
            router.push('/consumer-dashboard/ai-match?prefill=true&newUser=true');
          }
        } catch (error) {
          console.error('AI matchmaking failed:', error);
          router.push('/consumer-dashboard/ai-match?prefill=true');
        }
      } else {
        // Journey 2: Direct quick signup → dashboard overview section
        // Set newUser flag for welcome message
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('isNewUser', 'true');
        }
        router.push("/consumer-dashboard?newUser=true");
      }
    }, 2000);
    
    return <LoadingAnticipation />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-[#05060b] to-[#050814] relative overflow-hidden text-neutral-50">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="pointer-events-none absolute inset-0"
      >
        <div className="absolute -top-32 -left-24 h-80 w-80 rounded-full bg-[radial-gradient(circle_at_center,rgba(231,111,81,0.32),transparent_65%)] blur-3xl" />
        <div className="absolute top-40 -right-24 h-96 w-96 rounded-full bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.25),transparent_60%)] blur-3xl" />
        <div className="absolute bottom-[-140px] left-1/3 h-[260px] w-[420px] rounded-full bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.18),transparent_60%)] blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(15,23,42,0.7),transparent_55%)]" />
      </motion.div>

      {/* Mobile header with logo */}
      <div className="lg:hidden absolute top-0 left-0 right-0 z-20 p-4">
        <BrandLogo variant="dark" />
      </div>

      {/* Main content */}
      <motion.div
        className="relative z-10 min-h-screen flex flex-col lg:flex-row"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 0.61, 0.36, 1] }}
      >
        {/* Left side - Hero content */}
        <motion.div
          className="hidden lg:flex lg:w-1/2 flex-col justify-center px-12 xl:px-16"
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 0.61, 0.36, 1] }}
        >
          <div className="max-w-lg">
            <motion.div
              className="mb-8"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
            >
              <BrandLogo variant="light" />
            </motion.div>
            <motion.h1
              className="text-4xl xl:text-5xl font-light text-neutral-50 mb-6 leading-tight tracking-tight"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.18 }}
            >
              Connect with world-class experts
            </motion.h1>
            <motion.p
              className="text-base md:text-lg text-neutral-300 mb-8 leading-relaxed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.22 }}
            >
              Access our curated network of vetted professionals across technology, finance, marketing, and more.
            </motion.p>
            <motion.div
              className="space-y-4"
              initial="hidden"
              animate="show"
              variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } }}
            >
              <motion.div
                className="flex items-center gap-3 text-sm text-neutral-300"
                variants={{ hidden: { opacity: 0, x: -8 }, show: { opacity: 1, x: 0 } }}
              >
                <div className="w-1.5 h-1.5 rounded-full bg-[#E76F51]" />
                <span>AI-powered expert matching tuned to your brief</span>
              </motion.div>
              <motion.div
                className="flex items-center gap-3 text-sm text-neutral-300"
                variants={{ hidden: { opacity: 0, x: -8 }, show: { opacity: 1, x: 0 } }}
              >
                <div className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                <span>Rigorous multi-step vetting for every expert</span>
              </motion.div>
              <motion.div
                className="flex items-center gap-3 text-sm text-neutral-300"
                variants={{ hidden: { opacity: 0, x: -8 }, show: { opacity: 1, x: 0 } }}
              >
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Managed delivery with outcome-focused support</span>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>

        {/* Mobile hero section */}
        <motion.div
          className="lg:hidden pt-20 pb-8 px-4 text-center"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <motion.h1
            className="text-2xl sm:text-3xl font-semibold text-neutral-50 mb-3 leading-tight tracking-tight"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            Connect with world-class experts
          </motion.h1>
          <motion.p
            className="text-sm text-neutral-300 mb-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.18 }}
          >
            Access our curated network of verified professionals.
          </motion.p>
        </motion.div>

        {/* Right side - Signup form */}
        <motion.div
          className="w-full lg:w-1/2 flex items-center justify-center px-4 sm:px-6 lg:px-8 pb-10 lg:pb-0"
          initial={{ opacity: 0, x: 22 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 0.61, 0.36, 1] }}
        >
          <div className="w-full max-w-lg">
            <motion.div
              className="bg-[#050814]/90 backdrop-blur-2xl rounded-2xl lg:rounded-3xl shadow-[0_30px_120px_-60px_rgba(0,0,0,1)] border border-white/10 p-4 sm:p-6 lg:p-8"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2, ease: [0.22, 0.61, 0.36, 1] }}
            >
              <div className="text-center mb-4 sm:mb-6 space-y-1.5">
                <motion.h2
                  className="text-xl sm:text-2xl lg:text-3xl font-semibold text-neutral-50 mb-1"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.25 }}
                >
                  Create your account
                </motion.h2>
                <motion.p
                  className="text-xs sm:text-sm text-neutral-400"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.28 }}
                >
                  {expertId
                    ? "Sign up to connect with this expert"
                    : "Sign up to access our expert network"}
                </motion.p>
              </div>

              <motion.form
                onSubmit={handleSubmit}
                className="space-y-4 sm:space-y-5"
                initial="hidden"
                animate="show"
                variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.06 } } }}
              >
                <motion.div
                  className="space-y-2"
                  variants={{ hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0 } }}
                >
                  <Label htmlFor="name" className="flex items-center gap-2 text-sm text-neutral-200">
                    <User className="h-4 w-4" />
                    Full Name
                  </Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="Enter your full name"
                    value={signupData.name}
                    onChange={e => setSignupData({ ...signupData, name: e.target.value })}
                    required
                    className="h-10 sm:h-11 bg-white/[0.02] border border-white/15 text-neutral-50 placeholder:text-neutral-500 rounded-xl focus:border-[#E76F51]/70 focus:ring-2 focus:ring-[#E76F51]/30 focus:ring-offset-0 focus-visible:outline-none transition-colors"
                  />
                </motion.div>

                <motion.div
                  className="space-y-2"
                  variants={{ hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0 } }}
                >
                  <Label htmlFor="companyName" className="flex items-center gap-2 text-sm text-neutral-200">
                    <Building2 className="h-4 w-4" />
                    Company Name
                  </Label>
                  <Input
                    id="companyName"
                    type="text"
                    placeholder="Enter your company name"
                    value={signupData.companyName}
                    onChange={e => setSignupData({ ...signupData, companyName: e.target.value })}
                    className="h-10 sm:h-11 bg-white/[0.02] border border-white/15 text-neutral-50 placeholder:text-neutral-500 rounded-xl focus:border-[#E76F51]/70 focus:ring-2 focus:ring-[#E76F51]/30 focus:ring-offset-0 focus-visible:outline-none transition-colors"
                  />
                </motion.div>

                <motion.div
                  className="space-y-2"
                  variants={{ hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0 } }}
                >
                  <Label htmlFor="phone" className="flex items-center gap-2 text-sm text-neutral-200">
                    <Phone className="h-4 w-4" />
                    Mobile Number
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="Enter your mobile number"
                    value={signupData.phone}
                    onChange={e => setSignupData({ ...signupData, phone: e.target.value })}
                    className="h-10 sm:h-11 bg-white/[0.02] border border-white/15 text-neutral-50 placeholder:text-neutral-500 rounded-xl focus:border-[#E76F51]/70 focus:ring-2 focus:ring-[#E76F51]/30 focus:ring-offset-0 focus-visible:outline-none transition-colors"
                  />
                </motion.div>

                <motion.div
                  className="space-y-2"
                  variants={{ hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0 } }}
                >
                  <Label htmlFor="email" className="flex items-center gap-2 text-sm text-neutral-200">
                    <Mail className="h-4 w-4" />
                    Email address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={signupData.email}
                    onChange={e => {
                      setSignupData({ ...signupData, email: e.target.value });
                      setEmailValidation(validateEmailRealTime(e.target.value));
                    }}
                    required
                    className={`h-10 sm:h-11 bg-white/[0.02] border text-neutral-50 placeholder:text-neutral-500 rounded-xl focus:ring-2 focus:ring-offset-0 focus-visible:outline-none transition-colors ${
                      signupData.email.trim() !== ""
                        ? emailValidation.isValid
                          ? "border-emerald-400/70 focus:border-emerald-500 focus:ring-emerald-500/40"
                          : "border-red-400/70 focus:border-red-500 focus:ring-red-500/40"
                        : "border-white/15 focus:border-[#E76F51]/70 focus:ring-[#E76F51]/30"
                    }`}
                  />

                  {/* Email validation feedback */}
                  {signupData.email.trim() !== "" && (
                    <div className="space-y-1">
                      {emailValidation.isValid ? (
                        <p className="text-xs text-emerald-300 flex items-center gap-1">
                          ✓ Valid email address
                        </p>
                      ) : (
                        <div className="space-y-1">
                          {emailValidation.errors.map((error, index) => (
                            <p key={index} className="text-xs text-red-300 flex items-center gap-1">
                              ✗ {error}
                            </p>
                          ))}
                          {emailValidation.suggestions &&
                            emailValidation.suggestions.map((suggestion, index) => (
                              <p key={index} className="text-xs text-sky-300 flex items-center gap-1">
                                💡 {suggestion}
                              </p>
                            ))}
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="flex items-center gap-2 text-sm text-neutral-200">
                    <Lock className="h-4 w-4" />
                    Password
                  </Label>
                  <PasswordInput
                    id="password"
                    placeholder="Create a password"
                    value={signupData.password}
                    onChange={e => setSignupData({ ...signupData, password: e.target.value })}
                    required
                    className="h-10 sm:h-11 bg-white/[0.02] border border-white/15 text-neutral-50 placeholder:text-neutral-500 rounded-xl focus:border-[#E76F51]/70 focus:ring-2 focus:ring-[#E76F51]/30 focus:ring-offset-0 focus-visible:outline-none transition-colors"
                  />
                </div>

                {/* Email Verification */}
                <div className="space-y-3 p-3 sm:p-4 bg-white/[0.02] rounded-xl border border-white/10">
                  <div className="text-center">
                    <h3 className="font-semibold text-neutral-50 text-sm">Email verification required</h3>
                    <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                      {signupData.email.trim() !== ""
                        ? `We'll send a verification code to ${signupData.email}`
                        : "Enter your email above to receive a verification code"}
                    </p>
                  </div>

                  {!success && (
                    <Button
                      type="button"
                      onClick={handleSendVerificationCode}
                      disabled={isLoading || !emailValidation.isValid || signupData.email.trim() === ""}
                      className={`w-full text-sm font-medium rounded-xl transition-all duration-150 ${
                        emailValidation.isValid && signupData.email.trim() !== ""
                          ? "bg-gradient-to-r from-[#E76F51] to-[#f4a261] hover:from-[#f28466] hover:to-[#f4a261] text-black shadow-[0_12px_40px_rgba(231,111,81,0.45)] hover:shadow-[0_16px_60px_rgba(231,111,81,0.55)]"
                          : "bg-neutral-800/70 text-neutral-500 cursor-not-allowed border border-white/10"
                      }`}
                    >
                      {isLoading ? "Sending..." : "Send Verification Code"}
                    </Button>
                  )}

                  {codeSent && (
                    <div className="space-y-3">
                      {success && (
                        <div className="text-xs sm:text-sm text-emerald-200 text-center bg-emerald-500/10 p-3 rounded-lg border border-emerald-400/40">
                          {success}
                        </div>
                      )}

                      <div className="space-y-2 w-full">
                        <Label htmlFor="verificationCode" className="text-xs sm:text-sm text-neutral-200 block">
                          Verification Code
                        </Label>
                        <div className="w-full">
                          <Input
                            id="verificationCode"
                            type="text"
                            placeholder="Enter 6-digit code"
                            value={signupData.verificationCode}
                            onChange={e => setSignupData({ ...signupData, verificationCode: e.target.value })}
                            maxLength={6}
                            className="h-10 sm:h-11 bg-white/[0.02] border border-white/15 text-neutral-50 placeholder:text-neutral-500 rounded-xl focus:border-[#E76F51]/70 focus:ring-2 focus:ring-[#E76F51]/30 focus:ring-offset-0 focus-visible:outline-none w-full block transition-colors"
                          />
                        </div>
                      </div>

                      <Button
                        type="button"
                        onClick={handleVerifyCode}
                        disabled={isVerifying || !signupData.verificationCode}
                        className="w-full h-10 sm:h-11 rounded-xl bg-emerald-500/90 hover:bg-emerald-400 text-black text-sm font-semibold transition-all shadow-[0_10px_35px_rgba(16,185,129,0.45)] hover:shadow-[0_16px_55px_rgba(16,185,129,0.6)]"
                      >
                        {isVerifying ? "Verifying..." : "Verify Code"}
                      </Button>

                      {(showResendPrompt || codeSent) && (
                        <Button
                          type="button"
                          onClick={handleSendVerificationCode}
                          disabled={isLoading || resendCountdown > 0}
                          variant="outline"
                          className="w-full h-10 sm:h-11 rounded-xl border border-white/15 text-xs sm:text-sm text-neutral-300 hover:bg-white/[0.03] disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isLoading
                            ? "Sending..."
                            : resendCountdown > 0
                              ? `Resend Code (${resendCountdown}s)`
                              : "Resend Code"}
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {error && (
                  <div className="text-xs sm:text-sm text-red-200 text-center bg-red-500/10 p-3 rounded-lg border border-red-400/40">
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={isLoading || isVerifying}
                  className="w-full h-10 sm:h-11 text-sm sm:text-base font-semibold rounded-xl bg-gradient-to-r from-[#E76F51] to-[#f4a261] hover:from-[#f28466] hover:to-[#f4a261] text-black shadow-[0_16px_60px_rgba(231,111,81,0.55)] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isLoading ? "Sending code..." : isVerifying ? "Verifying..." : "Create Account"}
                </Button>
              </motion.form>

              {/* Login link */}
              <div className="text-center mt-4 sm:mt-6">
                <p className="text-neutral-400 text-xs sm:text-sm">
                  Already have an account?{" "}
                  <button
                    onClick={() => router.push("/login")}
                    className="text-neutral-200 hover:text-white underline font-medium"
                  >
                    Sign in instead
                  </button>
                </p>
              </div>

              <div className="text-center mt-3 sm:mt-4">
                <Button
                  variant="ghost"
                  onClick={() => router.back()}
                  className="flex items-center gap-2 mx-auto text-neutral-400 hover:text-neutral-100 hover:bg-white/[0.03] text-xs sm:text-sm"
                >
                  <ArrowLeft className="h-3 w-3 sm:h-4 sm:w-4" />
                  Go back
                </Button>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

export default function QuickConsumerSignupPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <QuickConsumerSignupContent />
    </Suspense>
  );
}
