import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface Notification {
  id: string;
  type: 'NEW_MATCH' | 'NEW_MESSAGE' | 'NEW_BOOKING' | 'SUPPORT_UPDATE' | 'PROFILE_UPDATE' | 'ADMIN_MESSAGE';
  title: string;
  message: string;
  status?: string;
  createdAt: string;
  isNew: boolean;
  isDismissed: boolean;
  data: any;
  redirectUrl?: string;
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Pagination
    const { searchParams } = new URL(request.url);
    const take = parseInt(searchParams.get("take") || "20", 10);

    // Get provider profile
    const providerProfile = await prisma.providerProfile.findUnique({
      where: { userId: session.user.id },
      select: { id: true, userId: true, user: { select: { name: true, email: true } } }
    });

    if (!providerProfile) {
      return NextResponse.json(
        { error: "Provider profile not found" },
        { status: 404 }
      );
    }

    // Get dismissed notifications
    const dismissedNotifications = await prisma.dismissedNotification.findMany({
      where: { userId: session.user.id },
      select: { notificationId: true }
    });
    const dismissedIds = new Set(dismissedNotifications.map(dn => dn.notificationId));

    // Parallelize queries with error handling
    let recentMatches: any[] = [];
    let recentMessages: any[] = [];
    let recentBookings: any[] = [];
    let supportQueries: any[] = [];

    try {
      [recentMatches, recentMessages, recentBookings, supportQueries] = await Promise.all([
        prisma.match.findMany({
          where: { 
            providerId: session.user.id, 
            createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } 
          },
          select: { 
            id: true, 
            clientId: true, 
            status: true, 
            createdAt: true, 
            client: { select: { name: true, email: true } } 
          },
          orderBy: { createdAt: 'desc' },
          take,
        }),
        prisma.message.findMany({
          where: { 
            OR: [ 
              { senderId: session.user.id }, 
              { receiverId: session.user.id } 
            ], 
            createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } 
          },
          select: { 
            id: true, 
            senderId: true, 
            receiverId: true, 
            createdAt: true, 
            sender: { select: { name: true, email: true } }, 
            receiver: { select: { name: true, email: true } } 
          },
          orderBy: { createdAt: 'desc' },
          take,
        }),
        prisma.booking.findMany({
          where: { 
            providerId: session.user.id, 
            createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } 
          },
          select: { 
            id: true, 
            consumerId: true, 
            status: true, 
            createdAt: true, 
            consumer: { select: { name: true, email: true } } 
          },
          orderBy: { createdAt: 'desc' },
          take,
        }),
        prisma.supportQuery.findMany({
          where: { 
            userId: session.user.id,
            createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
          },
          select: {
            id: true,
            subject: true,
            status: true,
            response: true,
            createdAt: true,
            updatedAt: true
          },
          orderBy: { createdAt: 'desc' },
          take,
        })
      ]);
    } catch (dbError) {
      console.error("Database query error:", dbError);
      // Continue with empty arrays if database queries fail
    }

    // Create notifications array
    const notifications: Notification[] = [];

    // Add new matches as notifications
    recentMatches.forEach(match => {
      const notificationId = `match-${match.id}`;
      if (dismissedIds.has(notificationId)) return; // Skip dismissed notifications
      
      const isNew = new Date(match.createdAt) > new Date(Date.now() - 24 * 60 * 60 * 1000);
      notifications.push({
        id: notificationId,
        type: 'NEW_MATCH',
        title: 'New Client Match',
        message: `You have a new match with ${match.client?.name || match.client?.email || 'a client'}`,
        status: match.status,
        createdAt: match.createdAt.toISOString(),
        isNew,
        isDismissed: false,
        redirectUrl: `/provider-dashboard/projects`,
        data: {
          matchId: match.id,
          clientId: match.clientId,
          clientName: match.client?.name || match.client?.email,
          clientEmail: match.client?.email
        }
      });
    });

    // Add new messages as notifications
    recentMessages.forEach(message => {
      const notificationId = `message-${message.id}`;
      if (dismissedIds.has(notificationId)) return; // Skip dismissed notifications
      
      const isNew = new Date(message.createdAt) > new Date(Date.now() - 2 * 60 * 60 * 1000);
      const isFromClient = message.senderId !== session.user.id;
      
      if (isFromClient) {
        notifications.push({
          id: notificationId,
          type: 'NEW_MESSAGE',
          title: 'New Message',
          message: `New message from ${message.sender?.name || message.sender?.email || 'a client'}`,
          createdAt: message.createdAt.toISOString(),
          isNew,
          isDismissed: false,
          redirectUrl: `/provider-dashboard/clients`,
          data: {
            messageId: message.id,
            senderId: message.senderId,
            senderName: message.sender?.name || message.sender?.email
          }
        });
      }
    });

    // Add new bookings as notifications
    recentBookings.forEach(booking => {
      const notificationId = `booking-${booking.id}`;
      if (dismissedIds.has(notificationId)) return; // Skip dismissed notifications
      
      const isNew = new Date(booking.createdAt) > new Date(Date.now() - 24 * 60 * 60 * 1000);
      notifications.push({
        id: notificationId,
        type: 'NEW_BOOKING',
        title: 'New Booking',
        message: `New booking from ${booking.consumer?.name || booking.consumer?.email || 'a client'}`,
        status: booking.status,
        createdAt: booking.createdAt.toISOString(),
        isNew,
        isDismissed: false,
        redirectUrl: `/provider-dashboard/calendar`,
        data: {
          bookingId: booking.id,
          clientId: booking.consumerId,
          clientName: booking.consumer?.name || booking.consumer?.email
        }
      });
    });

    // Add support query updates
    supportQueries.forEach(query => {
      const notificationId = `support-${query.id}`;
      if (dismissedIds.has(notificationId)) return; // Skip dismissed notifications
      
      const hasRecentResponse = query.response && 
        new Date(query.updatedAt) > new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      if (hasRecentResponse) {
        notifications.push({
          id: notificationId,
          type: 'SUPPORT_UPDATE',
          title: 'Support Update',
          message: `Response received for: ${query.subject}`,
          status: query.status,
          createdAt: query.updatedAt.toISOString(),
          isNew: true,
          isDismissed: false,
          redirectUrl: `/provider-dashboard/support`,
          data: {
            queryId: query.id,
            subject: query.subject,
            status: query.status
          }
        });
      }
    });

    // Add profile completion reminder if profile is incomplete
    if (providerProfile) {
      const profileCompletion = calculateProfileCompletion(providerProfile);
      if (profileCompletion < 80 && !dismissedIds.has('profile-incomplete')) {
        notifications.push({
          id: 'profile-incomplete',
          type: 'PROFILE_UPDATE',
          title: 'Complete Your Profile',
          message: `Your profile is ${profileCompletion}% complete. Complete it to get more matches.`,
          createdAt: new Date().toISOString(),
          isNew: true,
          isDismissed: false,
          redirectUrl: `/provider-dashboard/settings`,
          data: {
            completionPercentage: profileCompletion
          }
        });
      }
    }

    // Sort notifications by creation date (newest first)
    notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Get counts
    const newMatchesCount = recentMatches.filter(match => 
      new Date(match.createdAt) > new Date(Date.now() - 24 * 60 * 60 * 1000) &&
      !dismissedIds.has(`match-${match.id}`)
    ).length;

    const pendingMatchesCount = recentMatches.filter(match => 
      match.status === 'PENDING' && !dismissedIds.has(`match-${match.id}`)
    ).length;

    const unreadMessagesCount = recentMessages.filter(message => 
      message.receiverId === session.user.id && 
      new Date(message.createdAt) > new Date(Date.now() - 2 * 60 * 60 * 1000) &&
      !dismissedIds.has(`message-${message.id}`)
    ).length;

    return NextResponse.json({
      notifications: notifications.slice(0, 20), // Limit to 20 most recent
      counts: {
        newMatches: newMatchesCount,
        pendingMatches: pendingMatchesCount,
        unreadMessages: unreadMessagesCount,
        total: notifications.length
      }
    });

  } catch (error) {
    console.error("Error fetching provider notifications:", error);
    return NextResponse.json(
      { 
        error: "Failed to fetch notifications",
        notifications: [],
        counts: {
          newMatches: 0,
          pendingMatches: 0,
          unreadMessages: 0,
          total: 0
        }
      },
      { status: 500 }
    );
  }
}

