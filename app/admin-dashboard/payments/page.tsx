"use client";
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, DollarSign, CheckCircle, Clock, XCircle, AlertCircle, Calculator, Info } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';

interface Payment {
  id: string;
  orderId: string;
  paymentId: string | null;
  paymentUniqueId?: string | null;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  clientUniqueId?: string | null;
  expertUniqueId?: string | null;
  paymentType?: 'SECURITY_DEPOSIT' | 'DELIVERABLE';
  deliverable: {
    id: string;
    title: string;
    amount: number;
    status: string;
  } | null;
  timesheet: {
    id: string;
    provider: {
      id: string;
      name: string | null;
      email: string;
      uniqueId?: string | null;
    };
    client: {
      id: string;
      name: string | null;
      email: string;
      uniqueId?: string | null;
    };
  } | null;
  project: {
    id: string;
    title: string;
  } | null;
  transfers: Array<{
    id: string;
    transferId: string;
    netAmount: number;
    status: string;
  }>;
  // enriched fields from API
  expertBankKycStatus?: string | null;
  expertBankPanStatus?: string | null;
}

interface Transfer {
  id: string;
  transferId: string;
  netAmount: number;
  status: string;
  createdAt: string;
  gatewayPayment: {
    id: string;
    orderId: string;
    amount: number;
    project?: { id: string; title: string } | null;
    timesheet: {
      provider: {
        name: string | null;
        email: string;
        uniqueId?: string | null;
      };
      client: {
        name: string | null;
        email: string;
        uniqueId?: string | null;
      };
    };
  };
  expert: {
    id: string;
    name: string | null;
    email: string;
    uniqueId?: string | null;
  };
}

