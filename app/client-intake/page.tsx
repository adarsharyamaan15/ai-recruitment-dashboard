"use client";

import * as React from "react";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import BrandLogo from "@/components/BrandLogo";

type FormState = {
  name: string;
  email: string;
  password: string;
  code: string;
};

export default function ClientIntakePage() {
  return (
    <main className="font-sans min-h-dvh bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto max-w-3xl px-4 py-3 flex items-center gap-3">
          <Button type="button" variant="ghost" size="icon" className="md:hidden" aria-label="Go back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <BrandLogo variant="dark" />
          </div>
          <div className="ml-auto w-44 md:w-56">
            <Progress value={100} />
          </div>
        </div>
      </header>

      {/* Body */}
      <section className="mx-auto max-w-3xl px-4 pt-6 md:pt-10">
        <InlineBanner />
        <div className="mt-6 md:mt-8 grid md:grid-cols-[1fr_420px] gap-6 md:gap-8 items-start">
          {/* Left info */}
          <aside className="hidden md:block">
            <Card className="border-none shadow-none bg-transparent">
              <CardHeader className="p-0">
                <CardTitle className="text-pretty text-2xl text-slate-900">Create your account</CardTitle>
                <CardDescription className="text-slate-600 leading-relaxed">
                  Join in seconds. We'll verify your email to keep your workspace secure. You can change your details
                  later in settings.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0 mt-4">
                <ul className="space-y-3 text-sm text-slate-600">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                    <span>Secure by default with email verification</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                    <span>No credit card required</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                    <span>Cancel any time</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </aside>

          {/* Form */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-balance text-xl md:text-2xl">Create your account</CardTitle>
              <CardDescription>One last step — your details and email verification.</CardDescription>
            </CardHeader>
            <CardContent>
              <ClientSignupForm />
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  );
}

function ClientSignupForm() {
  const [form, setForm] = React.useState<FormState>({
    name: "",
    email: "",
    password: "",
    code: "",
  });

  const [showPassword, setShowPassword] = React.useState(false);
  const [sendingCode, setSendingCode] = React.useState(false);
  const [codeSent, setCodeSent] = React.useState(false);
  const [resendIn, setResendIn] = React.useState(0);

  const validEmail = /\S+@\S+\.\S+/.test(form.email);
  const canSendCode = validEmail && !sendingCode && resendIn === 0;

  // Simple strength scoring (0-4)
  const strength = React.useMemo(() => {
    const p = form.password;
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[a-z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return Math.min(s, 4);
  }, [form.password]);

  const strengthLabel = ["Very weak", "Weak", "Fair", "Good", "Strong"][strength] || "Very weak";

  function handleChange<K extends keyof FormState>(key: K) {
    return (e: React.ChangeEvent<HTMLInputElement>) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
  }

  async function handleSendCode() {
    if (!canSendCode) return;
    setSendingCode(true);
    // simulate API
    await new Promise((r) => setTimeout(r, 800));
    setCodeSent(true);
    setSendingCode(false);
    setResendIn(30);
  }

  React.useEffect(() => {
    if (resendIn <= 0) return;
    const id = setInterval(() => setResendIn((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(id);
  }, [resendIn]);

  const formValid = form.name.trim().length > 1 && validEmail && form.password.length >= 8 && /^\d{6}$/.test(form.code);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formValid) return;
    
    // Create project first with intake form data
    try {
      const projectData = {
        name: form.name,
        email: form.email,
        password: form.password,
        // Add project details from intake form
        projectTitle: `${form.name}'s Project`,
        projectDescription: `Project created from client intake form for ${form.name}`,
        domain: 'general', // Default domain
        status: 'draft',
        createdAt: new Date().toISOString()
      };
      
      // Store project data in localStorage for the signup process
      if (typeof window !== 'undefined') {
        localStorage.setItem('intake-form-data', JSON.stringify(projectData));
        localStorage.setItem('pending-project-creation', 'true');
      }
      
      // Redirect to dedicated intake quick signup
      window.location.href = `/signup/consumer/intake-quick?intakeData=${encodeURIComponent(JSON.stringify(projectData))}`;
    } catch (error) {
      console.error('Error preparing intake data:', error);
      // Fallback to basic redirect
      window.location.href = `/signup/consumer/intake-quick`;
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="name">Full name</Label>
          <Input
            id="name"
            placeholder="Ada Lovelace"
            autoComplete="name"
            value={form.name}
            onChange={handleChange("name")}
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            value={form.email}
            onChange={handleChange("email")}
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange("password")}
              aria-describedby="password-hint"
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-500 hover:text-slate-700"
              onClick={() => setShowPassword((s) => !s)}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <PasswordStrength id="password-hint" score={strength} label={strengthLabel} />
        </div>
      </div>

      <Separator />

      <div className="grid gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MailCheck className="h-5 w-5 text-blue-600" aria-hidden />
            <span className="text-sm font-medium text-slate-900">Email verification</span>
          </div>
          <SendCodeButton
            disabled={!canSendCode}
            onClick={handleSendCode}
            sending={sendingCode}
            countdown={resendIn}
          />
        </div>

        {codeSent ? (
          <div className="grid gap-2">
            <Label htmlFor="code">Enter 6‑digit code</Label>
            <Input
              id="code"
              inputMode="numeric"
              pattern="\d{6}"
              placeholder="123456"
              value={form.code}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                setForm((p) => ({ ...p, code: v }));
              }}
            />
            <p className="text-xs text-slate-600">
              We sent a code to {form.email}. It expires in 10 minutes.
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-600">Enter your email and send a verification code to continue.</p>
        )}
      </div>

      <div className="flex items-center justify-between pt-2">
        <Button type="button" variant="ghost" className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <Button type="submit" disabled={!formValid} className="min-w-36">
          Create account
        </Button>
      </div>
    </form>
  );
}

function InlineBanner() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-md border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-slate-800"
    >
      <div className="flex items-start gap-3">
        <CheckCircle2 className="h-5 w-5 text-blue-700 mt-0.5" aria-hidden />
        <div>
          <p className="font-medium text-slate-900">Almost there — create your account</p>
          <p className="text-slate-600">Your project details are ready. Complete signup to get started.</p>
        </div>
      </div>
    </div>
  );
}

function Progress({ value }: { value: number }) {
  return (
    <div
      className="w-full h-2 rounded-full bg-slate-200"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="h-2 rounded-full bg-blue-600 transition-all" style={{ width: `${value}%` }} />
    </div>
  );
}

function PasswordStrength({ id, score, label }: { id: string; score: number; label: string }) {
  const segments = [0, 1, 2, 3];
  return (
    <div id={id} className="space-y-1" aria-live="polite">
      <div className="grid grid-cols-4 gap-1">
        {segments.map((i) => {
          const filled = i <= score - 1;
          const filledClass = score >= 4 ? "bg-green-600" : "bg-blue-600";
          return <div key={i} className={cn("h-1.5 rounded bg-slate-200", filled && filledClass)} aria-hidden />;
        })}
      </div>
      <p className="text-xs text-slate-600">{label}</p>
    </div>
  );
}

function SendCodeButton({
  disabled,
  onClick,
  sending,
  countdown,
}: {
  disabled: boolean;
  onClick: () => void;
  sending: boolean;
  countdown: number;
}) {
  const label = sending ? "Sending…" : countdown > 0 ? `Resend in ${countdown}s` : "Send code";
  return (
    <Button type="button" variant="outline" disabled={disabled} onClick={onClick} className="min-w-28 bg-transparent">
      {label}
    </Button>
  );
}