// Helper function to calculate profile completion
function calculateProfileCompletion(profile: any): number {
  const requiredFields = [
    'bio', 'experience', 'expertise', 'location', 'industry', 
    'yearsOfExperience', 'cvUrl', 'videoUrl'
  ];
  
  let completedFields = 0;
  requiredFields.forEach(field => {
    if (profile[field] && 
        (typeof profile[field] === 'string' ? profile[field].trim() !== '' : 
         Array.isArray(profile[field]) ? profile[field].length > 0 : 
         profile[field] !== null && profile[field] !== undefined)) {
      completedFields++;
    }
  });
  
  return Math.round((completedFields / requiredFields.length) * 100);
}

// POST: Dismiss a notification
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { action, notificationId } = await request.json();

    if (action === 'dismiss' && notificationId) {
      // Store dismissed notification in database
      await prisma.dismissedNotification.upsert({
        where: {
          userId_notificationId: {
            userId: session.user.id,
            notificationId: notificationId
          }
        },
        update: {
          dismissedAt: new Date()
        },
        create: {
          userId: session.user.id,
          notificationId: notificationId
        }
      });

      return NextResponse.json({ success: true });
    }

    if (action === 'clear-all') {
      // Get all current notifications and mark them as dismissed
      const providerProfile = await prisma.providerProfile.findUnique({
        where: { userId: session.user.id }
      });

      if (providerProfile) {
        // Get all possible notification IDs for this user
        const [matches, messages, bookings, supportQueries] = await Promise.all([
          prisma.match.findMany({
            where: { providerId: session.user.id },
            select: { id: true }
          }),
          prisma.message.findMany({
            where: { 
              OR: [{ senderId: session.user.id }, { receiverId: session.user.id }]
            },
            select: { id: true }
          }),
          prisma.booking.findMany({
            where: { providerId: session.user.id },
            select: { id: true }
          }),
          prisma.supportQuery.findMany({
            where: { userId: session.user.id },
            select: { id: true }
          })
        ]);

        const notificationIds = [
          ...matches.map(m => `match-${m.id}`),
          ...messages.map(m => `message-${m.id}`),
          ...bookings.map(b => `booking-${b.id}`),
          ...supportQueries.map(s => `support-${s.id}`),
          'profile-incomplete'
        ];

        // Create dismissed notification records
        await prisma.dismissedNotification.createMany({
          data: notificationIds.map(id => ({
            userId: session.user.id,
            notificationId: id
          })),
          skipDuplicates: true
        });
      }

      return NextResponse.json({ success: true });
    }

    return NextResponse.json(
      { error: "Invalid action" },
      { status: 400 }
    );

  } catch (error) {
    console.error("Error handling notification action:", error);
    return NextResponse.json(
      { error: "Failed to process notification action" },
      { status: 500 }
    );
  }
} 