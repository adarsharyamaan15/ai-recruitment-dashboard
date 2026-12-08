import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Clear CV data from the provider profile
    const updatedProfile = await prisma.providerProfile.update({
      where: {
        userId: session.user.id,
      },
      data: {
        cvUrl: "",
        cvContent: "",
        cvFileName: "",
        cvFileSize: 0,
        cvData: null,
        cvUploadedAt: null,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({ 
      success: true, 
      message: "CV data cleared successfully",
      profile: updatedProfile 
    });

  } catch (error) {
    console.error("Error clearing CV data:", error);
    return NextResponse.json({ error: "Failed to clear CV data" }, { status: 500 });
  }
}
