import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const maxDuration = 60;

const OPENAI_TEXT_TIMEOUT_MS = 25000;
const OPENAI_FILE_UPLOAD_TIMEOUT_MS = 25000;
const OPENAI_FILE_RESPONSE_TIMEOUT_MS = 40000;

const fetchWithTimeout = async (
  input: RequestInfo | URL,
  init: RequestInit,
  timeoutMs: number
) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('OpenAI request timed out');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

const safeDecodeURIComponent = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

const cleanExtractedText = (text: string): string =>
  text
    .replace(/\s+/g, ' ')
    .replace(/\n\s*\n/g, '\n')
    .trim();

const parseJsonFromModelResponse = (content: string) => {
  let jsonText = content.trim();

  if (jsonText.startsWith('```json')) {
    jsonText = jsonText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
  } else if (jsonText.startsWith('```')) {
    jsonText = jsonText.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }

  try {
    return JSON.parse(jsonText);
  } catch {
    const firstBrace = jsonText.indexOf('{');
    const lastBrace = jsonText.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      const candidate = jsonText.slice(firstBrace, lastBrace + 1);
      return JSON.parse(candidate);
    }
  }

  throw new Error('Invalid JSON returned from model');
};

// Function to extract text from CV buffer
async function extractCVText(buffer: Buffer, fileName: string): Promise<string> {
  try {
    // Check file extension
    const ext = fileName.toLowerCase().split('.').pop();
    
    if (ext === 'txt') {
      return buffer.toString('utf-8');
    } else if (ext === 'pdf') {
      // Try pdf-parse first as it's more reliable for most PDFs
      try {
        console.log('Attempting PDF extraction with pdf-parse for:', fileName);
        const pdfParse = (await import('pdf-parse')).default;
        const data = await pdfParse(buffer);

        if (data && data.text && data.text.trim()) {
          const cleanText = cleanExtractedText(data.text);

          if (cleanText.length > 0) {
            console.log('Successfully extracted text with pdf-parse, length:', cleanText.length);
            return cleanText;
          }
        }
      } catch (pdfParseError) {
        console.error('pdf-parse failed, trying pdf2json/pdf-text-extract fallbacks:', pdfParseError);
      }

      // Fallback chain: pdf2json → pdf-parse (second attempt)
      try {
        console.log('Attempting PDF extraction with pdf2json for:', fileName);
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
            console.error('pdf2json dataError:', errData?.parserError || errData);
            // Resolve with a placeholder instead of rejecting to avoid hard failures
            settle(`PDF Document: ${fileName} - Unable to extract text`);
          });

          pdfParser.on('pdfParser_dataReady', async (pdfData: any) => {
            try {
              let text = '';
              if (pdfData && pdfData.formImage && Array.isArray(pdfData.formImage.Pages)) {
                text = pdfData.formImage.Pages.map((page: any) =>
                  (page.Texts || [])
                    .map((t: any) =>
                      (t.R || [])
                        .map((r: any) => safeDecodeURIComponent(String(r?.T ?? '')))
                        .join('')
                    )
                    .join(' ')
                ).join('\n');
              }
              if (text.trim()) {
                console.log('Successfully extracted text with pdf2json, length:', text.trim().length);
                settle(text.trim());
              } else {
                // Fallback: try pdf-parse again if pdf2json returns empty
                try {
                  const pdfParse = (await import('pdf-parse')).default;
                  const data = await pdfParse(buffer);
                  if (data && data.text && data.text.trim()) {
                    const cleanText = cleanExtractedText(data.text);
                    settle(cleanText);
                    return;
                  }
                } catch (pdfParseError) {
                  console.error('pdf-parse fallback in pdf2json handler failed:', pdfParseError);
                }
                // If pdf-parse also fails here, resolve with a placeholder
                settle(`PDF Document: ${fileName} - No text content found`);
              }
            } catch (innerErr) {
              console.error('Error during pdfParser_dataReady handling:', innerErr);
              settle(`PDF Document: ${fileName} - Unable to extract text`);
            }
          });

          // Start parsing after listeners are set
          try {
            pdfParser.parseBuffer(buffer);
          } catch (parseErr) {
            console.error('pdfParser.parseBuffer threw:', parseErr);
            settle(`PDF Document: ${fileName} - Unable to extract text`);
          }

          // Timeout after 10 seconds (reduced from 15)
          setTimeout(() => {
            if (!settled) {
              console.warn('PDF extraction timed out for file:', fileName);
              settle(`PDF Document: ${fileName} - Extraction timed out`);
            }
          }, 10000);
        });

        return await pdfPromise;
      } catch (pdf2jsonError) {
        console.error('pdf2json fallback chain also failed:', pdf2jsonError);
        // Final fallback: try pdf-parse one last time, then return a helpful message
        try {
          const pdfParse = (await import('pdf-parse')).default;
          const data = await pdfParse(buffer);
          if (data && data.text && data.text.trim()) {
            const cleanText = cleanExtractedText(data.text);
            return cleanText;
          }
        } catch (pdfParseError) {
          console.error('Final pdf-parse attempt also failed:', pdfParseError);
        }
        return `PDF Document: ${fileName} - Unable to extract text`;
      }
    } else if (ext === 'docx') {
      // Use mammoth for DOCX extraction
      try {
        const mammoth = await import('mammoth');
        const result = await mammoth.extractRawText({ buffer });
        
        if (result.value && result.value.trim()) {
          const cleanText = cleanExtractedText(result.value);
          return cleanText;
        } else {
          return `DOCX Document: ${fileName} - No text content found`;
        }
      } catch (mammothError) {
        console.error('mammoth extraction failed:', mammothError);
        throw new Error('Failed to extract text from DOCX file');
      }
    } else if (ext === 'doc') {
      // Old .doc format - mammoth doesn't support it
      // Return a helpful message
      return `Document: ${fileName} - Old .doc format is not supported. Please convert to .docx or PDF format.`;
    } else {
      // Unknown file type
      return `Document: ${fileName} - Text extraction not supported for this file type. Please use PDF, DOCX, or TXT.`;
    }
  } catch (error) {
    console.error('Error extracting CV text:', error);
    throw error;
  }
}

