import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateEmail, normalizeEmail } from "@/lib/email-validation";
import { z } from "zod";

const postSchema = z.object({
  email: z.string().min(3),
  reason: z.string().max(500).optional().nullable(),
});

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || (session.user as { role?: string }).role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const entries = await prisma.emailBlacklist.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        reason: true,
        createdAt: true,
        createdById: true,
      },
    });

    return NextResponse.json(entries);
  } catch (error) {
    console.error("Email blacklist GET error:", error);
    return NextResponse.json(
      { error: "Failed to load blacklist" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || (session.user as { role?: string }).role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 }
      );
    }

    const emailValidation = validateEmail(parsed.data.email);
    if (!emailValidation.isValid) {
      return NextResponse.json(
        {
          error: emailValidation.errors[0] || "Invalid email format",
          suggestions: emailValidation.suggestions,
        },
        { status: 400 }
      );
    }

    const normalizedEmail = normalizeEmail(parsed.data.email);
    const reason =
      typeof parsed.data.reason === "string" && parsed.data.reason.trim()
        ? parsed.data.reason.trim()
        : null;

    const entry = await prisma.emailBlacklist.create({
      data: {
        email: normalizedEmail,
        reason,
        createdById: session.user.id,
      },
      select: {
        id: true,
        email: true,
        reason: true,
        createdAt: true,
        createdById: true,
      },
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (error: unknown) {
    console.error("Email blacklist POST error:", error);
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "This email is already on the blacklist" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Failed to add email to blacklist" },
      { status: 500 }
    );
  }
}
