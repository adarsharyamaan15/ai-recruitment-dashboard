import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || (session.user as any).role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get('scope') || 'all';
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    const where: any = {};
    if (scope !== 'all') where.status = scope.toUpperCase();
    if (from || to) {
      where.createdAt = {};
      if (from) where.createdAt.gte = new Date(from);
      if (to) where.createdAt.lte = new Date(to + 'T23:59:59.999Z');
    }

    const payments = await prisma.gatewayPayment.findMany({ 
      where, 
      orderBy: { createdAt: 'desc' }, 
      include: { 
        deliverable: true, 
        timesheet: {
          include: {
            provider: { select: { id: true, name: true, email: true, uniqueId: true } },
            client: { select: { id: true, name: true, email: true, uniqueId: true } },
          }
        },
        project: { select: { id: true, title: true } },
        transfers: true,
      } 
    });

    // Fetch security payments (advance payments)
    const securityPaymentWhere: any = {};
    if (scope !== 'all') securityPaymentWhere.status = scope.toUpperCase();
    if (from || to) {
      securityPaymentWhere.createdAt = {};
      if (from) securityPaymentWhere.createdAt.gte = new Date(from);
      if (to) securityPaymentWhere.createdAt.lte = new Date(to + 'T23:59:59.999Z');
    }
    
    const securityPayments = await prisma.securityPayment.findMany({
      where: securityPaymentWhere,
      orderBy: { createdAt: 'desc' },
      include: {
        project: {
          select: {
            id: true,
            title: true,
            clientId: true,
            providerId: true,
            client: { select: { id: true, name: true, email: true, uniqueId: true } },
            provider: { select: { id: true, name: true, email: true, uniqueId: true } },
          }
        }
      }
    });

    // Enrich with ExpertBanking KYC/PAN statuses in bulk to avoid N+1
    // Get provider IDs from both regular payments and security payments
    const providerIdsFromPayments = Array.from(
      new Set(
        payments
          .map(p => p.timesheet?.provider?.id)
          .filter((id): id is string => Boolean(id))
      )
    );
    const providerIdsFromSecurity = Array.from(
      new Set(
        securityPayments
          .map(sp => sp.project?.providerId)
          .filter((id): id is string => Boolean(id))
      )
    );
    const allProviderIds = Array.from(new Set([...providerIdsFromPayments, ...providerIdsFromSecurity]));
    
    const expertBankings = allProviderIds.length
      ? await prisma.expertBanking.findMany({
          where: { userId: { in: allProviderIds } },
          select: { userId: true, kycStatus: true, panStatus: true },
        })
      : [];
    const userIdToBank = new Map(expertBankings.map(b => [b.userId, b]));
    
    const paymentsWithKyc = payments.map(p => {
      const eb = p.timesheet?.provider?.id ? userIdToBank.get(p.timesheet.provider.id) : undefined;
      return {
        ...p,
        expertBankKycStatus: eb?.kycStatus ?? null,
        expertBankPanStatus: eb?.panStatus ?? null,
      };
    });

    const transfers = await prisma.transfer.findMany({ 
      orderBy: { createdAt: 'desc' },
      include: {
        gatewayPayment: {
          include: {
            project: { select: { id: true, title: true } },
            timesheet: {
              include: {
                provider: { select: { id: true, name: true, email: true, uniqueId: true } },
                client: { select: { id: true, name: true, email: true, uniqueId: true } },
              }
            },
          }
        },
        expert: { select: { id: true, name: true, email: true, uniqueId: true } },
      }
    });

    // All expert accounts that have provided banking details (for Expert Accounts section)
    const expertAccounts = await prisma.expertBanking.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            uniqueId: true,
          },
        },
      },
    });

    // Format security payments to match payment structure for frontend
    const formattedSecurityPayments = securityPayments.map(sp => {
      const eb = sp.project?.providerId ? userIdToBank.get(sp.project.providerId) : undefined;
      return {
        id: sp.id,
        orderId: sp.orderId,
        paymentId: sp.paymentId,
        amount: sp.amount,
        currency: sp.currency,
        status: sp.status,
        createdAt: sp.createdAt,
        updatedAt: sp.updatedAt,
        paymentType: 'SECURITY_DEPOSIT',
        project: sp.project,
        timesheet: sp.project ? {
          provider: sp.project.provider,
          client: sp.project.client,
        } : null,
        deliverable: null,
        transfers: [],
        expertBankKycStatus: eb?.kycStatus ?? null,
        expertBankPanStatus: eb?.panStatus ?? null,
      };
    });

    // Combine regular payments and security payments, sorted by date
    const allPayments = [...paymentsWithKyc, ...formattedSecurityPayments].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json({ payments: allPayments, transfers, expertAccounts });
  } catch (e) {
    console.error('admin payments error', e);
    return NextResponse.json({ error: 'Failed to load' }, { status: 500 });
  }
}


