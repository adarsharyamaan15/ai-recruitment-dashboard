import { BRAND, EMAIL_FROM, SITE_URL } from "@/lib/brand";
import { Resend } from 'resend';

// Initialize Resend only when needed to avoid environment variable issues
function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error('RESEND_API_KEY environment variable is not set');
  }
  return new Resend(apiKey);
}

interface ApprovalEmailData {
  firstName: string;
  email: string;
  loginUrl: string;
}

interface RejectionEmailData {
  firstName: string;
  email: string;
}

export async function sendApprovalEmail({ firstName, email, loginUrl }: ApprovalEmailData) {
  try {
    const resend = getResendClient();
    const emailContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to ${BRAND.name} - Your Account is Approved!</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f8f9fa;
          }
          .email-container {
            background-color: #ffffff;
            border-radius: 8px;
            padding: 40px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
          }
          .logo {
            font-size: 28px;
            font-weight: bold;
            color: #2563eb;
            margin-bottom: 10px;
          }
          .greeting {
            font-size: 18px;
            font-weight: 600;
            margin-bottom: 20px;
            color: #1f2937;
          }
          .content {
            font-size: 16px;
            line-height: 1.7;
            margin-bottom: 25px;
          }
          .cta-button {
            display: inline-block;
            background-color: #2563eb;
            color:rgb(255, 255, 255);
            padding: 14px 28px;
            text-decoration: none;
            border-radius: 6px;
            font-weight: 600;
            font-size: 16px;
            font-color:rgb(255, 255, 255);
            margin: 20px 0;
            text-align: center;
          }
          .cta-button:hover {
            background-color:rgb(255, 255, 255);
          }
          .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            font-size: 14px;
            color: #6b7280;
          }
          .signature {
            font-weight: 600;
            color: #1f2937;
            margin-top: 15px;
          }
        </style>
      </head>
      <body>
        <div class="email-container">
          <div class="header">
            <div class="logo">${BRAND.name}</div>
          </div>
          
          <div class="greeting">Hi ${firstName},</div>
          
          <div class="content">
            <p>Congratulations – you're now officially a part of the ${BRAND.name} network of elite experts!</p>
            
            <p>Your profile has been approved, and your dashboard is now live. This is your personal command center - where you'll receive premium project matches, manage engagements, track earnings, and communicate directly with clients.</p>
            
            <div style="text-align: center;">
              <a href="${loginUrl}" class="cta-button">Login Now</a>
            </div>
            
            <p>We're excited to see your expertise create meaningful impact. Our team will continue to surface relevant, high-quality mandates aligned with your skills and preferences.</p>
            
            <p>If you have any questions or need assistance at any stage, feel free to reach out, we're here to support your success on ${BRAND.name}.</p>
          </div>
          
          <div class="footer">
            <div class="signature">Welcome aboard,<br>The ${BRAND.name} team</div>
          </div>
        </div>
      </body>
      </html>
    `;

    const { data, error } = await resend.emails.send({
      from: EMAIL_FROM,
      to: [email],
      subject: `Welcome to ${BRAND.name} - Your Account is Approved! 🎉`,
      html: emailContent,
    });

    if (error) {
      console.error('Error sending approval email:', error);
      throw new Error(`Failed to send approval email: ${error.message}`);
    }

    console.log('Approval email sent successfully:', data);
    return data;
  } catch (error) {
    console.error('Error in sendApprovalEmail:', error);
    throw error;
  }
}

export async function sendRejectionEmail({ firstName, email }: RejectionEmailData) {
  try {
    const resend = getResendClient();
    const emailContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Application Update - ${BRAND.name}</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f8f9fa;
          }
          .email-container {
            background-color: #ffffff;
            border-radius: 8px;
            padding: 40px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
          }
          .logo {
            font-size: 28px;
            font-weight: bold;
            color: #2563eb;
            margin-bottom: 10px;
          }
          .greeting {
            font-size: 18px;
            font-weight: 600;
            margin-bottom: 20px;
            color: #1f2937;
          }
          .content {
            font-size: 16px;
            line-height: 1.7;
            margin-bottom: 25px;
          }
          .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            font-size: 14px;
            color: #6b7280;
          }
          .signature {
            font-weight: 600;
            color: #1f2937;
            margin-top: 15px;
          }
          .website-link {
            color: #2563eb;
            text-decoration: none;
          }
          .website-link:hover {
            text-decoration: underline;
          }
        </style>
      </head>
      <body>
        <div class="email-container">
          <div class="header">
            <div class="logo">${BRAND.name}</div>
          </div>
          
          <div class="greeting">Hi ${firstName},</div>
          
          <div class="content">
            <p>Thank you for taking the time to apply to ${BRAND.name} and for sharing your experience with us.</p>
            
            <p>After a careful review, we regret to inform you that we won't be moving forward with your application at this time.</p>
            
            <p>${BRAND.name} maintains a highly selective vetting process to ensure alignment with the specific needs of our client base, and this decision is in no way a reflection of your accomplishments or capabilities.</p>
            
            <p>We truly appreciate your interest in joining our expert network.</p>
            
            <p>You're welcome to re-apply in the future should your profile evolve or align with our updated criteria.</p>
            
            <p>Wishing you continued success ahead.</p>
          </div>
          
          <div class="footer">
            <div class="signature">Warm regards,<br>The ${BRAND.name} team</div>
            <div style="margin-top: 10px;">
              <a href="${SITE_URL}" class="website-link">${SITE_URL}</a>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    const { data, error } = await resend.emails.send({
      from: EMAIL_FROM,
      to: [email],
      subject: `Application Update - ${BRAND.name}`,
      html: emailContent,
    });

    if (error) {
      console.error('Error sending rejection email:', error);
      throw new Error(`Failed to send rejection email: ${error.message}`);
    }

    console.log('Rejection email sent successfully:', data);
    return data;
  } catch (error) {
    console.error('Error in sendRejectionEmail:', error);
    throw error;
  }
} 

interface CompletionReminderEmailData {
  firstName: string;
  email: string;
  percentage: number;
  continueUrl: string;
}

export async function sendCompletionReminderEmail({ firstName, email, percentage, continueUrl }: CompletionReminderEmailData) {
  try {
    const resend = getResendClient();
    const emailContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Complete your ${BRAND.name} profile</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa; }
          .email-container { background-color: #ffffff; border-radius: 8px; padding: 32px; box-shadow: 0 2px 10px rgba(0,0,0,0.06); }
          .logo { font-size: 22px; font-weight: 700; color: #2563eb; text-align: center; margin-bottom: 10px; }
          .greeting { font-size: 18px; font-weight: 600; color: #1f2937; margin-bottom: 12px; }
          .content { font-size: 16px; line-height: 1.7; margin-bottom: 24px; }
          .progress { background: #e5e7eb; height: 10px; border-radius: 9999px; overflow: hidden; margin: 12px 0 20px; }
          .bar { height: 10px; background: #2563eb; width: ${percentage}%; }
          .cta-button { display: inline-block; background-color: #2563eb; color: #ffffff !important; padding: 12px 20px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px; }
          .footer { margin-top: 22px; padding-top: 14px; border-top: 1px solid #e5e7eb; font-size: 14px; color: #6b7280; }
        </style>
      </head>
      <body>
        <div class="email-container">
          <div class="logo">${BRAND.name}</div>
          <div class="greeting">Hi ${firstName},</div>
          <div class="content">
            <p>We noticed your expert profile is currently <strong>${percentage}%</strong> complete.</p>
            <div class="progress"><div class="bar"></div></div>
            <p>Finish your profile now to start getting matched with clients on relevant, high-quality projects.</p>
            <p>It only takes a few minutes to complete the remaining steps.</p>
            <p style="text-align:center; margin: 18px 0;">
              <a href="${continueUrl}" class="cta-button" style="display:inline-block;background-color:#2563eb;color:#ffffff !important;padding:12px 20px;text-decoration:none;border-radius:6px;font-weight:600;font-size:15px;">Continue Your Profile</a>
            </p>
            <p>If you need any help, just reply to this email and our team will assist you.</p>
          </div>
          <div class="footer">Best,
            <br/>The ${BRAND.name} team
          </div>
        </div>
      </body>
      </html>
    `;

    const { data, error } = await resend.emails.send({
      from: EMAIL_FROM,
      to: [email],
      subject: `Complete your ${BRAND.name} expert profile`,
      html: emailContent,
    });

    if (error) {
      console.error('Error sending completion reminder email:', error);
      throw new Error(`Failed to send completion reminder email: ${error.message}`);
    }

    return data;
  } catch (error) {
    console.error('Error in sendCompletionReminderEmail:', error);
    throw error;
  }
}