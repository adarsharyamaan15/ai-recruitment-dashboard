import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET: Get admin messages for a provider
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if ((session.user as any).role !== "PROVIDER") {
      return NextResponse.json(
        { error: "Forbidden - User is not a provider" },
        { status: 403 }
      );
    }

    // For now, return empty array since we don't have admin messages yet
    // In the future, this would fetch from an AdminMessage table
    return NextResponse.json([]);

  } catch (error) {
    console.error("Error fetching admin messages:", error);
    return NextResponse.json(
      { error: "Failed to fetch admin messages" },
      { status: 500 }
    );
  }
}

// POST: Create an admin message (admin only)
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if ((session.user as any).role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden - User is not an admin" },
        { status: 403 }
      );
    }

    const { providerId, title, message, type } = await request.json();

    if (!providerId || !title || !message) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // In the future, this would create an AdminMessage record
    // For now, we'll just return success
    console.log(`Admin message created for provider ${providerId}: ${title}`);

    return NextResponse.json({ 
      success: true,
      message: "Admin message created successfully"
    });

  } catch (error) {
    console.error("Error creating admin message:", error);
    return NextResponse.json(
      { error: "Failed to create admin message" },
      { status: 500 }
    );
  }
} 