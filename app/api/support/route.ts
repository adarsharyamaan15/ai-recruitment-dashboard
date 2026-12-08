import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { sendSupportQueryAlert } from "@/lib/support-alerts";

const supportQuerySchema = z.object({
  subject: z.string().min(1, "Subject is required"),
  message: z.string().min(1, "Message is required"),
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized - Please sign in" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = supportQuerySchema.parse(body);

    const query = await prisma.supportQuery.create({
      data: {
        userId: session.user.id,
        subject: validatedData.subject,
        message: validatedData.message,
      },
    });

    // Send support alert email
    try {
      await sendSupportQueryAlert({
        userName: session.user.name || "Unknown User",
        userEmail: session.user.email || "unknown@example.com",
        subject: validatedData.subject,
        message: validatedData.message,
        queryId: query.id,
        submittedDate: query.createdAt,
      });
    } catch (alertError) {
      // Don't fail the support query creation if alert fails
      console.error("Failed to send support query alert:", alertError);
    }

    return NextResponse.json(query);
  } catch (error) {
    console.error("Error creating support query:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", errors: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 