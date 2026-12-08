import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ fileId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { fileId } = await params;

    // Fetch file record from database
    const chatFile = await prisma.chatFile.findUnique({
      where: { id: fileId },
    });

    if (!chatFile) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    // Verify user has access to this file (either sender or receiver)
    if (
      chatFile.senderId !== session.user.id &&
      chatFile.receiverId !== session.user.id
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Get file data from database - no filesystem dependency
    if (!chatFile.fileData) {
      return NextResponse.json(
        { error: "File data not found in database" },
        { status: 404 }
      );
    }
    
    // Convert Prisma Bytes to Buffer
    // Prisma Bytes type is already a Buffer in Node.js
    const fileBuffer = chatFile.fileData instanceof Buffer 
      ? chatFile.fileData 
      : Buffer.from(chatFile.fileData);
    
    // Return file with proper headers
    // Convert Buffer to Uint8Array for NextResponse compatibility
    const uint8Array = new Uint8Array(fileBuffer);
    return new NextResponse(uint8Array, {
      headers: {
        "Content-Type": chatFile.fileType,
        "Content-Disposition": `inline; filename="${encodeURIComponent(chatFile.fileName)}"`,
        "Content-Length": chatFile.fileSize.toString(),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("Error serving file:", error);
    return NextResponse.json(
      { error: "Failed to serve file" },
      { status: 500 }
    );
  }
}

