import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { NextResponse } from "next/server"
import { validateEmail, normalizeEmail } from "@/lib/email-validation"
import { isEmailBlacklisted } from "@/lib/email-blacklist"
import { sendNewExpertSignupAlert } from "@/lib/support-alerts"
import { trackServerSignup } from "@/lib/metaServerTracking"

export async function POST(req: Request) {
  try {
    const body = await req.json()
    console.log("Received expert signup request:", { ...body, password: "[REDACTED]" })
    
    const { 
      name, 
      email, 
      password, 
      country, 
      state, 
      city
    } = body

    // Validate required fields
    if (!name || !email || !password || !country) {
      console.log("Missing required fields:", { 
        name: !!name, 
        email: !!email, 
        password: !!password, 
        country: !!country,
        state: !!state,
        city: !!city
      })
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // For countries with states, require state and city (if cities are available)
    // For countries without states, only require country (city is optional)
    const { getStatesList, getCitiesList, getStateByCode, getCountriesList } = await import("@/lib/location-data")
    const availableStates = getStatesList(country)
    
    if (availableStates.length > 0) {
      if (!state) {
        console.log("Country has states but missing state:", { country, state })
        return NextResponse.json({ error: "State is required for this country" }, { status: 400 })
      }
      
      // Check if the selected state has cities
      const availableCities = getCitiesList(country, state)
      if (availableCities.length > 0 && !city) {
        console.log("State has cities but missing city:", { country, state, city })
        return NextResponse.json({ error: "City is required for this state" }, { status: 400 })
      }
    }
    
    // Get country name from code
    const countriesList = getCountriesList()
    const countryData = countriesList.find(c => c.code === country)
    const countryName = countryData?.name || country
    
    // Get state name from code if state is provided
    let stateName = state
    if (state) {
      const stateData = getStateByCode(country, state)
      stateName = stateData?.name || state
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
      console.log("Password too short")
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

    // Note: Email verification is now handled by dedicated /api/auth/send-code and /api/auth/verify-code endpoints
    // This endpoint only handles account creation after email has been verified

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
        console.log("Creating expert user")
        
        // Create the user with normalized email
        const newUser = await tx.user.create({
          data: {
            name,
            email: normalizedEmail,
            password: hashedPassword,
            role: "PROVIDER"
          }
        })
        console.log("User created:", { id: newUser.id, email: newUser.email })

        // Create provider profile with location data
        console.log("Creating provider profile with location:", { city, stateName, countryName })
        // Build location string, handling empty strings properly
        const hasCity = city && city.trim() !== ''
        const hasState = stateName && stateName.trim() !== ''
        
        let locationString = countryName // At minimum, we have country
        if (hasState && hasCity) {
          locationString = `${city.trim()}, ${stateName}, ${countryName}`
        } else if (hasCity) {
          locationString = `${city.trim()}, ${countryName}`
        } else if (hasState) {
          locationString = `${stateName}, ${countryName}`
        }
        
        await tx.providerProfile.create({
          data: {
            userId: newUser.id,
            bio: "Professional expert ready to help with your projects",
            socials: [],
            experience: [],
            industry: [],
            expertise: "General Consulting",
            location: locationString,
            isApproved: false,
            status: "PENDING",
          },
        })
        console.log("Provider profile created with location:", locationString)

        return newUser
      })

      console.log("Expert user created successfully:", { id: user.id, email: user.email, role: user.role })
      
      // Get the provider profile to get location
      const providerProfile = await prisma.providerProfile.findUnique({
        where: { userId: user.id },
        select: { location: true },
      });
      
      // Build location string for alert (same logic as in transaction)
      const hasCity = city && city.trim() !== ''
      const hasState = stateName && stateName.trim() !== ''
      let locationString = countryName
      if (hasState && hasCity) {
        locationString = `${city.trim()}, ${stateName}, ${countryName}`
      } else if (hasCity) {
        locationString = `${city.trim()}, ${countryName}`
      } else if (hasState) {
        locationString = `${stateName}, ${countryName}`
      }
      
      // Send support alert for new expert signups
      try {
        await sendNewExpertSignupAlert({
          expertName: user.name || "Unknown Expert",
          expertEmail: user.email || "unknown@example.com",
          location: providerProfile?.location || locationString,
          signupDate: new Date(),
        });
      } catch (alertError) {
        // Don't fail the signup if alert fails
        console.error("Failed to send expert signup alert:", alertError);
      }

      try {
        await trackServerSignup({
          role: "PROVIDER",
          email: user.email,
          source: "provider_signup_api",
        });
      } catch (trackingError) {
        console.error("Meta provider signup tracking failed:", trackingError);
      }
      
      return NextResponse.json({ 
        message: "Expert account created successfully", 
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role
        }
      })
    } catch (dbError) {
      console.error("Database error during signup:", dbError)
      return NextResponse.json(
        { error: "Failed to create user", details: dbError instanceof Error ? dbError.message : "Database error" },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error("Expert signup error:", error)
    return NextResponse.json({ error: "Signup failed", details: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
} 