import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    // Check if user is authenticated and is an admin
    const session = await getServerSession(authOptions);
    
    if (!session?.user || (session.user as any)?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Fetch all jobs with client information
    const jobs = await prisma.job.findMany({
      include: {
        applications: {
          select: {
            id: true,
            status: true,
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    // Fetch client information for each job
    const jobsWithClients = await Promise.all(
      jobs.map(async (job) => {
        const client = await prisma.user.findUnique({
          where: { id: job.clientId },
          select: {
            id: true,
            name: true,
            email: true,
          }
        });

        return {
          ...job,
          client: client || {
            id: job.clientId,
            name: null,
            email: "Unknown",
          },
          applicationCount: job.applications.length,
        };
      })
    );

    return NextResponse.json(jobsWithClients);
  } catch (error) {
    console.error("Error fetching jobs:", error);
    return NextResponse.json(
      { error: "Failed to fetch jobs" },
      { status: 500 }
    );
  }
}

