import { BRAND, EMAIL_FROM } from "@/lib/brand";
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { Resend } from "resend"
import { validateEmail, normalizeEmail } from "@/lib/email-validation"
import { isEmailBlacklisted } from "@/lib/email-blacklist"

export async function POST(req: Request) {
  try {
    // Check if Resend API key is configured
    const resendApiKey = process.env.RESEND_API_KEY
    
    // Without an email provider the code cannot be delivered. In production this
    // must fail closed: returning the code to the caller would let anyone verify
    // (or reset the password of) any address.
    if (!resendApiKey && process.env.NODE_ENV === "production") {
      console.error("RESEND_API_KEY is not configured - verification emails are disabled")
      return NextResponse.json(
        { error: "Email delivery is not configured on this server." },
        { status: 503 }
      )
    }

    // Development fallback: generate the code and return it so local sign-up works without Resend.
    if (!resendApiKey) {
      console.warn("RESEND_API_KEY is not configured - using development fallback")
      
      const { email } = await req.json()
      
      // Validate email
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

      // Normalize email for consistent storage
      const normalizedEmail = normalizeEmail(email)

      if (await isEmailBlacklisted(normalizedEmail)) {
        return NextResponse.json(
          { error: "This email is not permitted to register." },
          { status: 403 }
        )
      }

      // Generate a 6-digit code
      const code = Math.floor(100000 + Math.random() * 900000).toString()
      
      // Set expiration to 10 minutes from now
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

      // Store the code in the database
      await prisma.emailVerification.upsert({
        where: { email: normalizedEmail },
        update: {
          code,
          expiresAt,
          attempts: 0,
          createdAt: new Date()
        },
        create: {
          email: normalizedEmail,
          code,
          expiresAt
        }
      })

      // In development, just log the code instead of sending email
      console.log("🔐 DEVELOPMENT MODE - Verification code for", email, ":", code)
      console.log("📧 In production, this code would be sent via email")
      
      return NextResponse.json(
        { 
          message: "Verification code generated (development mode). Check console for code.",
          developmentMode: true,
          code: code // Only in development
        },
        { status: 200 }
      )
    }

    const resend = new Resend(resendApiKey)
    const { email } = await req.json()

    // Validate email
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

    // Normalize email for consistent storage and OTP lookup (verify-code uses normalized email)
    const normalizedEmail = normalizeEmail(email)

    if (await isEmailBlacklisted(normalizedEmail)) {
      return NextResponse.json(
        { error: "This email is not permitted to register." },
        { status: 403 }
      )
    }

    // Generate a 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString()
    
    // Set expiration to 10 minutes from now
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

    // Store the code in the database (always use normalized email so verify-code finds it)
    await prisma.emailVerification.upsert({
      where: { email: normalizedEmail },
      update: {
        code,
        expiresAt,
        attempts: 0,
        createdAt: new Date()
      },
      create: {
        email: normalizedEmail,
        code,
        expiresAt
      }
    })

    // Send email using Resend (delivery is case-insensitive; use normalized for consistency)
    const emailFrom = EMAIL_FROM
    
    console.log("Sending verification email:", { from: emailFrom, to: normalizedEmail })
    
    const emailResult = await resend.emails.send({
      from: emailFrom,
      to: [normalizedEmail],
      subject: `Your ${BRAND.name} verification code`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #333; text-align: center;">${BRAND.name} verification code</h2>
          <p style="color: #666; font-size: 16px;">Your verification code is:</p>
          <div style="background-color: #f5f5f5; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
            <h1 style="color: #007bff; font-size: 32px; margin: 0; letter-spacing: 4px;">${code}</h1>
          </div>
          <p style="color: #666; font-size: 14px;">This code will expire in 10 minutes.</p>
          <p style="color: #666; font-size: 14px;">If you didn't request this code, please ignore this email.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          <p style="color: #999; font-size: 12px; text-align: center;">© ${new Date().getFullYear()} ${BRAND.name}</p>
        </div>
      `
    })

    if (emailResult.error) {
      console.error("Resend error:", emailResult.error)
      
      // Provide more specific error messages for common Resend issues
      let errorMessage = "Failed to send email"
      let errorDetails = emailResult.error.message || emailResult.error
      
      if (emailResult.error.message?.includes('domain') || emailResult.error.message?.includes('verified')) {
        errorMessage = "Email domain not verified. Please contact support."
      } else if (emailResult.error.message?.includes('sandbox') || emailResult.error.message?.includes('restricted') || emailResult.error.message?.includes('own email address')) {
        errorMessage = "For testing, please use a verified email address. In production, this will work with any email."
      }
      
      return NextResponse.json(
        { 
          error: errorMessage,
          details: errorDetails
        },
        { status: 500 }
      )
    }

    console.log("Email sent successfully:", emailResult.data?.id)

    return NextResponse.json(
      { message: "Verification code sent." },
      { status: 200 }
    )

  } catch (error) {
    console.error("Error sending verification code:", error)
    
    // Log more detailed error information
    if (error instanceof Error) {
      console.error("Error name:", error.name)
      console.error("Error message:", error.message)
      console.error("Error stack:", error.stack)
      
      return NextResponse.json(
        { 
          error: "Failed to send verification code",
          details: error.message
        },
        { status: 500 }
      )
    }
    
    return NextResponse.json(
      { 
        error: "Internal server error",
        details: String(error)
      },
      { status: 500 }
    )
  }
} 