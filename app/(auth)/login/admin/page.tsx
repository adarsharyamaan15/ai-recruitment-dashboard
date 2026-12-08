"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { signIn, useSession } from "next-auth/react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Shield, ArrowRight } from "lucide-react"
import BrandLogo from "@/components/BrandLogo"
import { PasswordInput } from "@/components/ui/password-input"

export default function AdminLoginPage() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  })
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (status === "authenticated" && (session?.user as any)?.role === "ADMIN") {
      router.push("/admin-dashboard")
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
        role: "ADMIN",
        redirect: false,
      })

      if (result?.error) {
        // Check if the error is related to account locking
        if (result.error.includes("Account locked")) {
          setError(result.error)
        } else if (result.error.includes("attempt(s) remaining")) {
          setError(result.error)
        } else {
          setError("Invalid email or password")
        }
        setIsLoading(false)
        return
      }
      // The useEffect will handle the redirect when the session updates
    } catch (err) {
      setError("An error occurred during login")
      setIsLoading(false)
    }
  }

  const handleSuperSecretLogin = () => {
    // Redirect to the super secret admin login page
    router.push("/login/super-secret-admin?key=admin123")
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 bg-gradient-to-br from-red-50 via-white to-orange-50">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <BrandLogo variant="dark" />
          </div>
          <div className="flex items-center justify-center gap-2 mb-4">
            <Shield className="h-8 w-8 text-red-600" />
            <h2 className="text-3xl font-bold tracking-tight text-gray-900">
              Admin Access
            </h2>
          </div>
          <p className="text-sm text-gray-600">
            Sign in to access the admin dashboard
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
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
                className="border-2 border-gray-300 focus:border-red-500"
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
                className="border-2 border-gray-300 focus:border-red-500"
              />
            </div>
          </div>

          {error && (
            <Alert className="border-red-200 bg-red-50">
              <AlertDescription className="text-red-800">{error}</AlertDescription>
            </Alert>
          )}

          <Button
            type="submit"
            className="w-full bg-red-600 hover:bg-red-700"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign in as Admin"
            )}
          </Button>

          <div className="text-center">
            <Button
              type="button"
              variant="outline"
              onClick={handleSuperSecretLogin}
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              <Shield className="h-4 w-4 mr-2" />
              Super Secret Admin Login
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </form>

        <div className="text-center text-xs text-gray-500">
          <p>For enhanced security, use the super secret admin login</p>
        </div>
      </div>
    </div>
  )
} 