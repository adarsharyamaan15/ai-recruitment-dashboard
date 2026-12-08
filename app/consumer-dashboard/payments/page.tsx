"use client";
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

export default function ConsumerPaymentsPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/consumer/payments/history');
        const json = await res.json();
        setRows(json.payments || []);
      } catch {}
      setLoading(false);
    })();
  }, []);

  const downloadCSV = () => {
    const headers = ['Date','Order ID','Payment ID','Deliverable','Amount','Currency','Status'];
    const data = rows.map((r:any) => [
      new Date(r.createdAt).toLocaleString(),
      r.orderId,
      r.paymentId ?? '',
      r.deliverable?.title ?? '',
      r.amount,
      r.currency,
      r.status,
    ]);
    const csv = [headers, ...data].map(a => a.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `payments_${new Date().toISOString().slice(0,10)}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-semibold">Payments</h1>
        <Button variant="outline" onClick={downloadCSV}>Download CSV</Button>
      </div>
      {loading ? (
        <div>Loading…</div>
      ) : rows.length === 0 ? (
        <div>No payments yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Order</th>
                <th className="py-2 pr-4">Payment</th>
                <th className="py-2 pr-4">Deliverable</th>
                <th className="py-2 pr-4">Amount</th>
                <th className="py-2 pr-4">Currency</th>
                <th className="py-2 pr-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r:any, i:number) => (
                <tr key={i} className="border-b">
                  <td className="py-2 pr-4">{new Date(r.createdAt).toLocaleString()}</td>
                  <td className="py-2 pr-4">{r.orderId}</td>
                  <td className="py-2 pr-4">{r.paymentId ?? ''}</td>
                  <td className="py-2 pr-4">{r.deliverable?.title ?? ''}</td>
                  <td className="py-2 pr-4">₹{r.amount}</td>
                  <td className="py-2 pr-4">{r.currency}</td>
                  <td className="py-2 pr-4">{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}


