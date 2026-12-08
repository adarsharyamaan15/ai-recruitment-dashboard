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

    // Verify the client is the one who can approve
    if (extensionRequest.clientId !== session.user.id) {
      return NextResponse.json(
        { error: "Unauthorized - only the client can approve this request" },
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
        status: "APPROVED",
        respondedAt: new Date(),
      },
    });

    // Update deliverable due date
    // Also keep the legacy `description` field in sync for UIs that still read the date from there.
    const newDueDate = extensionRequest.requestedDueDate;
    const existingDescription = extensionRequest.deliverable.description || null;

    // Normalise to a simple YYYY-MM-DD string for storage in description
    const formatDateForDescription = (date: Date): string => {
      const iso = date.toISOString();
      return iso.split("T")[0];
    };

    let newDescription = existingDescription;

    if (existingDescription) {
      // If description is in the form "Due: 2025-12-25" then just replace the date part
      const dueMatch = existingDescription.match(/^Due:\s*(.+)$/i);
      if (dueMatch) {
        newDescription = `Due: ${formatDateForDescription(newDueDate)}`;
      } else {
        // If description itself is a parsable date string, overwrite it with the new date
        const parsedExisting = new Date(existingDescription);
        if (!Number.isNaN(parsedExisting.getTime())) {
          newDescription = formatDateForDescription(newDueDate);
        }
        // Otherwise leave any rich description text as-is and only rely on dueDate field going forward
      }
    } else {
      // No description – populate it with a simple Due: ... string for backward compatibility
      newDescription = `Due: ${formatDateForDescription(newDueDate)}`;
    }

    await prisma.projectDeliverable.update({
      where: { id: extensionRequest.deliverableId },
      data: {
        dueDate: newDueDate,
        description: newDescription,
      },
    });

    // Create approval message in chat
    const conversation = await prisma.conversation.findFirst({
      where: {
        expertId: extensionRequest.providerId,
        clientId: extensionRequest.clientId,
        projectId: extensionRequest.projectId,
      },
    });

    if (conversation && extensionRequest.messageId) {
      const approvalMessage = await prisma.message.create({
        data: {
          content: JSON.stringify({
            type: "extension_request_approved",
            extensionRequestId: extensionRequest.id,
            deliverableTitle: extensionRequest.deliverable.title,
            newDueDate: extensionRequest.requestedDueDate.toISOString(),
          }),
          senderId: session.user.id,
          receiverId: extensionRequest.providerId,
          conversationId: conversation.id,
          type: "extension_request_approved",
        },
      });

      // Send Pusher notification on the main chat channel
      const chatChannelName = `private-chat-${conversation.id}`;
      await pusherServer.trigger(chatChannelName, "new-message", {
        message: {
          id: approvalMessage.id,
          content: approvalMessage.content,
          senderId: approvalMessage.senderId,
          receiverId: approvalMessage.receiverId,
          createdAt: approvalMessage.createdAt,
          type: approvalMessage.type,
        },
      });

      // Notify provider
      await pusherServer.trigger(`private-user-${extensionRequest.providerId}`, "extension-approved", {
        extensionRequestId: extensionRequest.id,
        projectId: extensionRequest.projectId,
        deliverableTitle: extensionRequest.deliverable.title,
        newDueDate: extensionRequest.requestedDueDate.toISOString(),
      });
    }

    return NextResponse.json({
      success: true,
      extensionRequest: updatedRequest,
    });
  } catch (error: any) {
    console.error("Error approving extension request:", error);
    return NextResponse.json(
      { error: error.message || "Failed to approve extension request" },
      { status: 500 }
    );
  }
}

