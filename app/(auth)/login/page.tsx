"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { signIn, useSession } from "next-auth/react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2 } from "lucide-react"
import BrandLogo from "@/components/BrandLogo"
import { PasswordInput } from "@/components/ui/password-input"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { trackEvent } from "@/lib/metaClientTracking"
import { DEMO_ACCOUNTS, DEMO_ROLES, isDemoModeEnabled } from "@/lib/demo"

export default function UnifiedLoginPage() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  })
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  // Forgot password modal state
  type ResetStep = "email" | "code" | "password" | "success"
  const [forgotOpen, setForgotOpen] = useState(false)
  const [resetStep, setResetStep] = useState<ResetStep>("email")
  const [resetEmail, setResetEmail] = useState("")
  const [resetCode, setResetCode] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [fpError, setFpError] = useState("")
  const [fpInfo, setFpInfo] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [isResetting, setIsResetting] = useState(false)

  useEffect(() => {
    if (status === "authenticated") {
      const role = (session?.user as any)?.role
      if (role === "CONSUMER") {
        router.push("/consumer-dashboard")
      } else if (role === "PROVIDER") {
        // Check if provider has completed profile - this will be handled by middleware
        router.push("/provider-dashboard")
      } else if (role === "ADMIN") {
        // This should not happen as admin logins are blocked, but handle it just in case
        router.push("/login/admin")
      }
    }
  }, [status, session, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      const result = await signIn("credentials", {
        email: formData.email,
        password: formData.password,
        redirect: false,
      })

      if (result?.error) {
        // Check if the error is related to admin login restriction
        if (result.error.includes("Admin accounts cannot login through this route")) {
          setError("Admin accounts must use the admin login page.")
        } else if (result.error.includes("Account locked")) {
          setError(result.error)
        } else if (result.error.includes("attempt(s) remaining")) {
          setError(result.error)
        } else {
          setError("Invalid email or password")
        }
        setIsLoading(false)
        return
      }

      trackEvent("Login", {
        method: "credentials",
      })
      // The useEffect will handle the redirect when the session updates
    } catch (err) {
      setError("An error occurred during login")
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden bg-black">
      {/* Background decorative elements with dark theme */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Large gradient orbs */}
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-600 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse" />
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-pink-600 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      <BrandLogo variant="light" />
      
      <div className="relative z-10 w-full max-w-md space-y-8">
        <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-white/20 p-8 sm:p-10">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900">
              Welcome back
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              Sign in to your account to continue
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <PasswordInput
                id="password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                required
              />
            </div>
          </div>

          {error && (
            <Alert>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

            <Button
              type="submit"
              className="w-full bg-gray-900 hover:bg-gray-800 text-white shadow-lg hover:shadow-xl transition-all duration-200"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </Button>
          </form>
          
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                className="text-gray-600 hover:text-gray-900 underline transition-colors"
                onClick={() => {
                  setResetEmail(formData.email || "")
                  setResetCode("")
                  setNewPassword("")
                  setConfirmPassword("")
                  setFpError("")
                  setFpInfo("")
                  setResetStep("email")
                  setForgotOpen(true)
                }}
              >
                Forgot password?
              </button>
            </div>
            {isDemoModeEnabled() && (
              <div className="pt-4 border-t border-gray-200">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-gray-500 text-center mb-3">
                  Or explore a demo account
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {DEMO_ROLES.map((role) => (
                    <a
                      key={role}
                      href={`/demo/${role}`}
                      className="rounded-lg border border-gray-200 py-2 text-center text-sm font-medium text-gray-800 hover:border-gray-900 hover:bg-gray-50 transition-colors"
                    >
                      {DEMO_ACCOUNTS[role].label}
                    </a>
                  ))}
                </div>
              </div>
            )}
            <div className="text-center pt-2 border-t border-gray-200">
              <span className="text-sm text-gray-600">Don't have an account? </span>
              <a href="/select-role?mode=signup" className="text-sm text-gray-900 font-semibold hover:text-gray-700 underline transition-colors">Sign up</a>
            </div>
          </div>
        </div>
      </div>
      <Dialog open={forgotOpen} onOpenChange={(open) => {
        setForgotOpen(open)
        if (!open) {
          setTimeout(() => {
            setResetStep("email")
            setResetEmail("")
            setResetCode("")
            setNewPassword("")
            setConfirmPassword("")
            setFpError("")
            setFpInfo("")
            setIsSending(false)
            setIsResetting(false)
          }, 150)
        }
      }}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>Reset your password</DialogTitle>
            <DialogDescription>
              {resetStep === "email" && "Enter your account email and we'll send you a verification code."}
              {resetStep === "code" && "Enter the 6-digit code we sent to your email."}
              {resetStep === "password" && "Enter and confirm your new password."}
              {resetStep === "success" && "Your password has been reset. You can now sign in."}
            </DialogDescription>
          </DialogHeader>

          {fpError && (
            <Alert>
              <AlertDescription>{fpError}</AlertDescription>
            </Alert>
          )}
          {fpInfo && (
            <Alert>
              <AlertDescription>{fpInfo}</AlertDescription>
            </Alert>
          )}

          {resetStep === "email" && (
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault()
                setFpError("")
                setFpInfo("")
                if (!resetEmail || !/^\S+@\S+\.\S+$/.test(resetEmail)) {
                  setFpError("Please enter a valid email address")
                  return
                }
                try {
                  setIsSending(true)
                  const res = await fetch("/api/auth/send-code", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: resetEmail })
                  })
                  const data = await res.json()
                  if (!res.ok) {
                    setFpError(data?.error || "Failed to send code")
                    return
                  }
                  setFpInfo("Verification code sent. Check your email.")
                  setResetStep("code")
                } catch (err) {
                  setFpError("Something went wrong. Please try again.")
                } finally {
                  setIsSending(false)
                }
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="reset-email">Email</Label>
                <Input
                  id="reset-email"
                  type="email"
                  placeholder="you@example.com"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  required
                />
              </div>
              <DialogFooter>
                <Button type="submit" className="w-full" disabled={isSending}>
                  {isSending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending code...
                    </>
                  ) : (
                    "Send code"
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}

          {resetStep === "code" && (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault()
                setFpError("")
                if (!/^\d{6}$/.test(resetCode)) {
                  setFpError("Please enter the 6-digit code")
                  return
                }
                setResetStep("password")
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="reset-code">Verification code</Label>
                <Input
                  id="reset-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="123456"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
                  required
                />
              </div>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  className="text-sm underline text-muted-foreground hover:text-foreground"
                  onClick={async () => {
                    setFpError("")
                    setFpInfo("")
                    if (!resetEmail) return
                    try {
                      setIsSending(true)
                      const res = await fetch("/api/auth/send-code", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email: resetEmail })
                      })
                      const data = await res.json()
                      if (!res.ok) {
                        setFpError(data?.error || "Failed to resend code")
                        return
                      }
                      setFpInfo("Code resent. Check your email.")
                    } catch (_) {
                      setFpError("Failed to resend code. Please try again.")
                    } finally {
                      setIsSending(false)
                    }
                  }}
                >
                  Resend code
                </button>
                <button
                  type="button"
                  className="text-sm underline text-muted-foreground hover:text-foreground"
                  onClick={() => setResetStep("email")}
                >
                  Change email
                </button>
              </div>
              <DialogFooter>
                <Button type="submit" className="w-full">
                  Continue
                </Button>
              </DialogFooter>
            </form>
          )}

          {resetStep === "password" && (
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault()
                setFpError("")
                setFpInfo("")
                if (newPassword.length < 8) {
                  setFpError("Password must be at least 8 characters")
                  return
                }
                if (newPassword !== confirmPassword) {
                  setFpError("Passwords do not match")
                  return
                }
                try {
                  setIsResetting(true)
                  const res = await fetch("/api/auth/reset-password", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      email: resetEmail,
                      code: resetCode,
                      newPassword,
                    })
                  })
                  const data = await res.json()
                  if (!res.ok) {
                    setFpError(data?.error || "Failed to reset password")
                    return
                  }
                  setResetStep("success")
                  setFpInfo("Password has been reset. You can now sign in.")
                } catch (err) {
                  setFpError("Something went wrong. Please try again.")
                } finally {
                  setIsResetting(false)
                }
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="new-password">New password</Label>
                <PasswordInput
                  id="new-password"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm new password</Label>
                <PasswordInput
                  id="confirm-password"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              <DialogFooter>
                <Button type="submit" className="w-full" disabled={isResetting}>
                  {isResetting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Resetting...
                    </>
                  ) : (
                    "Reset password"
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}

          {resetStep === "success" && (
            <div className="space-y-4">
              <Button
                className="w-full"
                onClick={() => {
                  setForgotOpen(false)
                }}
              >
                Close
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
} 