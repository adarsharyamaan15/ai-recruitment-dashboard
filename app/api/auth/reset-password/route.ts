import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { hash } from "bcryptjs"
import { normalizeEmail } from "@/lib/email-validation"
import { MAX_VERIFICATION_ATTEMPTS } from "@/lib/api-auth"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, code, newPassword } = body as {
      email?: string
      code?: string
      newPassword?: string
    }

    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }
    if (!code || typeof code !== "string") {
      return NextResponse.json({ error: "Code is required" }, { status: 400 })
    }
    if (!newPassword || typeof newPassword !== "string") {
      return NextResponse.json({ error: "New password is required" }, { status: 400 })
    }
    if (newPassword.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 })
    }

    // Normalize email for consistent lookups
    const normalizedEmail = normalizeEmail(email)
    const rawEmail = email

    // Validate code against EmailVerification (try normalized, then raw)
    let verification = await prisma.emailVerification.findUnique({ where: { email: normalizedEmail } })
    if (!verification) {
      verification = await prisma.emailVerification.findUnique({ where: { email: rawEmail } })
    }
    if (!verification) {
      return NextResponse.json({ error: "No verification code found for this email" }, { status: 401 })
    }

    if (new Date() > verification.expiresAt) {
      await prisma.emailVerification.delete({ where: { email: verification.email } })
      return NextResponse.json({ error: "Verification code has expired" }, { status: 401 })
    }

    // Invalidate the code after too many wrong guesses to prevent brute forcing.
    if (verification.attempts >= MAX_VERIFICATION_ATTEMPTS) {
      await prisma.emailVerification.delete({ where: { email: verification.email } })
      return NextResponse.json(
        { error: "Too many attempts. Please request a new code." },
        { status: 429 }
      )
    }

    if (verification.code !== code) {
      await prisma.emailVerification.update({
        where: { email: verification.email },
        data: { attempts: verification.attempts + 1 },
      })
      return NextResponse.json({ error: "Invalid verification code" }, { status: 401 })
    }

    // Ensure user exists (try normalized, then raw) and update by id to avoid P2025
    const userRecord = await (async () => {
      const byNormalized = await prisma.user.findUnique({ where: { email: normalizedEmail }, select: { id: true } })
      if (byNormalized) return byNormalized
      return prisma.user.findUnique({ where: { email: rawEmail }, select: { id: true } })
    })()

    if (!userRecord) {
      return NextResponse.json({ error: "No user found for this email" }, { status: 404 })
    }

    // Update user password by ID to avoid P2025 and unlock account (only for non-admin accounts)
    const hashed = await hash(newPassword, 12)
    
    // Get user role to determine if we should unlock the account
    const user = await prisma.user.findUnique({
      where: { id: userRecord.id },
      select: { role: true },
    })
    
    const updateData: any = { password: hashed }
    
    // Only reset lock-related fields for non-admin accounts
    if (user?.role !== "ADMIN") {
      updateData.failedLoginAttempts = 0
      updateData.accountLockedUntil = null
      updateData.lastFailedLoginAt = null
    }
    
    await prisma.user.update({
      where: { id: userRecord.id },
      data: updateData as any,
    })

    // Invalidate the code so it can't be reused
    await prisma.emailVerification.delete({ where: { email: verification.email } })

    return NextResponse.json({ message: "Password has been reset successfully" }, { status: 200 })
  } catch (error) {
    console.error("Reset password error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}