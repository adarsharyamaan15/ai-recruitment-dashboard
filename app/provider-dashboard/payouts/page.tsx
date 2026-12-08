"use client";
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

export default function ProviderPayoutsPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/provider/payouts');
        const json = await res.json();
        setRows(json.transfers || []);
      } catch {}
      setLoading(false);
    })();
  }, []);

  const downloadCSV = () => {
    const headers = ['Date','Transfer ID','Amount','Platform Fee','GST on Fee','TDS','Net','Status'];
    const data = rows.map(r => [
      new Date(r.createdAt).toLocaleString(),
      r.transferId,
      r.grossAmount,
      r.platformFeeAmount,
      r.platformFeeGstAmount ?? 0,
      r.tdsAmount,
      r.netAmount,
      r.status,
    ]);
    const csv = [headers, ...data].map(a => a.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `payouts_${new Date().toISOString().slice(0,10)}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-semibold">Payouts</h1>
        <Button variant="outline" onClick={downloadCSV}>Download CSV</Button>
      </div>
      {loading ? (
        <div>Loading…</div>
      ) : rows.length === 0 ? (
        <div>No payouts yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Transfer ID</th>
                <th className="py-2 pr-4">Amount</th>
                <th className="py-2 pr-4">Fee</th>
                <th className="py-2 pr-4">GST</th>
                <th className="py-2 pr-4">TDS</th>
                <th className="py-2 pr-4">Net</th>
                <th className="py-2 pr-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b">
                  <td className="py-2 pr-4">{new Date(r.createdAt).toLocaleString()}</td>
                  <td className="py-2 pr-4">{r.transferId}</td>
                  <td className="py-2 pr-4">₹{r.grossAmount}</td>
                  <td className="py-2 pr-4">₹{r.platformFeeAmount}</td>
                  <td className="py-2 pr-4">₹{r.platformFeeGstAmount ?? 0}</td>
                  <td className="py-2 pr-4">₹{r.tdsAmount}</td>
                  <td className="py-2 pr-4">₹{r.netAmount}</td>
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


