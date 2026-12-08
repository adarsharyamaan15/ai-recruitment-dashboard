import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const job = await prisma.job.findUnique({ where: { id } });
    if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Allow either the job's client or an admin to view applications
    const isAdmin = (session.user as any)?.role === "ADMIN";
    if (!isAdmin && job.clientId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    console.log('Fetching applications for job:', id);
    const items = await prisma.jobApplication.findMany({
      where: { jobId: id },
      orderBy: { createdAt: "desc" },
      include: {
        expert: {
          select: {
            id: true,
            name: true,
            email: true,
            providerProfile: {
              select: {
                skills: true,
                expertise: true,
                subSpecialities: true,
              },
            },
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
    console.log('Found applications:', items.length);

    return NextResponse.json(items, { status: 200 });
  } catch (error) {
    console.error("Failed to list applications", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}