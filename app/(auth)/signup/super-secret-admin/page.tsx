"use client"

import { useState, Suspense } from "react"
import { useRouter, useSearchParams, ReadonlyURLSearchParams } from "next/navigation"
import { signIn } from "next-auth/react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { PasswordInput } from "@/components/ui/password-input"

export default function AdminSignupPageWrapper(props: any) {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>}>
      <AdminSignupPageContent {...props} />
    </Suspense>
  )
}

function AdminSignupPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams() as ReadonlyURLSearchParams
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    adminCode: "",
  })
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  // Secret key check
  const secretKey = searchParams.get("key")
  if (typeof window !== "undefined" && secretKey !== process.env.NEXT_PUBLIC_ADMIN_SECRET_KEY) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-md space-y-8 text-center">
          <h2 className="mt-6 text-3xl font-bold tracking-tight">404 Not Found</h2>
          <p className="mt-2 text-sm text-muted-foreground">This page does not exist.</p>
        </div>
      </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)



    if (!formData.adminCode) {
      setError("Admin code is required")
      setIsLoading(false)
      return
    }

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          role: "ADMIN",
          adminCode: formData.adminCode
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to create account")
      }

      // Automatically sign in the user after successful signup
      const signInResult = await signIn("credentials", {
        email: formData.email,
        password: formData.password,
        role: "ADMIN",
        redirect: false,
      });

      if (signInResult?.error) {
        throw new Error("Account created but failed to sign in automatically");
      }

      router.push("/admin-dashboard")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-bold tracking-tight">
            Create Admin Account
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign up to access the admin dashboard
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                type="text"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                required
              />
            </div>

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
              <Label htmlFor="adminCode">Admin Code</Label>
              <PasswordInput
                id="adminCode"
                placeholder="Enter admin authorization code"
                value={formData.adminCode}
                onChange={(e) =>
                  setFormData({ ...formData, adminCode: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <PasswordInput
                id="password"
                placeholder="Create a password"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                required
              />
            </div>


          </div>

          {error && (
            <div className="text-sm text-red-500 text-center">{error}</div>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={isLoading}
          >
            {isLoading ? "Creating account..." : "Create account"}
          </Button>

          <div className="text-center text-sm space-y-2">
            <div></div>
            <div className="text-muted-foreground">
              Are you a user?{" "}
              <a href="/signup/consumer" className="text-primary hover:underline">
                Sign up as Consumer
              </a>
              {" or "}
              <a href="/signup/provider" className="text-primary hover:underline">
                Provider
              </a>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
} 