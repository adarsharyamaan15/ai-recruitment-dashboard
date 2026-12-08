import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createMultipleTransfers } from '@/lib/services/razorpay';
import { computePayout } from '@/lib/services/payouts';
import { pusherServer } from '@/lib/pusher';

/**
 * Release a held payment to the expert
 * This endpoint allows clients to release payments that are held in escrow
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { gatewayPaymentId } = body;

    if (!gatewayPaymentId) {
      return NextResponse.json({ error: 'Gateway payment ID required' }, { status: 400 });
    }

    // Get the gateway payment with related data
    const gp = await prisma.gatewayPayment.findUnique({
      where: { id: gatewayPaymentId },
      include: {
        timesheet: {
          include: {
            client: { select: { id: true } },
            provider: { select: { id: true } },
          },
        },
        deliverable: true,
        project: true,
      },
    });

    if (!gp) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    }

    // Verify the user is either the client who made the payment OR an admin
    const isAdmin = (session.user as any).role === 'ADMIN';
    const isClient = gp.timesheet.clientId === session.user.id;
    
    if (!isAdmin && !isClient) {
      return NextResponse.json({ error: 'Forbidden - only the client or admin can release this payment' }, { status: 403 });
    }

    // Verify payment is in HELD status
    if (gp.status !== 'HELD') {
      return NextResponse.json({ 
        error: `Payment cannot be released. Current status: ${gp.status}. Only HELD payments can be released.` 
      }, { status: 400 });
    }

    if (!gp.paymentId) {
      return NextResponse.json({ error: 'Payment ID not found' }, { status: 400 });
    }

    // Check expert banking and KYC status
    let expertBank = await prisma.expertBanking.findFirst({ 
      where: { userId: gp.timesheet.providerId } 
    });

    // If ExpertBanking doesn't exist, check if banking details are in BillingInfo
    // This can happen if Razorpay linked account creation failed but details were saved
    if (!expertBank) {
      const billingInfo = await prisma.billingInfo.findUnique({
        where: { userId: gp.timesheet.providerId },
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
              where: { id: gp.timesheet.providerId },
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
                userId: gp.timesheet.providerId,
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
              error: 'Cannot release payment. Expert banking setup incomplete.',
              status: 'banking_setup_failed',
              details: `Banking details were saved but Razorpay linked account creation failed: ${createError.message}. Expert needs to update their banking details in settings to retry.`,
            }, { status: 400 });
          }
        } else {
          return NextResponse.json({
            error: 'Cannot release payment. Expert has not set up complete banking details.',
            status: 'incomplete_banking_setup',
            details: 'Expert needs to add complete bank account details (account number, IFSC, account holder name) in their settings.',
          }, { status: 400 });
        }
      } else {
        return NextResponse.json({
          error: 'Cannot release payment. Expert has not set up banking details.',
          status: 'no_banking_setup',
          details: 'Expert needs to add bank account details in their settings.',
        }, { status: 400 });
      }
    }

    if (!expertBank.razorpayLinkedAccountId) {
      return NextResponse.json({
        error: 'Cannot release payment. Expert has not created a Razorpay linked account.',
        status: 'no_linked_account',
        details: 'Expert needs to complete bank account setup.',
      }, { status: 400 });
    }

    if (expertBank.kycStatus.toLowerCase() !== 'approved') {
      return NextResponse.json({
        error: 'Cannot release payment. Expert KYC not approved.',
        status: 'pending_kyc',
        currentKycStatus: expertBank.kycStatus,
      }, { status: 400 });
    }

    // Calculate TDS rate based on PAN status or environment variable
    // PAN VERIFIED: 10% TDS, PAN NOT VERIFIED: 20% TDS
    // Can be overridden by TDS_RATE_PERCENT env var (as percentage, e.g., "10" for 10%)
    let tdsRate: number | undefined;
    if (process.env.TDS_RATE_PERCENT) {
      // Use environment variable if set (convert percentage to decimal)
      tdsRate = Number(process.env.TDS_RATE_PERCENT) / 100;
    } else {
      // Default: 10% for verified PAN, 20% for unverified PAN
      tdsRate = expertBank.panStatus === 'VERIFIED' ? 0.1 : 0.2;
    }
    
    // Calculate payout breakdown with TDS deduction
    // TDS is always deducted from any payment going to the expert
    const breakdown = computePayout(gp.amount, { tdsRate });

    // Calculate total platform fee (fee + GST) - 15% platform fee
    const totalPlatformFee = breakdown.platformFee + breakdown.platformFeeGst;

    // Get platform account ID from environment (optional - if not set, fee stays in main account)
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
          type: 'platform_fee',
          gatewayPaymentId: gp.id,
          timesheetId: gp.timesheetId,
          deliverableId: gp.deliverableId,
          fee: breakdown.platformFee.toString(),
          gst: breakdown.platformFeeGst.toString(),
        },
      });
    }
    // Note: If platformAccountId is not set, the platform fee automatically stays in the main Razorpay account
    // when we only transfer the net amount to the expert below

    // Transfer net amount to expert (always done)
    transferList.push({
      account: expertBank.razorpayLinkedAccountId,
      amountInPaise: Math.round(breakdown.netToExpert * 100),
      currency: 'INR',
      notes: { 
        type: 'expert_payout',
        timesheetId: gp.timesheetId, 
        deliverableId: gp.deliverableId,
        releasedBy: session.user.id,
        releasedAt: new Date().toISOString(),
      },
    });

    // Create transfers (platform fee + expert payout, or just expert payout if no platform account)
    const transfers = await createMultipleTransfers({
      paymentId: gp.paymentId,
      transfers: transferList,
    });

    // The expert transfer is the last one in the list
    const expertTransfer = transfers[transferList.length - 1];

    // Update payment status to RELEASED
    await prisma.gatewayPayment.update({
      where: { id: gp.id },
      data: { status: 'RELEASED' },
    });

    // Create transfer record for expert payout
    await prisma.transfer.create({
      data: {
        gatewayPaymentId: gp.id,
        transferId: expertTransfer.id,
        linkedAccountId: expertBank.razorpayLinkedAccountId,
        expertUserId: gp.timesheet.providerId,
        grossAmount: gp.amount,
        platformFeeAmount: breakdown.platformFee,
        platformFeeGstAmount: breakdown.platformFeeGst,
        tdsAmount: breakdown.tds,
        netAmount: breakdown.netToExpert,
        status: 'RELEASED',
      },
    });

    // Mark deliverable as PAID
    await prisma.projectDeliverable.update({
      where: { id: gp.deliverableId },
      data: { status: 'PAID' },
    });

    // Check if all deliverables are PAID and mark project as COMPLETED
    let projectCompleted = false;
    if (gp.projectId) {
      const allDeliverables = await prisma.projectDeliverable.findMany({
        where: { projectId: gp.projectId },
        orderBy: { order: 'asc' }
      });

      // Check if all deliverables are PAID (not just APPROVED)
      const allPaid = allDeliverables.every(d => d.status === 'PAID');
      
      if (allPaid && allDeliverables.length > 0) {
        // Update project status to COMPLETED if not already completed
        const updatedProject = await prisma.project.updateMany({
          where: {
            id: gp.projectId,
            status: { not: 'COMPLETED' }, // Only update if not already completed
          },
          data: {
            status: 'COMPLETED',
            updatedAt: new Date(),
          },
        });
        
        if (updatedProject.count > 0) {
          projectCompleted = true;
          console.log(`Project ${gp.projectId} marked as COMPLETED - all ${allDeliverables.length} deliverables are PAID`);
        } else {
          // Check if already completed
          const project = await prisma.project.findUnique({
            where: { id: gp.projectId },
            select: { status: true },
          });
          if (project?.status === 'COMPLETED') {
            projectCompleted = true;
            console.log(`Project ${gp.projectId} is already COMPLETED`);
          } else {
            console.warn(`Project ${gp.projectId} status update failed. Current status: ${project?.status}`);
          }
        }
      } else if (allDeliverables.length === 0) {
        console.warn(`Project ${gp.projectId} has no deliverables`);
      } else {
        const paidCount = allDeliverables.filter(d => d.status === 'PAID').length;
        console.log(`Project ${gp.projectId} not completed yet: ${paidCount}/${allDeliverables.length} deliverables are PAID`);
      }
    }

    // Trigger Pusher event to notify expert about payment release
    try {
      const expertChannelName = `private-user-${gp.timesheet.providerId}`;
      await pusherServer.trigger(expertChannelName, 'payment-released', {
        gatewayPaymentId: gp.id,
        amount: breakdown.netToExpert,
        projectId: gp.projectId,
        projectTitle: gp.project.title,
        transferId: expertTransfer.id,
        timestamp: new Date().toISOString(),
      });

      // Also trigger earnings update event
      await pusherServer.trigger(expertChannelName, 'earnings-updated', {
        timestamp: new Date().toISOString(),
      });

      // If project was completed, notify both client and expert
      if (projectCompleted && gp.projectId && gp.timesheet) {
        const conversationId = [gp.timesheet.clientId, gp.timesheet.providerId].sort().join('-');
        const chatChannelName = `private-chat-${conversationId}`;
        const projectCompletedPayload = {
          projectId: gp.projectId,
          projectTitle: gp.project.title,
          clientId: gp.timesheet.clientId,
          providerId: gp.timesheet.providerId,
          timestamp: new Date().toISOString(),
        };
        
        // Notify both parties via their private channels
        await pusherServer.trigger(chatChannelName, 'project-completed', projectCompletedPayload);
        await pusherServer.trigger(`private-user-${gp.timesheet.clientId}`, 'project-completed', projectCompletedPayload);
        await pusherServer.trigger(`private-user-${gp.timesheet.providerId}`, 'project-completed', projectCompletedPayload);
      }
    } catch (pusherError) {
      console.error('Error triggering Pusher event for payment release:', pusherError);
      // Don't fail the request if Pusher fails
    }

    return NextResponse.json({
      status: 'released',
      message: platformAccountId 
        ? 'Payment released: 15% platform fee transferred to platform account, net amount transferred to expert'
        : 'Payment released: 15% platform fee retained in main account, net amount transferred to expert',
      platformFeeTransferId: platformAccountId ? transfers[0]?.id : null,
      expertTransferId: expertTransfer.id,
      platformFee: totalPlatformFee,
      netAmount: breakdown.netToExpert,
    });
  } catch (error) {
    console.error('Release payment error:', error);
    return NextResponse.json(
      { error: 'Failed to release payment' },
      { status: 500 }
    );
  }
}

