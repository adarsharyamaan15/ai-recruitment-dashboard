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

    // Fetch all clients who have gone through the client-side flow
    // (either have a consumer profile or client requirements)
    const clients = await prisma.user.findMany({
      where: {
        OR: [
          {
            consumerProfile: {
              isNot: null,
            },
          },
          {
            clientRequirements: {
              isNot: null,
            },
          },
        ],
      },
      include: {
        consumerProfile: {
          include: {
            requirements: true
          }
        },
        clientRequirements: true,
        ownedProjects: {
          select: {
            id: true,
            title: true,
            createdAt: true
          }
        },
        clientMatches: {
          select: {
            id: true,
            status: true,
            createdAt: true,
            provider: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        },
        clientProjects: {
          select: {
            id: true,
            title: true,
            createdAt: true
          }
        },
        _count: {
          select: {
            clientMatches: true,
            clientProjects: true,
            ownedProjects: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    // Transform the data to include relevant information
    const transformedClients = clients.map(client => ({
      id: client.id,
      name: client.name,
      email: client.email,
      phone: client.phone,
      createdAt: client.createdAt,
      lastLoginAt: client.lastLoginAt,
      lastActiveAt: client.lastActiveAt,
      profile: {
        needs: client.consumerProfile?.needs,
        onboarded: client.consumerProfile?.onboarded,
        createdAt: client.consumerProfile?.createdAt,
        requirements: client.consumerProfile?.requirements
      },
      requirements: client.clientRequirements,
      stats: {
        totalMatches: client._count.clientMatches,
        totalProjects: client._count.clientProjects,
        totalOwnedProjects: client._count.ownedProjects
      },
      recentMatches: client.clientMatches.slice(0, 3),
      recentProjects: client.clientProjects.slice(0, 3)
    }));

    return NextResponse.json(transformedClients);

  } catch (error) {
    console.error("Error fetching clients:", error);
    return NextResponse.json(
      { error: "Failed to fetch clients" },
      { status: 500 }
    );
  }
}
