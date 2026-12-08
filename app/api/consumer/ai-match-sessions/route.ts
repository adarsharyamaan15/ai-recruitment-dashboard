import { NextResponse } from "next/server";
import { getServerSession, type Session } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function requireConsumer(session: Session | null) {
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const role = (session.user as { role?: string }).role;
  if (role !== "CONSUMER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return null;
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const denied = requireConsumer(session);
    if (denied) return denied;

    const rows = await prisma.aiMatchSession.findMany({
      where: { userId: session!.user!.id },
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, updatedAt: true, createdAt: true },
    });

    return NextResponse.json({
      sessions: rows.map((r) => ({
        id: r.id,
        title: r.title,
        updatedAt: r.updatedAt.toISOString(),
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET ai-match-sessions:", error);
    return NextResponse.json(
      { error: "Failed to list sessions" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const denied = requireConsumer(session);
    if (denied) return denied;

    let title: string | undefined;
    try {
      const body = (await req.json()) as { title?: unknown };
      if (typeof body.title === "string" && body.title.trim()) {
        title = body.title.trim().slice(0, 120);
      }
    } catch {
      /* empty body */
    }

    const created = await prisma.aiMatchSession.create({
      data: {
        userId: session!.user!.id,
        ...(title ? { title } : {}),
      },
      select: { id: true, title: true },
    });

    return NextResponse.json({ id: created.id, title: created.title });
  } catch (error) {
    console.error("POST ai-match-sessions:", error);
    return NextResponse.json(
      { error: "Failed to create session" },
      { status: 500 }
    );
  }
}
