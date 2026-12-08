"use client"
import BrandMark from "@/components/BrandMark";

import { BRAND } from "@/lib/brand";
import { useState } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import BrandLogo from "@/components/BrandLogo"
import { ChevronDown, Sparkles, Mail } from "lucide-react"
import { trackEvent } from "@/lib/metaClientTracking"

export default function SignUpPage() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "",
  })
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Signup failed")
      }

      trackEvent("CompleteRegistration", {
        registration_method: "legacy",
      })

      router.push("/login")
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Logo Header */}
      <div className="sm:hidden flex justify-center pt-6 pb-4">
        <div className="flex items-center gap-2">
          <BrandMark className="h-6 w-6 shrink-0" />
          <h1 className="text-xl font-bold text-gray-900">{BRAND.name}</h1>
        </div>
      </div>
      
      {/* Desktop Logo */}
      <div className="hidden sm:block">
        <BrandLogo variant="dark" />
      </div>
      
      <div className="flex min-h-screen items-center justify-center pt-4 sm:pt-0">
        <div className="w-full max-w-md space-y-8 px-4">
          <div className="text-center">
            <h2 className="mt-6 text-3xl font-bold tracking-tight">
              Create your account
            </h2>
          </div>
          <div className="flex flex-col gap-4 mt-8">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="w-full flex items-center justify-center gap-2">
                  Sign up as a Client
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-full" align="center">
                <DropdownMenuItem asChild>
                  <button 
                    onClick={() => router.push("/client-intake-new")} 
                    className="flex items-center gap-2 w-full p-2"
                  >
                    <Sparkles className="h-4 w-4 text-blue-600" />
                    <div className="flex flex-col items-start">
                      <span className="font-medium">AI Matchmaking Signup</span>
                      <span className="text-xs text-gray-500">Complete intake form for personalized matching</span>
                    </div>
                  </button>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <button 
                    onClick={() => router.push("/signup/consumer/quick")} 
                    className="flex items-center gap-2 w-full p-2"
                  >
                    <Mail className="h-4 w-4 text-green-600" />
                    <div className="flex flex-col items-start">
                      <span className="font-medium">Quick Email Signup</span>
                      <span className="text-xs text-gray-500">Fast signup with just email verification</span>
                    </div>
                  </button>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button className="w-full" variant="outline" onClick={() => router.push("/signup/provider")}>Sign up as an Expert</Button>
          </div>
        </div>
      </div>
    </div>
  )
} 