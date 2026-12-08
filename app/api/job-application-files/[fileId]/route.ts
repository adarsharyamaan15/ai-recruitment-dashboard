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
    const fileRecord = await prisma.jobApplicationFile.findUnique({
      where: { id: fileId },
      include: {
        application: {
          include: {
            job: {
              select: { clientId: true },
            },
            expert: {
              select: { id: true },
            },
          },
        },
      },
    });

    if (!fileRecord) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    // Verify user has access to this file
    // Either the client who owns the job, or the expert who submitted the application
    const isClient = fileRecord.application.job?.clientId === session.user.id;
    const isExpert = fileRecord.application.expertId === session.user.id;

    if (!isClient && !isExpert) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Get file data from database
    if (!fileRecord.fileData) {
      return NextResponse.json(
        { error: "File data not found in database" },
        { status: 404 }
      );
    }

    // Convert Prisma Bytes to Buffer
    const fileBuffer = fileRecord.fileData instanceof Buffer
      ? fileRecord.fileData
      : Buffer.from(fileRecord.fileData);

    // Return file with proper headers
    const uint8Array = new Uint8Array(fileBuffer);
    return new NextResponse(uint8Array, {
      headers: {
        "Content-Type": fileRecord.fileType,
        "Content-Disposition": `inline; filename="${encodeURIComponent(fileRecord.fileName)}"`,
        "Content-Length": fileRecord.fileSize.toString(),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("Error serving job application file:", error);
    return NextResponse.json(
      { error: "Failed to serve file" },
      { status: 500 }
    );
  }
}

