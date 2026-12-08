import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";

const profileSchema = z.object({
  // Page 1: Domain Expertise
  coreCapability: z.enum(["tech", "strategy", "finances", "marketing", "entrepreneurship", "creative"], {
    required_error: "Please select your core capability.",
  }),
  subSpecialities: z.array(z.string()).min(1, "Please select at least one sub-speciality.").max(5, "You can select up to 5 sub-specialities."),
  industryExpertise: z.array(z.string()).min(1, "Please select at least one industry expertise.").max(4, "You can select up to 4 industries."),
  positioningStatement: z.string().min(10, "Please write a positioning statement (minimum 10 characters).").max(200, "Positioning statement must be 200 characters or less."),
  
  // Page 2: Communication Style
  tonePreference: z.string().min(1, "Please select your tone preference.").refine(
    (value) => ["executive", "analytical", "bold", "human-centered"].includes(value),
    "Please select your tone preference."
  ),
  advisoryTypes: z.array(z.string()).min(1, "Please select at least one preferred advisory style."),
  languages: z.array(z.string()).min(1, "Please select at least one language."),
  
  // Page 3: Engagement Preferences
  generalAvailability: z.enum(["part-time", "full-time"], {
    required_error: "Please select your general availability.",
  }),
  timeCommitment: z.enum(["upto-5hrs", "5-10hrs", "10-20hrs", "20-30hrs", "30-40hrs", "40+hrs"], {
    required_error: "Please select your time commitment.",
  }),
  engagementType: z.enum(["hourly", "weekly", "monthly", "project-based"], {
    required_error: "Please select your preferred engagement type.",
  }),
  rateRange: z.object({
    min: z.number().min(0, "Minimum rate must be at least $0"),
    max: z.number().min(0, "Maximum rate must be at least $0"),
    currency: z.string().min(1, "Please select a currency."),
  }),
  travelWillingness: z.enum(["open-to-travel", "remote-only"], {
    required_error: "Please select your travel preference.",
  }),
  mobileNumber: z.string().min(1, "Please enter your mobile number.").regex(/^\+?[\d\s\-\(\)]+$/, "Please enter a valid mobile number."),
  socials: z.array(z.object({
    platform: z.string().min(1, "Please select a social media platform."),
    url: z.string().min(1, "Please enter a valid link").or(z.literal("")),
    custom: z.string().optional(),
  })).min(1, "Please add at least one professional link from LinkedIn, Twitter, GitHub, Portfolio/Website, or YouTube with a valid URL."),
  

  ndaAccepted: z.boolean().refine((val) => val === true, {
    message: "You must accept the NDA and Terms of Service.",
  }),
  infoAccuracyAccepted: z.boolean().refine((val) => val === true, {
    message: "You must confirm that all information provided is accurate.",
  }),
  
  // Legacy fields (optional for backward compatibility)
  mainDomain: z.string().optional(),
  engagementModels: z.array(z.string()).optional(),
  bio: z.string().optional(),
  experience: z.array(z.object({
    company: z.string().optional(),
    years: z.string().optional(),
    description: z.string().optional(),
  })).optional(),
  industry: z.array(z.string()).optional(),
  yearsOfExperience: z.number().optional(),
  expertise: z.string().optional(),
  subdomains: z.record(z.string(), z.array(z.string())).optional(),
  subdomainLevels: z.record(z.string(), z.record(z.string(), z.enum(["beginner", "intermediate", "advanced", ""]))).optional(),
  location: z.string().optional(),
  videoUrl: z.string().optional(),
  // cvUrl, cvContent, cvFileName, cvFileSize will be validated after file processing
});

// Add a second schema for the full object after file processing
const profileWithCVSchema = profileSchema.extend({
  cvUrl: z.string({ required_error: 'CV upload is required.' }),
  cvContent: z.string({ required_error: 'CV upload is required.' }),
  cvFileName: z.string({ required_error: 'CV upload is required.' }),
  cvFileSize: z.number({ required_error: 'CV upload is required.' }),
});

