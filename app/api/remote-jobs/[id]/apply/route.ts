import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getExternalJobById } from "@/lib/jobs/queries";
import { getExternalApplicationFromUser } from "@/lib/jobs/applyExternalJob";

/**
 * Saves the application locally using the signed-in user's profile, then returns applyUrl for redirect.
 * External jobs are not native employer postings — user completes apply on the original site.
 */
export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized", message: "Sign in to apply for jobs." },
        { status: 401 }
      );
    }

    const job = await getExternalJobById(id);

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (!job.applyUrl) {
      return NextResponse.json(
        {
          error: "Apply URL missing",
          message: "This listing does not have an external apply link.",
        },
        { status: 422 }
      );
    }

    const application = await getExternalApplicationFromUser(session.user.id);

    if (!application) {
      return NextResponse.json(
        { error: "Profile incomplete", message: "Unable to load your account details." },
        { status: 400 }
      );
    }

    await prisma.externalJobApplication.create({
      data: {
        jobId: job.id,
        userId: session.user.id,
        firstName: application.firstName,
        lastName: application.lastName,
        email: application.email,
        phone: application.phone,
        resumeUrl: application.resumeUrl,
        coverLetter: application.coverLetter,
        candidateData: application.candidateData,
        status: "REDIRECTED",
      },
    });

    return NextResponse.json({ applyUrl: job.applyUrl }, { status: 201 });
  } catch (error) {
    console.error("Failed to submit external job application", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
