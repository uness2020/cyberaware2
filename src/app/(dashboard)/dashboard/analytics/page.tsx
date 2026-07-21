"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, BookOpen, ClipboardCheck, TrendingUp, BarChart3, Building2, AlertTriangle } from "lucide-react";

interface AdminStats {
  overview: {
    totalUsers: number; activeUsers: number; totalCourses: number; publishedCourses: number;
    totalQuizzes: number; totalEnrollments: number; completedEnrollments: number;
    recentEnrollments: number; weeklyEnrollments: number;
    completionRate: number; avgQuizScore: number; quizPassRate: number;
  };
  departmentStats: Array<{ department: string; total: number; completed: number; avgProgress: number }>;
  categoryStats: Array<{ category: string; color: string; courseCount: number; totalEnrollments: number; completedEnrollments: number; avgProgress: number }>;
}

interface ManagerStats {
  teams: Array<{ id: string; name: string; memberCount: number }>;
  memberStats: Array<{ id: string; firstName: string; lastName: string; department: string | null; teamName: string; enrolled: number; completed: number; avgProgress: number; atRisk: boolean }>;
  completionRate: number;
  atRiskMembers: Array<{ id: string; firstName: string; lastName: string; atRisk: boolean }>;
}

function StatCard({ title, value, icon: Icon, description, color }: { title: string; value: number | string; icon: React.ComponentType<{ className?: string }>; description: string; color: string }) {
  return (
    <Card className="bg-[#141414] border-white/[0.06]">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-zinc-400 text-sm">{title}</p>
            <p className="text-2xl font-bold text-zinc-100">{value}</p>
          </div>
          <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${color}`}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
        <p className="text-xs text-zinc-500 mt-3">{description}</p>
      </CardContent>
    </Card>
  );
}

export default function AnalyticsPage() {
  const userRole = typeof window !== "undefined" ? localStorage.getItem("userRole") : null;

  const { data: adminData, isLoading: adminLoading } = useQuery<AdminStats>({
    queryKey: ["analytics-admin"],
    queryFn: async () => { const r = await fetch("/api/analytics"); if (!r.ok) throw new Error("Failed"); const d = await r.json(); return d.data; },
  });

  const { data: managerData } = useQuery<ManagerStats>({
    queryKey: ["analytics-manager"],
    queryFn: async () => { const r = await fetch("/api/analytics"); if (!r.ok) throw new Error("Failed"); const d = await r.json(); return d.data; },
    enabled: userRole === "MANAGER",
  });

  if (adminLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="grid gap-4 md:grid-cols-4">{[1,2,3,4].map((i) => <Card key={i} className="bg-[#141414] border-white/[0.06]"><CardContent className="p-6"><div className="h-20 bg-white/[0.04] rounded animate-pulse" /></CardContent></Card>)}</div>
      </div>
    );
  }

  const data = adminData || managerData;
  if (!data) return <div className="p-6"><p className="text-zinc-400">No data available.</p></div>;

  const isManager = !!managerData;

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-100">Analytics Dashboard</h1>
        <p className="text-zinc-400 text-sm">{isManager ? "Monitor your team's progress" : "Platform usage and performance overview"}</p>
      </div>

      {adminData && (
        <>
          <div className="grid gap-4 md:grid-cols-4">
            <StatCard title="Total Users" value={adminData.overview.totalUsers} icon={Users} description={`${adminData.overview.activeUsers} active`} color="bg-blue-500/10 text-blue-400" />
            <StatCard title="Courses" value={adminData.overview.publishedCourses} icon={BookOpen} description={`${adminData.overview.totalCourses} total`} color="bg-purple-500/10 text-purple-400" />
            <StatCard title="Completion Rate" value={`${adminData.overview.completionRate}%`} icon={TrendingUp} description={`${adminData.overview.completedEnrollments}/${adminData.overview.totalEnrollments} completed`} color="bg-emerald-500/10 text-emerald-400" />
            <StatCard title="Quiz Pass Rate" value={`${adminData.overview.quizPassRate}%`} icon={ClipboardCheck} description={`Avg score: ${adminData.overview.avgQuizScore}%`} color="bg-yellow-500/10 text-yellow-400" />
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card className="bg-[#141414] border-white/[0.06]">
              <CardHeader><CardTitle className="text-zinc-100 flex items-center gap-2"><BarChart3 className="h-5 w-5" />Department Performance</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {adminData.departmentStats.map((d) => (
                  <div key={d.department} className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                    <div className="flex justify-between mb-1"><span className="text-sm text-zinc-200">{d.department}</span><span className="text-sm text-zinc-400">{d.total} enrollments</span></div>
                    <div className="w-full bg-white/[0.04] rounded-full h-2">
                      <div className="h-2 rounded-full bg-blue-500" style={{ width: `${Math.min(d.avgProgress, 100)}%` }} />
                    </div>
                    <p className="text-xs text-zinc-500 mt-1">{d.completed} completed, {d.avgProgress}% avg progress</p>
                  </div>
                ))}
                {adminData.departmentStats.length === 0 && <p className="text-zinc-500 text-sm">No department data yet.</p>}
              </CardContent>
            </Card>

            <Card className="bg-[#141414] border-white/[0.06]">
              <CardHeader><CardTitle className="text-zinc-100 flex items-center gap-2"><Building2 className="h-5 w-5" />Category Breakdown</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {adminData.categoryStats.map((c) => (
                  <div key={c.category} className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color || "#666" }} />
                        <span className="text-sm text-zinc-200">{c.category}</span>
                      </div>
                      <span className="text-sm text-zinc-400">{c.courseCount} courses</span>
                    </div>
                    <p className="text-xs text-zinc-500">{c.totalEnrollments} enrollments, {c.completedEnrollments} completed</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {isManager && managerData && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <StatCard title="Teams" value={managerData.teams.length} icon={Users} description={managerData.teams.map((t) => t.name).join(", ") || "No teams"} color="bg-blue-500/10 text-blue-400" />
            <StatCard title="Completion Rate" value={`${managerData.completionRate}%`} icon={TrendingUp} description="Team average" color="bg-emerald-500/10 text-emerald-400" />
            <StatCard title="At Risk" value={managerData.atRiskMembers.length} icon={AlertTriangle} description="Members needing attention" color="bg-red-500/10 text-red-400" />
          </div>

          <Card className="bg-[#141414] border-white/[0.06]">
            <CardHeader><CardTitle className="text-zinc-100">Team Members</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {managerData.memberStats.map((m) => (
                  <div key={m.id} className="flex items-center gap-4 p-3 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                    <div className="w-10 h-10 rounded-full bg-white/[0.08] flex items-center justify-center text-zinc-300 text-sm">{m.firstName[0]}{m.lastName[0]}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-zinc-200">{m.firstName} {m.lastName}</p>
                      <p className="text-xs text-zinc-500">{m.teamName} {m.department ? `- ${m.department}` : ""}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-zinc-300">{m.avgProgress}%</p>
                      <p className="text-xs text-zinc-500">{m.completed}/{m.enrolled} done</p>
                    </div>
                    {m.atRisk && <Badge className="bg-red-500/10 text-red-400 border border-red-500/20 text-xs">At Risk</Badge>}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
