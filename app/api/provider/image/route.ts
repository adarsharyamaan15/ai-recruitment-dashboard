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

    // Check if user is a provider
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true, providerProfile: { select: { id: true } } }
    });

    if (user?.role !== 'PROVIDER') {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!user.providerProfile) {
      return NextResponse.json({ error: "Provider profile not found" }, { status: 404 });
    }

    const formData = await request.formData();
    const file = formData.get('image') as File;

    if (!file) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ 
        error: "Invalid file type. Only JPEG, PNG, and WebP images are allowed" 
      }, { status: 400 });
    }

    // Validate file size (max 5MB) BEFORE processing
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      return NextResponse.json({ 
        error: "Image is too large. Maximum size is 5MB." 
      }, { status: 400 });
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Generate unique filename
    const timestamp = Date.now();
    const fileExtension = file.name.split('.').pop() || 'jpg';
    const fileName = `profile-${user.providerProfile.id}-${timestamp}.${fileExtension}`;

    // Store the image as base64 in the database
    // In production, you might want to use a cloud storage service like AWS S3, Cloudinary, etc.
    const base64Image = buffer.toString('base64');
    
    // Check the size of the base64 string (it's ~33% larger than original)
    // If the original file is 5MB, base64 will be ~6.7MB
    // Add buffer and limit to 10MB for base64 strings to prevent database issues
    // Validate BEFORE creating imageUrl to prevent unnecessary processing
    const maxBase64Size = 10 * 1024 * 1024; // 10MB
    if (base64Image.length > maxBase64Size) {
      return NextResponse.json(
        { error: "Image is too large. Maximum size is 5MB for uploaded images." },
        { status: 400 }
      );
    }

    const imageUrl = `data:${file.type};base64,${base64Image}`;

    // Update the provider profile with the new image
    const updatedProfile = await prisma.providerProfile.update({
      where: { id: user.providerProfile.id },
      data: {
        profileImageUrl: imageUrl,
        updatedAt: new Date(),
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      profile: updatedProfile,
      imageUrl: imageUrl,
      message: "Profile image uploaded successfully"
    });

  } catch (error) {
    console.error("Error uploading profile image:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is a provider
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true, providerProfile: { select: { id: true } } }
    });

    if (user?.role !== 'PROVIDER') {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!user.providerProfile) {
      return NextResponse.json({ error: "Provider profile not found" }, { status: 404 });
    }

    // Remove the profile image
    await prisma.providerProfile.update({
      where: { id: user.providerProfile.id },
      data: {
        profileImageUrl: null,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Profile image deleted successfully"
    });

  } catch (error) {
    console.error("Error deleting profile image:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

