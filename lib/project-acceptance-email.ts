import { BRAND, EMAIL_FROM, SITE_URL } from "@/lib/brand";
import { Resend } from 'resend';

// Initialize Resend only when needed to avoid environment variable issues
function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn('RESEND_API_KEY not configured - email will not be sent');
    return null;
  }
  return new Resend(apiKey);
}

interface ProjectAcceptanceEmailData {
  clientName: string;
  clientEmail: string;
  expertName: string;
  projectTitle: string;
  projectDescription: string;
  loginUrl: string;
}

export async function sendProjectAcceptanceEmail({
  clientName,
  clientEmail,
  expertName,
  projectTitle,
  projectDescription,
  loginUrl,
}: ProjectAcceptanceEmailData) {
  try {
    const resend = getResendClient();
    
    // If Resend is not configured, log and return (don't throw error)
    if (!resend) {
      console.log('Project acceptance email (not sent - Resend not configured):', {
        to: clientEmail,
        projectTitle,
        expertName,
      });
      return null;
    }

    const baseUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const logoUrl = `${baseUrl}/favicon_io/android-chrome-192x192.png`;

    const emailContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>🎉 Your Project Has Been Accepted - ${BRAND.name}</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0;
            padding: 0;
            background-color: #f8f9fa;
          }
          .email-wrapper {
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .email-container {
            background-color: #ffffff;
            border-radius: 12px;
            padding: 40px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 2px solid #f0f0f0;
          }
          .logo {
            max-width: 180px;
            height: auto;
            margin-bottom: 15px;
          }
          .greeting {
            font-size: 20px;
            font-weight: 600;
            margin-bottom: 20px;
            color: #1f2937;
          }
          .celebration {
            text-align: center;
            font-size: 48px;
            margin: 20px 0;
          }
          .highlight-box {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 25px;
            border-radius: 10px;
            margin: 25px 0;
            text-align: center;
          }
          .highlight-box h2 {
            margin: 0 0 10px 0;
            font-size: 24px;
            font-weight: 700;
          }
          .highlight-box p {
            margin: 0;
            font-size: 16px;
            opacity: 0.95;
          }
          .project-details {
            background-color: #f9fafb;
            border-left: 4px solid #2563eb;
            padding: 20px;
            margin: 25px 0;
            border-radius: 6px;
          }
          .project-details h3 {
            margin: 0 0 10px 0;
            color: #1f2937;
            font-size: 18px;
            font-weight: 600;
          }
          .project-details p {
            margin: 8px 0;
            color: #4b5563;
            font-size: 15px;
          }
          .expert-info {
            background-color: #eff6ff;
            padding: 15px;
            border-radius: 8px;
            margin: 20px 0;
            border: 1px solid #dbeafe;
          }
          .expert-info strong {
            color: #1e40af;
          }
          .content {
            font-size: 16px;
            line-height: 1.7;
            margin-bottom: 25px;
            color: #374151;
          }
          .cta-button {
            display: inline-block;
            background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
            color: #ffffff !important;
            padding: 16px 32px;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 600;
            font-size: 16px;
            margin: 25px 0;
            text-align: center;
            box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
            transition: transform 0.2s;
          }
          .cta-button:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 16px rgba(37, 99, 235, 0.4);
          }
          .cta-container {
            text-align: center;
            margin: 30px 0;
          }
          .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            font-size: 14px;
            color: #6b7280;
            text-align: center;
          }
          .signature {
            font-weight: 600;
            color: #1f2937;
            margin-top: 15px;
          }
          .next-steps {
            background-color: #fef3c7;
            border-left: 4px solid #f59e0b;
            padding: 20px;
            margin: 25px 0;
            border-radius: 6px;
          }
          .next-steps h3 {
            margin: 0 0 12px 0;
            color: #92400e;
            font-size: 18px;
            font-weight: 600;
          }
          .next-steps ul {
            margin: 10px 0;
            padding-left: 20px;
            color: #78350f;
          }
          .next-steps li {
            margin: 8px 0;
            font-size: 15px;
          }
        </style>
      </head>
      <body>
        <div class="email-wrapper">
          <div class="email-container">
            <div class="header">
              <img src="${logoUrl}" alt="${BRAND.name} logo" class="logo" />
            </div>
            
            <div class="celebration">🎉</div>
            
            <div class="greeting">Hi ${clientName},</div>
            
            <div class="highlight-box">
              <h2>Great News!</h2>
              <p>Your project has been accepted by ${expertName}</p>
            </div>
            
            <div class="content">
              <p>We're excited to share that <strong>${expertName}</strong> has accepted your project proposal and is ready to get started!</p>
              
              <div class="project-details">
                <h3>📋 Project Details</h3>
                <p><strong>Title:</strong> ${projectTitle}</p>
                ${projectDescription ? `<p><strong>Description:</strong> ${projectDescription.substring(0, 200)}${projectDescription.length > 200 ? '...' : ''}</p>` : ''}
              </div>
              
              <div class="expert-info">
                <p><strong>👤 Your Expert:</strong> ${expertName}</p>
                <p style="margin-top: 8px; font-size: 14px; color: #4b5563;">Your expert is ready to begin work and will be in touch shortly to discuss the project timeline and next steps.</p>
              </div>
              
              <div class="next-steps">
                <h3>✨ What's Next?</h3>
                <ul>
                  <li>Log in to your ${BRAND.name} dashboard to view project details</li>
                  <li>Connect with your expert through the chat feature</li>
                  <li>Track project progress and milestones</li>
                  <li>Manage deliverables and payments securely</li>
                </ul>
              </div>
            </div>
            
            <div class="cta-container">
              <a href="${loginUrl}" class="cta-button">Access Your Dashboard</a>
            </div>
            
            <div class="content">
              <p style="font-size: 15px; color: #6b7280;">If you have any questions or need assistance, our support team is here to help. Simply reply to this email or reach out through your dashboard.</p>
            </div>
            
            <div class="footer">
              <div class="signature">Best regards,<br>The ${BRAND.name} team</div>
              <div style="margin-top: 15px;">
                <a href="${SITE_URL}" style="color: #2563eb; text-decoration: none;">${SITE_URL}</a>
              </div>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    const emailFrom = EMAIL_FROM;
    
    const { data, error } = await resend.emails.send({
      from: emailFrom,
      to: [clientEmail],
      subject: `🎉 Your Project "${projectTitle}" Has Been Accepted!`,
      html: emailContent,
    });

    if (error) {
      console.error('Error sending project acceptance email:', error);
      // Don't throw - email failure shouldn't break the acceptance flow
      return null;
    }

    console.log('Project acceptance email sent successfully:', data);
    return data;
  } catch (error) {
    console.error('Error in sendProjectAcceptanceEmail:', error);
    // Don't throw - email failure shouldn't break the acceptance flow
    return null;
  }
}

