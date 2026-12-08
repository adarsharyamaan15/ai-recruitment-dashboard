import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

const statusSchema = z.object({ status: z.enum(["SHORTLISTED", "REJECTED", "WITHDRAWN"]) });

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string; applicationId: string }> }) {
  try {
    const { id, applicationId } = await context.params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const job = await prisma.job.findUnique({ where: { id } });
    if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Allow either the job's client or an admin to delete the application
    const isAdmin = (session.user as any)?.role === "ADMIN";
    if (!isAdmin && job.clientId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.jobApplication.delete({
      where: { id: applicationId },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Failed to delete application", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string; applicationId: string }> }) {
  try {
    const { id, applicationId } = await context.params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const job = await prisma.job.findUnique({ where: { id } });
    if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Allow either the job's client or an admin to view the application
    const isAdmin = (session.user as any)?.role === "ADMIN";
    if (!isAdmin && job.clientId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const application = await prisma.jobApplication.findUnique({
      where: { id: applicationId },
      include: {
        expert: {
          select: {
            id: true,
            name: true,
            email: true,
            providerProfile: true,
          },
        },
        files: {
          select: {
            id: true,
            fileName: true,
            fileUrl: true,
            fileSize: true,
            fileType: true,
          },
        },
      },
    });

    if (!application) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(application, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch application", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string; applicationId: string }> }) {
  try {
    const { id, applicationId } = await context.params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const job = await prisma.job.findUnique({ where: { id } });
    if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Allow either the job's client or an admin to update the application status
    const isAdmin = (session.user as any)?.role === "ADMIN";
    if (!isAdmin && job.clientId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const json = await request.json();
    const parsed = statusSchema.safeParse(json);
    if (!parsed.success) return NextResponse.json({ error: "Invalid status" }, { status: 400 });

    const updated = await prisma.jobApplication.update({
      where: { id: applicationId },
      data: { status: parsed.data.status },
    });
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    console.error("Failed to update application status", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


