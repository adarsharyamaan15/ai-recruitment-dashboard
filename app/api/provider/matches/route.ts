import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MatchStatus } from "@prisma/client";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || (session.user as any).role !== "PROVIDER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    // Pagination
    const { searchParams } = new URL(request.url);
    const take = parseInt(searchParams.get("take") || "20", 10);
    const skip = parseInt(searchParams.get("skip") || "0", 10);
    const matches = await prisma.match.findMany({
      where: { providerId: session.user.id },
      select: {
        id: true,
        clientId: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        client: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take,
      skip,
    });
    const transformedMatches = matches.map(match => ({
      id: match.id,
      clientId: match.clientId,
      clientName: match.client?.name || 'Unknown',
      clientEmail: match.client?.email,
      status: match.status,
      createdAt: match.createdAt,
      updatedAt: match.updatedAt
    }));
    return NextResponse.json(transformedMatches);
  } catch (error) {
    console.error("Matches API Error:", error);
    return NextResponse.json({ error: "Failed to fetch matches" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if ((session.user as any).role !== "PROVIDER") {
      return NextResponse.json({ error: "Forbidden - User is not a provider" }, { status: 403 });
    }

    const body = await req.json();
    const { matchId, status } = body;

    if (!matchId || !status || !Object.values(MatchStatus).includes(status)) {
      return NextResponse.json(
        { error: "Invalid status or missing required fields" },
        { status: 400 }
      );
    }

    // Update match status
    const updatedMatch = await prisma.match.update({
      where: {
        id: matchId,
        providerId: session.user.id,
      },
      data: {
        status: status as MatchStatus,
      },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json(updatedMatch);
  } catch (error) {
    console.error("Error updating match status:", error);
    return NextResponse.json(
      { 
        error: "Failed to update match status",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
} 