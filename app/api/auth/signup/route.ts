import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { NextResponse } from "next/server"
import { validateEmail, normalizeEmail } from "@/lib/email-validation"
import { isEmailBlacklisted } from "@/lib/email-blacklist"
import { sendNewClientSignupAlert } from "@/lib/support-alerts"
import { trackServerSignup } from "@/lib/metaServerTracking"

export async function POST(req: Request) {
  try {
    const body = await req.json()
    console.log("Received signup request:", { ...body, password: "[REDACTED]" })
    
    const { name, email, password, role, adminCode, phone, companyName } = body

    // Validate required fields
    if (!name || !email || !password || !role) {
      console.log("Missing required fields:", { name: !!name, email: !!email, password: !!password, role: !!role })
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Validate email format using comprehensive validation
    const emailValidation = validateEmail(email)
    if (!emailValidation.isValid) {
      console.log("Invalid email:", email, "Errors:", emailValidation.errors)
      return NextResponse.json({ 
        error: emailValidation.errors[0] || "Invalid email format",
        suggestions: emailValidation.suggestions
      }, { status: 400 })
    }

    // Normalize email for consistent storage
    const normalizedEmail = normalizeEmail(email)

    if (await isEmailBlacklisted(normalizedEmail)) {
      return NextResponse.json(
        { error: "This email is not permitted to register." },
        { status: 403 }
      )
    }

    // Validate password length
    if (password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters long" }, { status: 400 })
    }

    // Check if user already exists with any role (using normalized email)
    try {
      const existingUser = await prisma.user.findUnique({ 
        where: { email: normalizedEmail },
        select: { id: true, email: true, role: true }
      })
      
      if (existingUser) {
        console.log("User already exists with role:", existingUser.role)
        return NextResponse.json({ 
          error: `This email is already registered as a ${existingUser.role.toLowerCase()}. Please use a different email address.` 
        }, { status: 400 })
      }
    } catch (dbError) {
      console.error("Error checking existing user:", dbError)
      return NextResponse.json({ error: "Database error while checking existing user" }, { status: 500 })
    }

    // Validate admin code if signing up as admin
    if (role === "ADMIN") {
      if (!adminCode) {
        console.log("Admin code missing")
        return NextResponse.json({ error: "Admin code is required" }, { status: 400 })
      }
      if (adminCode !== process.env.ADMIN_CODE) {
        console.log("Invalid admin code attempt")
        return NextResponse.json({ error: "Invalid admin code" }, { status: 400 })
      }
    }

    // Hash password
    let hashedPassword
    try {
      hashedPassword = await bcrypt.hash(password, 10)
    } catch (hashError) {
      console.error("Error hashing password:", hashError)
      return NextResponse.json({ error: "Error processing password" }, { status: 500 })
    }

    try {
      // Create user with transaction to ensure all related data is created
      const user = await prisma.$transaction(async (tx) => {
        console.log("Creating user with role:", role)
        
        // Create the user with normalized email
        const newUser = await tx.user.create({
          data: {
            name,
            email: normalizedEmail,
            password: hashedPassword,
            role,
            phone: phone || null,
            companyName: companyName || null
          }
        })
        console.log("User created:", { id: newUser.id, email: newUser.email })

        // Save signup matches if they exist (for consumer role)
        if (role === "CONSUMER") {
          try {
            console.log("🔍 Checking for signup matches to save...");
            // Note: We can't access localStorage from server-side, so we'll handle this differently
            // The matches will be saved when the user first visits the dashboard
            console.log("📋 Signup matches will be saved when user first visits dashboard");
          } catch (error) {
            console.error("❌ Error handling signup matches:", error);
          }
        }

        // Create role-specific profile if needed
        if (role === "PROVIDER") {
          console.log("Creating provider profile")
          await tx.providerProfile.create({
            data: {
              userId: newUser.id,
              bio: "Professional expert ready to help with your projects",
              socials: [],
              experience: [],
              industry: [],
              expertise: "General Consulting",
              location: "Location to be updated",
              isApproved: false,
            },
          })
          console.log("Provider profile created")
        } else if (role === "CONSUMER") {
          console.log("Creating consumer profile")
          await tx.consumerProfile.create({
            data: {
              userId: newUser.id,
              needs: ""
            }
          })
          console.log("Consumer profile created")
        }

        return newUser
      })

      console.log("User created successfully:", { id: user.id, email: user.email, role: user.role })
      
      // Send support alert for new client signups
      if (user.role === "CONSUMER") {
        try {
          await sendNewClientSignupAlert({
            clientName: user.name || "Unknown Client",
            clientEmail: user.email || "unknown@example.com",
            signupDate: new Date(),
          });
        } catch (alertError) {
          // Don't fail the signup if alert fails
          console.error("Failed to send client signup alert:", alertError);
        }
      }

      try {
        await trackServerSignup({
          role: user.role,
          email: user.email,
          phone: user.phone,
          source: user.role === "CONSUMER" ? "consumer_signup_api" : "provider_signup_api",
        });
      } catch (trackingError) {
        console.error("Meta signup tracking failed:", trackingError);
      }
      
      return NextResponse.json({ message: "User created successfully", user })
    } catch (dbError) {
      console.error("Database error during signup:", dbError)
      return NextResponse.json(
        { error: "Failed to create user", details: dbError instanceof Error ? dbError.message : "Database error" },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error("Signup error:", error)
    return NextResponse.json({ error: "Signup failed", details: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
} 