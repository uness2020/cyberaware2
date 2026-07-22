"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { History, Search, Filter, ChevronLeft, ChevronRight, Download } from "lucide-react";

interface AuditLog { id: string; action: string; details: string | null; ipAddress: string | null; createdAt: string; user: { id: string; firstName: string; lastName: string; email: string } }
interface AuditResult { items: AuditLog[]; total: number; page: number; pageSize: number; totalPages: number }

const actionColors: Record<string, string> = {
  LOGIN: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  LOGOUT: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
  COURSE_CREATED: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  COURSE_UPDATED: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  COURSE_DELETED: "bg-red-500/10 text-red-400 border-red-500/20",
  USER_CREATED: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  USER_DELETED: "bg-red-500/10 text-red-400 border-red-500/20",
  SYSTEM_SETUP: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
};

export default function AuditPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState("");
  const [exporting, setExporting] = useState(false);

  async function handleExportCSV() {
    setExporting(true);
    try {
      let allItems: AuditLog[] = [];
      let currentPage = 1;
      let totalPages = 1;

      while (currentPage <= totalPages) {
        const p = new URLSearchParams({ page: currentPage.toString(), pageSize: "200" });
        if (search) p.set("search", search);
        if (actionFilter) p.set("action", actionFilter);
        const r = await fetch(`/api/audit?${p}`);
        if (!r.ok) throw new Error("Failed to fetch audit logs");
        const d = await r.json();
        allItems = allItems.concat(d.data.items);
        totalPages = d.data.totalPages;
        currentPage++;
      }

      const escapeCSV = (val: string) => {
        if (val.includes(",") || val.includes('"') || val.includes("\n")) {
          return `"${val.replace(/"/g, '""')}"`;
        }
        return val;
      };

      const header = "Date,Time,User,Email,Action,Details,IP Address";
      const rows = allItems.map((log) => {
        const date = new Date(log.createdAt);
        return [
          escapeCSV(date.toLocaleDateString()),
          escapeCSV(date.toLocaleTimeString()),
          escapeCSV(`${log.user.firstName} ${log.user.lastName}`),
          escapeCSV(log.user.email),
          escapeCSV(log.action),
          escapeCSV(log.details || ""),
          escapeCSV(log.ipAddress || ""),
        ].join(",");
      });

      const csv = [header, ...rows].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const today = new Date().toISOString().split("T")[0];
      link.href = url;
      link.download = `audit-logs-${today}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export failed:", err);
    } finally {
      setExporting(false);
    }
  }

  const { data, isLoading } = useQuery<AuditResult>({
    queryKey: ["audit-logs", search, page, actionFilter],
    queryFn: async () => {
      const params = new URLSearchParams({ page: page.toString(), pageSize: "20" });
      if (search) params.set("search", search);
      if (actionFilter) params.set("action", actionFilter);
      const r = await fetch(`/api/audit?${params}`);
      if (!r.ok) throw new Error("Failed");
      const d = await r.json();
      return d.data;
    },
  });

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-100">Audit Log</h1>
        <p className="text-zinc-400 text-sm">Track all system activity and user actions</p>
      </div>

      <Card className="bg-[#141414] border-white/[0.06]">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-zinc-100 flex items-center gap-2"><History className="h-5 w-5" />Activity Log</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCSV} disabled={exporting}>
              <Download className="h-4 w-4 mr-1" />
              {exporting ? "Exporting..." : "Export CSV"}
            </Button>
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <Input placeholder="Search logs..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="pl-9 w-64 bg-white/[0.04] border-white/[0.08] text-zinc-200 placeholder:text-zinc-500" />
            </div>
            <select value={actionFilter} onChange={(e) => { setActionFilter(e.target.value); setPage(1); }} className="bg-white/[0.04] border border-white/[0.08] rounded-md px-3 py-2 text-sm text-zinc-200">
              <option value="">All Actions</option>
              <option value="LOGIN">Login</option>
              <option value="LOGOUT">Logout</option>
              <option value="COURSE_CREATED">Course Created</option>
              <option value="USER_CREATED">User Created</option>
              <option value="SYSTEM_SETUP">System Setup</option>
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">{[1,2,3,4,5].map((i) => <div key={i} className="h-16 bg-white/[0.02] rounded animate-pulse" />)}</div>
          ) : (
            <>
              <ScrollArea className="h-[500px]">
                <div className="space-y-2">
                  {data?.items.map((log) => (
                    <div key={log.id} className="flex items-center gap-4 p-3 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                      <div className="w-10 h-10 rounded-full bg-white/[0.08] flex items-center justify-center text-zinc-300 text-sm flex-shrink-0">
                        {log.user.firstName[0]}{log.user.lastName[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-zinc-200 font-medium">{log.user.firstName} {log.user.lastName}</span>
                          <Badge variant="outline" className={`text-xs ${actionColors[log.action] || "border-white/[0.08] text-zinc-400"}`}>{log.action}</Badge>
                        </div>
                        {log.details && <p className="text-xs text-zinc-500 mt-0.5 truncate">{log.details}</p>}
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xs text-zinc-500">{new Date(log.createdAt).toLocaleDateString()}</p>
                        <p className="text-xs text-zinc-600">{new Date(log.createdAt).toLocaleTimeString()}</p>
                      </div>
                    </div>
                  ))}
                  {data?.items.length === 0 && <p className="text-zinc-500 text-sm text-center py-8">No audit logs found.</p>}
                </div>
              </ScrollArea>
              {data && data.totalPages > 1 && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/[0.06]">
                  <p className="text-sm text-zinc-500">Page {data.page} of {data.totalPages} ({data.total} entries)</p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1} className="text-zinc-400"><ChevronLeft className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => setPage(p => Math.min(data.totalPages, p + 1))} disabled={page >= data.totalPages} className="text-zinc-400"><ChevronRight className="h-4 w-4" /></Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
