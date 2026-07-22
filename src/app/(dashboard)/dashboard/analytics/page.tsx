"use client";

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, BookOpen, ClipboardCheck, TrendingUp, BarChart3, Building2, AlertTriangle, Sparkles, Loader2, RefreshCw } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  AreaChart, Area,
} from "recharts";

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

const CHART_COLORS = ["#3B82F6", "#8B5CF6", "#10B981", "#F59E0B", "#EF4444", "#EC4899", "#06B6D4"];

const tooltipStyle = {
  contentStyle: { backgroundColor: "#1a1a1a", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px", color: "#d4d4d8", fontSize: "12px" },
  cursor: { fill: "rgba(255,255,255,0.04)" },
};

export default function AnalyticsPage() {
  const [narrative, setNarrative] = useState<string>("");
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

  const narrativeMutation = useMutation({
    mutationFn: async () => {
      const r = await fetch("/api/ai/team-narrative", { method: "POST" });
      if (!r.ok) throw new Error("Failed to generate narrative");
      const d = await r.json();
      return d.data;
    },
    onSuccess: (data) => setNarrative(data.narrative),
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
        <p className="text-zinc-400 text-sm">{isManager ? "Monitor your team&apos;s progress" : "Platform usage and performance overview"}</p>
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
              <CardContent>
                {adminData.departmentStats.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={adminData.departmentStats}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                      <XAxis dataKey="department" stroke="#71717a" fontSize={12} />
                      <YAxis stroke="#71717a" fontSize={12} />
                      <Tooltip {...tooltipStyle} />
                      <Legend wrapperStyle={{ color: "#a1a1aa", fontSize: "12px" }} />
                      <Bar dataKey="total" fill="#3B82F6" radius={[4, 4, 0, 0]} name="Enrollments" />
                      <Bar dataKey="completed" fill="#10B981" radius={[4, 4, 0, 0]} name="Completed" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p className="text-zinc-500 text-sm text-center py-8">No department data yet.</p>}
              </CardContent>
            </Card>

            <Card className="bg-[#141414] border-white/[0.06]">
              <CardHeader><CardTitle className="text-zinc-100 flex items-center gap-2"><Building2 className="h-5 w-5" />Category Breakdown</CardTitle></CardHeader>
              <CardContent>
                {adminData.categoryStats.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={adminData.categoryStats}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={3}
                        dataKey="totalEnrollments"
                        nameKey="category"
                      >
                        {adminData.categoryStats.map((entry, index) => (
                          <Cell key={entry.category} fill={entry.color || CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip {...tooltipStyle} />
                      <Legend wrapperStyle={{ color: "#a1a1aa", fontSize: "12px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : <p className="text-zinc-500 text-sm text-center py-8">No category data yet.</p>}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card className="bg-[#141414] border-white/[0.06]">
              <CardHeader><CardTitle className="text-zinc-100">Category Completion Rates</CardTitle></CardHeader>
              <CardContent>
                {adminData.categoryStats.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <RadarChart data={adminData.categoryStats.map((c) => ({ category: c.category, completion: c.totalEnrollments > 0 ? Math.round((c.completedEnrollments / c.totalEnrollments) * 100) : 0, avgProgress: c.avgProgress }))}>
                      <PolarGrid stroke="rgba(255,255,255,0.06)" />
                      <PolarAngleAxis dataKey="category" stroke="#71717a" fontSize={11} />
                      <PolarRadiusAxis stroke="#71717a" fontSize={10} domain={[0, 100]} />
                      <Radar name="Completion %" dataKey="completion" stroke="#10B981" fill="#10B981" fillOpacity={0.2} />
                      <Radar name="Avg Progress" dataKey="avgProgress" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.1} />
                      <Legend wrapperStyle={{ color: "#a1a1aa", fontSize: "12px" }} />
                      <Tooltip {...tooltipStyle} />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : <p className="text-zinc-500 text-sm text-center py-8">No data.</p>}
              </CardContent>
            </Card>

            <Card className="bg-[#141414] border-white/[0.06]">
              <CardHeader><CardTitle className="text-zinc-100">Enrollment Trends</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={[
                    { name: "Total", enrollments: adminData.overview.totalEnrollments, completed: adminData.overview.completedEnrollments },
                    { name: "Recent (30d)", enrollments: adminData.overview.recentEnrollments, completed: 0 },
                    { name: "This Week", enrollments: adminData.overview.weeklyEnrollments, completed: 0 },
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="name" stroke="#71717a" fontSize={12} />
                    <YAxis stroke="#71717a" fontSize={12} />
                    <Tooltip {...tooltipStyle} />
                    <Area type="monotone" dataKey="enrollments" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.1} name="Enrollments" />
                    <Area type="monotone" dataKey="completed" stroke="#10B981" fill="#10B981" fillOpacity={0.1} name="Completed" />
                  </AreaChart>
                </ResponsiveContainer>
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

          <div className="grid gap-6 md:grid-cols-2">
            <Card className="bg-[#141414] border-white/[0.06]">
              <CardHeader><CardTitle className="text-zinc-100">Team Performance</CardTitle></CardHeader>
              <CardContent>
                {managerData.memberStats.length > 0 ? (
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={managerData.memberStats.map((m) => ({ name: `${m.firstName} ${m.lastName}`, progress: m.avgProgress, enrolled: m.enrolled, completed: m.completed }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                      <XAxis dataKey="name" stroke="#71717a" fontSize={11} />
                      <YAxis stroke="#71717a" fontSize={12} />
                      <Tooltip {...tooltipStyle} />
                      <Legend wrapperStyle={{ color: "#a1a1aa", fontSize: "12px" }} />
                      <Bar dataKey="progress" fill="#3B82F6" radius={[4, 4, 0, 0]} name="Avg Progress %" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p className="text-zinc-500 text-sm text-center py-8">No team data.</p>}
              </CardContent>
            </Card>

            <Card className="bg-[#141414] border-white/[0.06]">
              <CardHeader><CardTitle className="text-zinc-100">Team Members</CardTitle></CardHeader>
              <CardContent className="space-y-2 max-h-[350px] overflow-y-auto">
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
              </CardContent>
            </Card>
          </div>

          <Card className="bg-[#141414] border-white/[0.06]">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-zinc-100 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-purple-400" />
                AI Team Performance Summary
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => narrativeMutation.mutate()}
                disabled={narrativeMutation.isPending}
              >
                {narrativeMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : narrative ? (
                  <RefreshCw className="mr-2 h-4 w-4" />
                ) : (
                  <Sparkles className="mr-2 h-4 w-4" />
                )}
                {narrative ? "Regenerate" : "Generate Narrative"}
              </Button>
            </CardHeader>
            <CardContent>
              {narrativeMutation.isPending ? (
                <div className="space-y-3">
                  <div className="h-4 bg-white/[0.04] rounded animate-pulse w-3/4" />
                  <div className="h-4 bg-white/[0.04] rounded animate-pulse w-full" />
                  <div className="h-4 bg-white/[0.04] rounded animate-pulse w-2/3" />
                </div>
              ) : narrative ? (
                <div className="prose prose-invert prose-sm max-w-none">
                  {narrative.split("\n").filter(Boolean).map((paragraph, i) => (
                    <p key={i} className="text-sm text-zinc-300 leading-relaxed mb-3">{paragraph}</p>
                  ))}
                </div>
              ) : (
                <p className="text-zinc-500 text-sm text-center py-4">Click "Generate Narrative" to get an AI-powered team performance analysis.</p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
