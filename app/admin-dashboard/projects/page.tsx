"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";

type UserLite = { id: string; name: string | null; email: string; uniqueId?: string | null };
type TimesheetLite = {
  id: string;
  status: string;
  createdAt: string;
  provider: UserLite;
  client: UserLite;
  blocks: any;
};

type ProjectItem = {
  id: string;
  title: string;
  description: string;
  status: string;
  startDate: string;
  endDate: string;
  budget: number;
  progress: number;
  clientUniqueId?: string | null;
  expertUniqueId?: string | null;
  client: UserLite | null;
  expert: UserLite | null;
  latestTimesheets: TimesheetLite[];
};

export default function AdminProjectsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [items, setItems] = useState<ProjectItem[]>([]);
  const [total, setTotal] = useState(0);

  const [openProjectId, setOpenProjectId] = useState<string | null>(null);
  const [tsLoading, setTsLoading] = useState(false);
  const [timesheets, setTimesheets] = useState<TimesheetLite[]>([]);

  const fetchData = async () => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (search.trim()) qs.set("search", search.trim());
    qs.set("status", "ACTIVE,IN_PROGRESS");
    qs.set("page", String(page));
    qs.set("pageSize", String(pageSize));
    const res = await fetch(`/api/admin/projects/ongoing?${qs.toString()}`);
    if (!res.ok) {
      setItems([]);
      setTotal(0);
      setLoading(false);
      return;
    }
    const json = await res.json();
    setItems(json.items || []);
    setTotal(json.total || 0);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const onSearch = () => {
    setPage(1);
    fetchData();
  };

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  const openTimesheets = async (projectId: string) => {
    setOpenProjectId(projectId);
    setTsLoading(true);
    const res = await fetch(`/api/admin/projects/${projectId}/timesheets?page=1&pageSize=50`);
    if (res.ok) {
      const json = await res.json();
      setTimesheets(json.items || []);
    } else {
      setTimesheets([]);
    }
    setTsLoading(false);
  };

  const exportCsv = () => {
    const rows = timesheets.map((t) => ({
      id: t.id,
      status: t.status,
      createdAt: t.createdAt,
      provider: t.provider?.email,
      client: t.client?.email,
      hours: Array.isArray(t.blocks) ? t.blocks.reduce((s: number, b: any) => s + (b.hours || 0), 0) : 0,
    }));
    const header = Object.keys(rows[0] || { id: "", status: "", createdAt: "", provider: "", client: "", hours: 0 }).join(",");
    const csv = [header, ...rows.map((r) => Object.values(r).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `project-${openProjectId}-timesheets.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <CardTitle>Ongoing Projects</CardTitle>
          <div className="flex gap-2 w-full sm:w-auto">
            <Input
              placeholder="Search projects, clients, experts"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onSearch();
              }}
            />
            <Button onClick={onSearch}>Search</Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12 text-gray-500"><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Loading…</div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-gray-500">No ongoing projects.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b">
                    <th className="py-2 pr-4">Project (ID)</th>
                    <th className="py-2 pr-4">Client (ID)</th>
                    <th className="py-2 pr-4">Expert (ID)</th>
                    <th className="py-2 pr-4">Start</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Budget</th>
                    <th className="py-2 pr-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((p) => (
                    <tr key={p.id} className="border-b last:border-0">
                      <td className="py-3 pr-4">
                        <div className="font-medium">{p.title}</div>
                        <div className="text-xs text-gray-500 line-clamp-1">{p.description}</div>
                        <div className="text-[10px] text-gray-500 font-mono mt-1">ID: {p.id}</div>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="text-xs">
                          <div>{p.client?.name || p.client?.email || "Unknown client"}</div>
                          <div className="text-[10px] text-gray-500 font-mono">
                            {p.clientUniqueId || p.client?.uniqueId || "-"}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="text-xs">
                          <div>{p.expert?.name || p.expert?.email || "Unassigned"}</div>
                          <div className="text-[10px] text-gray-500 font-mono">
                            {p.expertUniqueId || p.expert?.uniqueId || "-"}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4">{new Date(p.startDate).toLocaleDateString()}</td>
                      <td className="py-3 pr-4"><Badge variant="secondary">{p.status}</Badge></td>
                      <td className="py-3 pr-4">${p.budget.toLocaleString()}</td>
                      <td className="py-3 pr-4">
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => openTimesheets(p.id)}>View Timesheets</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {total > pageSize && (
            <div className="flex justify-between items-center pt-4">
              <div className="text-xs text-gray-500">Page {page} of {totalPages}</div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>Prev</Button>
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!openProjectId} onOpenChange={(o) => { if (!o) { setOpenProjectId(null); setTimesheets([]); } }}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Project Timesheets</DialogTitle>
          </DialogHeader>
          {tsLoading ? (
            <div className="py-8 text-center text-gray-500"><Loader2 className="h-4 w-4 mr-2 inline animate-spin" /> Loading…</div>
          ) : (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <div className="text-sm text-gray-500">Total: {timesheets.length}</div>
                <Button size="sm" variant="outline" onClick={exportCsv} disabled={timesheets.length === 0}>Export CSV</Button>
              </div>
              <div className="max-h-[60vh] overflow-auto border rounded-md">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left border-b">
                      <th className="py-2 px-3">Created</th>
                      <th className="py-2 px-3">Provider (ID)</th>
                      <th className="py-2 px-3">Client (ID)</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3">Hours</th>
                    </tr>
                  </thead>
                  <tbody>
                    {timesheets.map((t) => {
                      const hours = Array.isArray(t.blocks) ? t.blocks.reduce((s: number, b: any) => s + (b.hours || 0), 0) : 0;
                      return (
                        <tr key={t.id} className="border-b last:border-0">
                          <td className="py-2 px-3">{new Date(t.createdAt).toLocaleString()}</td>
                          <td className="py-2 px-3">
                            <div className="text-xs">
                              <div>{t.provider?.name || t.provider?.email}</div>
                              <div className="text-[10px] text-gray-500 font-mono">{t.provider?.uniqueId || '-'}</div>
                            </div>
                          </td>
                          <td className="py-2 px-3">
                            <div className="text-xs">
                              <div>{t.client?.name || t.client?.email}</div>
                              <div className="text-[10px] text-gray-500 font-mono">{t.client?.uniqueId || '-'}</div>
                            </div>
                          </td>
                          <td className="py-2 px-3"><Badge variant="secondary">{t.status}</Badge></td>
                          <td className="py-2 px-3">{hours}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}


