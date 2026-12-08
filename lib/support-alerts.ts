import { ALERTS_EMAIL, BRAND, EMAIL_FROM } from "@/lib/brand";
import { Resend } from 'resend';

// Initialize Resend only when needed to avoid environment variable issues
function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn('RESEND_API_KEY environment variable is not set - support alerts will not be sent');
    return null;
  }
  return new Resend(apiKey);
}


interface NewClientSignupAlertData {
  clientName: string;
  clientEmail: string;
  signupDate: Date;
}

interface NewExpertSignupAlertData {
  expertName: string;
  expertEmail: string;
  location: string;
  signupDate: Date;
}

interface SupportQueryAlertData {
  userName: string;
  userEmail: string;
  subject: string;
  message: string;
  queryId: string;
  submittedDate: Date;
}

interface NewJobAlertData {
  jobTitle: string;
  jobId: string;
  clientName: string;
  clientEmail: string;
  category: string;
  location: string | null;
  postedDate: Date;
}

/**
 * Sends an email alert to ALERTS_EMAIL when a new client signs up
 */
export async function sendNewClientSignupAlert({
  clientName,
  clientEmail,
  signupDate,
}: NewClientSignupAlertData) {
  try {
    if (!ALERTS_EMAIL) {
      console.log('Support alert skipped (ALERTS_EMAIL is not set)');
      return;
    }
    const resend = getResendClient();
    if (!resend) {
      console.log('Support alert skipped (no Resend API key): New client signup -', clientEmail);
      return;
    }

    const formattedDate = signupDate.toLocaleString('en-US', {
      dateStyle: 'long',
      timeStyle: 'short',
    });

    const emailContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>New Client Signup Alert</title>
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
          .alert-badge {
            display: inline-block;
            background-color: #10b981;
            color: white;
            padding: 6px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: 600;
            margin-bottom: 20px;
          }
          .title {
            font-size: 24px;
            font-weight: 600;
            margin-bottom: 20px;
            color: #1f2937;
          }
          .info-section {
            margin-bottom: 25px;
            padding: 20px;
            background-color: #f8f9fa;
            border-radius: 6px;
            border-left: 4px solid #2563eb;
          }
          .info-label {
            font-weight: 600;
            color: #1f2937;
            margin-bottom: 5px;
            font-size: 14px;
          }
          .info-value {
            color: #4b5563;
            margin-bottom: 15px;
            font-size: 16px;
          }
          .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            font-size: 14px;
            color: #6b7280;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <div class="email-container">
          <div class="header">
            <div class="logo">${BRAND.name}</div>
            <div class="alert-badge">NEW CLIENT SIGNUP</div>
            <div class="title">New Client Registration</div>
          </div>
          
          <div class="info-section">
            <div class="info-label">Client Name:</div>
            <div class="info-value">${clientName}</div>
            
            <div class="info-label">Email Address:</div>
            <div class="info-value">${clientEmail}</div>
            
            <div class="info-label">Signup Date:</div>
            <div class="info-value">${formattedDate}</div>
          </div>
          
          <div class="footer">
            <p>This is an automated alert from the ${BRAND.name} platform.</p>
            <p>Please review the new client registration in the admin dashboard.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const { data, error } = await resend.emails.send({
      from: EMAIL_FROM,
      to: [ALERTS_EMAIL],
      subject: `🔔 New Client Signup: ${clientName}`,
      html: emailContent,
    });

    if (error) {
      console.error('Error sending new client signup alert:', error);
      return;
    }

    console.log('New client signup alert sent successfully:', data);
    return data;
  } catch (error) {
    console.error('Error in sendNewClientSignupAlert:', error);
    // Don't throw - we don't want to break the signup flow if email fails
  }
}

/**
 * Sends an email alert to ALERTS_EMAIL when a new expert signs up
 */
