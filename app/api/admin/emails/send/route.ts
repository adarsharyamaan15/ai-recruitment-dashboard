import { EMAIL_FROM } from "@/lib/brand";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { Resend } from "resend";
import { z } from "zod";
import { authOptions } from "@/lib/auth";

const emailSchema = z.object({
  subject: z.string().min(1, "Subject is required").max(200),
  body: z.string().min(1, "Body is required"),
  recipients: z.array(z.string().email()).min(1, "At least one recipient is required"),
  attachments: z
    .array(
      z.object({
        filename: z.string().min(1),
        content: z.string().min(1),
        contentType: z.string().optional(),
      })
    )
    .optional(),
});

const chunkArray = <T,>(items: T[], size: number) => {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
};

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = await request.json().catch(() => null);
    const parsed = emailSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "RESEND_API_KEY is not configured" },
        { status: 500 }
      );
    }

    const resend = new Resend(apiKey);
    
    // RESEND_FROM_EMAIL lets admins send broadcasts from a different sender than transactional mail.
    const fromAddress = process.env.RESEND_FROM_EMAIL || EMAIL_FROM;
    
    const replyTo = process.env.RESEND_REPLY_TO_EMAIL;

    console.log("Email send request:", {
      recipientCount: parsed.data.recipients.length,
      subject: parsed.data.subject,
      hasAttachments: !!parsed.data.attachments && parsed.data.attachments.length > 0,
      fromAddress,
      replyTo,
    });

    // Validate and normalize email addresses
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const uniqueRecipients = Array.from(
      new Set(
        parsed.data.recipients
          .map(email => {
            if (typeof email !== "string") return null;
            const trimmed = email.trim().toLowerCase();
            return trimmed && emailRegex.test(trimmed) ? trimmed : null;
          })
          .filter((email): email is string => email !== null)
      )
    );

    if (uniqueRecipients.length === 0) {
      return NextResponse.json(
        { 
          error: "No valid recipients found",
          details: "All provided email addresses are invalid or empty",
        },
        { status: 400 }
      );
    }

    console.log(`Sending emails to ${uniqueRecipients.length} recipients`);

    const htmlBody = parsed.data.body.replace(/\n/g, "<br />");
    let attachments: Array<{ filename: string; content: Buffer; contentType?: string }> | undefined;
    
    if (parsed.data.attachments && parsed.data.attachments.length > 0) {
      try {
        attachments = parsed.data.attachments.map((item) => {
          if (!item.filename || !item.content) {
            throw new Error(`Invalid attachment: missing filename or content`);
          }
          return {
            filename: item.filename,
            content: Buffer.from(item.content, "base64"),
            contentType: item.contentType || "application/octet-stream",
          };
        });
        console.log(`Prepared ${attachments.length} attachment(s) for email`);
      } catch (attachmentError) {
        console.error("Error processing attachments:", attachmentError);
        return NextResponse.json(
          { error: "Failed to process attachments", details: attachmentError instanceof Error ? attachmentError.message : String(attachmentError) },
          { status: 400 }
        );
      }
    }
    
    const batches = chunkArray(uniqueRecipients, 50);
    let totalSent = 0;
    const errors: Array<{ batch: number; error: any }> = [];

    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      try {
        const result = await resend.emails.send({
          from: fromAddress,
          to: batch,
          subject: parsed.data.subject,
          html: htmlBody,
          text: parsed.data.body,
          replyTo: replyTo ? [replyTo] : undefined,
          attachments,
        });

        if (result.error) {
          console.error(`Resend API error for batch ${i + 1}:`, result.error);
          
          // Provide more specific error messages
          let errorMessage = "Failed to send emails";
          const errorMsg = result.error.message || result.error.name || String(result.error);
          
          if (errorMsg.includes("domain") || errorMsg.includes("verified") || errorMsg.includes("not verified")) {
            errorMessage = "Email domain not verified. Please verify your domain in Resend dashboard.";
          } else if (errorMsg.includes("sandbox") || errorMsg.includes("restricted") || errorMsg.includes("own email")) {
            errorMessage = "Resend is in sandbox mode. Please verify your domain or use a verified email address for testing.";
          } else if (errorMsg.includes("rate limit") || errorMsg.includes("quota")) {
            errorMessage = "Email sending rate limit exceeded. Please try again later.";
          } else if (errorMsg.includes("invalid") || errorMsg.includes("format")) {
            errorMessage = `Invalid email format in batch: ${errorMsg}`;
          } else {
            errorMessage = errorMsg;
          }
          
          errors.push({ batch: i + 1, error: errorMessage });
          
          // Continue with other batches instead of failing immediately
          continue;
        }
        
        totalSent += batch.length;
        console.log(`Successfully sent batch ${i + 1}/${batches.length} to ${batch.length} recipients`);
      } catch (batchError) {
        console.error(`Error sending batch ${i + 1}:`, batchError);
        errors.push({
          batch: i + 1,
          error: batchError instanceof Error ? batchError.message : String(batchError),
        });
      }
    }

    if (totalSent === 0 && errors.length > 0) {
      const firstError = errors[0].error;
      const errorMessage = typeof firstError === "string"
        ? firstError
        : typeof firstError === "object" && firstError?.message
        ? firstError.message
        : "Failed to send emails to all recipients";
      
      return NextResponse.json(
        {
          error: errorMessage,
          details: errors.length > 1 
            ? `${errors.length} batches failed. First error: ${errorMessage}` 
            : errorMessage,
          sent: 0,
          failed: uniqueRecipients.length,
          errors: errors,
        },
        { status: 500 }
      );
    }

    if (errors.length > 0) {
      console.warn(`Sent ${totalSent} emails, but ${errors.length} batch(es) failed`);
    }

    return NextResponse.json({
      success: true,
      sent: totalSent,
      failed: uniqueRecipients.length - totalSent,
      batches: batches.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("Admin email send error:", error);
    const errorMessage = error instanceof Error ? error.message : "Failed to send emails";
    const errorDetails = error instanceof Error && error.stack ? error.stack : String(error);
    
    return NextResponse.json(
      { 
        error: errorMessage,
        details: process.env.NODE_ENV === "development" ? errorDetails : undefined,
      },
      { status: 500 }
    );
  }
}
