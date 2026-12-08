import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type ProviderStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ARCHIVED';

interface ProviderWithUser {
  id: string;
  userId: string;
  bio: string;
  experience: string;
  expertise: string;
  location: string;
  socials: string;
  videoUrl: string | null;
  status: ProviderStatus | null;
  isApproved: boolean;
  createdAt: Date;
  updatedAt: Date;
  cvUrl: string | null;
  cvFileName: string | null;
  cvFileSize: number | null;
  cvUploadedAt: Date | null;
  cvContent: string | null;
  user: {
    name: string | null;
    email: string;
  };
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    console.log("Admin Providers API - Session:", {
      exists: !!session,
      userId: session?.user?.id,
      role: (session?.user as any)?.role
    });

    if (!session?.user) {
      console.log("Admin Providers API - No session found");
      return NextResponse.json({ error: "Unauthorized - No session" }, { status: 401 });
    }

    if ((session.user as any).role !== "ADMIN") {
      console.log("Admin Providers API - User is not admin:", (session.user as any).role);
      return NextResponse.json({ error: "Unauthorized - Not an admin" }, { status: 401 });
    }

    console.log("Admin Providers API - Fetching providers");
    const providers = await prisma.providerProfile.findMany({
      select: {
        id: true,
        userId: true,
        profileImageUrl: true,
        bio: true,
        experience: true,
        education: true,
        expertise: true,
        location: true,
        socials: true,
        videoUrl: true,
        status: true,
        isApproved: true,
        createdAt: true,
        updatedAt: true,
        cvUrl: true,
        cvFileName: true,
        cvFileSize: true,
        cvUploadedAt: true,
        cvContent: true,
        industry: true,
        yearsOfExperience: true,
        // New vetting fields
        coreCapability: true,
        positioningStatement: true,
        tonePreference: true,
        subSpecialities: true,
        industryExpertise: true,
        advisoryTypes: true,
        timeCommitment: true,
        engagementType: true,
        rateRange: true,
        languages: true,
        travelWillingness: true,
        mobileNumber: true,
        ndaAccepted: true,
        infoAccuracyAccepted: true,
        generalAvailability: true,
        vettingStep: true,
        user: {
          select: {
            name: true,
            email: true,
            phone: true,
            lastLoginAt: true,
            lastActiveAt: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    }) as (ProviderWithUser & { 
      industry: any, 
      yearsOfExperience: number | null,
      coreCapability: string | null,
      positioningStatement: string | null,
      tonePreference: string | null,
      subSpecialities: any,
      industryExpertise: any,
      advisoryTypes: string | null,
      timeCommitment: string | null,
      engagementType: string | null,
      rateRange: any,
      languages: any,
      travelWillingness: string | null,
      mobileNumber: string | null,
      ndaAccepted: boolean | null,
      infoAccuracyAccepted: boolean | null,
      generalAvailability: string | null,
      vettingStep: number | null,
    })[];

    // Map the providers to ensure they have the correct status and parse experience as array
    const mappedProviders = providers.map(provider => {
      const lastActiveRaw: any = (provider as any).user?.lastActiveAt;
      const lastActive = lastActiveRaw ? new Date(lastActiveRaw) : null;
      const isOnline = lastActive ? (Date.now() - lastActive.getTime()) < 2 * 60 * 1000 : false;
      // Debug logging for languages field (commented out to prevent infinite logging)
      // console.log(`Provider ${provider.id} - Raw languages:`, provider.languages);
      // console.log(`Provider ${provider.id} - Languages type:`, typeof provider.languages);
      
      return {
      ...provider,
      user: {
        ...provider.user,
        lastLoginAt: (provider as any).user?.lastLoginAt ?? null,
        lastActiveAt: lastActiveRaw ?? null,
        isOnline,
      },
      experience: (() => {
        try {
          if (Array.isArray(provider.experience)) {
            return provider.experience;
          }
          if (typeof provider.experience === 'string') {
            return [];
          }
          if (provider.experience && typeof provider.experience === 'object') {
            return Object.values(provider.experience);
          }
          return [];
        } catch (error) {
          console.warn(`Provider ${provider.id} - Failed to parse experience:`, error);
          return [];
        }
      })(),
      industry: (() => {
        try {
          if (Array.isArray(provider.industry)) {
            return provider.industry;
          }
          if (provider.industry && typeof provider.industry === 'string') {
            try {
              return JSON.parse(provider.industry);
            } catch (jsonError) {
              console.warn(`Provider ${provider.id} - industry is not valid JSON, treating as string:`, provider.industry);
              return [provider.industry];
            }
          }
          return [];
        } catch (error) {
          console.warn(`Provider ${provider.id} - Failed to parse industry:`, error);
          return [];
        }
      })(),
      yearsOfExperience: provider.yearsOfExperience ?? null,
      status: provider.status || (provider.isApproved ? 'APPROVED' : 'PENDING'),
      socials: (() => {
        try {
          if (Array.isArray(provider.socials)) {
            return provider.socials;
          }
          if (provider.socials && typeof provider.socials === 'string') {
            try {
              return JSON.parse(provider.socials);
            } catch (jsonError) {
              console.warn(`Provider ${provider.id} - socials is not valid JSON, treating as string:`, provider.socials);
              return [provider.socials];
            }
          }
          return [];
        } catch (error) {
          console.warn(`Provider ${provider.id} - Failed to parse socials:`, error);
          return [];
        }
      })(),
      // Parse JSON fields with safe parsing
      subSpecialities: (() => {
        try {
          if (Array.isArray(provider.subSpecialities)) {
            return provider.subSpecialities;
          }
          if (provider.subSpecialities && typeof provider.subSpecialities === 'string') {
            try {
              return JSON.parse(provider.subSpecialities);
            } catch (jsonError) {
              console.warn(`Provider ${provider.id} - subSpecialities is not valid JSON, treating as string:`, provider.subSpecialities);
              return [provider.subSpecialities];
            }
          }
          return [];
        } catch (error) {
          console.warn(`Provider ${provider.id} - Failed to parse subSpecialities:`, error);
          return [];
        }
      })(),
      advisoryTypes: (() => {
        // Map known slug values to human-readable labels
        const slugToLabel: Record<string, string> = {
          strategic: "Strategic Advisory",
          technical: "Technical Advisory",
          financial: "Financial Advisory",
          operational: "Operational Advisory",
          digital: "Digital Transformation",
          change: "Change Management",
          interim: "Interim CXO",
          board: "Board-level Guidance",
          mentoring: "Mentorship",
          specialist: "Specialist Projects",
        };
        // Expanded set of valid labels (backward-compatible)
        const validAdvisoryTypes = [
          "Strategic Advisory",
          "Technical Advisory",
          "Financial Advisory",
          "Operational Advisory",
          "Digital Transformation",
          "Change Management",
          "Interim CXO",
          "Board-level Guidance",
          "Mentorship",
          "Specialist Projects",
        ];
        try {
          let rawAdvisoryTypes: any[] = [];
          
          if (Array.isArray(provider.advisoryTypes)) {
            rawAdvisoryTypes = provider.advisoryTypes;
          } else if (provider.advisoryTypes && typeof provider.advisoryTypes === 'string') {
            // Already a label string
            if (validAdvisoryTypes.includes(provider.advisoryTypes)) {
              rawAdvisoryTypes = [provider.advisoryTypes];
            } else {
              // Try to parse as JSON array; if fail, keep as single string
              try {
                rawAdvisoryTypes = JSON.parse(provider.advisoryTypes);
              } catch (jsonError) {
                console.warn(`Provider ${provider.id} - advisoryTypes is not valid JSON, treating as string:`, provider.advisoryTypes);
                rawAdvisoryTypes = [provider.advisoryTypes];
              }
            }
          }
          
          // Ensure rawAdvisoryTypes is an array
          if (!Array.isArray(rawAdvisoryTypes)) {
            rawAdvisoryTypes = [];
          }
          
          // Normalize: map slugs to labels, keep known labels
          const normalized = rawAdvisoryTypes
            .map((t: any) => {
              if (typeof t !== 'string') return null;
              const trimmed = t.trim();
              if (!trimmed) return null;
              if (validAdvisoryTypes.includes(trimmed)) return trimmed;
              const lower = trimmed.toLowerCase();
              return slugToLabel[lower] || null;
            })
            .filter((v: string | null): v is string => Boolean(v));
          
          // Deduplicate and filter to valid set
          const unique = Array.from(new Set(normalized));
          return unique.filter((label) => validAdvisoryTypes.includes(label));
        } catch (error) {
          console.warn(`Provider ${provider.id} - Failed to parse advisoryTypes:`, error);
          return [];
        }
      })(),
      industryExpertise: (() => {
        try {
          let rawIndustries: any[] = [];
          if (Array.isArray(provider.industryExpertise)) {
            rawIndustries = provider.industryExpertise;
          } else if (provider.industryExpertise && typeof provider.industryExpertise === 'string') {
            try {
              rawIndustries = JSON.parse(provider.industryExpertise);
            } catch (jsonError) {
              // If JSON parsing fails, treat as a single string value
              console.warn(`Provider ${provider.id} - industryExpertise is not valid JSON, treating as string:`, provider.industryExpertise);
              rawIndustries = [provider.industryExpertise];
            }
          }
          
          // Ensure rawIndustries is an array
          if (!Array.isArray(rawIndustries)) {
            rawIndustries = [];
          }
          
          // Return all industries without filtering - let the admin see all data
          // console.log(`Provider ${provider.id} - All industries:`, rawIndustries);
          return rawIndustries;
        } catch (error) {
          console.warn(`Provider ${provider.id} - Failed to parse industryExpertise:`, error);
          return [];
        }
      })(),
      rateRange: (() => {
        try {
          if (typeof provider.rateRange === 'string') {
            try {
              return JSON.parse(provider.rateRange);
            } catch (jsonError) {
              console.warn(`Provider ${provider.id} - rateRange is not valid JSON, returning as string:`, provider.rateRange);
              return provider.rateRange;
            }
          }
          return provider.rateRange;
        } catch (error) {
          console.warn(`Provider ${provider.id} - Failed to parse rateRange:`, error);
          return null;
        }
      })(),
      languages: (() => {
        try {
          let rawLanguages: any[] = [];
          if (Array.isArray(provider.languages)) {
            rawLanguages = provider.languages;
          } else if (provider.languages && typeof provider.languages === 'string') {
            try {
              rawLanguages = JSON.parse(provider.languages);
            } catch (jsonError) {
              // If JSON parsing fails, treat as a single string value
              console.warn(`Provider ${provider.id} - languages is not valid JSON, treating as string:`, provider.languages);
              rawLanguages = [provider.languages];
            }
          }
          
          // Ensure rawLanguages is an array
          if (!Array.isArray(rawLanguages)) {
            rawLanguages = [];
          }
          
          // Return all languages without filtering - let the admin see all data
          // console.log(`Provider ${provider.id} - All languages:`, rawLanguages);
          return rawLanguages;
        } catch (error) {
          console.warn(`Provider ${provider.id} - Failed to parse languages:`, error);
          return [];
        }
      })(),
      };
    });

    console.log("Admin Providers API - Found providers:", mappedProviders.length);
    return NextResponse.json(mappedProviders);
  } catch (error) {
    console.error("Admin Providers API - Error:", error);
    return NextResponse.json(
      { 
        error: "Failed to fetch providers",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
} 