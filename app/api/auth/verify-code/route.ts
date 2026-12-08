import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { normalizeEmail } from "@/lib/email-validation"
import { isEmailBlacklisted } from "@/lib/email-blacklist"
import { MAX_VERIFICATION_ATTEMPTS } from "@/lib/api-auth"

export async function POST(req: Request) {
  try {
    const { email, code } = await req.json()

    // Validate input
    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      )
    }

    if (!code || typeof code !== "string") {
      return NextResponse.json(
        { error: "Verification code is required" },
        { status: 400 }
      )
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      )
    }

    // Normalize email for consistent lookup
    const normalizedEmail = normalizeEmail(email)

    if (await isEmailBlacklisted(normalizedEmail)) {
      return NextResponse.json(
        { success: false, message: "This email is not permitted to register." },
        { status: 403 }
      )
    }

    // Find the verification record
    const verification = await prisma.emailVerification.findUnique({
      where: { email: normalizedEmail }
    })

    // Check if verification exists
    if (!verification) {
      return NextResponse.json(
        { success: false, message: "No verification code found for this email" },
        { status: 401 }
      )
    }

    // Check if code is expired
    if (new Date() > verification.expiresAt) {
      // Delete expired code
      await prisma.emailVerification.delete({
        where: { email: normalizedEmail }
      })
      
      return NextResponse.json(
        { success: false, message: "Verification code has expired" },
        { status: 401 }
      )
    }

    // Invalidate the code after too many wrong guesses to prevent brute forcing.
    if (verification.attempts >= MAX_VERIFICATION_ATTEMPTS) {
      await prisma.emailVerification.delete({ where: { email: normalizedEmail } })
      return NextResponse.json(
        { success: false, message: "Too many attempts. Please request a new code." },
        { status: 429 }
      )
    }

    // Check if code matches
    if (verification.code !== code) {
      // Increment attempts
      await prisma.emailVerification.update({
        where: { email: normalizedEmail },
        data: {
          attempts: verification.attempts + 1
        }
      })

      return NextResponse.json(
        { success: false, message: "Invalid verification code" },
        { status: 401 }
      )
    }

    // Code is valid - delete it from database
    await prisma.emailVerification.delete({
      where: { email: normalizedEmail }
    })

    return NextResponse.json(
      { success: true, message: "Email verified successfully" },
      { status: 200 }
    )

  } catch (error) {
    console.error("Error verifying code:", error)
    
    if (error instanceof Error) {
      return NextResponse.json(
        { success: false, error: "Failed to verify code" },
        { status: 500 }
      )
    }
    
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
} 