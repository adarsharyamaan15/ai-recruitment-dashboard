import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Function to extract text from CV file
async function extractCVContent(file: File): Promise<string> {
  try {
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    // Guard: empty or unreadable buffers (mobile pickers or cloud files)
    if (!buffer || buffer.length === 0) {
      console.error('Empty file buffer received for CV extraction:', file.name, 'Type:', file.type);
      return `Document: ${file.name} - Empty file received`;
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
                settle(`PDF Document: ${file.name} - No text content found`);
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
          // Absolute timeout to avoid long hangs on large/complex PDFs (esp. mobile uploads)
          setTimeout(() => {
            console.warn('PDF extraction timed out for file:', file.name);
            settle(`PDF Document: ${file.name} - Extraction timed out`);
          }, 12000);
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
      }
      // Final fallback
      console.error('All PDF parsing methods failed for file:', file.name, 'Type:', file.type);
      return `PDF Document: ${file.name} - No text content found`;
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

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log('Page 3 API called for user:', session.user.id);

    // Check if request contains FormData (with CV upload) or JSON
    const contentType = request.headers.get('content-type');
    let data: any = {};
    let cvContent = '';
    let cvFileName = '';
    let cvFileSize = 0;
    let cvData: Uint8Array | undefined;
    let cvUrl = '';

    if (contentType?.includes('multipart/form-data')) {
      // Handle FormData with CV upload
      const formData = await request.formData();
      const resume = formData.get("resume") as File | null;
      
      // Extract regular form fields
      data.generalAvailability = formData.get("generalAvailability") as string;
      data.timeCommitment = formData.get("timeCommitment") as string;
      data.engagementType = formData.get("engagementType") as string;
      
      // Parse complex fields with error handling
      try {
        const rateRangeStr = formData.get("rateRange") as string;
        console.log('Parsing rateRange:', rateRangeStr);
        data.rateRange = JSON.parse(rateRangeStr);
        
        // Validate rateRange structure
        if (!data.rateRange || typeof data.rateRange !== 'object' || 
            data.rateRange.min == null || data.rateRange.max == null) {
          data.rateRange = { min: 0, max: 500, currency: 'USD' };
        }
      } catch (error) {
        console.error('Error parsing rateRange:', error);
        data.rateRange = { min: 0, max: 500, currency: 'USD' };
      }
      
      data.travelWillingness = formData.get("travelWillingness") as string;
      data.mobileNumber = formData.get("mobileNumber") as string;
      const ndaAcceptedRaw = formData.get("ndaAccepted");
      const infoAccuracyRaw = formData.get("infoAccuracyAccepted");
      data.ndaAccepted = ndaAcceptedRaw === "true";
      data.infoAccuracyAccepted = infoAccuracyRaw === "true";
      
      try {
        const socialsStr = formData.get("socials") as string;
        console.log('Parsing socials:', socialsStr);
        data.socials = JSON.parse(socialsStr);
        
        // Ensure socials is an array
        if (!Array.isArray(data.socials)) {
          data.socials = [];
        }
      } catch (error) {
        console.error('Error parsing socials:', error);
        data.socials = [];
      }
      
      // Handle CV upload
      if (resume && resume instanceof File) {
        try {
          // Validate file type first
          const allowedTypes = [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          ];
          const allowedExtensions = ['.pdf', '.doc', '.docx'];
          const fileExtension = resume.name.toLowerCase().substring(resume.name.lastIndexOf('.'));
          
          if (!allowedTypes.includes(resume.type) && !allowedExtensions.includes(fileExtension)) {
            return NextResponse.json({
              success: false,
              error: "Please upload a PDF, DOC, or DOCX file.",
              errors: [{ path: "resume", message: "Invalid file type. Only PDF, DOC, and DOCX files are allowed." }]
            }, { status: 400 });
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
          
          console.log('Processing CV file in page3 with validation passed');
          
          cvFileName = resume.name;
          cvFileSize = buffer.length;
          // Convert ArrayBuffer directly to Uint8Array for Prisma compatibility
          // Explicitly create Uint8Array from ArrayBuffer to satisfy Prisma's type requirements
          cvData = new Uint8Array(bytes) as Uint8Array;
          
          console.log('Processing CV file in page3:', {
            fileName: cvFileName,
            fileSize: cvFileSize,
            bufferLength: buffer.length
          });
        } catch (error) {
          console.error('Error processing resume file:', error);
          return NextResponse.json(
            { error: "Invalid resume file format" },
            { status: 400 }
          );
        }
        
        // Skip parsing CV content to avoid heavy processing/timeouts
        cvContent = `Uploaded: ${resume.name}`;
        
        // Generate a simple URL for reference
        cvUrl = `/api/provider/cv/${session.user.id}`;
      }
      
      // Handle existing CV data from form
      if (!resume && formData.get("cvUrl")) {
        cvUrl = formData.get("cvUrl") as string;
        cvContent = formData.get("cvContent") as string;
        cvFileName = formData.get("cvFileName") as string;
        cvFileSize = parseInt(formData.get("cvFileSize") as string) || 0;
      }
    } else {
      // Handle regular JSON request (no CV upload)
      data = await request.json();
      // Extract existing CV data if provided
      cvUrl = data.cvUrl || '';
      cvContent = data.cvContent || '';
      cvFileName = data.cvFileName || '';
      cvFileSize = data.cvFileSize || 0;
    }
    
    // Provide defaults for missing fields (allows partial draft saves)
    data.generalAvailability = data.generalAvailability || '';
    data.timeCommitment = data.timeCommitment || '';
    data.engagementType = data.engagementType || '';
    data.rateRange = data.rateRange || { min: 0, max: 500, currency: 'USD' };
    data.travelWillingness = data.travelWillingness || 'remote-only';
    data.mobileNumber = data.mobileNumber || '';
    data.socials = Array.isArray(data.socials) ? data.socials : [];
    // Terms and conditions - require explicit user confirmation
    data.ndaAccepted = typeof data.ndaAccepted === 'boolean' ? data.ndaAccepted : false;
    data.infoAccuracyAccepted = typeof data.infoAccuracyAccepted === 'boolean' ? data.infoAccuracyAccepted : false;
    
    console.log('Page 3 data after applying defaults:', {
      generalAvailability: data.generalAvailability,
      timeCommitment: data.timeCommitment,
      engagementType: data.engagementType,
      rateRange: data.rateRange,
      travelWillingness: data.travelWillingness,
      mobileNumber: data.mobileNumber,
      socials: data.socials,
      ndaAccepted: data.ndaAccepted,
      infoAccuracyAccepted: data.infoAccuracyAccepted
    });

    // Update provider profile with page 3 data
    const updateData: any = {
      generalAvailability: data.generalAvailability,
      timeCommitment: data.timeCommitment,
      engagementType: data.engagementType,
      rateRange: data.rateRange,
      travelWillingness: data.travelWillingness,
      mobileNumber: data.mobileNumber,
      socials: data.socials,
      ndaAccepted: data.ndaAccepted,
      infoAccuracyAccepted: data.infoAccuracyAccepted,
      // Save CV fields from extracted data
      cvUrl: cvUrl,
      cvContent: cvContent,
      cvFileName: cvFileName,
      cvFileSize: cvFileSize,
      // Set vetting step to indicate completion (this is now the final step)
      vettingStep: 3,
      status: "PENDING", // Ready for admin review
      updatedAt: new Date(),
    };

    // Only include cvData if it exists (to avoid type issues)
    if (cvData) {
      updateData.cvData = cvData;
      updateData.cvUploadedAt = new Date();
    }

    const updatedProfile = await prisma.providerProfile.update({
      where: {
        userId: session.user.id,
      },
      data: updateData,
    });

    // Keep User.phone in sync so billing/settings see the same number (single source of truth)
    if (data.mobileNumber && String(data.mobileNumber).trim().length >= 8) {
      await prisma.user.update({
        where: { id: session.user.id },
        data: { phone: String(data.mobileNumber).trim() },
      });
    }

    console.log('Page 3 data saved successfully for user:', session.user.id);
    return NextResponse.json({ 
      success: true, 
      message: "Page 3 data saved successfully",
      profile: updatedProfile 
    });

  } catch (error) {
    console.error("Error saving page 3 data:", error);
    console.error("Error details:", {
      name: error instanceof Error ? error.name : 'Unknown',
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
    return NextResponse.json({ 
      error: "Failed to save page 3 data",
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await prisma.providerProfile.findUnique({
      where: {
        userId: session.user.id,
      },
      select: {
        generalAvailability: true,
        timeCommitment: true,
        engagementType: true,
        rateRange: true,
        travelWillingness: true,
        mobileNumber: true,
        socials: true,
        ndaAccepted: true,
        infoAccuracyAccepted: true,
        vettingStep: true,
        cvUrl: true,
        cvContent: true,
        cvFileName: true,
        cvFileSize: true,
      },
    });

    return NextResponse.json({ profile });

  } catch (error) {
    console.error("Error fetching page 3 data:", error);
    return NextResponse.json({ error: "Failed to fetch page 3 data" }, { status: 500 });
  }
} 