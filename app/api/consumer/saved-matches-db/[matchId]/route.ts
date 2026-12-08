import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ matchId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { matchId } = await params;
    const body = await request.json();
    const { isBookmarked, clientNotes } = body;

    // Update saved match
    const updatedMatch = await prisma.savedMatch.update({
      where: { id: matchId },
      data: {
        isBookmarked: isBookmarked !== undefined ? isBookmarked : undefined,
        clientNotes: clientNotes !== undefined ? clientNotes : undefined,
        lastViewedAt: new Date(),
        viewCount: { increment: 1 }
      }
    });

    return NextResponse.json({
      success: true,
      match: updatedMatch
    });

  } catch (error) {
    console.error("Error updating saved match:", error);
    return NextResponse.json(
      { error: "Failed to update saved match" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ matchId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { matchId } = await params;

    // Delete saved match
    await prisma.savedMatch.delete({
      where: { id: matchId }
    });

    return NextResponse.json({
      success: true,
      message: "Saved match deleted successfully"
    });

  } catch (error) {
    console.error("Error deleting saved match:", error);
    return NextResponse.json(
      { error: "Failed to delete saved match" },
      { status: 500 }
    );
  }
}
