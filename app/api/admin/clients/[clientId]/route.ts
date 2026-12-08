import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ clientId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || (session.user as { role?: string })?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { clientId } = await params;

    const user = await prisma.user.findUnique({
      where: { id: clientId },
      include: {
        consumerProfile: true,
        clientRequirements: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const isClient =
      user.consumerProfile !== null || user.clientRequirements !== null;
    if (!isClient) {
      return NextResponse.json(
        { error: "User is not a client. Only clients can be deleted from this endpoint." },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      const userId = user.id;

      // Delete GatewayPayments for client's projects (before Project/Timesheet/Deliverable)
      const clientProjectIds = await tx.project.findMany({
        where: { clientId: userId },
        select: { id: true },
      });
      const projectIds = clientProjectIds.map((p) => p.id);

      if (projectIds.length > 0) {
        await tx.gatewayPayment.deleteMany({
          where: { projectId: { in: projectIds } },
        });
      }

      // Delete GatewayPayments for client's timesheets
      const clientTimesheets = await tx.timesheet.findMany({
        where: { clientId: userId },
        select: { id: true },
      });
      const timesheetIds = clientTimesheets.map((t) => t.id);
      if (timesheetIds.length > 0) {
        await tx.gatewayPayment.deleteMany({
          where: { timesheetId: { in: timesheetIds } },
        });
      }

      // Delete ExtensionRequests where client is involved
      await tx.extensionRequest.deleteMany({
        where: { clientId: userId },
      });

      // Delete Worksheets for client
      await tx.worksheet.deleteMany({
        where: { clientId: userId },
      });

      // Delete Timesheets for client
      await tx.timesheet.deleteMany({
        where: { clientId: userId },
      });

      // Delete Messages (sender or receiver)
      await tx.message.deleteMany({
        where: {
          OR: [{ senderId: userId }, { receiverId: userId }],
        },
      });

      // Delete ChatFiles (sender or receiver)
      await tx.chatFile.deleteMany({
        where: {
          OR: [{ senderId: userId }, { receiverId: userId }],
        },
      });

      // Delete Conversations (client or expert)
      await tx.conversation.deleteMany({
        where: {
          OR: [{ clientId: userId }, { expertId: userId }],
        },
      });

      // Delete Project-related records (Feedback, SecurityPayment) then Project
      await tx.feedback.deleteMany({
        where: { clientId: userId },
      });
      if (projectIds.length > 0) {
        await tx.securityPayment.deleteMany({
          where: { projectId: { in: projectIds } },
        });
      }
      await tx.project.deleteMany({
        where: { clientId: userId },
      });

      // Delete ClientProject
      await tx.clientProject.deleteMany({
        where: { clientId: userId },
      });

      // Delete Matches
      await tx.match.deleteMany({
        where: { clientId: userId },
      });

      // Delete ProjectProposals
      await tx.projectProposal.deleteMany({
        where: { clientId: userId },
      });

      // Delete Payments (consumer)
      await tx.payment.deleteMany({
        where: { consumerId: userId },
      });

      // Delete Bookings (consumer)
      await tx.booking.deleteMany({
        where: { consumerId: userId },
      });

      // Delete SupportQueries
      await tx.supportQuery.deleteMany({
        where: { userId },
      });

      // Delete ClientNotifications (has onDelete Cascade but delete explicitly for clarity)
      await tx.clientNotification.deleteMany({
        where: { clientId: userId },
      });

      // Delete SavedExperts (consumer)
      await tx.savedExpert.deleteMany({
        where: { consumerId: userId },
      });

      // Delete CalendarBookings (client)
      await tx.calendarBooking.deleteMany({
        where: { clientId: userId },
      });

      // Delete Notifications
      await tx.notification.deleteMany({
        where: { userId },
      });

      // Delete ConsumerProfile (cascades to ConsumerRequirements)
      if (user.consumerProfile) {
        await tx.consumerProfile.delete({
          where: { id: user.consumerProfile.id },
        });
      }

      // Delete ClientRequirements
      if (user.clientRequirements) {
        await tx.clientRequirements.delete({
          where: { id: user.clientRequirements.id },
        });
      }

      // Delete MatchmakingRequests
      await tx.matchmakingRequest.deleteMany({
        where: { userId },
      });

      // Delete SavedMatches
      await tx.savedMatch.deleteMany({
        where: { clientId: userId },
      });

      // Delete Jobs (client's posted jobs) - JobApplications reference Job
      const clientJobIds = await tx.job.findMany({
        where: { clientId: userId },
        select: { id: true },
      });
      const jobIds = clientJobIds.map((j) => j.id);
      if (jobIds.length > 0) {
        await tx.jobApplication.deleteMany({
          where: { jobId: { in: jobIds } },
        });
        await tx.job.deleteMany({
          where: { clientId: userId },
        });
      }

      // Finally delete the User
      await tx.user.delete({
        where: { id: userId },
      });
    });

    return NextResponse.json({
      success: true,
      message: "Client deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting client:", error);
    const message =
      error instanceof Error ? error.message : "Failed to delete client";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
