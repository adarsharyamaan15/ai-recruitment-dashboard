import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pusherServer } from "@/lib/pusher";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const receiverId = formData.get("receiverId") as string;
    const messageId = formData.get("messageId") as string;

    if (!file || !receiverId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: "File size too large. Maximum size is 10MB." },
        { status: 400 }
      );
    }

    // Validate file type
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/gif",
      "application/pdf",
      "text/plain",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/zip",
      "application/x-zip-compressed",
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "File type not allowed" },
        { status: 400 }
      );
    }

    // Read file data and convert to buffer - store ONLY in database
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    // Verify buffer size matches file size
    if (buffer.length !== file.size) {
      return NextResponse.json(
        { error: "File data size mismatch" },
        { status: 500 }
      );
    }

    // Create chat file record in database with file data - store ONLY in database
    // Use temporary fileUrl, will be updated with actual ID after creation
    let chatFile;
    try {
      chatFile = await prisma.chatFile.create({
        data: {
          senderId: session.user.id,
          receiverId,
          fileName: file.name,
          fileUrl: `/api/chat-files/temp`, // Temporary, will be updated
          fileData: buffer, // Store file data in database - no filesystem dependency
          fileSize: file.size,
          fileType: file.type,
          messageId: messageId || null,
        },
        include: {
          sender: {
            select: { id: true, name: true, email: true },
          },
        },
      });
      
      // Update fileUrl to point to API endpoint using the chatFile ID
      const fileUrl = `/api/chat-files/${chatFile.id}`;
      chatFile = await prisma.chatFile.update({
        where: { id: chatFile.id },
        data: { fileUrl },
        include: {
          sender: {
            select: { id: true, name: true, email: true },
          },
        },
      });
    } catch (error) {
      console.error("Error creating chat file record:", error);
      return NextResponse.json(
        { error: "Failed to save file to database" },
        { status: 500 }
      );
    }

    // Create conversation ID and message to notify the receiver
    // Only create message after file is fully saved to database
    const conversationId = [session.user.id, receiverId].sort().join("-");
    let message;
    try {
      message = await prisma.message.create({
        data: {
          content: JSON.stringify({
            type: "file",
            fileId: chatFile.id,
            fileName: chatFile.fileName,
            fileUrl: chatFile.fileUrl,
            fileSize: chatFile.fileSize,
            fileType: chatFile.fileType,
          }),
          senderId: session.user.id,
          receiverId,
          type: "file",
          conversationId,
        },
        include: {
          sender: {
            select: { id: true, name: true, email: true },
          },
        },
      });
    } catch (error) {
      // If message creation fails, we still have the file and chatFile record
      // This is acceptable - the file is saved, just the message notification failed
      console.error("Error creating message:", error);
      // Return the chatFile even if message creation failed
      return NextResponse.json({
        success: true,
        file: chatFile,
        message: null,
        warning: "File uploaded but message creation failed",
      });
    }

    // Trigger Pusher event for real-time updates
    const channelName = `private-chat-${conversationId}`;
    try {
      await pusherServer.trigger(channelName, "new-message", message);
    } catch (pusherError) {
      console.error("Error triggering Pusher event:", pusherError);
      // Do not fail the request if Pusher fails
    }

    return NextResponse.json({
      success: true,
      file: chatFile,
      message,
    });
  } catch (error) {
    console.error("Error uploading file:", error);
    return NextResponse.json(
      { error: "Failed to upload file" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const receiverId = searchParams.get("receiverId");

    if (!receiverId) {
      return NextResponse.json(
        { error: "Receiver ID is required" },
        { status: 400 }
      );
    }

    // Get files shared between these two users
    const files = await prisma.chatFile.findMany({
      where: {
        OR: [
          {
            senderId: session.user.id,
            receiverId,
          },
          {
            senderId: receiverId,
            receiverId: session.user.id,
          },
        ],
      },
      include: {
        sender: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ files });
  } catch (error) {
    console.error("Error fetching chat files:", error);
    return NextResponse.json(
      { error: "Failed to fetch chat files" },
      { status: 500 }
    );
  }
}
