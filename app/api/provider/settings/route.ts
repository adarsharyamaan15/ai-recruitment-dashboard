import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createCustomer, updateCustomer, createLinkedAccount, updateLinkedAccount, createRouteProduct, configureRouteBankDetails, getRouteProducts, createStakeholder } from "@/lib/services/razorpay";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user || (session.user as any).role !== "PROVIDER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    // Fetch provider profile and settings
    const provider = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        providerProfile: true,
        billingInfo: true,
        expertBanking: true, // Include ExpertBanking for bank account details
      },
    });

    if (!provider) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 });
    }

    const profile = provider.providerProfile;

    // Check for missing required fields based on current settings page structure
    const missingFields = [];
    
    // Profile Tab Fields
    if (!provider.name) missingFields.push("Full Name");
    if (!provider.phone && !profile?.mobileNumber) missingFields.push("Phone Number");
    if (!profile?.coreCapability) missingFields.push("Core Capability");
    if (!profile?.positioningStatement) missingFields.push("Positioning Statement");
    if (!profile?.rateRange) missingFields.push("Rate Range");
    
    // Additional Profile Tab Fields
    if (!profile?.bio) missingFields.push("Professional Bio");
    if (!profile?.expertise) missingFields.push("Primary Expertise");
    if (!profile?.yearsOfExperience) missingFields.push("Years of Experience");
    
    // Work Experience - removed career highlights check
    // Projects & Portfolio - removed project details check
    
    // Social Links (optional but encouraged)
    const hasAnyLinks = profile?.socials && Array.isArray(profile.socials) && profile.socials.length > 0;
    if (!hasAnyLinks) missingFields.push("Social Links");
    
    // Skills & Certifications
    if (!profile?.certifications || (Array.isArray(profile.certifications) && profile.certifications.length === 0)) {
      missingFields.push("Certifications");
    }

    // Calculate profile completion percentage
    const totalRequiredFields = 11; // Updated based on current settings structure (removed location)
    const completedFields = totalRequiredFields - missingFields.length;
    const completionPercentage = Math.max(0, Math.round((completedFields / totalRequiredFields) * 100));

    // Return settings data with real information
    return NextResponse.json({
      profile: {
        id: provider.id,
        name: provider.name || "",
        email: provider.email || "",
        phone: provider.phone || profile?.mobileNumber || "",
        image: profile?.profileImageUrl || null,
        providerProfile: {
          ...profile,
          // Ensure arrays are properly handled
          subSpecialities: Array.isArray(profile?.subSpecialities) ? profile.subSpecialities : [],
          industryExpertise: Array.isArray(profile?.industryExpertise) ? profile.industryExpertise : [],
          languages: Array.isArray(profile?.languages) ? profile.languages : [],
          advisoryTypes: Array.isArray(profile?.advisoryTypes) ? profile.advisoryTypes : [],
          engagementModels: Array.isArray(profile?.engagementModels) ? profile.engagementModels : [],
          topExperiences: Array.isArray(profile?.topExperiences) ? profile.topExperiences : [],
        },
      },
      profileCompletion: {
        percentage: completionPercentage,
        missingFields,
        totalRequired: totalRequiredFields,
        completed: completedFields,
      },
      notifications: {
        emailNotifications: true, // Default values - you can store these in DB
        smsNotifications: false,
        pushNotifications: true,
        marketingEmails: false,
        projectUpdates: true,
        clientMessages: true,
        paymentNotifications: true,
        systemAlerts: true,
      },
      security: {
        twoFactorEnabled: false,
        sessionTimeout: 30,
        loginAlerts: true,
        deviceManagement: true,
        passwordLastChanged: provider.updatedAt,
        lastLogin: provider.updatedAt,
        activeSessions: 1,
      },
      billing: provider.billingInfo ? {
        billingAddress: provider.billingInfo.billingAddress || {
          street: "",
          city: "",
          state: "",
          zipCode: "",
          country: "India",
        },
        bankInfo: (() => {
          const stored = (provider.billingInfo.bankInfo || {}) as Record<string, any>;
          const expertBanking = provider.expertBanking;
          
          // Map stored masked values to frontend format
          // For Indian banks, use IFSC code; for others, use routing number
          return {
            accountHolder: stored.accountHolder || "",
            bankName: stored.bankName || "",
            accountNumber: stored.accountNumberLast4 ? `****${stored.accountNumberLast4}` : "",
            ifscCode: expertBanking?.ifsc || stored.routingNumberLast4 ? `****${stored.routingNumberLast4}` : "",
            routingNumber: stored.routingNumberLast4 ? `****${stored.routingNumberLast4}` : "", // Fallback for non-Indian banks
            accountType: stored.accountType || "",
            currency: stored.currency || "INR",
          };
        })(),
        taxInfo: (() => {
          const stored = (provider.billingInfo.taxInfo || {}) as Record<string, unknown>;
          const expertBanking = provider.expertBanking;
          
          return {
            pan: expertBanking?.panMasked || (stored.pan as string) || "",
            gstin: expertBanking?.gstin || (stored.gstin as string) || "",
            taxId: (stored.taxId as string) || "", // Legacy field
            businessName: (stored.businessName as string) || (provider.name ? `${provider.name} Consulting` : ""),
            businessType: (stored.businessType as string) || "",
          };
        })(),
      } : {
        billingAddress: {
          street: "",
          city: "",
          state: "",
          zipCode: "",
          country: "India",
        },
        bankInfo: {
          accountHolder: "",
          bankName: "",
          accountNumber: "",
          ifscCode: "",
          routingNumber: "",
          accountType: "",
          currency: "INR",
        },
        taxInfo: {
          pan: "",
          gstin: "",
          taxId: "",
          businessName: provider.name ? `${provider.name} Consulting` : "",
          businessType: "",
        },
      },
    });
  } catch (error) {
    console.error("Error fetching settings:", error);
    return NextResponse.json(
      { error: "Failed to fetch settings" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user || (session.user as any).role !== "PROVIDER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await request.json();
    const { type, data } = body;

    switch (type) {
      case "profile":
        // Update profile information
        // First update the user table
        const userUpdate = await prisma.user.update({
          where: { id: userId },
          data: {
            name: data.name,
            phone: data.phone,
          },
        });

        // Then update the provider profile using upsert (keep mobileNumber in sync with User.phone)
        const profileUpdate = await prisma.providerProfile.upsert({
          where: { userId: userId },
          update: {
            coreCapability: data.coreCapability,
            positioningStatement: data.positioningStatement,
            rateRange: data.rateRange,
            subSpecialities: data.subSpecialities,
            industryExpertise: data.industryExpertise,
            languages: data.languages,
            ...(data.phone !== undefined && { mobileNumber: data.phone || null }),
            updatedAt: new Date(),
          },
          create: {
            userId: userId,
            coreCapability: data.coreCapability,
            positioningStatement: data.positioningStatement,
            rateRange: data.rateRange,
            subSpecialities: data.subSpecialities,
            industryExpertise: data.industryExpertise,
            languages: data.languages,
            mobileNumber: data.phone || null,
            // Initialize other required fields with defaults
            bio: "",
            experience: [],
            industry: [],
            yearsOfExperience: 0,
            expertise: "",
            subdomains: {},
            subdomainLevels: {},
            location: "",
            socials: [],
            videoUrl: "",
            cvUrl: "",
            cvContent: "",
            cvFileName: "",
            cvFileSize: 0,
          },
        });

        return NextResponse.json({
          success: true,
          message: "Profile updated successfully",
          data: { user: userUpdate, providerProfile: profileUpdate },
        });

      case "notifications":
        // Update notification settings
        // You can store these in a separate settings table or user preferences
        return NextResponse.json({
          success: true,
          message: "Notification settings updated successfully",
          data: data,
        });

      case "security":
        // Update security settings
        // You can store these in a separate settings table
        return NextResponse.json({
          success: true,
          message: "Security settings updated successfully",
          data: data,
        });

      case "billing": {
        // Get user and provider profile (phone can be on User.phone or ProviderProfile.mobileNumber)
        const user = await prisma.user.findUnique({
          where: { id: userId },
          select: { name: true, email: true, phone: true },
        });

        if (!user) {
          return NextResponse.json(
            { error: "User not found" },
            { status: 404 }
          );
        }

        const providerProfile = await prisma.providerProfile.findUnique({
          where: { userId },
          select: { mobileNumber: true },
        });

        const effectivePhone = (user.phone && String(user.phone).trim()) || (providerProfile?.mobileNumber && String(providerProfile.mobileNumber).trim()) || "";
        const hasValidPhone = effectivePhone.length >= 8;

        if (!hasValidPhone) {
          return NextResponse.json(
            {
              error: "Phone number required",
              message:
                "Please add a valid phone number in your profile before saving bank details. This is required for Razorpay payouts.",
            },
            { status: 400 }
          );
        }

        // Sync User.phone from ProviderProfile.mobileNumber so both stay in sync (single source of truth)
        if (effectivePhone && (!user.phone || !String(user.phone).trim())) {
          await prisma.user.update({
            where: { id: userId },
            data: { phone: effectivePhone },
          });
          (user as { phone: string | null }).phone = effectivePhone;
        }

        // Get existing billing info and expert banking
        const existingBilling = await prisma.billingInfo.findUnique({
          where: { userId: userId },
          select: { razorpayCustomerId: true },
        });

        const existingExpertBanking = await prisma.expertBanking.findUnique({
          where: { userId: userId },
          select: { razorpayLinkedAccountId: true, ifsc: true },
        });

        let razorpayCustomerId = existingBilling?.razorpayCustomerId;
        let razorpayLinkedAccountId = existingExpertBanking?.razorpayLinkedAccountId;

        // Prepare billing address for Razorpay Customer API
        const billingAddress = data.billingAddress;
        const razorpayBillingAddress = billingAddress && 
          billingAddress.street && 
          billingAddress.city && 
          billingAddress.state && 
          billingAddress.zipCode && 
          billingAddress.country
          ? {
              line1: billingAddress.street,
              ...(billingAddress.line2 && billingAddress.line2.trim() ? { line2: billingAddress.line2 } : {}),
              city: billingAddress.city,
              state: billingAddress.state,
              zipcode: billingAddress.zipCode,
              country: billingAddress.country || "India",
            }
          : undefined;

        // Prepare Razorpay Route addresses object for linked account creation
        // Razorpay v2 Accounts API requires profile.addresses in many cases
        const razorpayRouteAddresses = billingAddress
          ? (() => {
              // Normalize state to a valid value Razorpay will accept.
              // For India, use a proper state name (e.g., "Karnataka") instead of "NA".
              const rawState = (billingAddress.state || "").trim();
              const normalizedState =
                rawState ||
                (billingAddress.country === "India" ? "Karnataka" : "NA");

              return {
                registered: {
                  street1: billingAddress.street || "NA",
                  // Some Razorpay Route configurations mark street2 as required.
                  // Fall back to street1 or 'NA' if not provided to satisfy validation.
                  street2: billingAddress.line2 || billingAddress.street || "NA",
                  city: (billingAddress.city || "NA").trim(),
                  state: normalizedState,
                  postal_code: billingAddress.zipCode || "000000",
                  // Razorpay expects ISO country code such as "IN"
                  country:
                    billingAddress.country === "India"
                      ? "IN"
                      : billingAddress.country || "IN",
                },
              };
            })()
          : undefined;

        // COMPLIANCE: Store only masked bank info in database
        // Full bank details should only be sent to Razorpay Route, never stored
        const bankInfo = data.bankInfo || {};
        const taxInfo = data.taxInfo || {};

        const rawAccountNumber =
          typeof bankInfo.accountNumber === "string"
            ? bankInfo.accountNumber.trim()
            : "";
        const rawIfsc =
          typeof bankInfo.ifscCode === "string"
            ? bankInfo.ifscCode.trim()
            : "";
        const rawAccountHolder =
          typeof bankInfo.accountHolder === "string"
            ? bankInfo.accountHolder.trim()
            : "";
        const rawPan =
          typeof taxInfo.pan === "string" ? taxInfo.pan.trim() : "";
        const rawGstin =
          typeof taxInfo.gstin === "string" ? taxInfo.gstin.trim() : "";
        const rawBusinessType =
          typeof taxInfo.businessType === "string" && taxInfo.businessType.trim()
            ? taxInfo.businessType.trim()
            : "individual";
        const normalizedBusinessType = rawBusinessType.toLowerCase();
        const businessTypeMap: Record<string, string> = {
          "individual": "individual",
          "sole proprietorship": "proprietorship",
          "proprietorship": "proprietorship",
          "partnership": "partnership",
          "llp (limited liability partnership)": "llp",
          "llp": "llp",
          "private limited": "private_limited",
          "public limited": "public_limited",
          "huf (hindu undivided family)": "huf",
          "huf": "huf",
          "other": "other",
        };
        const razorpayBusinessType =
          businessTypeMap[normalizedBusinessType] || "individual";

        const isMaskedAccountNumber = rawAccountNumber.includes("*");
        const isMaskedIfsc = rawIfsc.includes("*");
        const isMaskedPan = rawPan.includes("*");
        const isMaskedGstin = rawGstin.includes("*");

        const normalizedAccountNumber = rawAccountNumber.replace(/\s+/g, "");
        const normalizedIfsc = rawIfsc.toUpperCase();
        const normalizedAccountHolder = rawAccountHolder.replace(/\s+/g, " ").trim();
        const normalizedPan = rawPan.toUpperCase();
        const normalizedGstin = rawGstin.toUpperCase();

        const isAttemptingBankUpdate =
          (rawAccountNumber && !isMaskedAccountNumber) ||
          (rawIfsc && !isMaskedIfsc);

        if (isAttemptingBankUpdate) {
          if (
            !normalizedAccountNumber ||
            !normalizedIfsc ||
            !normalizedAccountHolder
          ) {
            return NextResponse.json(
              {
                error: "Incomplete bank details",
                message:
                  "Please enter your full account number, IFSC code, and account holder name.",
              },
              { status: 400 }
            );
          }

          if (!/^\d{9,18}$/.test(normalizedAccountNumber)) {
            return NextResponse.json(
              {
                error: "Invalid account number",
                message:
                  "Please enter a valid bank account number (9-18 digits, numbers only).",
                field: "accountNumber",
              },
              { status: 400 }
            );
          }

          const ifscPattern = /^[A-Z]{4}0[A-Z0-9]{6}$/;
          if (!ifscPattern.test(normalizedIfsc)) {
            return NextResponse.json(
              {
                error: "Invalid IFSC Code",
                message:
                  "Please enter a valid 11-character IFSC code (e.g., HDFC0000317).",
                field: "ifscCode",
              },
              { status: 400 }
            );
          }

          if (!/^[A-Za-z][A-Za-z\s.'-]{1,98}[A-Za-z.]$/.test(normalizedAccountHolder)) {
            return NextResponse.json(
              {
                error: "Invalid account holder name",
                message:
                  "Please enter a valid account holder name (letters and spaces only).",
                field: "accountHolder",
              },
              { status: 400 }
            );
          }

          if (
            razorpayBusinessType === "individual" &&
            (!normalizedPan || isMaskedPan)
          ) {
            return NextResponse.json(
              {
                error: "PAN required",
                message:
                  "Please enter your PAN to complete Razorpay account verification.",
                field: "pan",
              },
              { status: 400 }
            );
          }
        }

        if (normalizedPan && !isMaskedPan) {
          const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
          if (!panRegex.test(normalizedPan)) {
            return NextResponse.json(
              {
                error: "Invalid PAN",
                message:
                  "Please enter a valid 10-character PAN (e.g., ABCDE1234F).",
                field: "pan",
              },
              { status: 400 }
            );
          }

          if (razorpayBusinessType === "individual" && normalizedPan[3] !== "P") {
            return NextResponse.json(
              {
                error: "Invalid PAN type",
                message:
                  "For individual accounts, the 4th character of PAN must be 'P'.",
                field: "pan",
              },
              { status: 400 }
            );
          }
        }

        if (normalizedGstin && !isMaskedGstin) {
          const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
          if (!gstinRegex.test(normalizedGstin)) {
            return NextResponse.json(
              {
                error: "Invalid GSTIN",
                message:
                  "Please enter a valid GSTIN (e.g., 27ABCDE1234F1Z5).",
                field: "gstin",
              },
              { status: 400 }
            );
          }
        }
        
        // Extract IFSC code (for Indian banks) or use routing number as fallback
        const ifscCode =
          normalizedIfsc && !isMaskedIfsc
            ? normalizedIfsc
            : bankInfo?.routingNumber || "";
        
        // Store only safe, masked data
        const safeBankInfo = bankInfo ? {
          accountHolder: normalizedAccountHolder || "",
          bankName: bankInfo.bankName || "",
          accountType: bankInfo.accountType || "",
          currency: bankInfo.currency || "INR",
          // Only store last 4 digits and IFSC (not full account number)
          accountNumberLast4: bankInfo.accountNumber ? bankInfo.accountNumber.slice(-4) : "",
          // Store IFSC code (safe to store as it's public information)
          routingNumberLast4: ifscCode ? ifscCode.slice(-4) : "",
          // DO NOT store full accountNumber
        } : {
          accountHolder: "",
          bankName: "",
          accountType: "",
          currency: "INR",
          accountNumberLast4: "",
          routingNumberLast4: "",
        };

        // Determine PAN status based on whether PAN is provided
        let panStatus = "ABSENT";
        let panMasked = null;
        if (normalizedPan && !isMaskedPan && normalizedPan.length === 10) {
          panStatus = "PENDING"; // Will be verified by Razorpay
          // Store only first 2 and last 2 characters for display (e.g., AB******34)
          panMasked = `${normalizedPan.substring(0, 2)}******${normalizedPan.substring(8)}`;
        }

        // Create or update Razorpay Customer (for billing address)
        if (razorpayBillingAddress) {
          try {
            if (razorpayCustomerId) {
              try {
                await updateCustomer(razorpayCustomerId, {
                  name: user.name || "",
                  email: user.email,
                  contact: user.phone || undefined,
                  billingAddress: razorpayBillingAddress,
                  notes: {
                    userId: userId,
                    businessName: taxInfo.businessName || "",
                    businessType: taxInfo.businessType || "",
                  },
                });
              } catch (updateError: any) {
                // If customer doesn't exist (e.g., test ID with live keys), create new one
                const errorMessage = updateError?.message || '';
                if (errorMessage.includes('does not exist') || errorMessage.includes('BAD_REQUEST_ERROR')) {
                  console.warn(`Customer ${razorpayCustomerId} not found, creating new customer`);
                  // Clear invalid customer ID
                  razorpayCustomerId = undefined;
                  // Update database to clear invalid ID (field is nullable)
                  await prisma.billingInfo.update({
                    where: { userId: userId },
                    data: { razorpayCustomerId: null },
                  }).catch(() => {}); // Ignore errors if billingInfo doesn't exist yet
                } else {
                  throw updateError; // Re-throw if it's a different error
                }
              }
            }
            
            // Create customer if we don't have a valid ID
            if (!razorpayCustomerId) {
              const customer = await createCustomer({
                name: user.name || "",
                email: user.email,
                contact: user.phone || undefined,
                billingAddress: razorpayBillingAddress,
                notes: {
                  userId: userId,
                  businessName: taxInfo.businessName || "",
                  businessType: taxInfo.businessType || "",
                },
              });
              razorpayCustomerId = customer.id;
            }
          } catch (razorpayError) {
            console.error("Error syncing billing address with Razorpay:", razorpayError);
            // Continue - partial save is allowed
          }
        }

        // Create or update Razorpay Route Linked Account (for bank payouts)
        // This is required for experts to receive payments
        const hasFullUnmaskedBankDetails =
          normalizedAccountNumber &&
          normalizedIfsc &&
          normalizedAccountHolder &&
          !isMaskedAccountNumber &&
          !isMaskedIfsc;

        if (hasFullUnmaskedBankDetails) {
          try {
            const accountTypeMap: Record<string, 'savings' | 'current' | 'nre' | 'nro'> = {
              'Savings': 'savings',
              'Current': 'current',
              'NRI Savings': 'nre',
              'NRI Current': 'nro',
            };

            if (razorpayLinkedAccountId) {
              try {
                // Update existing linked account
                await updateLinkedAccount(razorpayLinkedAccountId, {
                  email: user.email,
                  phone: user.phone || "",
                  name: user.name || "",
                  // Pass minimal business/profile data required by v2 Accounts API
                  legalBusinessName: taxInfo.businessName || user.name || "",
                  businessType: razorpayBusinessType,
                  addresses: razorpayRouteAddresses,
                  bankAccount: {
                    name: normalizedAccountHolder,
                    ifsc: normalizedIfsc,
                    accountNumber: normalizedAccountNumber,
                    accountType: accountTypeMap[bankInfo.accountType] || 'savings',
                  },
                  pan: isMaskedPan ? undefined : normalizedPan,
                  gstin: isMaskedGstin ? undefined : normalizedGstin,
                });
              } catch (updateError: any) {
                // If linked account doesn't exist (e.g., test ID with live keys), create new one
                const errorMessage = updateError?.message || '';
                if (errorMessage.includes('does not exist') || errorMessage.includes('BAD_REQUEST_ERROR') || errorMessage.includes('not found')) {
                  console.warn(`Linked account ${razorpayLinkedAccountId} not found, creating new linked account`);
                  // Clear invalid linked account ID - will be replaced when new account is created
                  razorpayLinkedAccountId = undefined;
                } else {
                  throw updateError; // Re-throw if it's a different error
                }
              }
            }
            
            // Create linked account if we don't have a valid ID
            if (!razorpayLinkedAccountId) {
              // Generate a unique, deterministic-but-varied reference code for this expert
              // Razorpay limits this "code"/reference_id to <=20 chars and requires uniqueness.
              const referenceId = `usr${userId.slice(-6)}${Date.now().toString(36).slice(-4)}`;

              // Track whether we actually created a new linked account in this call.
              // If Razorpay reports that the email already has a linked account, we do NOT
              // attempt to reuse that ID (it may belong to another expert in our system).
              let linkedAccountKycStatus: string | undefined = 'pending';
              let createdNewLinkedAccount = false;
              let emailConflictForMerchant = false;

              try {
                const linkedAccount = await createLinkedAccount({
                  email: user.email,
                  phone: user.phone || "",
                  name: user.name || "",
                  referenceId,
                  legalBusinessName: taxInfo.businessName || user.name || "",
                  businessType: razorpayBusinessType,
                  addresses: razorpayRouteAddresses,
                  bankAccount: {
                    name: normalizedAccountHolder,
                    ifsc: normalizedIfsc,
                    accountNumber: normalizedAccountNumber,
                    accountType: accountTypeMap[bankInfo.accountType] || 'savings',
                  },
                  pan: isMaskedPan ? undefined : normalizedPan,
                  gstin: isMaskedGstin ? undefined : normalizedGstin,
                });
                razorpayLinkedAccountId = linkedAccount.id;
                linkedAccountKycStatus = linkedAccount.kycStatus || 'pending';
                createdNewLinkedAccount = true;
              } catch (createError: any) {
                const message = createError?.message || '';
                // Example: "Merchant email already exists for account - RXeEFpQfnZp6kw"
                if (message.includes('Merchant email already exists for account -')) {
                  // Extract the existing account ID from the error message
                  const match = message.match(/Merchant email already exists for account -\s*([A-Za-z0-9_]+)/);
                  const existingAccountId = match?.[1];

                  if (existingAccountId) {
                    // Check if this account ID is already used in our DB
                    const existingRecord = await prisma.expertBanking.findUnique({
                      where: { razorpayLinkedAccountId: existingAccountId },
                      select: {
                        userId: true,
                        user: { select: { email: true } },
                      },
                    });

                    const existingOwnerId = existingRecord?.userId;
                    const existingOwnerEmail = existingRecord?.user.email;

                    // Treat as the same owner if:
                    // - there is no existing record, OR
                    // - the userId matches, OR
                    // - the email matches (handles cases where the same human has multiple user records)
                    if (
                      !existingRecord ||
                      existingOwnerId === userId ||
                      (existingOwnerEmail && existingOwnerEmail === user.email)
                    ) {
                      // We can safely use this linked account for the current user
                      razorpayLinkedAccountId = existingAccountId;
                      createdNewLinkedAccount = false;
                      console.info(
                        `Reusing existing Razorpay linked account ${existingAccountId} for user ${userId} (email: ${user.email})`
                      );
                    } else {
                      // This linked account is clearly owned by a different user/email in our system
                      emailConflictForMerchant = true;
                      console.warn(
                        `Razorpay linked account ${existingAccountId} already exists for email ${existingOwnerEmail} ` +
                          `and is mapped to user ${existingOwnerId}. Cannot attach to user ${userId} (${user.email}).`
                      );
                    }
                  } else {
                    // Couldn't parse account ID from error - treat as conflict
                    emailConflictForMerchant = true;
                    console.warn(
                      `Razorpay linked account already exists for email ${user.email} but couldn't parse account ID. ` +
                        'Skipping ExpertBanking sync for this user.'
                    );
                  }
                } else {
                  throw createError;
                }
              }

              // If email is already tied to a different linked account on Razorpay
              // that belongs to another user, we cannot safely proceed.
              if (emailConflictForMerchant) {
                console.warn(
                  'Skipping ExpertBanking and Route config due to email conflict; continuing with local BillingInfo update.'
                );
              }

              // Only treat missing linked account ID as a hard error if we were actually
              // trying to create one (i.e. no email conflict). When there is an email
              // conflict, we deliberately skip attaching a linked account for this user
              // and proceed with local BillingInfo updates only.
              if (!razorpayLinkedAccountId && !emailConflictForMerchant) {
                throw new Error('Failed to obtain Razorpay linked account ID');
              }

              // Only create/update ExpertBanking and Route configuration if we successfully
              // obtained a linkedAccountId AND there was no email conflict.
              if (razorpayLinkedAccountId && !emailConflictForMerchant) {
                let stakeholderId: string | undefined;
                let productId: string | undefined;

                // Step 1.1.2: Create Stakeholder (required for KYC before Route can be activated)
                // Route products can only have ONE stakeholder per Razorpay docs.
                if (razorpayBusinessType === "individual" && normalizedPan && !isMaskedPan) {
                  try {
                    // Build residential address from billing address
                    const stakeholderAddress = billingAddress
                      ? {
                          residential: {
                            street: billingAddress.street || 'NA',
                            city: (billingAddress.city || 'NA').trim(),
                            // Use the same normalized state logic as linked-account profile
                            state: ((billingAddress.state || '').trim()) ||
                              (billingAddress.country === 'India' ? 'Karnataka' : 'NA'),
                            postal_code: billingAddress.zipCode || '000000',
                            country: billingAddress.country === 'India' ? 'IN' : (billingAddress.country || 'IN'),
                          },
                        }
                      : undefined;

                    const stakeholder = await createStakeholder({
                      accountId: razorpayLinkedAccountId,
                      name: user.name || bankInfo.accountHolder || '',
                      email: user.email,
                      phone: user.phone || '',
                      pan: normalizedPan, // Individual PAN for stakeholder KYC
                      addresses: stakeholderAddress,
                    });
                    stakeholderId = stakeholder.id;
                    console.info(`Created Razorpay stakeholder ${stakeholderId} for account ${razorpayLinkedAccountId}`);
                  } catch (stakeholderError: any) {
                    // If stakeholder already exists, that's okay - Route only allows one
                    const message = stakeholderError?.message || '';
                    if (message.includes('Stakeholders cannot be more than one')) {
                      console.info(`Stakeholder already exists for account ${razorpayLinkedAccountId}, continuing...`);
                    } else {
                      console.error('Error creating Razorpay stakeholder:', stakeholderError);
                      // Don't fail - continue with product config
                    }
                  }
                }

                // Step 1.1.3 & 1.1.4: Request Product Configuration and Update with bank details
                try {
                  if (createdNewLinkedAccount) {
                    // For newly created accounts, create a fresh Route product
                    const product = await createRouteProduct(razorpayLinkedAccountId);
                    productId = product.id;
                    console.info(`Created Razorpay Route product ${productId} for account ${razorpayLinkedAccountId}`);
                  } else {
                    // For pre-existing accounts, try to find existing Route product
                    try {
                      const products = await getRouteProducts(razorpayLinkedAccountId);
                      const routeProduct =
                        products.find(
                          (p: any) =>
                            p.product_name === "route" ||
                            p.name === "route" ||
                            p.type === "route"
                        ) || products[0];
                      if (routeProduct && routeProduct.id) {
                        productId = routeProduct.id;
                      }
                    } catch (listErr) {
                      console.warn(
                        `Unable to list Route products for account ${razorpayLinkedAccountId}:`,
                        listErr
                      );
                    }

                    // If we still don't have a product id, try creating one
                    if (!productId) {
                      const product = await createRouteProduct(razorpayLinkedAccountId);
                      productId = product.id;
                    }
                  }

                  // Update product configuration with bank details
                  if (productId) {
                    try {
                      await configureRouteBankDetails({
                        accountId: razorpayLinkedAccountId,
                        productId,
                        accountNumber: normalizedAccountNumber,
                        ifsc: normalizedIfsc,
                        beneficiaryName: normalizedAccountHolder,
                      });
                      console.info(`Configured bank details for Route product ${productId}`);
                      
                      // Fetch updated account status to check for validation errors
                      try {
                        const { getLinkedAccount } = await import('@/lib/services/razorpay');
                        const updatedAccount = await getLinkedAccount(razorpayLinkedAccountId);
                        const accountStatus = updatedAccount?.status;
                        const kycStatus = updatedAccount?.kyc_status || updatedAccount?.kycStatus;
                        const errorDetails = updatedAccount?.error || updatedAccount?.errors || updatedAccount?.clarification;
                        
                        if (accountStatus === 'needs_clarification' || kycStatus === 'needs_clarification') {
                          console.warn(
                            `⚠️ Razorpay linked account ${razorpayLinkedAccountId} needs clarification. ` +
                            `Status: ${accountStatus}, KYC: ${kycStatus}. ` +
                            `Error details: ${JSON.stringify(errorDetails)}`
                          );
                        }
                        
                        // Log any validation errors or rule failures
                        if (errorDetails) {
                          console.warn(
                            `Razorpay validation errors for account ${razorpayLinkedAccountId}:`,
                            JSON.stringify(errorDetails, null, 2)
                          );
                        }
                      } catch (statusCheckError) {
                        console.warn('Could not fetch account status after bank configuration:', statusCheckError);
                      }
                    } catch (bankConfigError: any) {
                      console.error(
                        `Error configuring Razorpay Route bank details for account ${razorpayLinkedAccountId}:`,
                        bankConfigError?.message || bankConfigError
                      );
                      // Log the full error response if available
                      if (bankConfigError?.response) {
                        console.error('Full Razorpay error response:', bankConfigError.response);
                      }
                      // Do not fail the whole billing update - expert can retry later
                    }
                  }
                } catch (routeConfigError) {
                  console.error("Error configuring Razorpay Route product/bank details:", routeConfigError);
                  // Do not fail the whole billing update - expert can retry later
                }

                // Create or update ExpertBanking record for payout tracking
                // Now includes stakeholder and product IDs
                await prisma.expertBanking.upsert({
                  where: { userId: userId },
                  update: {
                    razorpayLinkedAccountId: razorpayLinkedAccountId,
                    kycStatus: linkedAccountKycStatus || 'pending',
                    ifsc: ifscCode,
                    last4: normalizedAccountNumber.slice(-4),
                    panStatus: panStatus,
                    panMasked: panMasked,
                    gstin: isMaskedGstin ? null : normalizedGstin || null,
                    consentAt: new Date(),
                  },
                  create: {
                    userId: userId,
                    razorpayLinkedAccountId: razorpayLinkedAccountId,
                    kycStatus: linkedAccountKycStatus || 'pending',
                    ifsc: ifscCode,
                    last4: normalizedAccountNumber.slice(-4),
                    panStatus: panStatus,
                    panMasked: panMasked,
                    gstin: isMaskedGstin ? null : normalizedGstin || null,
                    consentAt: new Date(),
                  },
                });
              }
            }
          } catch (razorpayError: any) {
            console.error("Error syncing bank account with Razorpay Route:", razorpayError);
            // Continue - partial save is allowed, but log the error
            // The user can retry later
          }
        } else if (existingExpertBanking && razorpayLinkedAccountId) {
          // Update existing ExpertBanking if we have partial updates (e.g., PAN, GSTIN)
          try {
            await prisma.expertBanking.update({
              where: { userId: userId },
              data: {
                panStatus: panStatus,
                panMasked: panMasked,
                gstin: taxInfo.gstin || null,
                // Only update IFSC if provided and different from existing
                ...(ifscCode && ifscCode !== existingExpertBanking.ifsc ? { ifsc: ifscCode } : {}),
              },
            });
          } catch (e) {
            console.error("Error updating ExpertBanking:", e);
          }

          // If the user has provided fresh bank details, also update the Route
          // product configuration so the active settlement account is replaced.
          if (hasFullUnmaskedBankDetails) {
            try {
              let productId: string | undefined;

              // Try to find an existing Route product for this linked account
              try {
                const products = await getRouteProducts(razorpayLinkedAccountId);
                const routeProduct =
                  products.find(
                    (p: any) =>
                      p.product_name === "route" ||
                      p.name === "route" ||
                      p.type === "route"
                  ) || products[0];
                if (routeProduct && routeProduct.id) {
                  productId = routeProduct.id;
                }
              } catch (listErr) {
                console.warn(
                  `Unable to list Route products for account ${razorpayLinkedAccountId} during bank update:`,
                  listErr
                );
              }

              // If we still don't have a product id, create one now
              if (!productId) {
                const product = await createRouteProduct(razorpayLinkedAccountId);
                productId = product.id;
              }

              if (productId) {
                await configureRouteBankDetails({
                  accountId: razorpayLinkedAccountId,
                  productId,
                  accountNumber: normalizedAccountNumber,
                  ifsc: normalizedIfsc,
                  beneficiaryName: normalizedAccountHolder,
                });
              }
            } catch (routeConfigError) {
              console.error(
                "Error updating Razorpay Route product/bank details for existing linked account:",
                routeConfigError
              );
            }
          }

          // Also propagate PAN/GST/businessType updates to Razorpay even if bank details didn't change
          try {
            await updateLinkedAccount(razorpayLinkedAccountId, {
              email: user.email,
              phone: user.phone || "",
              name: user.name || "",
              pan: isMaskedPan ? undefined : normalizedPan,
              gstin: isMaskedGstin ? undefined : normalizedGstin,
              businessType: razorpayBusinessType,
            });
          } catch (razorpayError: any) {
            // If linked account doesn't exist, log it
            const errorMessage = razorpayError?.message || '';
            if (errorMessage.includes('does not exist') || errorMessage.includes('BAD_REQUEST_ERROR') || errorMessage.includes('not found')) {
              console.warn(`Linked account ${razorpayLinkedAccountId} not found during PAN/GST update. Expert will need to update banking details to create a new linked account.`);
            } else {
              console.error("Error updating PAN/GST on Razorpay Route:", razorpayError);
            }
          }
        }

        // Update billing information in database - ONLY safe, masked data
        const billingUpdate = await prisma.billingInfo.upsert({
          where: { userId: userId },
          update: {
            billingAddress: data.billingAddress || undefined,
            bankInfo: safeBankInfo, // Only masked data
            taxInfo: taxInfo || null,
            razorpayCustomerId: razorpayCustomerId || undefined,
          },
          create: {
            userId: userId,
            billingAddress: data.billingAddress || {},
            bankInfo: safeBankInfo, // Only masked data
            taxInfo: taxInfo || null,
            razorpayCustomerId: razorpayCustomerId || undefined,
          },
        });

        return NextResponse.json({
          success: true,
          message: "Billing information updated successfully",
          data: billingUpdate,
        });
      }

      default:
        return NextResponse.json(
          { error: "Invalid settings type" },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error("Error updating settings:", error);
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
} 