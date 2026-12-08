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

function IntakeQuickConsumerSignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const expertId = searchParams?.get('expertId');
  // Force journey to intake on this dedicated page
  const journey = 'intake' as const;
  const intakeData = searchParams?.get('intakeData');
  const pendingSearch = null; // not used in intake flow
  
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
  const [resendCountdown, setResendCountdown] = useState(0);
  const [codeSent, setCodeSent] = useState(false);
  const [matchmakingCompleted, setMatchmakingCompleted] = useState(false);

  const handleSendVerificationCode = async () => {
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
      setVerificationAttempts(0);
      setShowResendPrompt(false);
      setCodeSent(true); // Mark that code has been sent
      // Start countdown timer (30 seconds)
      setResendCountdown(30);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send verification code");
      setSuccess("");
    } finally {
      setIsLoading(false);
    }
  };

  // Countdown timer for resend button
  useEffect(() => {
    if (resendCountdown > 0) {
      const timer = setInterval(() => {
        setResendCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [resendCountdown]);

  const handleMatchesAndConversation = async (expertId: string | null, _projectId: string | null) => {
    try {
      // Save any existing matches collected during intake
      const existingMatchesRaw = localStorage.getItem('ard_signup_matches');
      const hadExistingMatches = Boolean(existingMatchesRaw);
      if (existingMatchesRaw) {
        try {
          const matches = JSON.parse(existingMatchesRaw);
          const saveMatchesResponse = await fetch('/api/consumer/save-signup-matches', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ matches, projectData: null })
          });
          if (saveMatchesResponse.ok) {
            localStorage.removeItem('ard_signup_matches');
          }
        } catch (e) {
          console.error('Failed to persist signup matches:', e);
        }
      }

      // No initial conversation or message creation here by design

      // Redirect user into the matching experience
      setMatchmakingCompleted(true);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('isNewUser', 'true');
      }
      if (expertId) {
        router.push(`/consumer-dashboard/match-details/${encodeURIComponent(expertId)}?newUser=true`);
        return;
      }
      if (hadExistingMatches) {
        router.push('/consumer-dashboard/matched?newUser=true');
        return;
      }
      router.push('/consumer-dashboard/ai-match?prefill=true&newUser=true');
    } catch (error) {
      console.error('Error in handleMatchesAndConversation:', error);
      setMatchmakingCompleted(true);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('isNewUser', 'true');
      }
      if (expertId) {
        router.push(`/consumer-dashboard/match-details/${encodeURIComponent(expertId)}?newUser=true`);
      } else {
        router.push('/consumer-dashboard/ai-match?prefill=true&newUser=true');
      }
    }
  };

  const handlePostSignupFlow = async (expertId: string | null, intakeData: string | null) => {
    if (!intakeData) {
      console.log('No intake data provided, skipping post-signup flow');
      return;
    }

    // Check if project creation is already in progress to prevent duplicates
    if (localStorage.getItem('project-creation-in-progress') === 'true') {
      console.log('Project creation already in progress, skipping duplicate');
      return;
    }

    // Check if project already exists
    const existingProjectId = localStorage.getItem('created-project-id');
    if (existingProjectId) {
      console.log('Project already exists, skipping creation:', existingProjectId);
      // Still need to handle matches and conversation
      await handleMatchesAndConversation(expertId, existingProjectId);
                    return;
                  }

    // Double-check: if we're here, make sure no other flow is creating projects
    if (localStorage.getItem('project-creation-in-progress') === 'true') {
      console.log('Another flow started project creation, aborting');
      return;
    }

    try {
      // Set flag to prevent duplicate project creation
      localStorage.setItem('project-creation-in-progress', 'true');
      
      // Set a timeout to clear the flag in case something goes wrong
      setTimeout(() => {
        localStorage.removeItem('project-creation-in-progress');
      }, 30000); // 30 seconds timeout
      
      // Decode URL-encoded data before parsing
      const decodedIntakeData = decodeURIComponent(intakeData);
      const parsedIntakeData = JSON.parse(decodedIntakeData);
      try {
        localStorage.setItem('intake-form-data', JSON.stringify(parsedIntakeData));
      } catch {}
      
      console.log('Starting post-signup flow with intake data:', parsedIntakeData);
      
      // Step 1: Create project from intake data (only if not already created)
      let project = null;
      const existingProjectId = localStorage.getItem('created-project-id');
      
      // Define project data for potential use in conversation creation
      // Normalize domains from various shapes: intake.domains | domains | domain
      const rawDomain = (parsedIntakeData && (parsedIntakeData.intake?.domains ?? parsedIntakeData.domains ?? parsedIntakeData.domain)) || null;
      const normalizedDomains = Array.isArray(rawDomain)
        ? rawDomain.filter((d: any) => typeof d === 'string' && d.trim() !== '')
        : (typeof rawDomain === 'string' && rawDomain.trim() !== '' ? [rawDomain] : []);

      // Read any pre-saved budget/deliverables from localStorage (saved before signup)
      const savedBudget = (typeof window !== 'undefined') ? (localStorage.getItem('signup-budget') || '') : '';
      let savedDeliverables: any = undefined;
      try {
        const rawSaved = (typeof window !== 'undefined') ? localStorage.getItem('signup-deliverables') : null;
        if (rawSaved) savedDeliverables = JSON.parse(rawSaved);
      } catch {}

      const projectData = {
        title: parsedIntakeData.projectTitle && parsedIntakeData.projectTitle.trim().length > 0
          ? parsedIntakeData.projectTitle
          : `${parsedIntakeData.companyName || 'My'} Project - ${(normalizedDomains[0] || 'General')}`,
        description: parsedIntakeData.projectDescription || 'Project created from client intake form',
        projectDescription: parsedIntakeData.projectDescription || undefined,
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
        budget: (savedBudget && savedBudget.trim() !== '') ? savedBudget
          : ((parsedIntakeData.budget && String(parsedIntakeData.budget).trim() !== '')
              ? parsedIntakeData.budget
              : (parsedIntakeData.budgetInr && String(parsedIntakeData.budgetInr).trim() !== ''
                ? `INR ${parsedIntakeData.budgetInr}`
                : (parsedIntakeData.priceRange || undefined))),
        // Deliverables: prefer saved localStorage; otherwise compute from parsed data
        deliverables: (Array.isArray(savedDeliverables) ? savedDeliverables
          : (Array.isArray(parsedIntakeData.deliverables)
              ? parsedIntakeData.deliverables
              : (parsedIntakeData.deliverables
                  ? String(parsedIntakeData.deliverables)
                      .split('\n')
                      .map((d: string) => d.trim())
                      .filter((d: string) => Boolean(d))
                  : undefined))),
        createdAt: new Date().toISOString()
      };
      
      if (existingProjectId) {
        console.log('Project already exists, using existing project ID:', existingProjectId);
        project = { id: existingProjectId };
      } else {
        console.log('Creating project with data:', projectData);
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
            // Use pre-saved deliverables when available
            deliverables: (Array.isArray(savedDeliverables) ? savedDeliverables : projectData.deliverables),
            // Pass intake metadata so it is captured on ClientProject mirror
            domain: projectData.domains[0] || null,
            domains: projectData.domains,
            companyStage: projectData.companyStage,
            serviceType: projectData.serviceType,
            primaryGoals: projectData.primaryGoals,
            targetAudience: projectData.targetAudience,
            techStack: projectData.techStack,
            constraints: projectData.constraints,
            links: projectData.links,
          })
        });
        
        if (projectResponse.ok) {
          const projectData = await projectResponse.json();
          project = projectData; // { id }
          console.log('Project created successfully:', project);
          if (project && project.id) {
            localStorage.setItem('created-project-id', project.id);
            localStorage.setItem('intake-form-data', JSON.stringify(parsedIntakeData));
                  } else {
            console.error('Project creation response missing ID:', project);
            project = null;
          }
        } else {
          console.error('Project creation failed:', projectResponse.status, await projectResponse.text());
          // Continue with match saving even if project creation failed
        }
        // Clear the flag after project creation attempt
        localStorage.removeItem('project-creation-in-progress');
      }
      
      // Step 2: Handle matches and conversation with the created project
      if (project && project.id) {
        // Add a small delay to ensure project is fully committed to database
        await new Promise(resolve => setTimeout(resolve, 1000));
        await handleMatchesAndConversation(expertId, project.id);
      } else {
        // If project creation failed, still try to handle matches without conversation
        console.log('Project creation failed or missing ID, handling matches without conversation');
        await handleMatchesAndConversation(expertId, null);
      }
      
    } catch (error) {
      console.error('Error in post-signup flow:', error);
      // Clear the flag on error
      localStorage.removeItem('project-creation-in-progress');
      // Fallback redirect
      setMatchmakingCompleted(true);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('isNewUser', 'true');
      }
      if (expertId) {
        router.push(`/consumer-dashboard/match-details/${encodeURIComponent(expertId)}?newUser=true`);
      } else {
        router.push('/consumer-dashboard/ai-match?prefill=true&newUser=true');
      }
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
        setVerificationAttempts(0);
        setShowResendPrompt(false);
        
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
          registration_method: "consumer_intake_quick",
          journey,
        });
        
        // Wait for session to be established and verify it
        let sessionEstablished = false;
        let attempts = 0;
        const maxAttempts = 10;
        
        while (!sessionEstablished && attempts < maxAttempts) {
          try {
            const sessionCheck = await fetch('/api/auth/session');
            if (sessionCheck.ok) {
              const sessionData = await sessionCheck.json();
              if (sessionData.user?.id) {
                sessionEstablished = true;
                console.log('Session established for user:', sessionData.user.id);
                }
              }
            } catch (error) {
            console.log('Session not ready yet, attempt:', attempts + 1);
          }
          
          if (!sessionEstablished) {
            await new Promise(resolve => setTimeout(resolve, 500));
            attempts++;
          }
        }
        
        if (!sessionEstablished) {
          throw new Error("Session not established after signup");
        }
        
        if (typeof window !== 'undefined') {
          if (expertId) {
            localStorage.setItem('selected-expert-id', expertId);
          }
          localStorage.setItem('signup-journey', journey);
          if (intakeData) {
            localStorage.setItem('intake-form-data', intakeData);
            // Persist budget and deliverables to localStorage for reliable post-signup creation
            try {
              const decoded = decodeURIComponent(intakeData);
              const parsed = JSON.parse(decoded);
              const normalizedBudget =
                (parsed?.budget && String(parsed.budget).trim() !== '' && parsed.budget) ||
                (parsed?.budgetInr && String(parsed.budgetInr).trim() !== '' && `INR ${parsed.budgetInr}`) ||
                (parsed?.priceRange && String(parsed.priceRange).trim() !== '' && parsed.priceRange) ||
                '';
              let normalizedDeliverables: any[] = [];
              if (Array.isArray(parsed?.deliverables)) {
                normalizedDeliverables = parsed.deliverables;
              } else if (parsed?.deliverables && typeof parsed.deliverables === 'string') {
                normalizedDeliverables = String(parsed.deliverables)
                  .split('\\n')
                  .map((d: string) => d.trim())
                  .filter((d: string) => Boolean(d));
              }
              localStorage.setItem('signup-budget', normalizedBudget);
              localStorage.setItem('signup-deliverables', JSON.stringify(normalizedDeliverables));
            } catch {}
          }
          
          // Handle post-signup flow
          await handlePostSignupFlow(expertId || null, intakeData || null);
        }
        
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
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    
    const emailValidation = validateEmail(signupData.email);
    if (!emailValidation.isValid) {
      setError(emailValidation.errors[0] || "Please enter a valid email address");
      return;
    }

    if (!signupData.verificationCode) {
      await handleSendVerificationCode();
      return;
    }

    await handleVerifyCode();
  };

  if (step === 2) {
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
                              : "Resend Code"
                          }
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
                    onClick={() => router.push('/login')}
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

export default function IntakeQuickConsumerSignupPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <IntakeQuickConsumerSignupContent />
    </Suspense>
  );
}


