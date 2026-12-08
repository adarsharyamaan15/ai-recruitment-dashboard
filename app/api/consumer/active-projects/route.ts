import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const projects = await prisma.project.findMany({
      where: {
        clientId: session.user.id,
        status: { in: ['IN_PROGRESS', 'COMPLETED'] },
        // Exclude client-as-expert placeholder projects created before an expert is matched
        NOT: {
          providerId: session.user.id,
        },
      },
      include: {
        provider: {
          select: {
            id: true,
            name: true,
            email: true,
            providerProfile: { select: { profileImageUrl: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
    });

    const transformed = projects.map((p: any) => ({
      id: p.id,
      providerId: p.providerId,
      providerName: p.provider?.name || 'Expert',
      providerEmail: p.provider?.email || '',
      providerImage: p.provider?.providerProfile?.profileImageUrl || null,
      title: p.title,
      description: p.description,
      status: p.status,
      startDate: p.startDate ? p.startDate.toISOString() : null,
      endDate: p.endDate ? p.endDate.toISOString() : null,
      budget: p.budget,
      progress: p.progress,
    }));

    return NextResponse.json({ projects: transformed });
  } catch (e) {
    console.error('consumer active projects error', e);
    return NextResponse.json({ error: 'Failed to load projects' }, { status: 500 });
  }
}


