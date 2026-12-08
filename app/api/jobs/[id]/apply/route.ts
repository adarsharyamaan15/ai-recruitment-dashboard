import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

const applySchema = z.object({
  coverLetter: z.string().min(50).max(1000),
  links: z.array(z.string().url()).max(3).optional(),
  attachment: z
    .object({ name: z.string(), url: z.string().url(), type: z.string(), size: z.number().int() })
    .optional(),
  bidAmount: z.number().int().min(0).optional(),
  ndaAccepted: z.boolean().optional(),
});

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const job = await prisma.job.findUnique({ where: { id } });
    if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });

    const contentType = request.headers.get("content-type") || "";

    let coverLetter: string = "";
    let links: string[] | undefined;
    let attachment: { name: string; url: string; type: string; size: number } | undefined;
    let attachmentBuffer: Buffer | undefined; // Store file buffer separately
    let bidAmount: number | undefined;
    let ndaAccepted: boolean = false;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file") as File | null;
      coverLetter = String(formData.get("coverLetter") || "");
      const linksRaw = formData.get("links");
      if (typeof linksRaw === "string") {
        try { links = JSON.parse(linksRaw); } catch { links = undefined; }
      }
      const bidRaw = formData.get("bidAmount");
      if (typeof bidRaw === "string" && bidRaw.trim() !== "") {
        const parsedBid = Number(bidRaw);
        if (!Number.isFinite(parsedBid) || parsedBid < 0) {
          return NextResponse.json({ error: "Invalid bid amount" }, { status: 400 });
        }
        bidAmount = Math.trunc(parsedBid);
      }
      const ndaRaw = formData.get("ndaAccepted");
      ndaAccepted = ndaRaw === "true" || ndaRaw === "1" || ndaRaw === "on";

      if (!coverLetter || coverLetter.length < 50 || coverLetter.length > 1000) {
        return NextResponse.json({ error: "coverLetter must be between 50 and 1000 characters" }, { status: 400 });
      }

      if (job.ndaRequired && !ndaAccepted) {
        return NextResponse.json({ error: "NDA must be accepted to apply" }, { status: 400 });
      }

      if (file) {
        const allowedTypes = [
          "image/jpeg",
          "image/png",
          "image/gif",
          "application/pdf",
          "text/plain",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "application/vnd.ms-excel",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "application/zip",
          "application/x-zip-compressed",
        ];
        const maxSize = 10 * 1024 * 1024;
        if (!allowedTypes.includes(file.type)) {
          return NextResponse.json({ error: "File type not allowed" }, { status: 400 });
        }
        if (file.size > maxSize) {
          return NextResponse.json({ error: "File size too large. Maximum size is 10MB." }, { status: 400 });
        }

        // Store file in database instead of filesystem
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        
        // Store attachment metadata and buffer separately
        attachment = { 
          name: file.name, 
          url: 'pending', // Will be updated after file record creation
          type: file.type, 
          size: file.size,
        };
        attachmentBuffer = buffer; // Store file buffer separately
      }

      // proceed below with DB write
    } else {
      // JSON body
      const json = await request.json();
      const parsed = applySchema.safeParse(json);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
      }
      coverLetter = parsed.data.coverLetter;
      links = parsed.data.links ?? [];
      attachment = parsed.data.attachment ?? undefined;
      bidAmount = parsed.data.bidAmount ?? undefined;
      ndaAccepted = parsed.data.ndaAccepted ?? false;

      if (job.ndaRequired && !ndaAccepted) {
        return NextResponse.json({ error: "NDA must be accepted to apply" }, { status: 400 });
      }
    }

    console.log('Creating/updating job application for job:', job.id, 'expert:', session.user.id);
    
    // Check if application already exists
    const existingApplication = await prisma.jobApplication.findFirst({
      where: { jobId: job.id, expertId: session.user.id }
    });

    let application;
    if (existingApplication) {
      // Update existing application
      application = await prisma.jobApplication.update({
        where: { id: existingApplication.id },
        data: {
          coverLetter,
          links: links ?? [],
          attachment: attachment ? { name: attachment.name, url: attachment.url, type: attachment.type, size: attachment.size } : undefined,
          bidAmount: typeof bidAmount === "number" ? bidAmount : undefined,
          ndaAccepted: ndaAccepted ?? false,
          status: "APPLIED",
        },
      });
    } else {
      // Create new application
      application = await prisma.jobApplication.create({
        data: {
          jobId: job.id,
          expertId: session.user.id,
          coverLetter,
          links: links ?? [],
          attachment: attachment ? { name: attachment.name, url: attachment.url, type: attachment.type, size: attachment.size } : undefined,
          bidAmount: typeof bidAmount === "number" ? bidAmount : undefined,
          ndaAccepted: ndaAccepted ?? false,
        },
      });
    }
    console.log('Job application created/updated:', application.id);

    // Store file in database if provided
    if (attachment && attachmentBuffer) {
      const fileBuffer = attachmentBuffer;
      try {
        // Delete any existing files for this application
        await prisma.jobApplicationFile.deleteMany({
          where: { applicationId: application.id }
        });

        // Create new file record in database
        // Ensure buffer is in the correct format for Prisma Bytes
        const fileData = fileBuffer instanceof Buffer 
          ? fileBuffer 
          : Buffer.from(fileBuffer);
        
        const fileRecord = await prisma.jobApplicationFile.create({
          data: {
            applicationId: application.id,
            fileName: attachment.name,
            fileUrl: `/api/job-application-files/temp`, // Temporary, will be updated
            fileData: fileData as any, // Prisma Bytes accepts Buffer
            fileSize: attachment.size,
            fileType: attachment.type,
          },
        });

        // Update fileUrl to point to the actual API endpoint
        const fileUrl = `/api/job-application-files/${fileRecord.id}`;
        await prisma.jobApplicationFile.update({
          where: { id: fileRecord.id },
          data: { fileUrl },
        });

        // Update attachment in application to reference the file
        await prisma.jobApplication.update({
          where: { id: application.id },
          data: {
            attachment: {
              name: attachment.name,
              url: fileUrl,
              type: attachment.type,
              size: attachment.size,
              fileId: fileRecord.id,
            },
          },
        });

        console.log('File stored in database:', fileRecord.id);
      } catch (error) {
        console.error('Error storing file in database:', error);
        // Continue even if file storage fails - attachment metadata is already saved
      }
    }

    // Get expert details for notification
    const expert = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { name: true, email: true }
    });

    // Create client notification for job proposal (single notification system)
    console.log('Creating client notification for job proposal:', job.clientId, 'from expert:', session.user.id);
    const clientNotification = await prisma.clientNotification.create({
      data: {
        clientId: job.clientId,
        title: "New Job Proposal",
        message: `${expert?.name || 'An expert'} sent a proposal to your job: ${job.title}`,
        type: "JOB_PROPOSAL",
        data: {
          jobId: job.id,
          jobTitle: job.title,
          expertId: session.user.id,
          expertName: expert?.name,
          applicationId: application.id,
        },
      },
    });
    console.log('Client notification created:', clientNotification.id);

    // Trigger Pusher notification for real-time updates
    const { pusherServer } = await import('@/lib/pusher');
    const channelName = `private-user-${job.clientId}`;
    console.log('Triggering Pusher notification on channel:', channelName);
    
    await pusherServer.trigger(channelName, 'new-client-notification', {
      id: clientNotification.id,
      type: 'JOB_PROPOSAL',
      title: 'New Job Proposal',
      message: `${expert?.name || 'An expert'} sent a proposal to your job: ${job.title}`,
      isRead: false,
      createdAt: clientNotification.createdAt.toISOString(),
      data: {
        jobId: job.id,
        jobTitle: job.title,
        expertId: session.user.id,
        expertName: expert?.name,
        applicationId: application.id
      }
    });
    console.log('Pusher notification triggered successfully');

    return NextResponse.json(application, { status: 201 });
  } catch (error) {
    console.error("Failed to submit application", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


