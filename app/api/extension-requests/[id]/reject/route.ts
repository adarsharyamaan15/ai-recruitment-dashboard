import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pusherServer } from "@/lib/pusher";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || (session.user as any).role !== "CONSUMER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: extensionRequestId } = await params;
    const body = await req.json();
    const { rejectionReason } = body; // Optional rejection reason

    // Fetch extension request
    const extensionRequest = await prisma.extensionRequest.findUnique({
      where: { id: extensionRequestId },
      include: {
        project: true,
        deliverable: true,
        provider: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        client: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!extensionRequest) {
      return NextResponse.json(
        { error: "Extension request not found" },
        { status: 404 }
      );
    }

    // Verify the client is the one who can reject
    if (extensionRequest.clientId !== session.user.id) {
      return NextResponse.json(
        { error: "Unauthorized - only the client can reject this request" },
        { status: 403 }
      );
    }

    // Check if already responded
    if (extensionRequest.status !== "PENDING") {
      return NextResponse.json(
        { error: `Extension request has already been ${extensionRequest.status.toLowerCase()}` },
        { status: 400 }
      );
    }

    // Update extension request status
    const updatedRequest = await prisma.extensionRequest.update({
      where: { id: extensionRequestId },
      data: {
        status: "REJECTED",
        respondedAt: new Date(),
      },
    });

    // Create rejection message in chat
    const conversation = await prisma.conversation.findFirst({
      where: {
        expertId: extensionRequest.providerId,
        clientId: extensionRequest.clientId,
        projectId: extensionRequest.projectId,
      },
    });

    if (conversation && extensionRequest.messageId) {
      const rejectionMessage = await prisma.message.create({
        data: {
          content: JSON.stringify({
            type: "extension_request_rejected",
            extensionRequestId: extensionRequest.id,
            deliverableTitle: extensionRequest.deliverable.title,
            rejectionReason: rejectionReason || null,
          }),
          senderId: session.user.id,
          receiverId: extensionRequest.providerId,
          conversationId: conversation.id,
          type: "extension_request_rejected",
        },
      });

      // Send Pusher notification on the main chat channel
      const chatChannelName = `private-chat-${conversation.id}`;
      await pusherServer.trigger(chatChannelName, "new-message", {
        message: {
          id: rejectionMessage.id,
          content: rejectionMessage.content,
          senderId: rejectionMessage.senderId,
          receiverId: rejectionMessage.receiverId,
          createdAt: rejectionMessage.createdAt,
          type: rejectionMessage.type,
        },
      });

      // Notify provider
      await pusherServer.trigger(`private-user-${extensionRequest.providerId}`, "extension-rejected", {
        extensionRequestId: extensionRequest.id,
        projectId: extensionRequest.projectId,
        deliverableTitle: extensionRequest.deliverable.title,
        rejectionReason: rejectionReason || null,
      });
    }

    return NextResponse.json({
      success: true,
      extensionRequest: updatedRequest,
    });
  } catch (error: any) {
    console.error("Error rejecting extension request:", error);
    return NextResponse.json(
      { error: error.message || "Failed to reject extension request" },
      { status: 500 }
    );
  }
}

