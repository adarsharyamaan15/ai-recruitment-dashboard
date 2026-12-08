import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    // Get recent activities from ActivityLog
    const recentActivities = await prisma.activityLog.findMany({
      where: {
        userId: userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 20,
    });


    // Format activities for the frontend
    const formattedActivities = recentActivities.map(activity => {
      let icon = "📝"; // Default icon
      let color = "blue";
      
      // Set appropriate icons and colors based on activity type
      switch (activity.activityType) {
        case "MESSAGE_SENT":
          icon = "💬";
          color = "green";
          break;
        case "MESSAGE_RECEIVED":
          icon = "📨";
          color = "blue";
          break;
        case "JOB_DRAFT_SAVED":
          icon = "💾";
          color = "yellow";
          break;
        case "JOB_POSTED":
          icon = "📋";
          color = "green";
          break;
        case "PROJECT_CREATED":
          icon = "🚀";
          color = "purple";
          break;
        case "AI_MATCHMAKING_RUN":
          icon = "🤖";
          color = "indigo";
          break;
        case "EXPERT_VIEWED":
          icon = "👤";
          color = "gray";
          break;
        case "JOB_APPLICATION_SUBMITTED":
          icon = "📝";
          color = "orange";
          break;
        case "MATCH_CREATED":
          icon = "💝";
          color = "pink";
          break;
        case "BOOKING_CREATED":
          icon = "📅";
          color = "teal";
          break;
        case "PAYMENT_MADE":
          icon = "💳";
          color = "green";
          break;
        case "PROFILE_UPDATED":
          icon = "⚙️";
          color = "gray";
          break;
        case "TIMESHEET_SUBMITTED":
          icon = "⏰";
          color = "orange";
          break;
        case "FILE_SHARED":
          icon = "📎";
          color = "blue";
          break;
      }

      return {
        id: activity.id,
        type: activity.activityType.toLowerCase(),
        title: activity.title,
        description: activity.description,
        timestamp: activity.createdAt,
        icon,
        color,
        metadata: activity.metadata ? JSON.parse(activity.metadata as string) : null,
      };
    });

    return NextResponse.json({
      activities: formattedActivities,
      count: formattedActivities.length,
    });
  } catch (error) {
    console.error("Error fetching recent activity:", error);
    return NextResponse.json(
      { error: "Failed to fetch recent activity" },
      { status: 500 }
    );
  }
}