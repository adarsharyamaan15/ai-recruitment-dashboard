"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useEffect, useState, Suspense } from "react"
import { motion } from "framer-motion"
import BrandLogo from "@/components/BrandLogo"
import Image from "next/image"

export default function SelectRole() {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>}>
      <SelectRoleContent />
    </Suspense>
  )
}

function SelectRoleContent() {
  const searchParams = useSearchParams()
  const [mounted, setMounted] = useState(false)
  const [hovered, setHovered] = useState<"client" | "talent" | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Get mode from URL or default to login
  const mode = mounted && searchParams ? searchParams.get("mode") || "login" : "login"

  if (!mounted) {
    return null // or a loading spinner
  }

  if (mode === "signup") {
    return (
      <main className="min-h-screen w-full flex flex-col md:flex-row">
        {/* Client Side */}
        <div className="flex-1 flex flex-col justify-center items-center relative p-4 sm:p-8 min-h-[50vh] md:min-h-screen overflow-hidden">
          {/* Background image (always visible, responsive) */}
          <div className="absolute inset-0 w-full h-full z-0">
            <Image
              src="/images/clientSignup.png"
              alt="Client Signup"
              fill
              className="object-cover object-center rounded-none md:rounded-l-2xl shadow-lg"
              priority
            />
            <div className="absolute inset-0 bg-white/70 md:bg-white/60" />
          </div>
          <div className="max-w-md w-full flex flex-col items-center z-10">
            <BrandLogo variant="dark" />
            <div className="mb-4 block md:hidden" />
            <h2 className="text-3xl font-bold mb-2 mt-6 text-blue-900">Sign up as a Client</h2>
            <p className="text-black mb-6 text-center">Find and book services from trusted Experts in your area.</p>
            <ul className="text-sm text-black mb-6 list-disc list-inside space-y-1 text-left max-w-xs mx-auto">
              <li>Post jobs and describe your needs</li>
              <li>Review expert profiles and ratings</li>
              <li>Manage bookings and schedules</li>
              <li>Secure payments and support</li>
            </ul>
            <Button asChild size="lg" className="w-full max-w-xs bg-black hover:bg-gray-800 text-white">
              <Link href="/signup/consumer/quick">Sign Up as Client</Link>
            </Button>
          </div>
        </div>
        {/* Talent Side */}
        <div className="flex-1 flex flex-col justify-center items-center relative p-4 sm:p-8 min-h-[50vh] md:min-h-screen overflow-hidden">
          {/* Background image (always visible, responsive) */}
          <div className="absolute inset-0 w-full h-full z-0">
            <Image
              src="/images/Talentsignup.png"
              alt="Talent Signup"
              fill
              className="object-cover object-center rounded-none md:rounded-r-2xl shadow-lg"
              priority
            />
            <div className="absolute inset-0 bg-black/60 md:bg-black/50" />
          </div>
          <div className="max-w-md w-full flex flex-col items-center z-10">
            <div className="mb-4 block md:hidden" />
            <h2 className="text-3xl font-bold mb-2 mt-6 text-white">Sign up as Expert</h2>
            <p className="text-white mb-6 text-center">Offer your services and grow your business with our platform.</p>
            <ul className="text-sm text-white mb-6 list-disc list-inside space-y-1 text-left max-w-xs mx-auto">
              <li>Create a professional profile</li>
              <li>Showcase your expertise and experience</li>
              <li>Receive and manage client requests</li>
              <li>Grow your business and reputation</li>
            </ul>
            <Button asChild size="lg" className="w-full max-w-xs bg-white text-black hover:bg-gray-100 border border-gray-300">
              <Link href="/signup/provider">Sign Up as Expert</Link>
            </Button>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-white">
      <BrandLogo variant="light" />
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-background to-muted/20">
        <div className="flex flex-col md:flex-row gap-6 max-w-4xl w-full">
          <Card className="flex-1 aspect-square max-w-[280px] mx-auto transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:-translate-y-1 border-2 bg-gradient-to-b from-card to-card/95 shadow-[0_8px_30px_rgb(0,0,0,0.12)]">
            <div className="h-full flex flex-col items-center justify-center p-6">
              <div className="flex flex-col items-center justify-center space-y-2 mb-4">
                <CardTitle className="text-2xl font-bold text-center">Client</CardTitle>
                <CardDescription className="text-center text-sm">
                  Find and book services from trusted Experts in your area
                </CardDescription>
              </div>
              <div className="flex items-center justify-center">
                <Button asChild size="lg" className="text-base px-6 py-4">
                  <Link href={mode === "login" ? "/login" : "/signup/consumer"}>
                    {mode === "login" ? "Sign In" : "Sign Up"}
                  </Link>
                </Button>
              </div>
            </div>
          </Card>

          <Card className="flex-1 aspect-square max-w-[280px] mx-auto transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:-translate-y-1 border-2 bg-gradient-to-b from-card to-card/95 shadow-[0_8px_30px_rgb(0,0,0,0.12)]">
            <div className="h-full flex flex-col items-center justify-center p-6">
              <div className="flex flex-col items-center justify-center space-y-2 mb-4">
                <CardTitle className="text-2xl font-bold text-center">Expert</CardTitle>
                <CardDescription className="text-center text-sm">
                  Offer your services and grow your business with our platform
                </CardDescription>
              </div>
              <div className="flex items-center justify-center">
                <Button asChild size="lg" className="text-base px-6 py-4">
                  <Link href={mode === "login" ? "/login" : "/signup/provider"}>
                    {mode === "login" ? "Sign In" : "Sign Up"}
                  </Link>
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </main>
  )
} 