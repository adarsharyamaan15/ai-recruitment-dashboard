import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createMultipleTransfers } from '@/lib/services/razorpay';
import { computePayout } from '@/lib/services/payouts';
import { pusherServer } from '@/lib/pusher';

/**
 * Release a held security deposit payment to the expert
 * This endpoint allows admins/clients to release security deposits that are held in escrow
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { securityPaymentId } = body;

    if (!securityPaymentId) {
      return NextResponse.json({ error: 'Security payment ID required' }, { status: 400 });
    }

    // Get the security payment with related project data
    const sp = await prisma.securityPayment.findUnique({
      where: { id: securityPaymentId },
      include: {
        project: {
          include: {
            client: { select: { id: true, name: true, email: true } },
            provider: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    if (!sp) {
      return NextResponse.json({ error: 'Security payment not found' }, { status: 404 });
    }

    // Verify the user is either the client who made the payment OR an admin
    const isAdmin = (session.user as any).role === 'ADMIN';
    const isClient = sp.project.clientId === session.user.id;
    
    if (!isAdmin && !isClient) {
      return NextResponse.json({ 
        error: 'Forbidden - only the client or admin can release this security deposit' 
      }, { status: 403 });
    }

    // Verify payment is in HELD status
    if (sp.status !== 'HELD') {
      return NextResponse.json({ 
        error: `Security deposit cannot be released. Current status: ${sp.status}. Only HELD security deposits can be released.` 
      }, { status: 400 });
    }

    if (!sp.paymentId) {
      return NextResponse.json({ error: 'Payment ID not found' }, { status: 400 });
    }

    if (!sp.project.providerId) {
      return NextResponse.json({ error: 'Project has no assigned expert' }, { status: 400 });
    }

    // Check expert banking and KYC status
    let expertBank = await prisma.expertBanking.findFirst({ 
      where: { userId: sp.project.providerId } 
    });

    // If ExpertBanking doesn't exist, check if banking details are in BillingInfo
    // This can happen if Razorpay linked account creation failed but details were saved
    if (!expertBank) {
      const billingInfo = await prisma.billingInfo.findUnique({
        where: { userId: sp.project.providerId },
        select: { bankInfo: true, taxInfo: true },
      });

      if (billingInfo?.bankInfo && typeof billingInfo.bankInfo === 'object') {
        const bankInfo = billingInfo.bankInfo as any;
        const taxInfo = (billingInfo.taxInfo || {}) as any;
        
        // Check if we have the required bank details
        if (bankInfo.accountNumber && bankInfo.ifscCode && bankInfo.accountHolder) {
          // Try to create the Razorpay linked account and ExpertBanking record
          try {
            const { createLinkedAccount } = await import('@/lib/services/razorpay');
            const user = await prisma.user.findUnique({
              where: { id: sp.project.providerId },
              select: { name: true, email: true, phone: true },
            });

            if (!user) {
              return NextResponse.json({
                error: 'Expert user not found',
              }, { status: 404 });
            }

            const accountTypeMap: Record<string, 'savings' | 'current' | 'nre' | 'nro'> = {
              'Savings': 'savings',
              'Current': 'current',
              'NRI Savings': 'nre',
              'NRI Current': 'nro',
            };

            // Create Razorpay linked account
            const linkedAccount = await createLinkedAccount({
              email: user.email || '',
              phone: user.phone || '',
              name: user.name || '',
              bankAccount: {
                name: bankInfo.accountHolder,
                ifsc: bankInfo.ifscCode,
                accountNumber: bankInfo.accountNumber,
                accountType: accountTypeMap[bankInfo.accountType] || 'savings',
              },
              pan: taxInfo.pan,
              gstin: taxInfo.gstin,
              businessType: taxInfo.businessType,
            });

            // Determine PAN status
            let panStatus = "ABSENT";
            let panMasked = null;
            if (taxInfo.pan && taxInfo.pan.length === 10) {
              panStatus = "PENDING";
              panMasked = `${taxInfo.pan.substring(0, 2)}******${taxInfo.pan.substring(8)}`;
            }

            // Create ExpertBanking record
            expertBank = await prisma.expertBanking.create({
              data: {
                userId: sp.project.providerId,
                razorpayLinkedAccountId: linkedAccount.id,
                kycStatus: linkedAccount.kycStatus || 'pending',
                ifsc: bankInfo.ifscCode || '',
                last4: bankInfo.accountNumber.slice(-4),
                panStatus: panStatus,
                panMasked: panMasked,
                gstin: taxInfo.gstin || null,
                consentAt: new Date(),
              },
            });
          } catch (createError: any) {
            console.error('Error creating ExpertBanking from BillingInfo:', createError);
            return NextResponse.json({
              error: 'Cannot release security deposit. Expert banking setup incomplete.',
              status: 'banking_setup_failed',
              details: `Banking details were saved but Razorpay linked account creation failed: ${createError.message}. Expert needs to update their banking details in settings to retry.`,
            }, { status: 400 });
          }
        } else {
          return NextResponse.json({
            error: 'Cannot release security deposit. Expert has not set up complete banking details.',
            status: 'incomplete_banking_setup',
            details: 'Expert needs to add complete bank account details (account number, IFSC, account holder name) in their settings.',
          }, { status: 400 });
        }
      } else {
        return NextResponse.json({
          error: 'Cannot release security deposit. Expert has not set up banking details.',
          status: 'no_banking_setup',
          details: 'Expert needs to add bank account details in their settings.',
        }, { status: 400 });
      }
    }

    if (!expertBank.razorpayLinkedAccountId) {
      return NextResponse.json({
        error: 'Cannot release security deposit. Expert has not created a Razorpay linked account.',
        status: 'no_linked_account',
        details: 'Expert needs to complete bank account setup.',
      }, { status: 400 });
    }

    // Try to refresh KYC status from Razorpay before blocking
    let currentKycStatus = expertBank.kycStatus?.toLowerCase();
    try {
      const { getLinkedAccount } = await import('@/lib/services/razorpay');
      const account = await getLinkedAccount(expertBank.razorpayLinkedAccountId);
      const latestKyc = account?.kyc_status || account?.kycStatus || account?.kyc?.status;
      if (latestKyc) {
        currentKycStatus = latestKyc.toString().toLowerCase();
        // Update database with latest status
        await prisma.expertBanking.update({
          where: { userId: sp.project.providerId },
          data: { kycStatus: currentKycStatus },
        });
      }
    } catch (kycRefreshError) {
      console.warn('Could not refresh KYC status from Razorpay:', kycRefreshError);
      // Continue with stored status
    }

    if (currentKycStatus !== 'approved') {
      return NextResponse.json({
        error: `Cannot release security deposit. Expert KYC status: ${expertBank.kycStatus || 'unknown'}. Status must be 'approved' to release payments.`,
        status: 'pending_kyc',
        currentKycStatus: expertBank.kycStatus,
        panStatus: expertBank.panStatus,
        details: 'Expert needs to complete KYC verification with Razorpay. They can check their KYC status in Settings → Billing Information.',
      }, { status: 400 });
    }

    // Calculate TDS rate based on PAN status or environment variable
    let tdsRate: number | undefined;
    if (process.env.TDS_RATE_PERCENT) {
      tdsRate = Number(process.env.TDS_RATE_PERCENT) / 100;
    } else {
      tdsRate = expertBank.panStatus === 'VERIFIED' ? 0.1 : 0.2;
    }
    
    // Calculate payout breakdown with TDS deduction
    // Security deposits typically have fees deducted like regular payments
    const breakdown = computePayout(sp.amount, { tdsRate });

    // Calculate total platform fee (fee + GST)
    const totalPlatformFee = breakdown.platformFee + breakdown.platformFeeGst;

    // Get platform account ID from environment (optional)
    const platformAccountId = process.env.RAZORPAY_PLATFORM_ACCOUNT_ID;

    // Build transfer list: platform fee first (if account ID provided), then expert payout
    const transferList = [];
    
    // If platform account ID is set, transfer platform fee to that account
    if (platformAccountId) {
      transferList.push({
        account: platformAccountId,
        amountInPaise: Math.round(totalPlatformFee * 100),
        currency: 'INR',
        notes: {
          type: 'platform_fee_security_deposit',
          securityPaymentId: sp.id,
          projectId: sp.projectId,
          fee: breakdown.platformFee.toString(),
          gst: breakdown.platformFeeGst.toString(),
        },
      });
    }

    // Transfer net amount to expert (always done)
    transferList.push({
      account: expertBank.razorpayLinkedAccountId,
      amountInPaise: Math.round(breakdown.netToExpert * 100),
      currency: 'INR',
      notes: { 
        type: 'security_deposit_payout',
        securityPaymentId: sp.id,
        projectId: sp.projectId,
        releasedBy: session.user.id,
        releasedAt: new Date().toISOString(),
      },
    });

    // Create transfers (platform fee + expert payout, or just expert payout if no platform account)
    const transfers = await createMultipleTransfers({
      paymentId: sp.paymentId,
      transfers: transferList,
    });

    // The expert transfer is the last one in the list
    const expertTransfer = transfers[transferList.length - 1];

    // Update security payment status to RELEASED
    await prisma.securityPayment.update({
      where: { id: sp.id },
      data: { status: 'RELEASED' },
    });

    // Note: Transfer model requires gatewayPaymentId, so we can't create a Transfer record for security deposits
    // Security deposit transfers are tracked via the SecurityPayment status change to RELEASED
    // If you need to track transfers separately, consider adding a securityPaymentId field to Transfer model

    // Trigger Pusher event to notify expert about security deposit release
    try {
      const expertChannelName = `private-user-${sp.project.providerId}`;
      await pusherServer.trigger(expertChannelName, 'security-deposit-released', {
        securityPaymentId: sp.id,
        amount: breakdown.netToExpert,
        projectId: sp.projectId,
        projectTitle: sp.project.title,
        transferId: expertTransfer.id,
        timestamp: new Date().toISOString(),
      });

      // Also trigger earnings update event
      await pusherServer.trigger(expertChannelName, 'earnings-updated', {
        timestamp: new Date().toISOString(),
      });
    } catch (pusherError) {
      console.error('Error triggering Pusher event for security deposit release:', pusherError);
    }

    return NextResponse.json({
      status: 'released',
      message: platformAccountId 
        ? 'Security deposit released: 15% platform fee transferred to platform account, net amount transferred to expert'
        : 'Security deposit released: 15% platform fee retained in main account, net amount transferred to expert',
      platformFeeTransferId: platformAccountId ? transfers[0]?.id : null,
      expertTransferId: expertTransfer.id,
      platformFee: totalPlatformFee,
      netAmount: breakdown.netToExpert,
    });
  } catch (error) {
    console.error('Release security deposit error:', error);
    return NextResponse.json(
      { error: 'Failed to release security deposit' },
      { status: 500 }
    );
  }
}
