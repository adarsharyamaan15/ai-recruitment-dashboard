import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ providerId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is admin
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    });

    if (user?.role !== 'ADMIN') {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { providerId } = await context.params;
    
    if (!providerId) {
      return NextResponse.json({ error: "Provider ID is required" }, { status: 400 });
    }

    // Check if provider exists
    const provider = await prisma.providerProfile.findUnique({
      where: { id: providerId },
      select: { id: true, user: { select: { name: true, email: true } } }
    });

    if (!provider) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 });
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

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      return NextResponse.json({ 
        error: "File too large. Maximum size is 5MB" 
      }, { status: 400 });
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Generate unique filename
    const timestamp = Date.now();
    const fileExtension = file.name.split('.').pop() || 'jpg';
    const fileName = `profile-${providerId}-${timestamp}.${fileExtension}`;

    // For now, we'll store the image as base64 in the database
    // In production, you might want to use a cloud storage service like AWS S3, Cloudinary, etc.
    const base64Image = buffer.toString('base64');
    const imageUrl = `data:${file.type};base64,${base64Image}`;

    // Check the size of the base64 string (it's ~33% larger than original)
    // If the original file is 5MB, base64 will be ~6.7MB
    // Add buffer and limit to 10MB for base64 strings to prevent database issues
    const maxBase64Size = 10 * 1024 * 1024; // 10MB
    if (base64Image.length > maxBase64Size) {
      return NextResponse.json(
        { error: "Image is too large. Maximum size is 5MB for uploaded images." },
        { status: 400 }
      );
    }

    // Update the provider profile with the new image
    const updatedProfile = await prisma.providerProfile.update({
      where: { id: providerId },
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
            phone: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      profile: updatedProfile,
      message: "Profile image uploaded successfully"
    });

  } catch (error) {
    console.error("Error uploading profile image:", error);
    
    // Provide more detailed error messages
    let errorMessage = "Failed to upload profile image";
    if (error instanceof Error) {
      // Check for common database errors
      if (error.message.includes('value too long')) {
        errorMessage = "Image is too large. Please upload a smaller image (max 5MB).";
      } else if (error.message.includes('violates') || error.message.includes('constraint')) {
        errorMessage = "Database error. Please try again or contact support.";
      } else if (error.message.includes('JSON') || error.message.includes('serialize')) {
        errorMessage = "Image data is too large. Please use a smaller image.";
      } else {
        errorMessage = `Failed to upload image: ${error.message}`;
      }
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ providerId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is admin
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    });

    if (user?.role !== 'ADMIN') {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { providerId } = await context.params;
    
    if (!providerId) {
      return NextResponse.json({ error: "Provider ID is required" }, { status: 400 });
    }

    // Update the provider profile to remove the image
    const updatedProfile = await prisma.providerProfile.update({
      where: { id: providerId },
      data: {
        profileImageUrl: null,
        updatedAt: new Date(),
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      profile: updatedProfile,
      message: "Profile image removed successfully"
    });

  } catch (error) {
    console.error("Error removing profile image:", error);
    return NextResponse.json(
      { error: "Failed to remove profile image" },
      { status: 500 }
    );
  }
}
