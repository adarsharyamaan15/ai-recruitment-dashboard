import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface ProfileMetrics {
  profileCompletion: {
    percentage: number;
    completedFields: number;
    totalFields: number;
    missingFields: string[];
    details: {
      basicInfo: number;
      professionalInfo: number;
      experience: number;
      socials: number;
      documents: number;
    };
  };
  profileBoost: {
    score: number;
    factors: {
      profileCompleteness: number;
      videoIntroduction: number;
      portfolio: number;
      testimonials: number;
      certifications: number;
      socialProof: number;
    };
    recommendations: string[];
  };
  profileHealth: {
    score: number;
    factors: {
      responseTime: number;
      clientSatisfaction: number;
      projectCompletion: number;
      communication: number;
      professionalism: number;
      reliability: number;
    };
    trends: {
      responseTime: 'improving' | 'stable' | 'declining';
      clientSatisfaction: 'improving' | 'stable' | 'declining';
      projectCompletion: 'improving' | 'stable' | 'declining';
    };
    issues: string[];
  };
  vetScore: {
    overall: number;
    breakdown: {
      profileCompleteness: number;
      experience: number;
      responsiveness: number;
      clientFeedback: number;
      projectSuccess: number;
      verification: number;
    };
    level: 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond';
    nextLevel: {
      level: 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond';
      pointsNeeded: number;
    };
  };
}

