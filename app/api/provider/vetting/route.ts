import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if ((session.user as any).role !== "PROVIDER") {
      return NextResponse.json(
        { error: "Forbidden - User is not a provider" },
        { status: 403 }
      );
    }

    const userId = session.user.id;

    // Get comprehensive provider data
    const providerProfile = await prisma.providerProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            createdAt: true
          }
        }
      }
    });

    if (!providerProfile) {
      return NextResponse.json(
        { error: "Provider profile not found" },
        { status: 404 }
      );
    }

    // Get recent matches, messages, and bookings for comprehensive scoring
    const [recentMatches, recentMessages, recentBookings] = await Promise.all([
      prisma.match.findMany({
        where: { providerId: userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          client: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      }),
      prisma.message.findMany({
        where: { 
          OR: [
            { senderId: userId },
            { receiverId: userId }
          ]
        },
        orderBy: { createdAt: 'desc' },
        take: 100
      }),
      prisma.booking.findMany({
        where: { providerId: userId },
        orderBy: { createdAt: 'desc' },
        take: 20
      })
    ]);

    // Calculate comprehensive vet score using the same algorithm as dashboard
    const calculateVetScore = () => {
      // Profile Completeness (30%)
      const profileCompleteness = calculateProfileCompleteness();
      
      // Experience (20%)
      const experience = calculateExperience();
      
      // Responsiveness (20%)
      const responsiveness = calculateResponsiveness();
      
      // Client Feedback (15%) - based on match acceptance rate
      const clientFeedback = calculateClientSatisfaction();
      
      // Project Success (10%)
      const projectSuccess = calculateProjectSuccess();
      
      // Verification (5%)
      const verification = calculateVerification();

      // Check if user has any client interactions (matches or bookings)
      const hasClientInteractions = recentMatches.length > 0 || recentBookings.length > 0;
      
      let overall;
      if (hasClientInteractions) {
        // Full calculation when user has client interactions
        overall = Math.round(
          (profileCompleteness * 0.25) +
          (experience * 0.20) +
          (responsiveness * 0.20) +
          (clientFeedback * 0.15) +
          (projectSuccess * 0.15) +
          (verification * 0.05)
        );
      } else {
        // Adjusted calculation for new users without client interactions
        // Redistribute the client feedback and project success weights to other factors
        overall = Math.round(
          (profileCompleteness * 0.35) + // Increased from 25% to 35%
          (experience * 0.25) +          // Increased from 20% to 25%
          (responsiveness * 0.25) +      // Increased from 20% to 25%
          (verification * 0.15)          // Increased from 5% to 15%
        );
      }

      // Determine level
      let level = "Bronze";
      let nextLevel = { level: "Silver", pointsNeeded: 0 };
      
      if (overall >= 90) {
        level = "Diamond";
        nextLevel = { level: "Diamond", pointsNeeded: 0 };
      } else if (overall >= 80) {
        level = "Platinum";
        nextLevel = { level: "Diamond", pointsNeeded: 90 - overall };
      } else if (overall >= 70) {
        level = "Gold";
        nextLevel = { level: "Platinum", pointsNeeded: 80 - overall };
      } else if (overall >= 60) {
        level = "Silver";
        nextLevel = { level: "Gold", pointsNeeded: 70 - overall };
      } else {
        nextLevel = { level: "Silver", pointsNeeded: 60 - overall };
      }

      return {
        overall,
        breakdown: {
          profileCompleteness,
          experience,
          responsiveness,
          clientFeedback,
          projectSuccess,
          verification
        },
        level,
        nextLevel
      };
    };

    const calculateProfileCompleteness = () => {
      const requiredFields = [
        { field: 'bio', value: providerProfile.bio, weight: 15 },
        { field: 'expertise', value: providerProfile.expertise, weight: 15 },
        { field: 'location', value: providerProfile.location, weight: 10 },
        { field: 'coreCapability', value: providerProfile.coreCapability, weight: 15 },
        { field: 'positioningStatement', value: providerProfile.positioningStatement, weight: 10 },
        { field: 'mainDomain', value: providerProfile.mainDomain, weight: 10 },
        { field: 'subSpecialities', value: providerProfile.subSpecialities, weight: 10 },
        { field: 'industryExpertise', value: providerProfile.industryExpertise, weight: 10 },
        { field: 'rateRange', value: providerProfile.rateRange, weight: 5 }
      ];

      const optionalFields = [
        { field: 'videoUrl', value: providerProfile.videoUrl, weight: 5 },
        { field: 'cvContent', value: providerProfile.cvContent, weight: 5 },
        { field: 'experience', value: providerProfile.experience, weight: 5 },
        { field: 'socials', value: providerProfile.socials, weight: 5 },
      ];

      let totalScore = 0;
      let totalWeight = 0;

      // Calculate required fields score
      requiredFields.forEach(({ field, value, weight }) => {
        totalWeight += weight;
        if (value && (Array.isArray(value) ? value.length > 0 : value !== '')) {
          totalScore += weight;
        }
      });

      // Add bonus for optional fields
      optionalFields.forEach(({ field, value, weight }) => {
        if (value && (Array.isArray(value) ? value.length > 0 : value !== '')) {
          totalScore += weight;
        }
      });

      return Math.min(100, Math.round((totalScore / totalWeight) * 100));
    };

    const calculateExperience = () => {
      const fields = [providerProfile.experience];
      const completed = fields.filter(f => f && (Array.isArray(f) ? f.length > 0 : f !== '')).length;
      return Math.round((completed / fields.length) * 100);
    };

    const calculateResponsiveness = () => {
      if (recentMessages.length === 0) return 100; // No messages yet, assume good

      const responseTimes: number[] = [];
      const userMessages = recentMessages.filter(m => m.senderId === userId);
      
      userMessages.forEach(message => {
        const nextMessage = recentMessages.find(m => 
          m.receiverId === userId && 
          m.createdAt > message.createdAt &&
          new Date(m.createdAt).getTime() - new Date(message.createdAt).getTime() < 24 * 60 * 60 * 1000 // Within 24 hours
        );
        
        if (nextMessage) {
          const responseTime = new Date(nextMessage.createdAt).getTime() - new Date(message.createdAt).getTime();
          responseTimes.push(responseTime);
        }
      });

      if (responseTimes.length === 0) return 100;

      const avgResponseTime = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
      const avgHours = avgResponseTime / (1000 * 60 * 60);

      // Score based on response time: < 2 hours = 100, < 4 hours = 90, < 8 hours = 80, < 24 hours = 70, > 24 hours = 50
      if (avgHours <= 2) return 100;
      if (avgHours <= 4) return 90;
      if (avgHours <= 8) return 80;
      if (avgHours <= 24) return 70;
      return 50;
    };

    const calculateProjectSuccess = () => {
      if (recentBookings.length === 0) return 0; // No bookings yet, no data available

      const completedBookings = recentBookings.filter(booking => 
        booking.status === "COMPLETED"
      ).length;

      const successRate = (completedBookings / recentBookings.length) * 100;
      return Math.round(successRate);
    };

    const calculateClientSatisfaction = () => {
      if (recentMatches.length === 0) return 0; // No matches yet, no data available

      const acceptedMatches = recentMatches.filter(m => m.status === 'ACCEPTED').length;
      const totalMatches = recentMatches.length;
      
      return Math.round((acceptedMatches / totalMatches) * 100);
    };

    const calculateVerification = () => {
      let score = 0;
      
      if (providerProfile.isApproved) score += 50;
      if (providerProfile.cvContent) score += 25;
      if (providerProfile.videoUrl) score += 15;
      if (providerProfile.mobileNumber) score += 10;
      
      return Math.min(score, 100);
    };

    // Determine verification status
    const getVerificationStatus = () => {
      return {
        idVerified: providerProfile.isApproved || providerProfile.status === "APPROVED",
        backgroundChecked: providerProfile.isApproved || providerProfile.status === "APPROVED",
        skillsValidated: !!providerProfile.coreCapability && !!providerProfile.subSpecialities,
        referencesChecked: false, // Career highlights removed
        portfolioReviewed: false // Project details removed
      };
    };

    const vetScore = calculateVetScore();
    const verificationStatus = getVerificationStatus();

    return NextResponse.json({
      scores: {
        overall: vetScore.overall,
        profile: vetScore.breakdown.profileCompleteness,
        verification: vetScore.breakdown.verification,
        experience: vetScore.breakdown.experience,
        responsiveness: vetScore.breakdown.responsiveness,
        reviews: vetScore.breakdown.clientFeedback
      },
      breakdown: vetScore.breakdown,
      level: vetScore.level,
      nextLevel: vetScore.nextLevel,
      status: verificationStatus,
      vettingStep: providerProfile.vettingStep,
      isApproved: providerProfile.isApproved,
      profileStatus: providerProfile.status
    });

  } catch (error) {
    console.error("Error fetching vetting data:", error);
    return NextResponse.json(
      { error: "Failed to fetch vetting data" },
      { status: 500 }
    );
  }
} 