// Function to extract text from CV file - optimized for mobile and performance
async function extractCVContent(file: File): Promise<string> {
  try {
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    // Guard: empty or unreadable buffers (mobile pickers or cloud files)
    if (!buffer || buffer.length === 0) {
      console.error('Empty file buffer received for CV extraction:', file.name, 'Type:', file.type);
      return `Document: ${file.name} - Empty file received`;
    }
    
    // Skip text extraction for large files to prevent timeouts (especially on mobile)
    if (buffer.length > 5 * 1024 * 1024) { // 5MB limit for text extraction
      console.log(`Skipping text extraction for large file: ${file.name} (${buffer.length} bytes)`);
      return `Large Document: ${file.name} - Content extraction skipped for performance`;
    }
    if (file.type === 'text/plain') {
      return buffer.toString('utf-8');
    } else if (file.type === 'application/pdf') {
      // Use pdf2json for robust extraction
      try {
        const PDFParser = (await import('pdf2json')).default;
        const pdfParser = new PDFParser();
        const pdfPromise = new Promise<string>(async (resolve) => {
          let settled = false;
          const settle = (val: string) => {
            if (!settled) {
              settled = true;
              resolve(val);
            }
          };
          pdfParser.on('pdfParser_dataError', (errData: any) => {
            console.error('pdf2json failed:', errData?.parserError || errData, 'File:', file.name, 'Type:', file.type);
            // Resolve with fallback instead of rejecting to avoid unhandledRejection
            settle(`PDF Document: ${file.name} - Unable to extract text`);
          });
          pdfParser.on('pdfParser_dataReady', async (pdfData: any) => {
            try {
              let text = '';
              if (pdfData && pdfData.formImage && Array.isArray(pdfData.formImage.Pages)) {
                text = pdfData.formImage.Pages.map((page: any) =>
                  (page.Texts || []).map((t: any) => decodeURIComponent(t.R.map((r: any) => r.T).join(''))).join(' ')
                ).join('\n');
              }
              if (text.trim()) {
                settle(text.trim());
              } else {
                // Fallback: try pdf-parse if pdf2json returns empty
                try {
                  const pdfParse = (await import('pdf-parse')).default;
                  const data = await pdfParse(buffer);
                  if (data && data.text && data.text.trim()) {
                    const cleanText = data.text
                      .replace(/\s+/g, ' ')
                      .replace(/\n\s*\n/g, '\n')
                      .trim();
                    settle(cleanText);
                    return;
                  }
                } catch (pdfParseError) {
                  console.error('pdf-parse fallback failed:', pdfParseError, 'File:', file.name, 'Type:', file.type);
                }
                // Fallback: try pdf-text-extract if pdf-parse also fails
                try {
                  const pdfExtract = (await import('pdf-text-extract')).default;
                  pdfExtract(buffer, { splitPages: false }, (err: any, pages: string[]) => {
                    if (!err && Array.isArray(pages) && pages.join('').trim()) {
                      settle(pages.join('\n').trim());
                    } else {
                      console.error('pdf-text-extract failed:', err, 'File:', file.name, 'Type:', file.type);
                      settle(`PDF Document: ${file.name} - No text content found`);
                    }
                  });
                } catch (pdfExtractError) {
                  console.error('pdf-text-extract fallback also failed:', pdfExtractError, 'File:', file.name, 'Type:', file.type);
                  settle(`PDF Document: ${file.name} - No text content found`);
                }
              }
            } catch (innerErr) {
              console.error('Error during pdfParser_dataReady handling:', innerErr);
              settle(`PDF Document: ${file.name} - Unable to extract text`);
            }
          });
          // Start parsing after listeners are set
          try {
            pdfParser.parseBuffer(buffer);
          } catch (parseErr) {
            console.error('pdfParser.parseBuffer threw:', parseErr);
            settle(`PDF Document: ${file.name} - Unable to extract text`);
          }
          // Reduced timeout for better mobile performance
          setTimeout(() => {
            console.warn('PDF extraction timed out for file:', file.name);
            settle(`PDF Document: ${file.name} - Extraction timed out`);
          }, 8000); // Reduced from 12s to 8s for better mobile experience
        });
        return await pdfPromise;
      } catch (pdf2jsonError) {
        console.error('pdf2json failed:', pdf2jsonError, 'File:', file.name, 'Type:', file.type);
        // Fallback: try pdf-parse if pdf2json throws
        try {
          const pdfParse = (await import('pdf-parse')).default;
          const data = await pdfParse(buffer);
          if (data && data.text && data.text.trim()) {
            const cleanText = data.text
              .replace(/\s+/g, ' ')
              .replace(/\n\s*\n/g, '\n')
              .trim();
            return cleanText;
          }
        } catch (pdfParseError) {
          console.error('pdf-parse fallback also failed:', pdfParseError, 'File:', file.name, 'Type:', file.type);
        }
        // Fallback: try pdf-text-extract if pdf-parse also fails
        try {
          const pdfExtract = (await import('pdf-text-extract')).default;
          return await new Promise((resolve) => {
            pdfExtract(buffer, { splitPages: false }, (err: any, pages: string[]) => {
              if (!err && Array.isArray(pages) && pages.join('').trim()) {
                resolve(pages.join('\n').trim());
              } else {
                console.error('pdf-text-extract failed:', err, 'File:', file.name, 'Type:', file.type);
                resolve(`PDF Document: ${file.name} - No text content found`);
              }
            });
          });
        } catch (pdfExtractError) {
          console.error('pdf-text-extract fallback also failed:', pdfExtractError, 'File:', file.name, 'Type:', file.type);
        }
        // Final fallback
        console.error('All PDF parsing methods failed for file:', file.name, 'Type:', file.type);
        return `PDF Document: ${file.name} - No text content found`;
      }
    } else if (file.type.includes('word') || file.type.includes('document') || 
               file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
               file.type === 'application/msword') {
      // Handle Word documents (.doc and .docx)
      try {
        const mammoth = await import('mammoth');
        const result = await mammoth.extractRawText({ buffer });
        return result.value || `Word Document: ${file.name} - Successfully uploaded`;
      } catch (error) {
        console.error('Error extracting Word document content:', error);
        return `Word Document: ${file.name} - Successfully uploaded`;
      }
    } else {
      // For other file types, just indicate successful upload
      const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
      const allowedExtensions = ['.pdf', '.doc', '.docx'];
      if (allowedExtensions.includes(fileExtension)) {
        return `Document: ${file.name} - Successfully uploaded`;
      }
      return `File: ${file.name} - Unsupported file type`;
    }
  } catch (error) {
    console.error('Error extracting CV content:', error, 'File:', file.name, 'Type:', file.type);
    return `Error extracting content from ${file.name}`;
  }
}