// Function to call OpenAI API to extract structured data from CV
async function extractProfileDataFromCV(cvText: string): Promise<{
  bio?: string;
  experience?: any[];
  education?: any[];
  yearsOfExperience?: number;
  statedYearsOfExperience?: number;
}> {
  const apiKey = process.env.OPENAI_API_KEY;
  
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY not configured');
  }

  const prompt = `You are an expert at parsing resumes/CVs. Extract the following information from the CV text below and return it as a JSON object with the exact structure specified.

CV Text:
${cvText}

Extract and return a JSON object with this exact structure:
{
  "bio": "5-10 bullet points that explain why this person is an exceptional expert and a perfect fit for demanding client projects, based strictly on the information in their CV. Each bullet MUST be on its own line, start with '- ', and be a complete sentence. Do NOT merge multiple bullets into a single line or paragraph – there should be exactly one bullet per line. Each bullet should highlight specific experience, accomplishments, industries, domains, tools, methodologies, and outcomes from the CV. Do NOT mention the expert's name or use first-person pronouns. Do NOT include any headings, introductions, or closing sentences – only the bullet points themselves. Do NOT copy this instruction text - actually write the bullet points.",
  "experience": [
    {
      "company": "Company name exactly as written",
      "position": "Job title exactly as written",
      "startDate": "YYYY-MM format (e.g., 2020-01). Extract from CV if available, otherwise use approximate date",
      "endDate": "YYYY-MM format or empty string if current position",
      "description": "Job description and key achievements as written in the CV"
    }
  ],
  "education": [
    {
      "degree": "Degree name exactly as written (e.g., Bachelor of Science in Computer Science)",
      "institution": "University/College name exactly as written",
      "field": "Field of study (e.g., Computer Science, Business Administration)",
      "graduationYear": "YYYY format (e.g., 2020) or empty string if not available",
      "description": "Any additional details like honors, GPA, relevant coursework if mentioned"
    }
  ],
  "yearsOfExperience": <number>, // Calculate total years of experience based on work experience dates. Count from the earliest start date to the latest end date (or current date if still working). Return 0 if no dates are available.
  "statedYearsOfExperience": <number or null> // If the CV explicitly says things like "7+ years of experience", "over 10 years", or "a decade of experience", extract the closest numeric interpretation (e.g., 7, 10). If there is no explicit statement, return null.
}

IMPORTANT RULES:
- For "bio": If the CV already contains bullet-style summary, highlights, or key achievements that describe why the person is a strong expert, adapt those into 5-10 bullet points as described above. If not found, CREATE 5-10 bullet points based on their experience, education, projects, skills, and achievements in the CV. Each bullet must start with '- ', be a complete sentence, and appear on its own line with a newline between bullets. NEVER join multiple bullets into a single paragraph. NEVER mention the expert's name or use first-person pronouns. NEVER copy instruction text - always write actual bullet points.
- For "experience" and "education": Extract information EXACTLY as written in the CV
- For dates, use the format specified (YYYY-MM for experience, YYYY for education)
- For yearsOfExperience, calculate based on the earliest work start date to the latest end date (or current date)
- For statedYearsOfExperience, search the entire CV for explicit phrases like "X years of experience", "over X years", "X+ years", or similar, and convert to a numeric value. If multiple values are mentioned, pick the one that best represents TOTAL professional experience.
- If experience or education arrays are empty, return empty arrays []
- Return ONLY valid JSON, no additional text or markdown`;

  try {
    const response = await fetchWithTimeout(
      'https://api.openai.com/v1/chat/completions',
      {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'You are a professional CV parser. Extract information exactly as written in the CV and return valid JSON only.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.3, // Lower temperature for more consistent extraction
        max_tokens: 2000,
      }),
      },
      OPENAI_TEXT_TIMEOUT_MS
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('OpenAI API error:', errorData);
      throw new Error(`OpenAI API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) {
      throw new Error('No content returned from OpenAI API');
    }

    const extractedData = parseJsonFromModelResponse(content);
    
    return {
      bio: extractedData.bio || '',
      experience: Array.isArray(extractedData.experience) ? extractedData.experience : [],
      education: Array.isArray(extractedData.education) ? extractedData.education : [],
      yearsOfExperience:
        typeof extractedData.yearsOfExperience === 'number'
          ? extractedData.yearsOfExperience
          : null,
      statedYearsOfExperience:
        typeof extractedData.statedYearsOfExperience === 'number'
          ? extractedData.statedYearsOfExperience
          : null,
    };
  } catch (error) {
    console.error('Error calling OpenAI API:', error);
    throw error;
  }
}

// OpenAI file API only accepts specific types (.pdf, .txt, .md, etc.) – not .docx
const OPENAI_SUPPORTED_CV_EXTENSIONS = ['.pdf', '.txt', '.text', '.md', '.markdown'];

// DOCX is a ZIP file: magic bytes PK (0x50 0x4B 0x03 0x04)
function isDocxBuffer(buffer: Buffer): boolean {
  return buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
}

// Extract text from a buffer that is DOCX (by extension or by magic bytes) using mammoth
async function extractTextFromDocxBuffer(buffer: Buffer): Promise<string | null> {
  try {
    const mammoth = await import('mammoth');
    const result = await mammoth.extractRawText({ buffer });
    if (result.value && result.value.trim().length >= 20) {
      return cleanExtractedText(result.value);
    }
  } catch {
    // mammoth failed
  }
  return null;
}

// Fallback: Use OpenAI file-based API (vision) to read PDFs that are image-only/scanned
async function extractProfileDataFromCVFile(cvBuffer: Buffer, fileName: string): Promise<{
  bio?: string;
  experience?: any[];
  education?: any[];
  yearsOfExperience?: number;
  statedYearsOfExperience?: number;
}> {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error('OPENAI_API_KEY not configured');
  }

  let bufferToUpload = cvBuffer;
  let uploadFileName = fileName;
  const ext = (fileName.toLowerCase().split('.').pop() || '').toLowerCase();
  const isDocxByContent = isDocxBuffer(cvBuffer);

  // OpenAI does not accept .docx/.doc – always convert Word docs to .txt (by extension OR by content)
  const isWordDoc = ext === 'docx' || ext === 'doc' || isDocxByContent;
  if (isWordDoc) {
    const extractedText = isDocxByContent && ext !== 'docx' && ext !== 'doc'
      ? await extractTextFromDocxBuffer(cvBuffer)
      : await extractCVText(cvBuffer, fileName).then((t) => {
          const bad = !t || t.includes('not supported') || t.includes('Unable to extract text') || t.includes('No text content found');
          return bad ? null : t;
        });
    if (!extractedText || extractedText.length < 20) {
      throw new Error(
        'Could not extract enough text from this Word document. Please upload a PDF or ensure the file has selectable text.'
      );
    }
    bufferToUpload = Buffer.from(extractedText, 'utf-8');
    uploadFileName = (fileName.replace(/\.[^.]+$/i, '') || 'cv') + '.txt';
  } else if (!OPENAI_SUPPORTED_CV_EXTENSIONS.some((e) => fileName.toLowerCase().endsWith(e))) {
    // Other unsupported types: try docx-by-content, then generic extractCVText
    const docxText = isDocxByContent ? await extractTextFromDocxBuffer(cvBuffer) : null;
    if (docxText && docxText.length >= 20) {
      bufferToUpload = Buffer.from(docxText, 'utf-8');
      uploadFileName = (fileName.replace(/\.[^.]+$/i, '') || 'cv') + '.txt';
    } else {
      try {
        const extractedText = await extractCVText(cvBuffer, fileName);
        const isErrorPlaceholder =
          !extractedText ||
          extractedText.includes('not supported') ||
          extractedText.includes('Unable to extract text') ||
          extractedText.includes('No text content found');
        if (!isErrorPlaceholder && extractedText.length >= 20) {
          bufferToUpload = Buffer.from(extractedText, 'utf-8');
          uploadFileName = (fileName.replace(/\.[^.]+$/i, '') || 'cv') + '.txt';
        }
      } catch {
        // ignore
      }
    }
  }

  try {
    // 1. Upload the CV file to OpenAI (must be a supported type: .pdf, .txt, .md, etc.)
    const formData = new FormData();
    const blob = new Blob([bufferToUpload as any]);
    formData.append('file', blob, uploadFileName);
    formData.append('purpose', 'assistants');

    const uploadResponse = await fetchWithTimeout(
      'https://api.openai.com/v1/files',
      {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: formData,
      },
      OPENAI_FILE_UPLOAD_TIMEOUT_MS
    );

    if (!uploadResponse.ok) {
      const errorData = await uploadResponse.json().catch(() => ({}));
      console.error('OpenAI file upload error:', errorData);
      throw new Error(
        `OpenAI file upload error: ${uploadResponse.status} - ${errorData.error?.message || 'Unknown error'}`
      );
    }

    const uploaded = await uploadResponse.json();
    const fileId = uploaded.id as string;

    // 2. Ask the model to read the CV file (including images) and return structured JSON
    const prompt = `You are an expert at parsing resumes/CVs from PDF files, including scanned or image-based CVs.
You are given a CV as an input file. Read ALL visible text from the CV (including text inside images) and extract:
- A set of 5-10 bullet points that explain why this person is an exceptional expert and a perfect fit for demanding client projects, based strictly on the information in their CV (no name, no first-person pronouns)
- Work experience entries
- Education entries
- Total years of experience (based on dates)
- Any explicitly stated total years of experience (e.g., "7+ years of experience")

Return ONLY a JSON object with this exact structure:
{
  "bio": "string",
  "experience": [
    {
      "company": "string",
      "position": "string",
      "startDate": "YYYY-MM or empty string",
      "endDate": "YYYY-MM or empty string if current",
      "description": "string"
    }
  ],
  "education": [
    {
      "degree": "string",
      "institution": "string",
      "field": "string",
      "graduationYear": "YYYY or empty string",
      "description": "string"
    }
  ],
  "yearsOfExperience": <number>,
  "statedYearsOfExperience": <number or null>
}

Additional formatting rules for "bio":
- Output 5-10 bullet points.
- Each bullet must be a complete sentence starting with "- " and appear on its own line (one bullet per line).
- Do NOT merge multiple bullets into a single line or paragraph.
- Focus on concrete experience, accomplishments, industries, domains, tools, methodologies, and outcomes from the CV.
- Do NOT mention the expert's name or use first-person pronouns.
- Do NOT include any headings, intros, or closing sentences – only the bullet points themselves.`;

    const response = await fetchWithTimeout(
      'https://api.openai.com/v1/responses',
      {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        text: { format: { type: 'json_object' } },
        input: [
          {
            role: 'user',
            content: [
              {
                type: 'input_text',
                text: prompt,
              },
              {
                type: 'input_file',
                file_id: fileId,
              },
            ],
          },
        ],
      }),
      },
      OPENAI_FILE_RESPONSE_TIMEOUT_MS
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('OpenAI file-based responses API error:', errorData);
      throw new Error(
        `OpenAI file-based API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`
      );
    }

    const data = await response.json();

    // Responses API typically returns: output[0].content[0].text
    let content: string | undefined;
    try {
      content =
        data.output?.[0]?.content?.[0]?.text ??
        data.output_text ??
        data.choices?.[0]?.message?.content;
    } catch (parsePathError) {
      console.error('Unexpected OpenAI responses structure:', parsePathError);
    }

    if (!content || typeof content !== 'string') {
      throw new Error('No content returned from OpenAI file-based API');
    }

    const extractedData = parseJsonFromModelResponse(content);

    return {
      bio: extractedData.bio || '',
      experience: Array.isArray(extractedData.experience) ? extractedData.experience : [],
      education: Array.isArray(extractedData.education) ? extractedData.education : [],
      yearsOfExperience:
        typeof extractedData.yearsOfExperience === 'number'
          ? extractedData.yearsOfExperience
          : null,
      statedYearsOfExperience:
        typeof extractedData.statedYearsOfExperience === 'number'
          ? extractedData.statedYearsOfExperience
          : null,
    };
  } catch (error) {
    console.error('Error in OpenAI file-based CV extraction:', error);
    throw error;
  }
}

type ExtractedExperienceEntry = {
  startDate?: string;
  endDate?: string;
};

/**
 * Compute total years of experience from an array of experience entries.
 * We take the span from the earliest valid start date to the latest valid end date (or today).
 * This avoids relying solely on the model's yearsOfExperience field, which can under-estimate.
 */
function computeYearsOfExperienceFromExperience(
  experience: any[] | undefined
): number | null {
  if (!Array.isArray(experience) || experience.length === 0) return null;

  let earliest: Date | null = null;
  let latest: Date | null = null;

  for (const item of experience) {
    if (!item || typeof item !== 'object') continue;

    const { startDate, endDate } = item as ExtractedExperienceEntry;

    if (!startDate || typeof startDate !== 'string') continue;

    // Handle "YYYY-MM" as well as more complete date strings
    const normalizedStart =
      startDate.length === 7 && /^\d{4}-\d{2}$/.test(startDate)
        ? `${startDate}-01`
        : startDate;
    const start = new Date(normalizedStart);
    if (Number.isNaN(start.getTime())) continue;

    let end: Date;
    if (endDate && typeof endDate === 'string' && endDate.trim()) {
      const normalizedEnd =
        endDate.length === 7 && /^\d{4}-\d{2}$/.test(endDate)
          ? `${endDate}-01`
          : endDate;
      const parsedEnd = new Date(normalizedEnd);
      end = Number.isNaN(parsedEnd.getTime()) ? new Date() : parsedEnd;
    } else {
      // Treat empty or missing end date as "current role"
      end = new Date();
    }

    if (!earliest || start < earliest) earliest = start;
    if (!latest || end > latest) latest = end;
  }

  if (!earliest || !latest || latest < earliest) return null;

  const diffMs = latest.getTime() - earliest.getTime();
  const years = diffMs / (1000 * 60 * 60 * 24 * 365.25);

  if (years <= 0) return null;

  // Use whole years for display/consistency
  return Math.round(years);
}

const buildHttpError = (message: string, status: number) => {
  const error = new Error(message);
  (error as Error & { status?: number }).status = status;
  return error;
};

export const runAutoPopulateFromCv = async (
  request: NextRequest,
  providerId: string
) => {
  // Fetch the provider profile with CV data
  const providerProfile = await prisma.providerProfile.findUnique({
    where: { id: providerId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  if (!providerProfile) {
    throw buildHttpError('Provider not found', 404);
  }

  const cvUrlValue = typeof providerProfile.cvUrl === "string" ? providerProfile.cvUrl.trim() : "";
  const hasCvUrl = cvUrlValue.length > 0;

  // Check if CV exists
  if (!providerProfile.cvData && !providerProfile.cvContent && !hasCvUrl) {
    console.warn('No CV data found on provider profile:', {
      providerId,
      hasCvData: !!providerProfile.cvData,
      hasCvContent: !!providerProfile.cvContent,
      cvUrlValue,
      cvFileName: providerProfile.cvFileName,
      cvFileSize: providerProfile.cvFileSize,
    });
  }

  // Get CV buffer
  let cvBuffer: Buffer;
  let fileName: string;

  if (providerProfile.cvData && providerProfile.cvData.length > 0) {
    cvBuffer = Buffer.from(providerProfile.cvData);
    fileName = providerProfile.cvFileName || 'resume.pdf';
  } else if (providerProfile.cvContent) {
    // Fallback to text content
    cvBuffer = Buffer.from(providerProfile.cvContent, 'utf-8');
    fileName = providerProfile.cvFileName || 'resume.txt';
  } else if (hasCvUrl) {
    // Fallback to fetching the CV using the stored URL (for legacy records)
    const requestUrl = new URL(request.url);
    const cvUrl = new URL(cvUrlValue, requestUrl.origin);
    const cookie = request.headers.get('cookie') ?? '';
    const cvResponse = await fetch(cvUrl, {
      headers: cookie ? { cookie } : undefined,
    });

    if (!cvResponse.ok) {
      throw buildHttpError(
        'CV data is missing or cannot be accessed. Please re-upload the CV.',
        400
      );
    }

    const arrayBuffer = await cvResponse.arrayBuffer();
    const contentDisposition = cvResponse.headers.get('content-disposition') || '';
    const match = contentDisposition.match(/filename="([^"]+)"/);
    fileName = match?.[1] || providerProfile.cvFileName || 'resume.pdf';
    cvBuffer = Buffer.from(arrayBuffer);
  } else {
    // Fallback to userId-based CV endpoint if url is missing
    const requestUrl = new URL(request.url);
    const cvFallbackUrl = new URL(
      `/api/provider/cv/${providerProfile.userId}`,
      requestUrl.origin
    );
    const cookie = request.headers.get('cookie') ?? '';
    const cvResponse = await fetch(cvFallbackUrl, {
      headers: cookie ? { cookie } : undefined,
    });

    if (!cvResponse.ok) {
      throw buildHttpError('No CV found for this provider. Please upload a CV first.', 400);
    }

    const arrayBuffer = await cvResponse.arrayBuffer();
    const contentDisposition = cvResponse.headers.get('content-disposition') || '';
    const match = contentDisposition.match(/filename="([^"]+)"/);
    fileName = match?.[1] || providerProfile.cvFileName || 'resume.pdf';
    cvBuffer = Buffer.from(arrayBuffer);
  }

  // Extract text from CV (fast path)
  console.log('Extracting text from CV:', fileName);
  let cvText: string;
  try {
    cvText = await extractCVText(cvBuffer, fileName);
  } catch (extractError) {
    console.error('Error extracting CV text:', extractError);
    cvText = '';
  }

  let extractedData: {
    bio?: string;
    experience?: any[];
    education?: any[];
    yearsOfExperience?: number;
    statedYearsOfExperience?: number;
  };

  const cvTextTrimmed = (cvText || '').trim();
  const originalExt = (fileName.toLowerCase().split('.').pop() || '').toLowerCase();
  const isWordDoc = originalExt === 'docx' || originalExt === 'doc' || isDocxBuffer(cvBuffer);
  const textLooksInvalid =
    !cvTextTrimmed ||
    cvTextTrimmed.length === 0 ||
    cvTextTrimmed.length < 50 ||
    cvTextTrimmed.includes('Unable to extract text') ||
    cvTextTrimmed.includes('No text content found') ||
    cvTextTrimmed.includes('Extraction timed out') ||
    cvTextTrimmed.includes('not supported');

  if (textLooksInvalid) {
    // If this is a Word document, we can't rely on the OpenAI file-based API (it doesn't accept .docx)
    if (isWordDoc) {
      console.warn('CV text looks weak for Word document; attempting text-based extraction anyway for provider:', providerId);
      if (cvTextTrimmed && cvTextTrimmed.length >= 20 && !cvTextTrimmed.includes('not supported')) {
        try {
          extractedData = await extractProfileDataFromCV(cvTextTrimmed);
        } catch (wordTextError) {
          console.error('Text-based CV extraction for Word document failed:', wordTextError);
          throw buildHttpError(
            'Could not extract usable information from this Word CV. Please upload a clear PDF or text version.',
            400
          );
        }
      } else {
        throw buildHttpError(
          'Could not extract usable information from this Word CV. Please upload a clear PDF or text version.',
          400
        );
      }
    } else {
      // Slow but powerful fallback: let OpenAI read the original CV file (including images)
      console.log(
        'CV text extraction was weak or invalid; using OpenAI file-based vision fallback for provider:',
        providerId
      );
      try {
        extractedData = await extractProfileDataFromCVFile(cvBuffer, fileName);
      } catch (fallbackError) {
        console.error('File-based CV extraction fallback failed:', fallbackError);
        const canTryTextFallback =
          cvTextTrimmed.length >= 100 &&
          !cvTextTrimmed.includes('Unable to extract text') &&
          !cvTextTrimmed.includes('No text content found') &&
          !cvTextTrimmed.includes('Extraction timed out') &&
          !cvTextTrimmed.includes('not supported');

        if (canTryTextFallback) {
          console.warn('Attempting text-based extraction after file-based fallback failed.');
          extractedData = await extractProfileDataFromCV(cvTextTrimmed);
        } else {
          throw buildHttpError(
            'Could not extract usable information from this CV, even with AI fallback. Please upload a clearer PDF, DOCX, or text version.',
            400
          );
        }
      }
    }
  } else {
    // Text looks good – use the existing text-based extraction for speed/cost
    console.log('Calling OpenAI to extract profile data from CV text');
    try {
      extractedData = await extractProfileDataFromCV(cvTextTrimmed);
    } catch (textExtractionError) {
      console.error('Text-based CV extraction failed:', textExtractionError);

      // For Word documents, do NOT fall back to file-based API (OpenAI does not support .docx here)
      if (isWordDoc) {
        throw buildHttpError(
          'Could not extract usable information from this Word CV. Please upload a clear PDF or text version.',
          400
        );
      }

      console.log(
        'Falling back to full CV file-based extraction for provider:',
        providerId
      );
      extractedData = await extractProfileDataFromCVFile(cvBuffer, fileName);
    }
  }

  // Compute years of experience from the structured experience entries to avoid
  // under-estimation from the model's yearsOfExperience field.
  const computedYearsFromExperience = computeYearsOfExperienceFromExperience(
    extractedData.experience
  );

  const explicitYearsOfExperience =
    typeof extractedData.statedYearsOfExperience === 'number'
      ? extractedData.statedYearsOfExperience
      : null;

  // Priority for years of experience:
  // 1) Explicitly stated years in the CV text (statedYearsOfExperience)
  // 2) Computed span from first job start date to latest/current job
  // 3) Model's own yearsOfExperience field
  // 4) Existing profile value
  const finalYearsOfExperience =
    explicitYearsOfExperience ??
    computedYearsFromExperience ??
    (typeof extractedData.yearsOfExperience === 'number'
      ? extractedData.yearsOfExperience
      : providerProfile.yearsOfExperience ?? null);

  // Update the provider profile with extracted data
  // Ensure JSON fields are properly typed (not null)
  const updateData: any = {
    bio:
      extractedData.bio !== undefined && extractedData.bio !== null
        ? extractedData.bio
        : providerProfile.bio,
    yearsOfExperience: finalYearsOfExperience,
    updatedAt: new Date(),
  };

  // Only update experience if we have valid data
  if (extractedData.experience && Array.isArray(extractedData.experience) && extractedData.experience.length > 0) {
    updateData.experience = extractedData.experience;
  } else if (providerProfile.experience) {
    updateData.experience = providerProfile.experience;
  }

  // Only update education if we have valid data
  if (extractedData.education && Array.isArray(extractedData.education) && extractedData.education.length > 0) {
    updateData.education = extractedData.education;
  } else if (providerProfile.education) {
    updateData.education = providerProfile.education;
  }

  const updatedProfile = await prisma.providerProfile.update({
    where: { id: providerId },
    data: updateData,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  console.log('Auto-populated profile from CV:', {
    providerId,
    bioLength: extractedData.bio?.length || 0,
    experienceCount: extractedData.experience?.length || 0,
    educationCount: extractedData.education?.length || 0,
    yearsOfExperienceFromModel: extractedData.yearsOfExperience,
    yearsOfExperienceStated: extractedData.statedYearsOfExperience,
    yearsOfExperienceComputed: computedYearsFromExperience,
    yearsOfExperienceFinal: finalYearsOfExperience,
  });

  return {
    updatedProfile,
    data: {
      bio: extractedData.bio,
      experience: extractedData.experience,
      education: extractedData.education,
      yearsOfExperience: extractedData.yearsOfExperience,
    },
  };
};

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ providerId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    // Check if user is authenticated and is admin
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check if user is admin
    if ((session.user as any).role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      );
    }

    const { providerId } = await params;

    if (process.env.ASYNC_AUTOFILL === 'true') {
      const existingJob = await prisma.autoPopulateJob.findFirst({
        where: {
          providerId,
          status: { in: ['QUEUED', 'RUNNING'] },
        },
        orderBy: { createdAt: 'desc' },
      });

      const job = existingJob
        ? existingJob
        : await prisma.autoPopulateJob.create({
            data: { providerId },
          });

      return NextResponse.json(
        {
          queued: true,
          jobId: job.id,
          status: job.status,
        },
        { status: 202 }
      );
    }

    const result = await runAutoPopulateFromCv(request, providerId);

    return NextResponse.json({
      success: true,
      message: 'Profile auto-populated from CV successfully',
      data: result.data,
      profile: result.updatedProfile,
    });

  } catch (error) {
    console.error('Error auto-populating profile from CV:', error);
    
    let errorMessage = 'Failed to auto-populate profile from CV';
    let statusCode = 500;
    if (error instanceof Error) {
      statusCode = (error as Error & { status?: number }).status ?? statusCode;
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      
      if (error.message.includes('OPENAI_API_KEY')) {
        errorMessage = 'OpenAI API key is not configured. Please add OPENAI_API_KEY to your environment variables.';
      } else if (error.message.includes('JSON')) {
        errorMessage = 'Failed to parse CV data. Please ensure the CV is a valid PDF, DOCX, or text file.';
      } else if (error.message.includes('extract text')) {
        errorMessage = `Failed to extract text from CV: ${error.message}`;
      } else if (error.message.includes('OpenAI API')) {
        errorMessage = `OpenAI API error: ${error.message}`;
      } else {
        errorMessage = `Failed to auto-populate: ${error.message}`;
      }
    } else {
      console.error('Unknown error type:', error);
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: statusCode }
    );
  }
}