export async function sendNewExpertSignupAlert({
  expertName,
  expertEmail,
  location,
  signupDate,
}: NewExpertSignupAlertData) {
  try {
    if (!ALERTS_EMAIL) {
      console.log('Support alert skipped (ALERTS_EMAIL is not set)');
      return;
    }
    const resend = getResendClient();
    if (!resend) {
      console.log('Support alert skipped (no Resend API key): New expert signup -', expertEmail);
      return;
    }

    const formattedDate = signupDate.toLocaleString('en-US', {
      dateStyle: 'long',
      timeStyle: 'short',
    });

    const emailContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>New Expert Signup Alert</title>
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
          .alert-badge {
            display: inline-block;
            background-color: #8b5cf6;
            color: white;
            padding: 6px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: 600;
            margin-bottom: 20px;
          }
          .title {
            font-size: 24px;
            font-weight: 600;
            margin-bottom: 20px;
            color: #1f2937;
          }
          .info-section {
            margin-bottom: 25px;
            padding: 20px;
            background-color: #f8f9fa;
            border-radius: 6px;
            border-left: 4px solid #8b5cf6;
          }
          .info-label {
            font-weight: 600;
            color: #1f2937;
            margin-bottom: 5px;
            font-size: 14px;
          }
          .info-value {
            color: #4b5563;
            margin-bottom: 15px;
            font-size: 16px;
          }
          .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            font-size: 14px;
            color: #6b7280;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <div class="email-container">
          <div class="header">
            <div class="logo">${BRAND.name}</div>
            <div class="alert-badge">NEW EXPERT SIGNUP</div>
            <div class="title">New Expert Registration</div>
          </div>
          
          <div class="info-section">
            <div class="info-label">Expert Name:</div>
            <div class="info-value">${expertName}</div>
            
            <div class="info-label">Email Address:</div>
            <div class="info-value">${expertEmail}</div>
            
            <div class="info-label">Location:</div>
            <div class="info-value">${location || 'Not specified'}</div>
            
            <div class="info-label">Signup Date:</div>
            <div class="info-value">${formattedDate}</div>
          </div>
          
          <div class="footer">
            <p>This is an automated alert from the ${BRAND.name} platform.</p>
            <p>Please review the new expert registration in the admin dashboard.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const { data, error } = await resend.emails.send({
      from: EMAIL_FROM,
      to: [ALERTS_EMAIL],
      subject: `🔔 New Expert Signup: ${expertName}`,
      html: emailContent,
    });

    if (error) {
      console.error('Error sending new expert signup alert:', error);
      return;
    }

    console.log('New expert signup alert sent successfully:', data);
    return data;
  } catch (error) {
    console.error('Error in sendNewExpertSignupAlert:', error);
    // Don't throw - we don't want to break the signup flow if email fails
  }
}

/**
 * Sends an email alert to ALERTS_EMAIL when a support query is submitted
 */
export async function sendSupportQueryAlert({
  userName,
  userEmail,
  subject,
  message,
  queryId,
  submittedDate,
}: SupportQueryAlertData) {
  try {
    if (!ALERTS_EMAIL) {
      console.log('Support alert skipped (ALERTS_EMAIL is not set)');
      return;
    }
    const resend = getResendClient();
    if (!resend) {
      console.log('Support alert skipped (no Resend API key): Support query -', queryId);
      return;
    }

    const formattedDate = submittedDate.toLocaleString('en-US', {
      dateStyle: 'long',
      timeStyle: 'short',
    });

    const emailContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>New Support Query Alert</title>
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
          .alert-badge {
            display: inline-block;
            background-color: #f59e0b;
            color: white;
            padding: 6px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: 600;
            margin-bottom: 20px;
          }
          .title {
            font-size: 24px;
            font-weight: 600;
            margin-bottom: 20px;
            color: #1f2937;
          }
          .info-section {
            margin-bottom: 25px;
            padding: 20px;
            background-color: #f8f9fa;
            border-radius: 6px;
            border-left: 4px solid #f59e0b;
          }
          .info-label {
            font-weight: 600;
            color: #1f2937;
            margin-bottom: 5px;
            font-size: 14px;
          }
          .info-value {
            color: #4b5563;
            margin-bottom: 15px;
            font-size: 16px;
          }
          .message-box {
            margin-top: 20px;
            padding: 20px;
            background-color: #ffffff;
            border-radius: 6px;
            border: 1px solid #e5e7eb;
            white-space: pre-wrap;
            word-wrap: break-word;
          }
          .message-label {
            font-weight: 600;
            color: #1f2937;
            margin-bottom: 10px;
            font-size: 14px;
          }
          .message-content {
            color: #4b5563;
            line-height: 1.7;
          }
          .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            font-size: 14px;
            color: #6b7280;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <div class="email-container">
          <div class="header">
            <div class="logo">${BRAND.name}</div>
            <div class="alert-badge">NEW SUPPORT QUERY</div>
            <div class="title">Support Request Received</div>
          </div>
          
          <div class="info-section">
            <div class="info-label">User Name:</div>
            <div class="info-value">${userName}</div>
            
            <div class="info-label">Email Address:</div>
            <div class="info-value">${userEmail}</div>
            
            <div class="info-label">Subject:</div>
            <div class="info-value">${subject}</div>
            
            <div class="info-label">Query ID:</div>
            <div class="info-value">${queryId}</div>
            
            <div class="info-label">Submitted Date:</div>
            <div class="info-value">${formattedDate}</div>
          </div>
          
          <div class="message-box">
            <div class="message-label">Message:</div>
            <div class="message-content">${message}</div>
          </div>
          
          <div class="footer">
            <p>This is an automated alert from the ${BRAND.name} platform.</p>
            <p>Please review and respond to this support query in the admin dashboard.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const { data, error } = await resend.emails.send({
      from: EMAIL_FROM,
      to: [ALERTS_EMAIL],
      subject: `🔔 New Support Query: ${subject}`,
      html: emailContent,
    });

    if (error) {
      console.error('Error sending support query alert:', error);
      return;
    }

    console.log('Support query alert sent successfully:', data);
    return data;
  } catch (error) {
    console.error('Error in sendSupportQueryAlert:', error);
    // Don't throw - we don't want to break the support query flow if email fails
  }
}