type UserWithProfile = {
  id: string;
  name: string | null;
  email: string;
  role: string;
  uniqueId: string | null;
  providerProfile: any;
};

// Helper to determine upload directory
function getUploadsDir() {
  // Use /tmp on Vercel, public/uploads/cvs locally
  if (process.env.VERCEL || process.env.NOW_REGION) {
    return "/tmp/uploads/cvs";
  }
  return join(process.cwd(), "public", "uploads", "cvs");
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized - Please sign in" },
        { status: 401 }
      );
    }

    if ((session.user as any).role !== "PROVIDER") {
      return NextResponse.json(
        { error: "Forbidden - User is not a provider" },
        { status: 403 }
      );
    }

    const provider = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        providerProfile: true,
      },
    }) as UserWithProfile | null;

    if (!provider) {
      return NextResponse.json(
        { error: "Provider not found" },
        { status: 404 }
      );
    }

    // If no provider profile exists, create a basic one
    if (!provider.providerProfile) {
      const newProfile = await prisma.providerProfile.create({
        data: {
          userId: provider.id,
          bio: "",
          socials: [],
          experience: [],
          expertise: "",
          location: "",
          industry: [],
          isApproved: false,
          status: "PENDING"
        }
      });

      return NextResponse.json({
        user: {
          id: provider.id,
          name: provider.name,
          email: provider.email,
          role: provider.role,
          uniqueId: provider.uniqueId || null,
        },
        providerProfile: {
          ...newProfile,
          experience: [],
          industry: [],
          socials: [],
          coreCapability: null,
          positioningStatement: null,
          tonePreference: null,
        }
      });
    }

    return NextResponse.json({
      user: {
        id: provider.id,
        name: provider.name,
        email: provider.email,
        role: provider.role,
        uniqueId: provider.uniqueId || null,
      },
      providerProfile: {
        ...provider.providerProfile,
        experience: Array.isArray(provider.providerProfile.experience)
          ? provider.providerProfile.experience
          : (typeof provider.providerProfile.experience === 'string' ? [] : Object.values(provider.providerProfile.experience || {})),
        industry: Array.isArray(provider.providerProfile.industry)
          ? provider.providerProfile.industry
          : (typeof provider.providerProfile.industry === 'string' && provider.providerProfile.industry ? [provider.providerProfile.industry] : []),
        socials: Array.isArray(provider.providerProfile.socials)
          ? provider.providerProfile.socials
          : (typeof provider.providerProfile.socials === 'string' && provider.providerProfile.socials ? JSON.parse(provider.providerProfile.socials) : []),
        // Include new fields
        coreCapability: provider.providerProfile.coreCapability || null,
        positioningStatement: provider.providerProfile.positioningStatement || null,
        tonePreference: provider.providerProfile.tonePreference || null,
        // Ensure approval status is included
        isApproved: provider.providerProfile.isApproved || false,
        status: provider.providerProfile.status || "PENDING",
      }
    });
  } catch (error) {
    console.error("Error fetching provider profile:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

// Submission locking to prevent race conditions
const submissionLocks = new Map<string, boolean>();

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  
  try {

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized - Please sign in" },
        { status: 401 }
      );
    }

    if ((session.user as any).role !== "PROVIDER") {
      return NextResponse.json(
        { error: "Forbidden - User is not a provider" },
        { status: 403 }
      );
    }

    // Check for submission lock to prevent race conditions
    const lockKey = `submission_${session.user.id}`;
    if (submissionLocks.get(lockKey)) {
      return NextResponse.json({ 
        error: "Submission in progress. Please wait a moment and try again.",
        code: "SUBMISSION_IN_PROGRESS"
      }, { status: 429 });
    }

    // Set submission lock
    submissionLocks.set(lockKey, true);

    const formData = await request.formData();
    const resume = formData.get("resume") as File | null;
    let cvContent: string | undefined;
    let cvFileName: string | undefined;
    let cvFileSize: number | undefined;
    let cvData: Uint8Array | undefined;
    let cvUrl: string | undefined;
    
    // Check if CV data is passed directly (for existing CV data)
    const directCvUrl = formData.get("cvUrl") as string | null;
    const directCvContent = formData.get("cvContent") as string | null;
    const directCvFileName = formData.get("cvFileName") as string | null;
    const directCvFileSize = formData.get("cvFileSize") as string | null;

    // Validate the rest of the fields (except CV fields)
    const rawData: any = {};
    for (const [key, value] of formData.entries()) {
      if (key !== "resume") {
        rawData[key] = value;
      }
    }
    
    // Parse fields from JSON strings if needed
    const parseIfJson = (val: any) => {
      if (typeof val === 'string') {
        try {
          return JSON.parse(val);
        } catch {
          return val;
        }
      }
      return val;
    };
    
    // Parse all JSON fields from the expert vetting form
    rawData.socials = parseIfJson(rawData.socials);
    rawData.subSpecialities = parseIfJson(rawData.subSpecialities);
    rawData.topExperiences = parseIfJson(rawData.topExperiences);
    rawData.industryExpertise = parseIfJson(rawData.industryExpertise);
    rawData.engagementModels = parseIfJson(rawData.engagementModels);
    rawData.rateRange = parseIfJson(rawData.rateRange);
    rawData.languages = parseIfJson(rawData.languages);
    rawData.advisoryTypes = parseIfJson(rawData.advisoryTypes);
    
    // Parse legacy fields
    rawData.experience = parseIfJson(rawData.experience);
    rawData.industry = parseIfJson(rawData.industry);
    rawData.subdomains = parseIfJson(rawData.subdomains);
    rawData.subdomainLevels = parseIfJson(rawData.subdomainLevels);
    
    // Convert numeric fields
    if (typeof rawData.yearsOfExperience === 'string') {
      rawData.yearsOfExperience = Number(rawData.yearsOfExperience);
    }
    if (rawData.rateRange && typeof rawData.rateRange.min === 'string') {
      rawData.rateRange.min = Number(rawData.rateRange.min);
    }
    if (rawData.rateRange && typeof rawData.rateRange.max === 'string') {
      rawData.rateRange.max = Number(rawData.rateRange.max);
    }
    
    // Convert boolean fields (career journey fields removed)
    if (typeof rawData.ndaAccepted === 'string') {
      rawData.ndaAccepted = rawData.ndaAccepted === 'true';
    }
    if (typeof rawData.infoAccuracyAccepted === 'string') {
      rawData.infoAccuracyAccepted = rawData.infoAccuracyAccepted === 'true';
    }
    
    console.log('Processed boolean fields:', {
      ndaAccepted: rawData.ndaAccepted,
      infoAccuracyAccepted: rawData.infoAccuracyAccepted
    });
    const parsed = profileSchema.safeParse(rawData);
    if (!parsed.success) {
      return NextResponse.json({ errors: parsed.error.errors }, { status: 400 });
    }

    // Check if provider profile exists to see if there's already a CV
    const existingProfile = await prisma.providerProfile.findUnique({
      where: {
        userId: session.user.id,
      },
    });

    // Handle CV data - prioritize direct CV data, then resume file, then existing database data
    console.log('Processing CV data:', {
      hasDirectCvData: !!(directCvUrl || directCvContent || directCvFileName),
      hasResumeFile: !!resume,
      hasExistingProfile: !!existingProfile,
      directCvUrl,
      directCvFileName,
      directCvFileSize
    });
    
    if (directCvUrl || directCvContent || directCvFileName) {
      // CV data passed directly from form (existing CV data)
      cvUrl = directCvUrl || "";
      cvContent = directCvContent || existingProfile?.cvContent || "";
      cvFileName = directCvFileName || "";
      cvFileSize = directCvFileSize ? parseInt(directCvFileSize) : 0;
      // Use existing CV data if available, otherwise undefined
      cvData = existingProfile?.cvData ? (existingProfile.cvData instanceof Uint8Array ? existingProfile.cvData : new Uint8Array(existingProfile.cvData)) : undefined;
      console.log('Using direct CV data from form:', { cvUrl, cvFileName, cvFileSize, hasContent: !!cvContent });
    } else if (resume) {
      // New resume file uploaded - enhanced mobile-compatible validation
      const allowedExtensions = ['.pdf', '.doc', '.docx'];
      const fileExtension = resume.name.toLowerCase().substring(resume.name.lastIndexOf('.'));
      
      // Primary validation: file extension (works on all devices including mobile)
      if (!allowedExtensions.includes(fileExtension)) {
        return NextResponse.json({
          success: false,
          error: "Please upload a PDF, DOC, or DOCX file.",
          errors: [{ path: "resume", message: "Invalid file type. Only PDF, DOC, and DOCX files are allowed." }]
        }, { status: 400 });
      }
      
      // Secondary validation: MIME type (fallback for desktop browsers)
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ];
      
      // Only check MIME type if it's provided and not empty (mobile browsers often have empty MIME types)
      if (resume.type && resume.type !== '' && !allowedTypes.includes(resume.type)) {
        console.warn(`MIME type validation failed for file: ${resume.name}, type: ${resume.type}, but extension is valid`);
        // Don't fail here since extension validation passed - this is just a warning
      }
      
      // Check file size (5MB limit)
      if (resume.size > 5 * 1024 * 1024) {
        return NextResponse.json({
          success: false,
          error: "File size must be less than 5MB.",
          errors: [{ path: "resume", message: "File size exceeds 5MB limit." }]
        }, { status: 400 });
      }
      
      const bytes = await resume.arrayBuffer();
      const buffer = Buffer.from(bytes);
      cvFileName = resume.name;
      cvFileSize = buffer.length;
      // Convert ArrayBuffer directly to Uint8Array for Prisma compatibility
      cvData = new Uint8Array(bytes);
      
      console.log('Processing new CV file:', {
        fileName: cvFileName,
        fileSize: cvFileSize,
        bufferLength: buffer.length,
        fileType: resume.type
      });
      
      // Store the entire file regardless of size - no size restrictions
      console.log('CV file will be stored in database with full content');
      
      // Store a simple content reference for compatibility
      cvContent = `File uploaded: ${resume.name} (${cvFileSize} bytes)`;
      
      // Validate that the buffer is not empty
      if (buffer.length === 0) {
        return NextResponse.json({
          success: false,
          error: "Uploaded file appears to be empty.",
          errors: [{ path: "resume", message: "File is empty or corrupted." }]
        }, { status: 400 });
      }
      
      // Generate a simple URL for reference (not actually stored on disk)
      cvUrl = `/api/provider/cv/${session.user.id}`;
    } else if (existingProfile && (existingProfile.cvUrl || existingProfile.cvContent || existingProfile.cvFileName)) {
      // Use existing CV data from database
      cvUrl = existingProfile.cvUrl || "";
      cvContent = existingProfile.cvContent || "";
      cvFileName = existingProfile.cvFileName || "";
      cvFileSize = existingProfile.cvFileSize || 0;
      // Use existing CV data if available, convert Buffer to Uint8Array if needed
      cvData = existingProfile.cvData ? (existingProfile.cvData instanceof Uint8Array ? existingProfile.cvData : new Uint8Array(existingProfile.cvData)) : undefined;
      console.log('Using existing CV data from database:', { cvUrl, cvFileName, cvFileSize });
    } else {
      // No CV data available
      cvUrl = "";
      cvContent = "";
      cvFileName = "";
      cvFileSize = 0;
      cvData = undefined;
      console.log('No CV data available');
    }



    // Now validate the full object including CV fields
    const fullData = {
      ...parsed.data,
      cvUrl,
      cvContent,
      cvFileName,
      cvFileSize,
    };
    
    // Use different validation based on whether we have CV data
    let fullParsed;
    if (cvUrl || cvContent || cvFileName || cvFileSize > 0) {
      // We have CV data, use the strict schema
      fullParsed = profileWithCVSchema.safeParse(fullData);
    } else {
      // No CV data, use the regular schema (CV fields are optional)
      fullParsed = profileSchema.safeParse(fullData);
    }
    
    if (!fullParsed.success) {
      return NextResponse.json({ errors: fullParsed.error.errors }, { status: 400 });
    }



    console.log('Saving CV data to database:', {
      cvUrl,
      cvFileName,
      cvFileSize,
      hasContent: !!cvContent,
      hasData: !!cvData
    });
    
    let updatedProfile;
    if (existingProfile) {
      // For existing profiles, update without changing isApproved status
      const updateData: any = {
        // Enhanced vetting fields
        coreCapability: fullParsed.data.coreCapability,
        positioningStatement: fullParsed.data.positioningStatement,
        tonePreference: fullParsed.data.tonePreference,
        mainDomain: fullParsed.data.mainDomain,
        subSpecialities: fullParsed.data.subSpecialities as Prisma.JsonArray,
        // Career journey fields removed
        industryExpertise: fullParsed.data.industryExpertise as Prisma.JsonArray,
        advisoryTypes: fullParsed.data.advisoryTypes as Prisma.JsonArray,
        generalAvailability: fullParsed.data.generalAvailability,
        timeCommitment: fullParsed.data.timeCommitment,
        engagementType: fullParsed.data.engagementType,
        rateRange: fullParsed.data.rateRange as Prisma.JsonObject,
        languages: fullParsed.data.languages as Prisma.JsonArray,
        travelWillingness: fullParsed.data.travelWillingness,
        mobileNumber: fullParsed.data.mobileNumber,
        ndaAccepted: fullParsed.data.ndaAccepted,
        infoAccuracyAccepted: fullParsed.data.infoAccuracyAccepted,
        
        // Legacy fields
        bio: fullParsed.data.bio || "",
        experience: fullParsed.data.experience as Prisma.JsonArray || [],
        industry: fullParsed.data.industry as Prisma.JsonArray || [],
        yearsOfExperience: fullParsed.data.yearsOfExperience || 0,
        expertise: fullParsed.data.expertise || "",
        subdomains: fullParsed.data.subdomains as Prisma.JsonObject || {},
        subdomainLevels: fullParsed.data.subdomainLevels as Prisma.JsonObject || {},
        location: fullParsed.data.location || "",
        socials: fullParsed.data.socials as Prisma.JsonArray || [],
        videoUrl: fullParsed.data.videoUrl || "",
        
        // CV fields
        cvUrl,
        cvContent,
        cvFileName,
        cvFileSize,
        cvUploadedAt: resume ? new Date() : existingProfile.cvUploadedAt,
        
        // Set vetting as complete and status as pending review
        vettingStep: 4, // All 4 steps completed
        status: "PENDING",
      };

      // Only include cvData if it exists (to avoid type issues)
      if (cvData) {
        updateData.cvData = cvData;
      }

      updatedProfile = await prisma.providerProfile.update({
        where: { userId: session.user.id },
        data: updateData,
      });

      // Keep User.phone in sync so billing/settings see the same number (single source of truth)
      if (fullParsed.data.mobileNumber && String(fullParsed.data.mobileNumber).trim().length >= 8) {
        await prisma.user.update({
          where: { id: session.user.id },
          data: { phone: String(fullParsed.data.mobileNumber).trim() },
        });
      }
    } else {
      // For new profiles, set isApproved to false
      const createData: any = {
        userId: session.user.id,
        
        // Enhanced vetting fields
        coreCapability: fullParsed.data.coreCapability,
        positioningStatement: fullParsed.data.positioningStatement,
        tonePreference: fullParsed.data.tonePreference,
        mainDomain: fullParsed.data.mainDomain,
        subSpecialities: fullParsed.data.subSpecialities as Prisma.JsonArray,
        // Career journey fields removed
        industryExpertise: fullParsed.data.industryExpertise as Prisma.JsonArray,
        advisoryTypes: fullParsed.data.advisoryTypes as Prisma.JsonArray,
        generalAvailability: fullParsed.data.generalAvailability,
        timeCommitment: fullParsed.data.timeCommitment,
        engagementType: fullParsed.data.engagementType,
        rateRange: fullParsed.data.rateRange as Prisma.JsonObject,
        languages: fullParsed.data.languages as Prisma.JsonArray,
        travelWillingness: fullParsed.data.travelWillingness,
        mobileNumber: fullParsed.data.mobileNumber,
        ndaAccepted: fullParsed.data.ndaAccepted,
        infoAccuracyAccepted: fullParsed.data.infoAccuracyAccepted,
        
        // Legacy fields
        bio: fullParsed.data.bio || "",
        experience: fullParsed.data.experience as Prisma.JsonArray || [],
        industry: fullParsed.data.industry as Prisma.JsonArray || [],
        yearsOfExperience: fullParsed.data.yearsOfExperience || 0,
        expertise: fullParsed.data.expertise || "",
        subdomains: fullParsed.data.subdomains as Prisma.JsonObject || {},
        subdomainLevels: fullParsed.data.subdomainLevels as Prisma.JsonObject || {},
        location: fullParsed.data.location || "",
        socials: fullParsed.data.socials as Prisma.JsonArray || [],
        videoUrl: fullParsed.data.videoUrl || "",
        
        // CV fields
        cvUrl,
        cvContent,
        cvFileName,
        cvFileSize,
        cvUploadedAt: resume ? new Date() : undefined,
        isApproved: false,
        
        // Set vetting as complete and status as pending review
        vettingStep: 4, // All 4 steps completed
        status: "PENDING",
      };

      // Only include cvData if it exists (to avoid type issues)
      if (cvData) {
        createData.cvData = cvData;
      }

      updatedProfile = await prisma.providerProfile.create({
        data: createData,
      });

      // Keep User.phone in sync so billing/settings see the same number (single source of truth)
      if (fullParsed.data.mobileNumber && String(fullParsed.data.mobileNumber).trim().length >= 8) {
        await prisma.user.update({
          where: { id: session.user.id },
          data: { phone: String(fullParsed.data.mobileNumber).trim() },
        });
      }
    }

    return NextResponse.json(updatedProfile);
  } catch (error) {
    console.error("Error updating provider profile:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", errors: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Internal server error", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  } finally {
    // Always release the submission lock
    if (session?.user) {
      const lockKey = `submission_${session.user.id}`;
      submissionLocks.delete(lockKey);
    }
  }
} 