export async function GET(request: NextRequest) {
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

    // Fetch provider profile with all related data
    const providerProfile = await prisma.providerProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
            updatedAt: true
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

    // Fetch recent matches and interactions
    const recentMatches = await prisma.match.findMany({
      where: { providerId: userId },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    // Fetch recent messages for responsiveness calculation
    const recentMessages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: userId },
          { receiverId: userId }
        ]
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    // Fetch recent projects/bookings
    const recentBookings = await prisma.booking.findMany({
      where: { providerId: userId },
      orderBy: { createdAt: 'desc' },
      take: 20
    });

    // Calculate Profile Completion
    const calculateProfileCompletion = (): ProfileMetrics['profileCompletion'] => {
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
      const missingFields: string[] = [];

      // Calculate required fields score
      requiredFields.forEach(({ field, value, weight }) => {
        totalWeight += weight;
        if (value && (Array.isArray(value) ? value.length > 0 : value !== '')) {
          totalScore += weight;
        } else {
          missingFields.push(field);
        }
      });

      // Add bonus for optional fields
      optionalFields.forEach(({ field, value, weight }) => {
        if (value && (Array.isArray(value) ? value.length > 0 : value !== '')) {
          totalScore += weight;
        }
      });

      const percentage = Math.min(100, Math.round((totalScore / totalWeight) * 100));

      return {
        percentage,
        completedFields: requiredFields.filter(f => f.value && (Array.isArray(f.value) ? f.value.length > 0 : f.value !== '')).length,
        totalFields: requiredFields.length,
        missingFields,
        details: {
          basicInfo: calculateBasicInfoScore(),
          professionalInfo: calculateProfessionalInfoScore(),
          experience: calculateExperienceScore(),
          socials: calculateSocialsScore(),
          documents: calculateDocumentsScore()
        }
      };
    };

    const calculateBasicInfoScore = () => {
      const fields = [providerProfile.bio, providerProfile.location, providerProfile.expertise];
      const completed = fields.filter(f => f && f !== '').length;
      return Math.round((completed / fields.length) * 100);
    };

    const calculateProfessionalInfoScore = () => {
      const fields = [
        providerProfile.coreCapability,
        providerProfile.positioningStatement,
        providerProfile.mainDomain,
        providerProfile.subSpecialities,
        providerProfile.industryExpertise
      ];
      const completed = fields.filter(f => f && (Array.isArray(f) ? f.length > 0 : f !== '')).length;
      return Math.round((completed / fields.length) * 100);
    };

    const calculateExperienceScore = () => {
      const fields = [providerProfile.experience];
      const completed = fields.filter(f => f && (Array.isArray(f) ? f.length > 0 : f !== '')).length;
      return Math.round((completed / fields.length) * 100);
    };

    const calculateSocialsScore = () => {
      return providerProfile.socials && Array.isArray(providerProfile.socials) && providerProfile.socials.length > 0 ? 100 : 0;
    };

    const calculateDocumentsScore = () => {
      const fields = [providerProfile.videoUrl, providerProfile.cvContent];
      const completed = fields.filter(f => f && f !== '').length;
      return Math.round((completed / fields.length) * 100);
    };

    // Calculate Profile Boost
    const calculateProfileBoost = (): ProfileMetrics['profileBoost'] => {
      const factors = {
        profileCompleteness: calculateProfileCompletion().percentage,
        videoIntroduction: providerProfile.videoUrl ? 100 : 0,
        portfolio: 0, // Portfolio feature removed
        testimonials: 0, // Will be implemented with review system
        certifications: 0, // Will be implemented with certification system
        socialProof: providerProfile.socials && Array.isArray(providerProfile.socials) && providerProfile.socials.length > 0 ? 100 : 0
      };

      const score = Math.round(
        (factors.profileCompleteness * 0.4) +
        (factors.videoIntroduction * 0.2) +
        (factors.portfolio * 0.2) +
        (factors.testimonials * 0.1) +
        (factors.certifications * 0.05) +
        (factors.socialProof * 0.05)
      );

      const recommendations = [];
      if (factors.profileCompleteness < 80) {
        recommendations.push("Complete your profile to increase visibility");
      }
      if (factors.videoIntroduction === 0) {
        recommendations.push("Add a video introduction to stand out");
      }
      if (factors.portfolio === 0) {
        recommendations.push("Showcase your work with a portfolio");
      }
      if (factors.socialProof === 0) {
        recommendations.push("Add social media links for credibility");
      }

      return {
        score,
        factors,
        recommendations
      };
    };

    // Calculate Profile Health
    const calculateProfileHealth = (): ProfileMetrics['profileHealth'] => {
      // Calculate response time (average time to respond to messages)
      const responseTime = calculateResponseTime();
      
      // Calculate client satisfaction (based on match acceptance rate)
      const clientSatisfaction = calculateClientSatisfaction();
      
      // Calculate project completion rate
      const projectCompletion = calculateProjectCompletion();
      
      // Calculate communication quality
      const communication = calculateCommunicationQuality();
      
      // Calculate professionalism (based on profile completeness and consistency)
      const professionalism = calculateProfessionalism();
      
      // Calculate reliability (based on booking completion and on-time delivery)
      const reliability = calculateReliability();

      const factors = {
        responseTime,
        clientSatisfaction,
        projectCompletion,
        communication,
        professionalism,
        reliability
      };

      const score = Math.round(
        (factors.responseTime * 0.25) +
        (factors.clientSatisfaction * 0.25) +
        (factors.projectCompletion * 0.2) +
        (factors.communication * 0.15) +
        (factors.professionalism * 0.1) +
        (factors.reliability * 0.05)
      );

      const issues = [];
      if (factors.responseTime < 70) {
        issues.push("Improve response time to client messages");
      }
      if (factors.clientSatisfaction < 70) {
        issues.push("Focus on client satisfaction and match acceptance");
      }
      if (factors.projectCompletion < 80) {
        issues.push("Ensure timely project completion");
      }

      return {
        score,
        factors,
        trends: {
          responseTime: 'stable',
          clientSatisfaction: 'stable',
          projectCompletion: 'stable'
        },
        issues
      };
    };

    const calculateResponseTime = () => {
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

    const calculateClientSatisfaction = () => {
      if (recentMatches.length === 0) return 0; // No matches yet, no data available

      const acceptedMatches = recentMatches.filter(m => m.status === 'ACCEPTED').length;
      const totalMatches = recentMatches.length;
      
      return Math.round((acceptedMatches / totalMatches) * 100);
    };

    const calculateProjectCompletion = () => {
      if (recentBookings.length === 0) return 0; // No bookings yet, no data available

      const completedBookings = recentBookings.filter(b => b.status === 'COMPLETED').length;
      const totalBookings = recentBookings.length;
      
      return Math.round((completedBookings / totalBookings) * 100);
    };

    const calculateCommunicationQuality = () => {
      // Based on message frequency and engagement
      const messageCount = recentMessages.length;
      const daysSinceFirstMessage = recentMessages.length > 0 ? 
        (Date.now() - new Date(recentMessages[recentMessages.length - 1].createdAt).getTime()) / (1000 * 60 * 60 * 24) : 30;
      
      const messagesPerDay = messageCount / Math.max(daysSinceFirstMessage, 1);
      
      if (messagesPerDay >= 2) return 100;
      if (messagesPerDay >= 1) return 90;
      if (messagesPerDay >= 0.5) return 80;
      if (messagesPerDay >= 0.2) return 70;
      return 60;
    };

    const calculateProfessionalism = () => {
      const profileCompletion = calculateProfileCompletion().percentage;
      const hasVideo = providerProfile.videoUrl ? 100 : 0;
      const hasCV = providerProfile.cvContent ? 100 : 0;
      
      return Math.round((profileCompletion * 0.6) + (hasVideo * 0.2) + (hasCV * 0.2));
    };

    const calculateReliability = () => {
      if (recentBookings.length === 0) return 100;

      const onTimeBookings = recentBookings.filter(b => {
        if (b.status !== 'COMPLETED') return true;
        // Check if completed on time (simplified logic)
        return true;
      }).length;
      
      return Math.round((onTimeBookings / recentBookings.length) * 100);
    };

    // Calculate Vet Score
    const calculateVetScore = (): ProfileMetrics['vetScore'] => {
      const profileCompletion = calculateProfileCompletion().percentage;
      const experience = calculateExperienceScore();
      const responsiveness = calculateResponseTime();
      const clientFeedback = calculateClientSatisfaction();
      const projectSuccess = calculateProjectCompletion();
      const verification = providerProfile.isApproved ? 100 : 50;

      const breakdown = {
        profileCompleteness: profileCompletion,
        experience,
        responsiveness,
        clientFeedback,
        projectSuccess,
        verification
      };

      // Check if user has any client interactions (matches or bookings)
      const hasClientInteractions = recentMatches.length > 0 || recentBookings.length > 0;
      
      let overall;
      if (hasClientInteractions) {
        // Full calculation when user has client interactions
        overall = Math.round(
          (breakdown.profileCompleteness * 0.25) +
          (breakdown.experience * 0.2) +
          (breakdown.responsiveness * 0.2) +
          (breakdown.clientFeedback * 0.15) +
          (breakdown.projectSuccess * 0.15) +
          (breakdown.verification * 0.05)
        );
      } else {
        // Adjusted calculation for new users without client interactions
        // Redistribute the client feedback and project success weights to other factors
        overall = Math.round(
          (breakdown.profileCompleteness * 0.35) + // Increased from 25% to 35%
          (breakdown.experience * 0.25) +          // Increased from 20% to 25%
          (breakdown.responsiveness * 0.25) +      // Increased from 20% to 25%
          (breakdown.verification * 0.15)          // Increased from 5% to 15%
        );
      }

      // Determine level
      let level: 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond';
      let nextLevel: { level: 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond'; pointsNeeded: number };

      if (overall >= 90) {
        level = 'Diamond';
        nextLevel = { level: 'Diamond', pointsNeeded: 0 };
      } else if (overall >= 80) {
        level = 'Platinum';
        nextLevel = { level: 'Diamond', pointsNeeded: 90 - overall };
      } else if (overall >= 70) {
        level = 'Gold';
        nextLevel = { level: 'Platinum', pointsNeeded: 80 - overall };
      } else if (overall >= 60) {
        level = 'Silver';
        nextLevel = { level: 'Gold', pointsNeeded: 70 - overall };
      } else {
        level = 'Bronze';
        nextLevel = { level: 'Silver', pointsNeeded: 60 - overall };
      }

      return {
        overall,
        breakdown,
        level,
        nextLevel
      };
    };

    const metrics: ProfileMetrics = {
      profileCompletion: calculateProfileCompletion(),
      profileBoost: calculateProfileBoost(),
      profileHealth: calculateProfileHealth(),
      vetScore: calculateVetScore()
    };

    return NextResponse.json(metrics);

  } catch (error) {
    console.error("Error calculating dashboard metrics:", error);
    return NextResponse.json(
      { error: "Failed to calculate dashboard metrics" },
      { status: 500 }
    );
  }
} 