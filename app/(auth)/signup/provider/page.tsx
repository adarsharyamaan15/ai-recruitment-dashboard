"use client"
import BrandMark from "@/components/BrandMark";

import { BRAND } from "@/lib/brand";
import { useState, useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
import { signIn } from "next-auth/react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Circle, Mail, Lock, User, MapPin } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { validatePassword, getPasswordStrengthColor, getPasswordStrengthText } from "@/lib/password-validation"
import { getCountriesList, getStatesList, getCitiesList } from "@/lib/location-data"
import { PasswordInput } from "@/components/ui/password-input"
import { validateEmail, validateEmailRealTime } from "@/lib/email-validation"
import { trackEvent } from "@/lib/metaClientTracking"

// Debounce utility function
function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout
  return (...args: Parameters<T>) => {
    clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}

interface FormData {
  name: string
  email: string
  country: string
  state: string // This will store the state code
  city: string
  password: string
  verificationCode: string
}

export default function ExpertSignupPage() {
  const router = useRouter()
  const [formData, setFormData] = useState<FormData>({
    name: "",
    email: "",
    country: "",
    state: "",
    city: "",
    password: "",
    verificationCode: ""
  })
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [passwordValidation, setPasswordValidation] = useState(validatePassword(""))
  const [emailValidation, setEmailValidation] = useState(validateEmailRealTime(""))
  const [availableCities, setAvailableCities] = useState<string[]>([])
  const [availableStates, setAvailableStates] = useState<{ code: string; name: string }[]>([])
  const [verificationAttempts, setVerificationAttempts] = useState(0)
  const [showResendPrompt, setShowResendPrompt] = useState(false)
  const [resendCountdown, setResendCountdown] = useState(0)
  const [codeSent, setCodeSent] = useState(false)
  const [nameValidation, setNameValidation] = useState<{ isValid: boolean; errors: string[] }>({ isValid: true, errors: [] })
  const [emailAvailability, setEmailAvailability] = useState<{ isChecking: boolean; isRegistered: boolean; role?: string; message?: string }>({ isChecking: false, isRegistered: false })


  // Debounced email availability check
  const checkEmailAvailability = useCallback(
    debounce(async (email: string) => {
      // Validate email format before checking availability
      const emailValidation = validateEmailRealTime(email)
      if (!email || !emailValidation.isValid) {
        setEmailAvailability({ isChecking: false, isRegistered: false })
        return
      }

      setEmailAvailability(prev => ({ ...prev, isChecking: true }))

      try {
        const response = await fetch("/api/auth/check-email", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email }),
        })

        const data = await response.json()

        if (response.ok) {
          const blocked = Boolean(data.isBlacklisted);
          setEmailAvailability({
            isChecking: false,
            isRegistered: Boolean(data.isRegistered) || blocked,
            role: data.role,
            message: blocked
              ? (data.message || "This email is not permitted to register.")
              : data.message,
          })
        } else {
          setEmailAvailability({
            isChecking: false,
            isRegistered: false,
            message: data.error || "Failed to check email availability"
          })
        }
      } catch (error) {
        setEmailAvailability({
          isChecking: false,
          isRegistered: false,
          message: "Failed to check email availability"
        })
      }
    }, 500),
    []  
  )

  // Countdown timer for resend button
  useEffect(() => {
    if (resendCountdown > 0) {
      const timer = setInterval(() => {
        setResendCountdown((prev) => (prev > 0 ? prev - 1 : 0))
      }, 1000)
      return () => clearInterval(timer)
    }
  }, [resendCountdown])

  const validateName = (name: string) => {
    const errors: string[] = []
    
    if (!name.trim()) {
      return { isValid: false, errors: ['Name is required'] }
    }
    
    // Check for numbers
    if (/\d/.test(name)) {
      errors.push('Name cannot contain numbers')
    }
    
    // Check for special symbols (allow spaces, hyphens, apostrophes for names like "Mary-Jane" or "O'Connor")
    if (!/^[a-zA-Z\s\-'\.]+$/.test(name)) {
      errors.push('Name can only contain letters, spaces, hyphens, apostrophes, and periods')
    }
    
    // Check for minimum length
    if (name.trim().length < 2) {
      errors.push('Name must be at least 2 characters long')
    }
    
    // Check for maximum length
    if (name.trim().length > 50) {
      errors.push('Name must be less than 50 characters')
    }
    
    return {
      isValid: errors.length === 0,
      errors
    }
  }

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    
    // Update name validation when name changes
    if (field === 'name') {
      setNameValidation(validateName(value))
    }
    
    // Update password validation when password changes
    if (field === 'password') {
      setPasswordValidation(validatePassword(value))
    }
    
    // Update email validation when email changes
    if (field === 'email') {
      const newEmailValidation = validateEmailRealTime(value)
      setEmailValidation(newEmailValidation)
      // Check email availability after validation
      checkEmailAvailability(value)
    }
    
    // Update available states and cities when country or state changes
    if (field === 'country' || field === 'state') {
      if (field === 'country') {
        setFormData(prev => ({ ...prev, state: '', city: '' }))
        setAvailableStates([])
        setAvailableCities([])
        
        // Get states for selected country
        if (value) {
          const states = getStatesList(value)
          setAvailableStates(states)
        }
      } else if (field === 'state' && formData.country) {
        const cities = getCitiesList(formData.country, value)
        setAvailableCities(cities)
        setFormData(prev => ({ ...prev, city: '' }))
      }
    }
  }

  const handleSendVerificationCode = async () => {
    // Validate email before sending verification code
    const emailValidation = validateEmail(formData.email)
    if (!emailValidation.isValid) {
      setError(emailValidation.errors[0] || "Please enter a valid email address")
      return
    }

    if (!formData.email) {
      setError("Please enter your email address first")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      const response = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to send verification code")
      }

      if (data.developmentMode) {
        setSuccess(`Development mode: Verification code is ${data.code}. Check console for details.`)
      } else {
        setSuccess("Verification code sent to your email!")
      }
      setError("")
      setVerificationAttempts(0) // Reset attempts when new code is sent
      setShowResendPrompt(false) // Hide resend prompt
      setCodeSent(true) // Mark that code has been sent
      // Start countdown timer (30 seconds)
      setResendCountdown(30)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send verification code")
      setSuccess("")
    } finally {
      setIsLoading(false)
    }
  }

  const handleVerifyCode = async () => {
    if (!formData.verificationCode) {
      setError("Please enter the verification code")
      return
    }

    setIsVerifying(true)
    setError("")

    try {
      // First, verify the email code
      const verifyResponse = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email,
          code: formData.verificationCode
        }),
      })

      const verifyData = await verifyResponse.json()

      if (!verifyResponse.ok) {
        throw new Error(verifyData.message || "Failed to verify code")
      }

      if (verifyData.success) {
        setSuccess("Email verified successfully! Creating your account...")
        setVerificationAttempts(0) // Reset attempts on success
        setShowResendPrompt(false) // Hide resend prompt
        setCodeSent(false) // Reset code sent state after successful verification
        
        // Automatically create the account after email verification
        const signupResponse = await fetch("/api/auth/expert-signup", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            password: formData.password,
            country: formData.country,
            state: formData.state,
            city: formData.city
          }),
        })

        const signupData = await signupResponse.json()

        if (!signupResponse.ok) {
          throw new Error(signupData.error || "Failed to create account")
        }

        // Automatically sign in the user after successful signup
        const signInResult = await signIn("credentials", {
          email: formData.email,
          password: formData.password,
          role: "PROVIDER",
          redirect: false,
        })

        if (signInResult?.error) {
          throw new Error("Account created but failed to sign in automatically")
        }

        trackEvent("CompleteRegistration", {
          registration_method: "provider",
        })

        setSuccess("Account created successfully! Redirecting to onboarding...")
        
        // Set newUser flag for welcome message when they reach dashboard
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('isNewUser', 'true');
        }
        
        // Redirect to vetting form immediately
        router.push("/expert-vetting")
        
      } else {
        throw new Error(verifyData.message || "Invalid verification code")
      }
    } catch (err) {
      const newAttempts = verificationAttempts + 1
      setVerificationAttempts(newAttempts)
      
      if (newAttempts >= 3) {
        setShowResendPrompt(true)
        setError(`Invalid code. You've tried ${newAttempts} times. Please request a new verification code.`)
      } else {
        setError(`${err instanceof Error ? err.message : "Something went wrong"} (Attempt ${newAttempts}/3)`)
      }
      // Don't clear success state - keep the verification box open
    } finally {
      setIsVerifying(false)
    }
  }



  const isFormValid = () => {
    // Check if the selected country has states
    const hasStates = availableStates.length > 0;
    const hasCities = availableCities.length > 0;
    
    // For countries with states, require state and city (if cities are available)
    // For countries without states, only require country (city can be optional)
    const locationValid = formData.country !== "" && 
      (hasStates ? 
        (formData.state !== "" && (hasCities ? formData.city !== "" : true)) : 
        true
      );
    
    return (
      nameValidation.isValid &&
      formData.email.trim() !== "" &&
      emailValidation.isValid &&
      !emailAvailability.isRegistered &&
      locationValid &&
      passwordValidation.isValid
    )
  }

  const isBasicFormValid = () => {
    return (
      nameValidation.isValid &&
      formData.email.trim() !== "" &&
      emailValidation.isValid &&
      !emailAvailability.isRegistered &&
      passwordValidation.isValid
    )
  }

  // Location data is now handled by the new comprehensive location system

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background image with overlay - fixed positioning */}
      <div className="fixed inset-0 z-0">
        <Image
          src="/images/Talentsignup.png"
          alt="Expert signup background"
          fill
          priority
          className="object-fill w-full h-full"
          style={{ 
            objectPosition: 'center center',
            objectFit: 'fill'
          }}
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-black/60" />
      </div>
      
                  {/* Top Navigation Bar */}
            <div className="fixed top-0 left-0 right-0 z-30 bg-white/90 backdrop-blur-md border-b border-gray-200 shadow-sm">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center h-16">
                  {/* Logo and tagline on the left */}
                  <div className="flex items-center gap-3">
                    <Link href="/" className="flex items-center gap-2 text-2xl font-bold whitespace-nowrap font-inter group focus:outline-none">
                      <BrandMark className="h-8 w-8 shrink-0" />
                      <span className="text-black">{BRAND.name}</span>
                    </Link>
                    <span className="text-gray-600 font-medium text-sm sm:text-base">
                      Expert Network
                    </span>
                  </div>
                </div>
              </div>
            </div>

      <div className="relative z-10 w-full max-w-2xl mx-auto px-4 sm:px-6 lg:px-0">
        <div className="backdrop-blur-xl bg-gradient-to-br from-pink-100 via-blue-100 to-purple-100 rounded-2xl shadow-2xl p-4 sm:p-6 lg:p-8 mt-24 sm:mt-28 mb-8 border border-pink-200 max-h-[85vh] overflow-y-auto min-h-[600px]">
          


          {/* Account Creation Form */}
            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-900">
                  Join the Expert Network
                </h2>
                <p className="mt-2 text-sm text-gray-700">
                Connect with clients looking for experienced, independently vetted professionals
                </p>
              </div>

              <form className="space-y-4 sm:space-y-6">
                {/* Name Field */}
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-gray-900 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Full Name
                  </Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    required
                    className={`bg-white/80 text-gray-900 placeholder-gray-500 border rounded-lg transition-colors ${
                      formData.name.trim() !== "" 
                        ? nameValidation.isValid 
                          ? 'border-green-300 focus:border-green-500' 
                          : 'border-red-300 focus:border-red-500'
                        : 'border-pink-100 focus:border-pink-300'
                    }`}
                  />
                  
                  {/* Name validation feedback */}
                  {formData.name.trim() !== "" && (
                    <div className="space-y-1">
                      {nameValidation.isValid ? (
                        <p className="text-xs text-green-600 flex items-center gap-1">
                          ✓ Valid name
                        </p>
                      ) : (
                        <div className="space-y-1">
                          {nameValidation.errors.map((error, index) => (
                            <p key={index} className="text-xs text-red-600 flex items-center gap-1">
                              ✗ {error}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Email Field */}
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-gray-900 flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    required
                    className={`bg-white/80 text-gray-900 placeholder-gray-500 border rounded-lg transition-colors ${
                      formData.email.trim() !== "" 
                        ? emailValidation.isValid 
                          ? emailAvailability.isRegistered
                            ? 'border-red-300 focus:border-red-500'
                            : 'border-green-300 focus:border-green-500'
                          : 'border-red-300 focus:border-red-500'
                        : 'border-blue-100 focus:border-blue-300'
                    }`}
                  />
                  
                  {/* Email validation feedback */}
                  {formData.email.trim() !== "" && (
                    <div className="space-y-1">
                      {emailValidation.isValid ? (
                        <div className="space-y-1">
                          {emailAvailability.isChecking ? (
                            <p className="text-xs text-blue-600 flex items-center gap-1">
                              🔍 Checking email availability...
                            </p>
                          ) : emailAvailability.isRegistered ? (
                            <div className="space-y-1">
                              <p className="text-xs text-red-600 flex items-center gap-1">
                                ✗ {emailAvailability.message}
                              </p>
                              <p className="text-xs text-blue-600 flex items-center gap-1">
                                💡 Try a different email or <Link href="/login" className="underline">sign in</Link> instead
                              </p>
                            </div>
                          ) : (
                            <p className="text-xs text-green-600 flex items-center gap-1">
                              ✓ Email is available
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {emailValidation.errors.map((error, index) => (
                            <p key={index} className="text-xs text-red-600 flex items-center gap-1">
                              ✗ {error}
                            </p>
                          ))}
                          {emailValidation.suggestions && emailValidation.suggestions.map((suggestion, index) => (
                            <p key={index} className="text-xs text-blue-600 flex items-center gap-1">
                              💡 {suggestion}
                            </p>
                          ))}
                        </div>
                      )}
                      
                      {emailValidation.isValid && !emailAvailability.isRegistered && !success && (
                        <p className="text-xs text-blue-600">
                          💡 You can send the verification code now, or continue filling out the form first
                        </p>
                      )}
                    </div>
                  )}
                </div>



                {/* Location Fields */}
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="country" className="text-gray-900 flex items-center gap-2 h-5">
                      <MapPin className="w-4 h-4" />
                      Country
                    </Label>
                    <Select value={formData.country} onValueChange={(value) => handleInputChange('country', value)}>
                      <SelectTrigger className="bg-white text-gray-900 border border-pink-100 focus:border-pink-300 rounded-lg h-10">
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent position="popper" side="bottom" align="start" className="bg-white border border-pink-100 rounded-lg shadow-lg max-h-64 overflow-auto">
                        {getCountriesList().map((country: { code: string; name: string }) => (
                          <SelectItem key={country.code} value={country.code} className="hover:bg-pink-50">
                            {country.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {availableStates.length > 0 && (
                    <div className="space-y-2">
                      <Label htmlFor="state" className="text-gray-900 flex items-center gap-2 h-5">
                        <MapPin className="w-4 h-4 opacity-0" />
                        State/Province
                      </Label>
                      <Select value={formData.state} onValueChange={(value) => handleInputChange('state', value)} disabled={!formData.country}>
                        <SelectTrigger className="bg-white text-gray-900 border border-blue-100 focus:border-blue-300 rounded-lg h-10">
                          <SelectValue placeholder="Select state" />
                        </SelectTrigger>
                        <SelectContent position="popper" side="bottom" align="start" className="bg-white border border-blue-100 rounded-lg shadow-lg max-h-64 overflow-auto">
                          {availableStates.map((state) => (
                            <SelectItem key={state.code} value={state.code} className="hover:bg-blue-50">
                              {state.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="city" className="text-gray-900 flex items-center gap-2 h-5">
                      <MapPin className="w-4 h-4 opacity-0" />
                      City {availableStates.length === 0 && formData.country && <span className="text-xs text-gray-500">(Optional)</span>}
                    </Label>
                    {availableCities.length > 0 ? (
                      <Select value={formData.city} onValueChange={(value) => handleInputChange('city', value)} disabled={availableStates.length > 0 && !formData.state}>
                        <SelectTrigger className="bg-white text-gray-900 border border-purple-100 focus:border-purple-300 rounded-lg h-10">
                          <SelectValue placeholder="Select city" />
                        </SelectTrigger>
                        <SelectContent position="popper" side="bottom" align="start" className="bg-white border border-purple-100 rounded-lg shadow-lg">
                          {availableCities.map((city) => (
                            <SelectItem key={city} value={city} className="hover:bg-purple-50">
                              {city}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        type="text"
                        placeholder={availableStates.length > 0 ? "Enter your city" : "Enter your city (optional)"}
                        value={formData.city}
                        onChange={(e) => handleInputChange('city', e.target.value)}
                        disabled={availableStates.length > 0 && !formData.state}
                        className="bg-white text-gray-900 border border-purple-100 focus:border-purple-300 rounded-lg h-10"
                      />
                    )}
                  </div>
                </div>
                </div>

                {/* Password Field */}
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-gray-900 flex items-center gap-2">
                    <Lock className="w-4 h-4" />
                    Password
                  </Label>
                  <PasswordInput
                    id="password"
                    placeholder="Create a strong password"
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    required
                    className="bg-white/80 text-gray-900 placeholder-gray-500 border border-purple-100 focus:border-purple-300 rounded-lg"
                  />
                  
                  {/* Password Strength Indicator */}
                  {formData.password && (
                    <div className="mt-2">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium">Password strength:</span>
                        <span className={`text-xs font-semibold ${getPasswordStrengthColor(passwordValidation.strength)}`}>
                          {getPasswordStrengthText(passwordValidation.strength)}
                        </span>
                      </div>
                      {passwordValidation.errors.length > 0 && (
                        <div className="text-xs text-red-600 space-y-1">
                          {passwordValidation.errors.map((error, index) => (
                            <div key={index} className="flex items-center gap-1">
                              <Circle className="w-3 h-3" />
                              {error}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Email Verification */}
                <div className="space-y-3 sm:space-y-4 p-3 sm:p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="text-center">
                    <h3 className="font-semibold text-blue-900">Email Verification Required</h3>
                    <p className="text-sm text-blue-700 mt-1">
                      {formData.email.trim() !== "" 
                        ? `We'll send a verification code to ${formData.email}`
                        : "Enter your email above to receive a verification code"
                      }
                    </p>
                  </div>
                  
                  {!success && (
                    <Button
                      type="button"
                      onClick={handleSendVerificationCode}
                      disabled={isLoading || !emailValidation.isValid || formData.email.trim() === "" || emailAvailability.isRegistered}
                      className={`w-full text-white transition-colors ${
                        emailValidation.isValid && formData.email.trim() !== "" && !emailAvailability.isRegistered
                          ? 'bg-blue-600 hover:bg-blue-700'
                          : 'bg-gray-400 cursor-not-allowed'
                      }`}
                    >
                      {isLoading ? "Sending..." : "Send Verification Code"}
                    </Button>
                  )}

                    {(codeSent || success || formData.verificationCode) && (
                      <div className="space-y-3 sm:space-y-4">
                        {success && (
                          <Alert>
                            <AlertDescription className="text-green-800">
                              {success}
                            </AlertDescription>
                          </Alert>
                        )}
                        
                        <div className="space-y-2">
                          <Label htmlFor="verificationCode" className="text-gray-900">
                            Verification Code
                          </Label>
                          <Input
                            id="verificationCode"
                            type="text"
                            placeholder="Enter 6-digit code"
                            value={formData.verificationCode}
                            onChange={(e) => handleInputChange('verificationCode', e.target.value)}
                            maxLength={6}
                            className="bg-white/80 text-gray-900 placeholder-gray-500 border border-green-100 focus:border-green-300 rounded-lg"
                          />
                        </div>

                        <Button
                          type="button"
                          onClick={handleVerifyCode}
                          disabled={isVerifying || !formData.verificationCode}
                          className="w-full bg-green-600 hover:bg-green-700 text-white"
                        >
                          {isVerifying ? "Verifying..." : "Verify Email"}
                        </Button>

                        {/* Resend code button with countdown */}
                        {(codeSent || success || formData.verificationCode) && (
                          <Button
                            type="button"
                            onClick={handleSendVerificationCode}
                            disabled={isLoading || resendCountdown > 0 || !emailValidation.isValid || formData.email.trim() === "" || emailAvailability.isRegistered}
                            variant="outline"
                            className="w-full border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                          >
                            {isLoading 
                              ? "Sending..." 
                              : resendCountdown > 0 
                                ? `Resend code in ${resendCountdown}s` 
                                : "Resend Verification Code"}
                          </Button>
                        )}

                        {/* Show resend prompt after 3 failed attempts */}
                        {showResendPrompt && (
                          <div className="text-center space-y-2">
                            <p className="text-sm text-red-600">
                              Too many failed attempts. Please request a new verification code.
                            </p>
                          </div>
                        )}
                      </div>
                    )}


                  </div>

                {error && (
                  <Alert>
                    <AlertDescription className="text-red-800">{error}</AlertDescription>
                  </Alert>
                )}

                {success && !isVerifying && (
                  <Alert>
                    <AlertDescription className="text-green-800">{success}</AlertDescription>
                  </Alert>
                )}
              </form>

              <div className="text-center text-xs sm:text-sm space-y-2">
                <div>
                  <Link href="/login" className="text-blue-700 hover:underline">
                    Already have an account? Sign in
                  </Link>
                </div>
                <div className="text-gray-700">
                  Are you a client?{" "}
                  <Link href="/signup/consumer" className="text-pink-700 hover:underline">
                    Sign up here
                  </Link>
                </div>
              </div>
            </div>


        </div>
      </div>
    </div>
  )
}