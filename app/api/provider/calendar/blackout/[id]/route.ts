import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    // Check if blackout date exists and belongs to the user
    const blackoutDate = await prisma.providerBlackoutDate.findUnique({
      where: { id }
    });

    if (!blackoutDate) {
      return NextResponse.json({ error: "Blackout date not found" }, { status: 404 });
    }

    if (blackoutDate.userId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.providerBlackoutDate.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete blackout date:", error);
    return NextResponse.json(
      { error: "Failed to delete blackout date" },
      { status: 500 }
    );
  }
} 