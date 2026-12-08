import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(5, Math.max(1, Number(searchParams.get("limit") || 5)));

    // Fetch a small pool and sample client-side for speed and minimal payload
    const pool = await prisma.providerProfile.findMany({
      where: { isApproved: true },
      select: {
        id: true,
        user: { select: { name: true, email: true } },
        coreCapability: true,
        mainDomain: true,
        subSpecialities: true,
        expertise: true,
        positioningStatement: true,
        bio: true,
        rateRange: true,
        // Include uploaded profile image so client cards can render the correct picture
        profileImageUrl: true,
      },
      orderBy: { updatedAt: "desc" },
      take: 60,
    });

    const arr = [...pool];
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }

    const selected = arr.slice(0, limit).map((p) => ({
      id: p.id,
      userId: p.id,
      name: p.user?.name || "Expert",
      email: p.user?.email || "",
      // Use uploaded profile image data URL (no external URL routes)
      profileImageUrl: (p as any).profileImageUrl ?? null,
      image: null,
      coreCapability: (p as any).coreCapability || null,
      mainDomain: (p as any).mainDomain || null,
      subSpecialities: (p as any).subSpecialities || [],
      expertise: (p as any).expertise || "",
      positioningStatement: (p as any).positioningStatement || null,
      bio: (p as any).bio || null,
      rateRange: (p as any).rateRange || null,
    }));

    return NextResponse.json(selected);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch random providers" }, { status: 500 });
  }
}


