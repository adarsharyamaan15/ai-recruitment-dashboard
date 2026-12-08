import { NextRequest, NextResponse } from 'next/server';
import { AIMatchmaking } from '@/lib/ai-matchmaking';
import { prisma } from '@/lib/prisma';
import { z } from "zod";

const matchmakingSchema = z.object({
  requirements: z.string(),
  projectDetails: z.string(),
  timeline: z.string(),
  budgetRange: z.string(),
  domains: z.array(z.string()),
  subdomains: z.record(z.string(), z.array(z.string())),
  subdomainLevels: z.record(z.string(), z.record(z.string(), z.string())).optional(),
  expertiseLevel: z.enum(["JUNIOR", "MID", "SENIOR"]),
  startDate: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { requirements, limit = 4 } = body || {};

    // Anonymous intake pre-signup: pick a pseudo clientId placeholder
    const clientId = 'anonymous';

    const matches = await AIMatchmaking.findMatches(clientId as any, {
      projectType: requirements?.serviceType || 'consulting',
      projectDescription: requirements?.projectDescription || '',
      expertise: requirements?.domain || 'general',
      skills: [],
      specialities: [],
      industry: Array.isArray(requirements?.industry) ? requirements.industry : [],
      tools: [],
      budget: { min: 0, max: 1000000, currency: 'USD' },
      timeline: 'flexible',
      location: 'remote',
    }, limit);

    // Hydrate minimal expert card info for UI
    const expertUsers = await prisma.user.findMany({
      where: { id: { in: matches.map(m => m.providerId) } },
      include: { providerProfile: true },
    });

    const experts = matches.map(m => {
      const u = expertUsers.find(e => e.id === m.providerId) as any;
      return {
        id: m.providerId,
        name: u?.name || 'Expert',
        title: u?.providerProfile?.coreCapability || u?.providerProfile?.expertise || 'Expert',
        description: u?.providerProfile?.bio || 'Verified expert',
        achievements: (u?.providerProfile?.industry || []).slice(0, 2),
        imageUrl: u?.providerProfile?.profileImageUrl || u?.image || '/images/person1.png',
        match: Math.round((m.breakdown.total || m.score) * 100),
      };
    }).slice(0, limit);

    return NextResponse.json({ experts });
  } catch (e) {
    console.error('anonymous ai-matchmaking error', e);
    return NextResponse.json({ error: 'Failed to get matches' }, { status: 500 });
  }
}