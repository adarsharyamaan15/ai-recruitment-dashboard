import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function POST(_request: NextRequest, context: any) {
  try {
    const { params } = await context as { params: { id: string } };
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const job = await prisma.job.findUnique({ where: { id: params.id } });
    if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (job.clientId !== session.user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const updated = await prisma.job.update({
      where: { id: params.id },
      data: { status: "ACTIVE", postedAt: new Date() },
    });
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    console.error("Failed to publish job", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


