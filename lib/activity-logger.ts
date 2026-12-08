import { prisma } from "@/lib/prisma";
import { ActivityType } from "@prisma/client";

interface LogActivityParams {
  userId: string;
  activityType: ActivityType;
  title: string;
  description?: string;
  metadata?: Record<string, any>;
}

export async function logActivity({
  userId,
  activityType,
  title,
  description,
  metadata
}: LogActivityParams) {
  try {
    await prisma.activityLog.create({
      data: {
        userId,
        activityType,
        title,
        description,
        metadata: metadata ? JSON.stringify(metadata) : undefined,
      },
    });
  } catch (error) {
    console.error("Failed to log activity:", error);
    // Don't throw error to avoid breaking the main flow
  }
}

// Helper functions for common activities
export async function logMessageSent(userId: string, expertName: string, messageContent: string) {
  await logActivity({
    userId,
    activityType: "MESSAGE_SENT",
    title: `Sent a message to ${expertName}`,
    description: messageContent.substring(0, 100) + (messageContent.length > 100 ? "..." : ""),
    metadata: { expertName, messageLength: messageContent.length }
  });
}

export async function logJobDraftSaved(userId: string, jobTitle: string) {
  await logActivity({
    userId,
    activityType: "JOB_DRAFT_SAVED",
    title: "Saved job draft",
    description: `Draft saved for: ${jobTitle}`,
    metadata: { jobTitle }
  });
}

export async function logJobPosted(userId: string, jobTitle: string, jobId: string) {
  await logActivity({
    userId,
    activityType: "JOB_POSTED",
    title: "Posted a new job",
    description: `Job posted: ${jobTitle}`,
    metadata: { jobTitle, jobId }
  });
}

export async function logProjectCreated(userId: string, projectTitle: string, projectId: string) {
  await logActivity({
    userId,
    activityType: "PROJECT_CREATED",
    title: "Created a new project",
    description: `Project created: ${projectTitle}`,
    metadata: { projectTitle, projectId }
  });
}

export async function logAIMatchmakingRun(userId: string, matchesFound: number) {
  await logActivity({
    userId,
    activityType: "AI_MATCHMAKING_RUN",
    title: "Ran AI matchmaking",
    description: `Found ${matchesFound} potential matches`,
    metadata: { matchesFound }
  });
}

export async function logExpertViewed(userId: string, expertName: string, expertId: string) {
  await logActivity({
    userId,
    activityType: "EXPERT_VIEWED",
    title: `Viewed expert profile`,
    description: `Viewed profile of ${expertName}`,
    metadata: { expertName, expertId }
  });
}

export async function logJobApplicationSubmitted(userId: string, jobTitle: string, jobId: string) {
  await logActivity({
    userId,
    activityType: "JOB_APPLICATION_SUBMITTED",
    title: "Applied to a job",
    description: `Applied to: ${jobTitle}`,
    metadata: { jobTitle, jobId }
  });
}