interface ExpertAccount {
  id: string;
  userId: string;
  kycStatus: string;
  ifsc: string;
  last4: string;
  panStatus: string;
  panMasked?: string | null;
  gstin?: string | null;
  consentAt: string;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    uniqueId?: string | null;
  };
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [expertAccounts, setExpertAccounts] = useState<ExpertAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [releasingId, setReleasingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/payments');
      if (res.ok) {
        const json = await res.json();
        setPayments(json.payments || []);
        setTransfers(json.transfers || []);
        setExpertAccounts(json.expertAccounts || []);
      }
    } catch (error) {
      console.error('Error fetching payments:', error);
      toast.error('Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const handleRelease = async (gatewayPaymentId: string) => {
    setReleasingId(gatewayPaymentId);
    try {
      const res = await fetch('/api/payments/release', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gatewayPaymentId }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to release payment');
      }

      const result = await res.json();
      toast.success(result.message || 'Payment released successfully');
      await fetchPayments(); // Refresh the list
    } catch (error: any) {
      console.error('Error releasing payment:', error);
      toast.error(error.message || 'Failed to release payment');
    } finally {
      setReleasingId(null);
    }
  };

  const handleReleaseSecurityDeposit = async (securityPaymentId: string) => {
    setReleasingId(securityPaymentId);
    try {
      const res = await fetch('/api/payments/release-security-deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ securityPaymentId }),
      });

      if (!res.ok) {
        const error = await res.json();
        // Show detailed error message
        const errorMsg = error.details 
          ? `${error.error}\n${error.details}`
          : error.error || 'Failed to release security deposit';
        throw new Error(errorMsg);
      }

      const result = await res.json();
      toast.success(result.message || 'Security deposit released successfully');
      await fetchPayments(); // Refresh the list
    } catch (error: any) {
      console.error('Error releasing security deposit:', error);
      // Show error with details if available
      const errorMessage = error.message || 'Failed to release security deposit';
      toast.error(errorMessage, { duration: 5000 });
    } finally {
      setReleasingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: any }> = {
      CREATED: { label: 'Created', variant: 'outline', icon: Clock },
      CAPTURED: { label: 'Captured', variant: 'secondary', icon: CheckCircle },
      HELD: { label: 'Held', variant: 'default', icon: AlertCircle },
      RELEASED: { label: 'Released', variant: 'default', icon: CheckCircle },
      REFUNDED: { label: 'Refunded', variant: 'destructive', icon: XCircle },
      FAILED: { label: 'Failed', variant: 'destructive', icon: XCircle },
    };

    const config = statusMap[status] || { label: status, variant: 'outline' as const, icon: Clock };
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        {Icon && <Icon className="h-3 w-3" />}
        {config.label}
      </Badge>
    );
  };

  const filteredPayments = statusFilter === 'all' 
    ? payments 
    : payments.filter(p => p.status === statusFilter);

  const heldPayments = payments.filter(p => p.status === 'HELD');
  const releasedPayments = payments.filter(p => p.status === 'RELEASED');

  // Calculate payout breakdown (same logic as backend)
  const calculatePayout = (amount: number, panStatus?: string | null) => {
    const round2 = (n: number) => Math.round(n * 100) / 100;
    const platformFeePercent = 15; // Default 15%
    const gstPercent = 18; // Default 18%
    
    // TDS rate: 10% for verified PAN, 20% for unverified/absent
    const tdsRate = panStatus === 'VERIFIED' ? 0.1 : 0.2;
    
    const platformFee = round2(amount * (platformFeePercent / 100));
    const platformFeeGst = round2(platformFee * (gstPercent / 100));
    const totalPlatformFee = round2(platformFee + platformFeeGst);
    const baseForTds = round2(amount - platformFee - platformFeeGst);
    const tds = round2(baseForTds * tdsRate);
    const netToExpert = round2(baseForTds - tds);
    
    return {
      grossAmount: amount,
      platformFee,
      platformFeeGst,
      totalPlatformFee,
      baseForTds,
      tds,
      netToExpert,
      tdsRate: tdsRate * 100,
    };
  };

  const downloadCSV = () => {
    const headers = ['Type', 'Date', 'PaymentUniqueID', 'GatewayPaymentID', 'OrderID', 'PaymentID', 'ProjectID', 'ProjectTitle', 'ClientUniqueID', 'ExpertUniqueID', 'Amount', 'Currency', 'Status', 'ClientEmail', 'ExpertEmail'];
    const p = filteredPayments.map((r: any) => [
      r.paymentType === 'SECURITY_DEPOSIT' ? 'Security Deposit' : 'Payment',
      new Date(r.createdAt).toLocaleString(),
      r.paymentUniqueId || '',
      r.id,
      r.orderId,
      r.paymentId || '',
      r.project?.id || '',
      r.project?.title || '',
      r.clientUniqueId || r.timesheet?.client?.uniqueId || '',
      r.expertUniqueId || r.timesheet?.provider?.uniqueId || '',
      r.amount,
      r.currency,
      r.status,
      r.timesheet?.client?.email || '',
      r.timesheet?.provider?.email || '',
    ]);
    const t = transfers.map((r: any) => [
      'Transfer',
      new Date(r.createdAt).toLocaleString(),
      r.gatewayPayment?.id || '',
      r.gatewayPayment?.orderId || '',
      r.transferId,
      r.gatewayPayment?.project?.id || '',
      r.gatewayPayment?.project?.title || '',
      r.gatewayPayment?.timesheet?.client?.uniqueId || '',
      r.gatewayPayment?.timesheet?.provider?.uniqueId || '',
      r.netAmount,
      'INR',
      r.status,
      r.gatewayPayment?.timesheet?.client?.email || '',
      r.expert?.email || '',
    ]);
    const csv = [headers, ...p, ...t].map(a => a.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `admin_payments_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Payments Management</h1>
          <p className="text-sm text-gray-600 mt-1">
            Manage held payments and monitor payment transfers
          </p>
        </div>
        <Button variant="outline" onClick={downloadCSV}>
          Download CSV
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Payments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{payments.length}</div>
          </CardContent>
        </Card>
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-orange-700">Held Payments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{heldPayments.length}</div>
          </CardContent>
        </Card>
        <Card className="border-green-200 bg-green-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-green-700">Released</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{releasedPayments.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Transfers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{transfers.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Expert Accounts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{expertAccounts.length}</div>
            <p className="mt-1 text-xs text-gray-500">
              Experts with banking details &amp; KYC on file
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium">Filter by status:</label>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1 border rounded-md text-sm"
        >
          <option value="all">All</option>
          <option value="HELD">Held</option>
          <option value="RELEASED">Released</option>
          <option value="CAPTURED">Captured</option>
          <option value="CREATED">Created</option>
          <option value="FAILED">Failed</option>
          <option value="REFUNDED">Refunded</option>
        </select>
      </div>

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Payments ({filteredPayments.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left border-b">
                  <th className="py-3 pr-4 font-medium">Date</th>
                  <th className="py-3 pr-4 font-medium">Payment ID</th>
                  <th className="py-3 pr-4 font-medium">GatewayPayment ID</th>
                  <th className="py-3 pr-4 font-medium">Order ID</th>
                  <th className="py-3 pr-4 font-medium">Razorpay Payment ID</th>
                  <th className="py-3 pr-4 font-medium">Project ID</th>
                  <th className="py-3 pr-4 font-medium">Project</th>
                  <th className="py-3 pr-4 font-medium">Client (ID)</th>
                  <th className="py-3 pr-4 font-medium">Expert (ID)</th>
                  <th className="py-3 pr-4 font-medium">KYC</th>
                  <th className="py-3 pr-4 font-medium">Amount</th>
                  <th className="py-3 pr-4 font-medium">Calculations</th>
                  <th className="py-3 pr-4 font-medium">Status</th>
                  <th className="py-3 pr-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="py-8 text-center text-gray-500">
                      No payments found
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((payment) => {
                    const isSecurityDeposit = payment.paymentType === 'SECURITY_DEPOSIT';
                    const breakdown = payment.status === 'HELD' 
                      ? calculatePayout(payment.amount, payment.expertBankPanStatus)
                      : null;
                    
                    return (
                      <tr key={payment.id} className="border-b hover:bg-gray-50">
                        <td className="py-3 pr-4">
                          {format(new Date(payment.createdAt), 'MMM dd, yyyy HH:mm')}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="font-mono text-xs font-semibold text-blue-600">
                            {payment.paymentUniqueId || '-'}
                          </div>
                          {isSecurityDeposit && (
                            <Badge variant="outline" className="text-[10px] mt-1">Security Deposit</Badge>
                          )}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs">{payment.id}</td>
                        <td className="py-3 pr-4 font-mono text-xs">{payment.orderId}</td>
                        <td className="py-3 pr-4 font-mono text-xs">{payment.paymentId || '-'}</td>
                        <td className="py-3 pr-4 font-mono text-xs">{payment.project?.id || '-'}</td>
                        <td className="py-3 pr-4">
                          <div className="max-w-xs truncate" title={payment.project?.title}>
                            {payment.project?.title || 'N/A'}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <div className="text-xs">
                            <div>{payment.timesheet?.client?.name || 'N/A'}</div>
                            <div className="text-gray-500">{payment.timesheet?.client?.email || 'N/A'}</div>
                            <div className="text-[10px] text-gray-500 font-mono">{payment.clientUniqueId || payment.timesheet?.client?.uniqueId || '-'}</div>
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <div className="text-xs">
                            <div>{payment.timesheet?.provider?.name || 'N/A'}</div>
                            <div className="text-gray-500">{payment.timesheet?.provider?.email || 'N/A'}</div>
                            <div className="text-[10px] text-gray-500 font-mono">{payment.expertUniqueId || payment.timesheet?.provider?.uniqueId || '-'}</div>
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          {!isSecurityDeposit ? (
                            <div className="flex flex-col">
                              <span className={`text-xs font-medium ${
                                payment.expertBankKycStatus?.toLowerCase() === 'approved' 
                                  ? 'text-green-600' 
                                  : payment.expertBankKycStatus?.toLowerCase() === 'pending'
                                  ? 'text-yellow-600'
                                  : 'text-red-600'
                              }`}>
                                KYC: {payment.expertBankKycStatus ?? 'unknown'}
                              </span>
                              <span className="text-[10px] text-gray-500">
                                PAN: {payment.expertBankPanStatus ?? 'unknown'}
                              </span>
                              {payment.expertBankKycStatus?.toLowerCase() !== 'approved' && (
                                <span className="text-[10px] text-red-500 mt-1">
                                  ⚠️ Cannot release
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">N/A</span>
                          )}
                        </td>
                        <td className="py-3 pr-4 font-medium">
                          ₹{payment.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 pr-4">
                          {breakdown ? (
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button variant="outline" size="sm" className="text-xs">
                                  <Calculator className="h-3 w-3 mr-1" />
                                  View
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-md">
                                <DialogHeader>
                                  <DialogTitle>Payment Breakdown</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-3 mt-4">
                                  <div className="bg-gray-50 p-3 rounded-lg space-y-2">
                                    <div className="flex justify-between text-sm">
                                      <span className="text-gray-600">Gross Amount:</span>
                                      <span className="font-semibold">₹{breakdown.grossAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                    </div>
                                    <div className="border-t pt-2 space-y-1">
                                      <div className="flex justify-between text-xs">
                                        <span className="text-gray-500">Platform Fee (15%):</span>
                                        <span>₹{breakdown.platformFee.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                      </div>
                                      <div className="flex justify-between text-xs">
                                        <span className="text-gray-500">Platform Fee GST (18%):</span>
                                        <span>₹{breakdown.platformFeeGst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                      </div>
                                      <div className="flex justify-between text-xs font-medium pt-1">
                                        <span>Total Platform Fee:</span>
                                        <span>₹{breakdown.totalPlatformFee.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                      </div>
                                    </div>
                                    <div className="border-t pt-2 space-y-1">
                                      <div className="flex justify-between text-xs">
                                        <span className="text-gray-500">Base for TDS:</span>
                                        <span>₹{breakdown.baseForTds.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                      </div>
                                      <div className="flex justify-between text-xs">
                                        <span className="text-gray-500">TDS ({breakdown.tdsRate}%):</span>
                                        <span className="text-orange-600">₹{breakdown.tds.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                      </div>
                                    </div>
                                    <div className="border-t pt-2 mt-2">
                                      <div className="flex justify-between text-sm font-bold">
                                        <span>Net to Expert:</span>
                                        <span className="text-green-600">₹{breakdown.netToExpert.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="text-xs text-gray-500 flex items-start gap-1">
                                    <Info className="h-3 w-3 mt-0.5 flex-shrink-0" />
                                    <span>PAN Status: {payment.expertBankPanStatus || 'Unknown'} ({breakdown.tdsRate}% TDS)</span>
                                  </div>
                                </div>
                              </DialogContent>
                            </Dialog>
                          ) : payment.status === 'RELEASED' && payment.transfers.length > 0 ? (
                            <div className="text-xs text-gray-600">
                              Released: ₹{payment.transfers[0]?.netAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </div>
                          ) : isSecurityDeposit ? (
                            <span className="text-xs text-gray-400">N/A</span>
                          ) : null}
                        </td>
                        <td className="py-3 pr-4">{getStatusBadge(payment.status)}</td>
                        <td className="py-3 pr-4">
                          {payment.status === 'HELD' ? (
                            <Button
                              size="sm"
                              onClick={() => isSecurityDeposit ? handleReleaseSecurityDeposit(payment.id) : handleRelease(payment.id)}
                              disabled={releasingId === payment.id}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              {releasingId === payment.id ? (
                                <>
                                  <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                  Releasing...
                                </>
                              ) : (
                                <>
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Release
                                </>
                              )}
                            </Button>
                          ) : payment.status === 'RELEASED' && payment.transfers.length > 0 ? (
                            <Badge variant="outline" className="text-xs">
                              Transferred
                            </Badge>
                          ) : payment.status === 'RELEASED' && isSecurityDeposit ? (
                            <Badge variant="outline" className="text-xs">
                              Released
                            </Badge>
                          ) : isSecurityDeposit ? (
                            <Badge variant="secondary" className="text-xs">
                              Security Deposit
                            </Badge>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Expert Accounts Section */}
      {expertAccounts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Expert Accounts
              <Badge variant="outline" className="text-xs">
                {expertAccounts.length} experts
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left border-b">
                    <th className="py-3 pr-4 font-medium">Expert</th>
                    <th className="py-3 pr-4 font-medium">Expert ID</th>
                    <th className="py-3 pr-4 font-medium">Email</th>
                    <th className="py-3 pr-4 font-medium">Bank</th>
                    <th className="py-3 pr-4 font-medium">KYC Status</th>
                    <th className="py-3 pr-4 font-medium">PAN Status</th>
                    <th className="py-3 pr-4 font-medium">Created</th>
                    <th className="py-3 pr-4 font-medium">Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {expertAccounts.map((account) => (
                    <tr key={account.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 pr-4">
                        <div className="text-xs">
                          <div>{account.user.name || 'N/A'}</div>
                          {account.user.uniqueId && (
                            <div className="text-[10px] text-gray-500 font-mono">
                              {account.user.uniqueId}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">
                        {account.userId}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <div className="text-gray-700 truncate max-w-xs">
                          {account.user.email}
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <div className="flex flex-col">
                          <span className="font-mono">
                            ****{account.last4}
                          </span>
                          <span className="text-[10px] text-gray-500">
                            IFSC: {account.ifsc}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`text-xs font-medium ${
                            account.kycStatus.toLowerCase() === 'approved'
                              ? 'text-green-600'
                              : account.kycStatus.toLowerCase() === 'pending'
                              ? 'text-yellow-600'
                              : 'text-red-600'
                          }`}
                        >
                          {account.kycStatus}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <span className="text-xs text-gray-700">
                          {account.panStatus}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-xs text-gray-500">
                        {format(new Date(account.createdAt), 'MMM dd, yyyy')}
                      </td>
                      <td className="py-3 pr-4 text-xs text-gray-500">
                        {format(new Date(account.updatedAt), 'MMM dd, yyyy')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Transfers Table */}
      {transfers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Transfers to Experts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left border-b">
                    <th className="py-3 pr-4 font-medium">Date</th>
                    <th className="py-3 pr-4 font-medium">Transfer ID</th>
                    <th className="py-3 pr-4 font-medium">GatewayPayment ID</th>
                    <th className="py-3 pr-4 font-medium">Project ID</th>
                    <th className="py-3 pr-4 font-medium">Expert (ID)</th>
                    <th className="py-3 pr-4 font-medium">Net Amount</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {transfers.map((transfer) => (
                    <tr key={transfer.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 pr-4">
                        {format(new Date(transfer.createdAt), 'MMM dd, yyyy HH:mm')}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">{transfer.transferId}</td>
                      <td className="py-3 pr-4 font-mono text-xs">{transfer.gatewayPayment?.id}</td>
                      <td className="py-3 pr-4 font-mono text-xs">{transfer.gatewayPayment?.project?.id || '-'}</td>
                      <td className="py-3 pr-4">
                        <div className="text-xs">
                          <div>{transfer.expert?.name || 'N/A'}</div>
                          <div className="text-gray-500">{transfer.expert?.email}</div>
                          <div className="text-[10px] text-gray-500 font-mono">{transfer.expert?.uniqueId || '-'}</div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-medium">
                        ₹{transfer.netAmount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 pr-4">{getStatusBadge(transfer.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
