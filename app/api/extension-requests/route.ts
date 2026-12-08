import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pusherServer } from "@/lib/pusher";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || (session.user as any).role !== "PROVIDER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { projectId, deliverableId, clientId, reason, requestedDueDate } = body;

    if (!projectId || !deliverableId || !clientId || !reason || !requestedDueDate) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Verify the project belongs to the provider
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        providerId: session.user.id,
        clientId: clientId,
      },
    });

    if (!project) {
      return NextResponse.json(
        { error: "Project not found or access denied" },
        { status: 404 }
      );
    }

    // Verify the deliverable belongs to the project
    const deliverable = await prisma.projectDeliverable.findFirst({
      where: {
        id: deliverableId,
        projectId: projectId,
      },
    });

    if (!deliverable) {
      return NextResponse.json(
        { error: "Deliverable not found" },
        { status: 404 }
      );
    }

    // Derive the \"old\" due date:
    // 1) Prefer explicit dueDate field
    // 2) Fall back to parsing from description like \"Due: 2025-12-25\"
    let effectiveDueDate: Date | null = deliverable.dueDate ?? null;
    if (!effectiveDueDate && deliverable.description) {
      const match = deliverable.description.match(/^Due:\s*(.+)$/i);
      if (match && match[1]) {
        const parsed = new Date(match[1]);
        if (!Number.isNaN(parsed.getTime())) {
          effectiveDueDate = parsed;
        }
      }
    }

    // Check if deliverable is already PAID (can't request extension for paid deliverables)
    if (deliverable.status === "PAID") {
      return NextResponse.json(
        { error: "Cannot request extension for a paid deliverable" },
        { status: 400 }
      );
    }

    // Validate requested date is in the future (at minimum)
    const requestedDate = new Date(requestedDueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    requestedDate.setHours(0, 0, 0, 0);

    if (requestedDate <= today) {
      return NextResponse.json(
        { error: "Requested due date must be in the future" },
        { status: 400 }
      );
    }

    // Get or create conversation between provider and client
    // Conversation ID is deterministic: sorted IDs joined with '-'
    const conversationId = [session.user.id, clientId].sort().join('-');
    
    let conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
    });

    // If conversation doesn't exist, create it
    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          id: conversationId,
          expertId: session.user.id,
          clientId: clientId,
          projectId: projectId,
          lastMessageAt: null,
        },
      });
    } else if (!conversation.projectId && projectId) {
      // Update conversation with projectId if it wasn't set
      conversation = await prisma.conversation.update({
        where: { id: conversationId },
        data: { projectId: projectId },
      });
    }

    // Create extension request
    const extensionRequest = await prisma.extensionRequest.create({
      data: {
        projectId,
        deliverableId,
        providerId: session.user.id,
        clientId,
        reason: reason.trim(),
        requestedDueDate: requestedDate,
        status: "PENDING",
      },
    });

    // Create a message in the chat
    const message = await prisma.message.create({
      data: {
        content: JSON.stringify({
          type: "extension_request",
          extensionRequestId: extensionRequest.id,
          deliverableTitle: deliverable.title,
          currentDueDate: effectiveDueDate ? effectiveDueDate.toISOString() : null,
          requestedDueDate: requestedDate.toISOString(),
          reason: reason.trim(),
        }),
        senderId: session.user.id,
        receiverId: clientId,
        conversationId: conversation.id,
        type: "extension_request",
      },
    });

    // Update extension request with message ID
    await prisma.extensionRequest.update({
      where: { id: extensionRequest.id },
      data: { messageId: message.id },
    });

    // Send Pusher notification to client on the main chat channel
    const chatChannelName = `private-chat-${conversation.id}`;
    await pusherServer.trigger(chatChannelName, "new-message", {
      message: {
        id: message.id,
        content: message.content,
        senderId: message.senderId,
        receiverId: message.receiverId,
        createdAt: message.createdAt,
        type: message.type,
      },
    });

    // Also notify on user's private channel
    await pusherServer.trigger(`private-user-${clientId}`, "extension-request", {
      extensionRequestId: extensionRequest.id,
      projectId,
      deliverableTitle: deliverable.title,
      providerName: session.user.name,
    });

    return NextResponse.json({
      success: true,
      extensionRequest,
      message,
    });
  } catch (error: any) {
    console.error("Error creating extension request:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create extension request" },
      { status: 500 }
    );
  }
}

