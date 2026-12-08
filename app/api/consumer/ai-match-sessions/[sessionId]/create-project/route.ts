import { NextResponse } from "next/server";
import { getServerSession, type Session } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildClientProjectDataFromAiMatchSnapshot } from "@/lib/build-client-project-from-ai-match";
import { validateProjectScheduleDates } from "@/lib/date-input-local";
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

const bodySchema = z.object({
  /** Required: user-entered whole amount (e.g. INR). */
  budget: z.number().int().positive().max(9_999_999_999),
  startDate: z.string().max(40).optional().nullable(),
  endDate: z.string().max(40).optional().nullable(),
});

export async function POST(
  req: Request,
  ctx: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const denied = requireConsumer(session);
    if (denied) return denied;

    const { sessionId } = await ctx.params;
    const raw = await req.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }

    const row = await prisma.aiMatchSession.findFirst({
      where: { id: sessionId, userId: session!.user!.id },
    });

    if (!row) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const latestSnapshot =
      row.latestSnapshot && typeof row.latestSnapshot === "object"
        ? (row.latestSnapshot as unknown as AiMatchResultSnapshot)
        : null;

    if (!latestSnapshot?.mergedBrief?.trim()) {
      return NextResponse.json(
        { error: "No match results to save yet. Run a search first." },
        { status: 400 }
      );
    }

    const dateCheck = validateProjectScheduleDates(
      {
        startDate: parsed.data.startDate,
        endDate: parsed.data.endDate,
      },
      { enforceNotPast: false }
    );
    if (!dateCheck.ok) {
      return NextResponse.json({ error: dateCheck.message }, { status: 400 });
    }

    const data = buildClientProjectDataFromAiMatchSnapshot({
      snapshot: latestSnapshot,
      budget: parsed.data.budget,
      startDate: dateCheck.startYmd,
      endDate: dateCheck.endYmd,
    });

    const project = await prisma.clientProject.create({
      data: {
        title: data.title,
        description: data.description,
        projectDescription: data.projectDescription,
        deliverables: data.deliverables,
        primaryGoals: data.primaryGoals,
        targetAudience: data.targetAudience,
        techStack: data.techStack,
        constraints: data.constraints,
        links: data.links,
        companyName: data.companyName,
        companyRole: data.companyRole,
        companyWebsite: data.companyWebsite,
        companyStage: data.companyStage,
        serviceType: data.serviceType,
        startDate: data.startDate,
        endDate: data.endDate,
        budget: data.budget,
        domains: data.domains,
        domain: data.domain,
        roles: data.roles,
        clientId: session!.user!.id,
      },
    });

    return NextResponse.json({
      success: true,
      project: {
        id: project.id,
        title: project.title,
      },
    });
  } catch (error) {
    console.error("POST ai-match-sessions/create-project:", error);
    return NextResponse.json(
      { error: "Failed to create project" },
      { status: 500 }
    );
  }
}
