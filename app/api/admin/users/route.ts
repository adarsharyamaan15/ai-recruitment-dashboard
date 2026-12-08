import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const querySchema = z.object({
  role: z.enum(["expert", "client"]).optional(),
  search: z.string().optional(),
  page: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 1)),
  pageSize: z
    .string()
    .optional()
    .transform((v) => (v ? Math.min(parseInt(v, 10), 100) : 20)),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if ((session.user as any).role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const parsed = querySchema.safeParse(Object.fromEntries(searchParams));
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid query" }, { status: 400 });
    }

    const { role = "expert", search, page, pageSize } = parsed.data;
    const isExpert = role === "expert";

    const where: any = {
      role: isExpert ? "PROVIDER" : "CONSUMER",
    };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    const skip = (page! - 1) * pageSize!;

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        include: {
          providerProfile: isExpert
            ? {
                select: {
                  id: true,
                  coreCapability: true,
                  isApproved: true,
                  vettingStep: true,
                },
              }
            : false,
          consumerProfile: !isExpert
            ? {
                select: {
                  id: true,
                  onboarded: true,
                  createdAt: true,
                },
              }
            : false,
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize!,
      }),
    ]);

    const items = users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      createdAt: u.createdAt,
      lastActiveAt: (u as any).lastActiveAt ?? null,
      profile: isExpert ? (u as any).providerProfile : (u as any).consumerProfile,
    }));

    return NextResponse.json({ total, page, pageSize, items });
  } catch (error) {
    console.error("Admin users GET error", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}


