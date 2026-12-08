import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type ProviderProfileWithUser = Prisma.ProviderProfileGetPayload<{
  include: {
    user: {
      select: {
        id: true;
        name: true;
        email: true;
        phone: true;
      };
    };
  };
}>;

const normalizeArrayField = (value: unknown) => {
  if (value === undefined) {
    return { value: undefined, invalid: false };
  }
  if (value === null) {
    return { value: null, invalid: false };
  }
  if (Array.isArray(value)) {
    return { value, invalid: false };
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return { value: parsed, invalid: false };
      }
      if (parsed && typeof parsed === "object") {
        return { value: Object.values(parsed as Record<string, unknown>), invalid: false };
      }
      return { value: [parsed], invalid: false };
    } catch {
      return { value: [value], invalid: false };
    }
  }
  if (typeof value === "object") {
    return { value: Object.values(value as Record<string, unknown>), invalid: false };
  }
  return { value: undefined, invalid: true };
};

const normalizeRateRange = (value: unknown) => {
  if (value === undefined) {
    return { value: undefined, invalid: false };
  }
  if (value === null) {
    return { value: null, invalid: false };
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      value = parsed;
    } catch {
      return { value: null, invalid: true };
    }
  }
  if (typeof value === "object" && value !== null) {
    const obj = value as { min?: unknown; max?: unknown; currency?: unknown };
    if (typeof obj.min === "number" && typeof obj.max === "number") {
      return {
        value: {
          min: obj.min,
          max: obj.max,
          currency: typeof obj.currency === "string" ? obj.currency : "USD",
        },
        invalid: false,
      };
    }
  }
  return { value: null, invalid: true };
};

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ providerId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || (session.user as any).role !== "ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { providerId } = await context.params;
    const body = await request.json();

    // Validate that the provider exists
    const existingProfile = await prisma.providerProfile.findUnique({
      where: { id: providerId },
      include: { user: true }
    });

    if (!existingProfile) {
      return NextResponse.json(
        { error: "Provider not found" },
        { status: 404 }
      );
    }

    // Handle profileImageUrl
    // If not provided in body, keep existing value (this happens when image was uploaded separately)
    // If provided as empty string, set to null (to clear it)
    // If provided as a value, use it (for manual URL entry)
    let profileImageUrl: string | null | undefined;
    if (body.profileImageUrl !== undefined) {
      // Explicitly provided - could be empty string to clear, or a URL to set
      profileImageUrl = body.profileImageUrl === "" ? null : body.profileImageUrl;
    } else {
      // Not provided - keep existing value (don't update this field)
      profileImageUrl = undefined;
    }

    // If profileImageUrl is provided and not undefined, validate it
    if (profileImageUrl !== undefined && profileImageUrl !== null) {
      // Check if it's a data URL (base64) and validate size
      if (profileImageUrl.startsWith('data:')) {
        // Extract base64 part
        const base64Part = profileImageUrl.split(',')[1];
        if (base64Part) {
          // Base64 is ~33% larger than original, so 5MB file = ~6.7MB base64
          // Add some buffer, limit to 10MB for base64 strings
          const maxBase64Size = 10 * 1024 * 1024; // 10MB
          if (base64Part.length > maxBase64Size) {
            return NextResponse.json(
              { error: "Image is too large. Maximum size is 5MB for uploaded images." },
              { status: 400 }
            );
          }
        }
      } else {
        // Validate URL format
        try {
          const url = new URL(profileImageUrl);
          // Check if it's a valid HTTP/HTTPS URL
          if (!['http:', 'https:'].includes(url.protocol)) {
            return NextResponse.json(
              { error: "Invalid image URL. Must be a valid HTTP or HTTPS URL." },
              { status: 400 }
            );
          }
        } catch (urlError) {
          return NextResponse.json(
            { error: "Invalid image URL format. Please provide a valid URL." },
            { status: 400 }
          );
        }
      }
    }

    // Normalize JSON fields when provided
    const normalizedExperience = normalizeArrayField(body.experience);
    const normalizedEducation = normalizeArrayField(body.education);
    const normalizedSocials = normalizeArrayField(body.socials);
    const normalizedSubSpecialities = normalizeArrayField(body.subSpecialities);
    const normalizedIndustryExpertise = normalizeArrayField(body.industryExpertise);
    const normalizedLanguages = normalizeArrayField(body.languages);
    const normalizedIndustry = normalizeArrayField(body.industry);
    const normalizedAdvisoryTypes = normalizeArrayField(body.advisoryTypes);
    const normalizedRateRange = normalizeRateRange(body.rateRange);

    // Normalize yearsOfExperience if provided
    let normalizedYearsOfExperience: number | null | undefined;
    if (body.yearsOfExperience !== undefined) {
      if (body.yearsOfExperience === null) {
        normalizedYearsOfExperience = null;
      } else if (typeof body.yearsOfExperience === "string") {
        const parsed = Number(body.yearsOfExperience);
        if (Number.isNaN(parsed)) {
          return NextResponse.json(
            { error: "Years of experience must be a number." },
            { status: 400 }
          );
        }
        normalizedYearsOfExperience = parsed;
      } else if (typeof body.yearsOfExperience === "number") {
        normalizedYearsOfExperience = body.yearsOfExperience;
      } else {
        return NextResponse.json(
          { error: "Years of experience must be a number." },
          { status: 400 }
        );
      }
    }

    // Update user name if provided
    if (body.userName !== undefined && body.userName !== null) {
      await prisma.user.update({
        where: { id: existingProfile.userId },
        data: { name: body.userName },
      });
    }

    // Update the provider profile with admin-enhanced data
    const updatedProfile = (await prisma.providerProfile.update({
      where: { id: providerId },
      data: {
        // Basic profile fields
        bio: body.bio !== undefined ? body.bio : existingProfile.bio,
        expertise: body.expertise !== undefined ? body.expertise : existingProfile.expertise,
        location: body.location !== undefined ? body.location : existingProfile.location,
        yearsOfExperience:
          normalizedYearsOfExperience !== undefined
            ? normalizedYearsOfExperience
            : existingProfile.yearsOfExperience,
        
        // Enhanced vetting fields
        coreCapability: body.coreCapability !== undefined ? body.coreCapability : existingProfile.coreCapability,
        positioningStatement:
          body.positioningStatement !== undefined
            ? body.positioningStatement
            : existingProfile.positioningStatement,
        tonePreference: body.tonePreference !== undefined ? body.tonePreference : existingProfile.tonePreference,
        ...(normalizedSubSpecialities.value !== undefined && {
          subSpecialities:
            normalizedSubSpecialities.value === null
              ? Prisma.JsonNull
              : normalizedSubSpecialities.value,
        }),
        ...(normalizedIndustryExpertise.value !== undefined && {
          industryExpertise:
            normalizedIndustryExpertise.value === null
              ? Prisma.JsonNull
              : normalizedIndustryExpertise.value,
        }),
        ...(normalizedAdvisoryTypes.value !== undefined && {
          advisoryTypes:
            normalizedAdvisoryTypes.value === null
              ? Prisma.JsonNull
              : normalizedAdvisoryTypes.value,
        }),
        generalAvailability:
          body.generalAvailability !== undefined ? body.generalAvailability : existingProfile.generalAvailability,
        timeCommitment: body.timeCommitment !== undefined ? body.timeCommitment : existingProfile.timeCommitment,
        engagementType: body.engagementType !== undefined ? body.engagementType : existingProfile.engagementType,
        ...(normalizedRateRange.value !== undefined && !normalizedRateRange.invalid && {
          rateRange:
            normalizedRateRange.value === null
              ? Prisma.JsonNull
              : normalizedRateRange.value,
        }),
        ...(normalizedLanguages.value !== undefined && {
          languages:
            normalizedLanguages.value === null
              ? Prisma.JsonNull
              : normalizedLanguages.value,
        }),
        travelWillingness:
          body.travelWillingness !== undefined ? body.travelWillingness : existingProfile.travelWillingness,
        mobileNumber: body.mobileNumber !== undefined ? body.mobileNumber : existingProfile.mobileNumber,
        ndaAccepted: body.ndaAccepted ?? existingProfile.ndaAccepted,
        infoAccuracyAccepted: body.infoAccuracyAccepted ?? existingProfile.infoAccuracyAccepted,
        
        // Experience, education and socials
        ...(normalizedExperience.value !== undefined && {
          experience:
            normalizedExperience.value === null
              ? Prisma.JsonNull
              : normalizedExperience.value,
        }),
        ...(normalizedEducation.value !== undefined && {
          education:
            normalizedEducation.value === null
              ? Prisma.JsonNull
              : normalizedEducation.value,
        }),
        ...(normalizedSocials.value !== undefined && {
          socials:
            normalizedSocials.value === null
              ? Prisma.JsonNull
              : normalizedSocials.value,
        }),
        ...(normalizedIndustry.value !== undefined && {
          industry:
            normalizedIndustry.value === null
              ? Prisma.JsonNull
              : normalizedIndustry.value,
        }),
        // Only update profileImageUrl if it was explicitly provided
        // If undefined, Prisma will skip updating this field
        ...(profileImageUrl !== undefined && { profileImageUrl }),
        
        // Mark as admin-enhanced
        vettingStep: Math.max(existingProfile.vettingStep || 0, 5), // Mark as admin-reviewed
        updatedAt: new Date(),
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
      },
    })) as ProviderProfileWithUser;

    let updatedUser = updatedProfile.user;
    if (body.userName !== undefined && body.userName !== null) {
      const refreshedUser = await prisma.user.findUnique({
        where: { id: existingProfile.userId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      });
      if (refreshedUser) {
        updatedUser = refreshedUser;
      }
    }

    return NextResponse.json({
      success: true,
      profile: {
        ...updatedProfile,
        user: updatedUser,
      },
      message: "Provider profile updated successfully"
    });

  } catch (error) {
    console.error("Error updating provider profile:", error);
    
    // Provide more detailed error messages
    let errorMessage = "Failed to update provider profile";
    if (error instanceof Error) {
      // Check for common database errors
      if (error.message.includes('value too long')) {
        errorMessage = "Image URL is too long. Please use a shorter URL or upload a smaller image.";
      } else if (error.message.includes('violates') || error.message.includes('constraint')) {
        errorMessage = "Database constraint error. Please check the data and try again.";
      } else if (error.message.includes('JSON')) {
        errorMessage = "Invalid data format. Please check your input and try again.";
      } else {
        errorMessage = `Failed to update profile: ${error.message}`;
      }
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ providerId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || (session.user as any).role !== "ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { providerId } = await context.params;

    const providerProfile = await prisma.providerProfile.findUnique({
      where: { id: providerId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    if (!providerProfile) {
      return NextResponse.json(
        { error: "Provider not found" },
        { status: 404 }
      );
    }

    const normalizedExperience = normalizeArrayField(providerProfile.experience);
    const normalizedEducation = normalizeArrayField(providerProfile.education);
    const normalizedSocials = normalizeArrayField(providerProfile.socials);
    const normalizedSubSpecialities = normalizeArrayField(providerProfile.subSpecialities);
    const normalizedIndustryExpertise = normalizeArrayField(providerProfile.industryExpertise);
    const normalizedLanguages = normalizeArrayField(providerProfile.languages);
    const normalizedIndustry = normalizeArrayField(providerProfile.industry);
    const normalizedAdvisoryTypes = normalizeArrayField(providerProfile.advisoryTypes);
    const normalizedRateRange = normalizeRateRange(providerProfile.rateRange);

    return NextResponse.json({
      ...providerProfile,
      experience: normalizedExperience.value ?? [],
      education: normalizedEducation.value ?? [],
      socials: normalizedSocials.value ?? [],
      subSpecialities: normalizedSubSpecialities.value ?? [],
      industryExpertise: normalizedIndustryExpertise.value ?? [],
      languages: normalizedLanguages.value ?? [],
      industry: normalizedIndustry.value ?? [],
      advisoryTypes: normalizedAdvisoryTypes.value ?? [],
      rateRange: normalizedRateRange.value ?? null,
    });

  } catch (error) {
    console.error("Error fetching provider profile:", error);
    return NextResponse.json(
      { error: "Failed to fetch provider profile" },
      { status: 500 }
    );
  }
}
