import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const job = await prisma.job.findUnique({ where: { id } });
    if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(job, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch job", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// Note: DELETE is implemented once at the bottom

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const job = await prisma.job.findUnique({ where: { id } });
    if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (job.clientId !== session.user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await request.json();
    // Transform incoming budget shape to individual fields accepted by Prisma
    const data: any = { ...body };
    if (body && typeof body === 'object' && 'budget' in body) {
      const b = body.budget || {};
      if (body.engagementModel === 'FIXED' || b.type === 'FIXED') {
        data.engagementModel = body.engagementModel || 'FIXED';
        data.budgetFixedAmount = Number(b.amount ?? 0);
        data.hourlyMinRate = null;
        data.hourlyMaxRate = null;
      } else if (body.engagementModel === 'HOURLY' || b.type === 'HOURLY') {
        data.engagementModel = body.engagementModel || 'HOURLY';
        data.budgetFixedAmount = null;
        data.hourlyMinRate = Number(b.min ?? 0);
        data.hourlyMaxRate = Number(b.max ?? 0);
      }
      delete data.budget;
    }

    // Handle new fields
    if ('preferredSkills' in data && Array.isArray(data.preferredSkills)) {
      // Keep preferredSkills as is
    }
    if ('compensationMin' in data) {
      data.compensationMin = data.compensationMin ? Number(data.compensationMin) : null;
    }
    if ('compensationMax' in data) {
      data.compensationMax = data.compensationMax ? Number(data.compensationMax) : null;
    }
    if ('yearsOfExperience' in data) {
      data.yearsOfExperience = data.yearsOfExperience ? Number(data.yearsOfExperience) : null;
    }

    // Remove empty or invalid enum values that cause Prisma validation errors
    if ('visibility' in data && (!data.visibility || typeof data.visibility !== 'string')) {
      delete data.visibility;
    }

    // Allow partial updates for draft or active
    const updated = await prisma.job.update({
      where: { id },
      data,
    });
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    console.error("Failed to update job", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const job = await prisma.job.findUnique({ where: { id } });
    if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (job.clientId !== session.user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await prisma.job.delete({ where: { id } });
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Failed to delete job", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


