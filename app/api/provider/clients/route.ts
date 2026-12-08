import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { formatMessagePreview } from "@/lib/message-preview";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || (session.user as any).role !== "PROVIDER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get all unique clients (users who have exchanged messages with the provider)
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: session.user.id },
          { receiverId: session.user.id },
        ],
      },
      select: {
        sender: { 
          select: { 
            id: true, 
            name: true, 
            email: true,
            phone: true
          } 
        },
        receiver: { 
          select: { 
            id: true, 
            name: true, 
            email: true,
            phone: true
          } 
        },
        senderId: true,
        receiverId: true,
        content: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    // Get projects for the provider
    const projects = await prisma.project.findMany({
      where: {
        providerId: session.user.id,
      },
      select: {
        id: true,
        title: true,
        budget: true,
        status: true,
        clientId: true,
        client: {
          select: {
            id: true,
            name: true,
          }
        }
      }
    });

    // Process messages to get unique clients with their last message
    const clientMap = new Map<
      string,
      {
        id: string;
        name: string | null;
        email: string | null;
        phone: string | null;
        location: string | null;
        lastMessage: string;
        lastMessageTime: Date | string;
        unreadCount: number;
        projectTitle?: string | null;
        projectBudget?: number | null;
        projectStatus?: string | null;
        projectId: string | null;
        sharedFiles: Array<{
          id: string;
          name: string;
          size: string;
          uploadedAt: string;
          type: string;
        }>;
        upcomingMeetings: Array<{
          id: string;
          title: string;
          date: string;
          time: string;
        }>;
      }
    >();

    messages.forEach((message: (typeof messages)[number]) => {
      const client = message.senderId === session.user.id
        ? message.receiver
        : message.sender;
      
      if (!clientMap.has(client.id)) {
        // Find project for this client
        const project = projects.find(
          (p: (typeof projects)[number]) => p.clientId === client.id
        );
        
        clientMap.set(client.id, {
          id: client.id,
          name: client.name,
          email: client.email,
          phone: client.phone,
          location: null, // Location not available in ConsumerProfile
          lastMessage: formatMessagePreview(message.content, (message as any).type || undefined),
          lastMessageTime: message.createdAt,
          unreadCount: 0, // TODO: Implement unread message count
          projectTitle: project?.title,
          projectBudget: project?.budget,
          projectStatus: project?.status,
          projectId: project?.id || null,
          // Mock data for now - these would come from actual file/meeting systems
          sharedFiles: [
            {
              id: "1",
              name: "Project Requirements.pdf",
              size: "2.4 MB",
              uploadedAt: "2 days ago",
              type: "pdf"
            },
            {
              id: "2", 
              name: "Design Mockups.zip",
              size: "15.7 MB",
              uploadedAt: "1 week ago",
              type: "zip"
            }
          ],
          upcomingMeetings: [
            {
              id: "1",
              title: "Project Kickoff",
              date: "2024-01-15",
              time: "10:00 AM"
            },
            {
              id: "2",
              title: "Design Review",
              date: "2024-01-20", 
              time: "2:00 PM"
            }
          ]
        });
      }
    });

    // Convert map to array and sort by last message time
    const clients = Array.from(clientMap.values()).sort(
      (a, b) => new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime()
    );

    return NextResponse.json(clients);
  } catch (error) {
    console.error("Error fetching clients:", error);
    return NextResponse.json({ error: "Failed to fetch clients" }, { status: 500 });
  }
} 