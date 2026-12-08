import { NextResponse } from "next/server";
import { getServerSession, type Session } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseSessionMessages } from "@/types/ai-match-session";
import type { AiMatchResultSnapshot } from "@/types/ai-match-session";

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

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const denied = requireConsumer(session);
    if (denied) return denied;

    const { sessionId } = await ctx.params;
    const row = await prisma.aiMatchSession.findFirst({
      where: { id: sessionId, userId: session!.user!.id },
    });

    if (!row) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const messages = parseSessionMessages(row.messages);
    const latestSnapshot =
      row.latestSnapshot && typeof row.latestSnapshot === "object"
        ? (row.latestSnapshot as unknown as AiMatchResultSnapshot)
        : null;

    return NextResponse.json({
      id: row.id,
      title: row.title,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      messages,
      latestSnapshot,
    });
  } catch (error) {
    console.error("GET ai-match-sessions/[id]:", error);
    return NextResponse.json(
      { error: "Failed to load session" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const denied = requireConsumer(session);
    if (denied) return denied;

    const { sessionId } = await ctx.params;
    const body = (await req.json()) as { title?: unknown };
    const title =
      typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
    if (!title) {
      return NextResponse.json({ error: "title required" }, { status: 400 });
    }

    const updated = await prisma.aiMatchSession.updateMany({
      where: { id: sessionId, userId: session!.user!.id },
      data: { title },
    });

    if (updated.count === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, title });
  } catch (error) {
    console.error("PATCH ai-match-sessions/[id]:", error);
    return NextResponse.json(
      { error: "Failed to update session" },
      { status: 500 }
    );
  }
}