/**
 * Sends an email alert to ALERTS_EMAIL when a new job is posted
 */
export async function sendNewJobAlert({
  jobTitle,
  jobId,
  clientName,
  clientEmail,
  category,
  location,
  postedDate,
}: NewJobAlertData) {
  try {
    if (!ALERTS_EMAIL) {
      console.log('Support alert skipped (ALERTS_EMAIL is not set)');
      return;
    }
    const resend = getResendClient();
    if (!resend) {
      console.log('Support alert skipped (no Resend API key): New job -', jobId);
      return;
    }

    const formattedDate = postedDate.toLocaleString('en-US', {
      dateStyle: 'long',
      timeStyle: 'short',
    });

    const emailContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>New Job Posted Alert</title>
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
          .alert-badge {
            display: inline-block;
            background-color: #ef4444;
            color: white;
            padding: 6px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: 600;
            margin-bottom: 20px;
          }
          .title {
            font-size: 24px;
            font-weight: 600;
            margin-bottom: 20px;
            color: #1f2937;
          }
          .info-section {
            margin-bottom: 25px;
            padding: 20px;
            background-color: #f8f9fa;
            border-radius: 6px;
            border-left: 4px solid #ef4444;
          }
          .info-label {
            font-weight: 600;
            color: #1f2937;
            margin-bottom: 5px;
            font-size: 14px;
          }
          .info-value {
            color: #4b5563;
            margin-bottom: 15px;
            font-size: 16px;
          }
          .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            font-size: 14px;
            color: #6b7280;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <div class="email-container">
          <div class="header">
            <div class="logo">${BRAND.name}</div>
            <div class="alert-badge">NEW JOB POSTED</div>
            <div class="title">New Job Listing</div>
          </div>
          
          <div class="info-section">
            <div class="info-label">Job Title:</div>
            <div class="info-value">${jobTitle}</div>
            
            <div class="info-label">Job ID:</div>
            <div class="info-value">${jobId}</div>
            
            <div class="info-label">Client Name:</div>
            <div class="info-value">${clientName}</div>
            
            <div class="info-label">Client Email:</div>
            <div class="info-value">${clientEmail}</div>
            
            <div class="info-label">Category:</div>
            <div class="info-value">${category || 'Not specified'}</div>
            
            <div class="info-label">Location:</div>
            <div class="info-value">${location || 'Not specified'}</div>
            
            <div class="info-label">Posted Date:</div>
            <div class="info-value">${formattedDate}</div>
          </div>
          
          <div class="footer">
            <p>This is an automated alert from the ${BRAND.name} platform.</p>
            <p>Please review the new job posting in the admin dashboard.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const { data, error } = await resend.emails.send({
      from: EMAIL_FROM,
      to: [ALERTS_EMAIL],
      subject: `🔔 New Job Posted: ${jobTitle}`,
      html: emailContent,
    });

    if (error) {
      console.error('Error sending new job alert:', error);
      return;
    }

    console.log('New job alert sent successfully:', data);
    return data;
  } catch (error) {
    console.error('Error in sendNewJobAlert:', error);
    // Don't throw - we don't want to break the job posting flow if email fails
  }
}

