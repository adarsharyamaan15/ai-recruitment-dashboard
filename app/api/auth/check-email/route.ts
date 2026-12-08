import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { validateEmail, normalizeEmail } from "@/lib/email-validation"
import { isEmailBlacklisted } from "@/lib/email-blacklist"

export async function POST(req: Request) {
  try {
    const { email } = await req.json()

    // Validate input
    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      )
    }

    // Validate email format using comprehensive validation
    const emailValidation = validateEmail(email)
    if (!emailValidation.isValid) {
      return NextResponse.json(
        { 
          error: emailValidation.errors[0] || "Invalid email format",
          suggestions: emailValidation.suggestions
        },
        { status: 400 }
      )
    }

    // Normalize email for consistent lookup (matches expert-signup and verify-code)
    const normalizedEmail = normalizeEmail(email)

    if (await isEmailBlacklisted(normalizedEmail)) {
      return NextResponse.json(
        {
          isRegistered: false,
          isBlacklisted: true,
          message: "This email is not permitted to register.",
        },
        { status: 200 }
      )
    }

    // Check if user already exists with any role (using normalized email)
    const existingUser = await prisma.user.findUnique({ 
      where: { email: normalizedEmail },
      select: { id: true, email: true, role: true }
    })
    
    if (existingUser) {
      return NextResponse.json(
        { 
          isRegistered: true,
          role: existingUser.role,
          message: `This email is already registered as a ${existingUser.role.toLowerCase()}. Please use a different email address or sign in instead.`
        },
        { status: 200 }
      )
    }

    return NextResponse.json(
      { 
        isRegistered: false,
        message: "Email is available"
      },
      { status: 200 }
    )

  } catch (error) {
    console.error("Error checking email:", error)
    
    if (error instanceof Error) {
      return NextResponse.json(
        { error: "Failed to check email availability" },
        { status: 500 }
      )
    }
    
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
} 