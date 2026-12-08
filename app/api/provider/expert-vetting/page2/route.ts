import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validatePage2 } from "./validation";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const data = await request.json();
    
    console.log("Page 2 data received:", data);
    
    // Validate required fields for page 2 using shared validator
    const { isValid, errors } = validatePage2(data);
    if (!isValid) {
      return NextResponse.json({ error: errors[0], errors }, { status: 400 });
    }

    // Update provider profile with page 2 data
    const updatedProfile = await prisma.providerProfile.update({
      where: {
        userId: session.user.id,
      },
      data: {
        tonePreference: data.tonePreference,
        advisoryTypes: data.advisoryTypes, // This will be stored as JSON
        languages: data.languages, // This will be stored as JSON
        // Preserve CV fields if provided
        cvUrl: data.cvUrl || "",
        cvContent: data.cvContent || "",
        cvFileName: data.cvFileName || "",
        cvFileSize: data.cvFileSize || 0,
        // Set vetting step to indicate progress
        vettingStep: 2,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({ 
      success: true, 
      message: "Page 2 data saved successfully",
      profile: updatedProfile 
    });

  } catch (error) {
    console.error("Error saving page 2 data:", error);
    return NextResponse.json({ error: "Failed to save page 2 data" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await prisma.providerProfile.findUnique({
      where: {
        userId: session.user.id,
      },
      select: {
        tonePreference: true,
        advisoryTypes: true,
        languages: true,
        vettingStep: true,
        cvUrl: true,
        cvContent: true,
        cvFileName: true,
        cvFileSize: true,
      },
    });

    return NextResponse.json({ profile });

  } catch (error) {
    console.error("Error fetching page 2 data:", error);
    return NextResponse.json({ error: "Failed to fetch page 2 data" }, { status: 500 });
  }
} 