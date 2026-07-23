"use client";

import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, UserCog, BookOpen, Brain, Activity, TrendingUp, Clock, Award, AlertTriangle, Play, CheckCircle, BarChart3, Target } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatDistanceToNow } from "date-fns";
import { getDifficultyLabel, getDifficultyColor } from "@/lib/difficulty";
import { useTranslation } from "@/lib/i18n";

interface User {
  role: { name: string };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DashboardData = Record<string, any>;

function StatCard({ title, value, icon: Icon, description, loading, action, color }: {
  title: string; value: number | string; icon: React.ComponentType<{ className?: string }>;
  description?: string; loading?: boolean; action?: { label: string; href: string }; color?: string;
}) {
  const router = useRouter();
  return (
    <Card className="bg-[#141414] border-white/[0.08] hover:border-white/[0.12] transition-all duration-300">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-zinc-400">{title}</CardTitle>
        <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${color || "bg-white/[0.06]"}`}>
          <Icon className="h-4 w-4 text-zinc-300" />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-8 w-20 bg-white/[0.04]" /> : <div className="text-2xl font-bold text-zinc-100">{value}</div>}
        {description && <p className="text-xs text-zinc-500 mt-1">{description}</p>}
        {action && !loading && (
          <Button variant="link" className="p-0 h-auto mt-2 text-xs text-zinc-300 hover:text-zinc-100" onClick={() => router.push(action.href)}>
            {action.label} →
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function getActivityBadge(action: string) {
  switch (action) {
    case "LOGIN": return <Badge className="bg-white/[0.06] text-zinc-200 border-white/[0.08] text-xs">Login</Badge>;
    case "LOGOUT": case "LOGOUT_ALL": return <Badge className="bg-white/[0.04] text-zinc-400 border-white/[0.06] text-xs">Logout</Badge>;
    case "PASSWORD_CHANGED": return <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/20 text-xs">Password</Badge>;
    default: return <Badge className="bg-white/[0.04] text-zinc-400 border-white/[0.06] text-xs">{action.replace(/_/g, " ")}</Badge>;
  }
}

function AdminDashboard({ data, isLoading }: { data: DashboardData; isLoading: boolean }) {
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-100">{t("dashboard.adminTitle")}</h2>
        <p className="text-zinc-400 text-sm mt-1">{t("dashboard.adminDescription")}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title={t("dashboard.totalUsers")} value={data.totalUsers ?? 0} icon={Users} description="All registered users" loading={isLoading} color="bg-blue-500/10" />
        <StatCard title={t("dashboard.activeUsers")} value={data.activeUsers ?? 0} icon={UserCog} description="Currently active" loading={isLoading} color="bg-emerald-500/10" />
        <StatCard title={t("dashboard.teams")} value={data.totalTeams ?? 0} icon={Users} description="Active teams" loading={isLoading} action={{ label: t("dashboard.manageTeams"), href: "/dashboard/teams" }} color="bg-purple-500/10" />
        <StatCard title={t("dashboard.totalCourses")} value={data.totalCourses ?? 0} icon={BookOpen} description={`${data.totalQuizzes ?? 0} quizzes`} loading={isLoading} action={{ label: t("dashboard.manageCourses"), href: "/dashboard/courses" }} color="bg-yellow-500/10" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="bg-[#141414] border-white/[0.08]">
          <CardHeader><CardTitle className="flex items-center gap-2 text-zinc-100"><Activity className="h-5 w-5 text-zinc-400" />{t("dashboard.recentActivity")}</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? <div className="space-y-3">{[1,2,3].map((i) => <Skeleton key={i} className="h-12 w-full bg-white/[0.04] rounded-lg" />)}</div>
            : data.recentActivities?.length > 0 ? (
              <div className="space-y-3">
                {data.recentActivities.map((a: { id: string; action: string; details: string | null; createdAt: string; user: { firstName: string; lastName: string } }) => (
                  <div key={a.id} className="flex items-center justify-between border-b border-white/[0.06] pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center gap-3">
                      {getActivityBadge(a.action)}
                      <div>
                        <p className="text-sm font-medium text-zinc-200">{a.user.firstName} {a.user.lastName}</p>
                        <p className="text-xs text-zinc-500">{a.details || a.action}</p>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-500 whitespace-nowrap">{formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}</p>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-zinc-500 text-center py-8">No recent activity</p>}
          </CardContent>
        </Card>
        <Card className="bg-[#141414] border-white/[0.08]">
          <CardHeader><CardTitle className="flex items-center gap-2 text-zinc-100"><BarChart3 className="h-5 w-5 text-zinc-400" />{t("dashboard.quickActions")}</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {[
              { labelKey: "nav.users", href: "/dashboard/users", icon: Users },
              { labelKey: "dashboard.manageCourses", href: "/dashboard/courses", icon: BookOpen },
              { labelKey: "dashboard.viewAnalytics", href: "/dashboard/analytics", icon: TrendingUp },
              { labelKey: "dashboard.generateReports", href: "/dashboard/reports", icon: BarChart3 },
            ].map((item) => (
              <button key={item.href} onClick={() => router.push(item.href)} className="w-full flex items-center gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] transition-colors text-left">
                <item.icon className="h-4 w-4 text-zinc-400" />
                <span className="text-sm text-zinc-300">{t(item.labelKey)}</span>
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ManagerDashboard({ data, isLoading }: { data: DashboardData; isLoading: boolean }) {
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-100">{t("dashboard.managerTitle")}</h2>
        <p className="text-zinc-400 text-sm mt-1">{t("dashboard.managerDescription")}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title={t("dashboard.teamMembers")} value={data.memberCount ?? 0} icon={Users} description="In your teams" loading={isLoading} color="bg-blue-500/10" />
        <StatCard title={t("dashboard.completionRate")} value={`${data.completionRate ?? 0}%`} icon={TrendingUp} description="Team average" loading={isLoading} color="bg-emerald-500/10" />
        <StatCard title={t("dashboard.atRisk")} value={data.atRiskCount ?? 0} icon={AlertTriangle} description="Members needing attention" loading={isLoading} color="bg-red-500/10" />
        <StatCard title={t("dashboard.myCourses")} value={data.myCourses?.length ?? 0} icon={BookOpen} description="Your enrollments" loading={isLoading} action={{ label: t("dashboard.viewCourses"), href: "/dashboard/my-courses" }} color="bg-purple-500/10" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="bg-[#141414] border-white/[0.08]">
          <CardHeader><CardTitle className="flex items-center gap-2 text-zinc-100"><AlertTriangle className="h-5 w-5 text-zinc-400" />{t("dashboard.atRiskMembers")}</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-20 w-full bg-white/[0.04]" />
            : data.atRiskMembers?.length > 0 ? (
              <div className="space-y-2">
                {data.atRiskMembers.map((m: { id: string; firstName: string; lastName: string }) => (
                  <div key={m.id} className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                    <div className="w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center text-red-400 text-xs font-medium">{m.firstName[0]}{m.lastName[0]}</div>
                    <span className="text-sm text-zinc-300">{m.firstName} {m.lastName}</span>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-zinc-500 text-center py-8">{t("dashboard.noAtRisk")}</p>}
          </CardContent>
        </Card>
        <Card className="bg-[#141414] border-white/[0.08]">
          <CardHeader><CardTitle className="flex items-center gap-2 text-zinc-100"><BookOpen className="h-5 w-5 text-zinc-400" />{t("dashboard.myRecentCourses")}</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-20 w-full bg-white/[0.04]" />
            : data.myCourses?.length > 0 ? (
              <div className="space-y-3">
                {data.myCourses.map((c: { id: string; title: string; progress: number; status: string }) => (
                  <div key={c.id} className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06] cursor-pointer hover:bg-white/[0.06] transition-colors" onClick={() => router.push(`/dashboard/courses/${c.id}`)}>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-zinc-200">{c.title}</p>
                      <span className="text-xs text-zinc-500">{c.progress}%</span>
                    </div>
                    <Progress value={c.progress} className="h-1.5" />
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-zinc-500 text-center py-8">No courses yet</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function UserDashboard({ data, isLoading }: { data: DashboardData; isLoading: boolean }) {
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-100">{t("dashboard.userTitle")}</h2>
        <p className="text-zinc-400 text-sm mt-1">{t("dashboard.userDescription")}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title={t("dashboard.enrolled")} value={data.totalEnrolled ?? 0} icon={BookOpen} description="Total courses" loading={isLoading} color="bg-blue-500/10" />
        <StatCard title={t("dashboard.completed")} value={data.completedCount ?? 0} icon={CheckCircle} description={`${data.inProgressCount ?? 0} in progress`} loading={isLoading} color="bg-emerald-500/10" />
        <StatCard title={t("dashboard.avgProgress")} value={`${data.avgProgress ?? 0}%`} icon={TrendingUp} description="Across all courses" loading={isLoading} color="bg-purple-500/10" />
        <StatCard title={t("dashboard.certificates")} value={data.certificates ?? 0} icon={Award} description="Earned" loading={isLoading} action={{ label: t("dashboard.viewCertificates"), href: "/dashboard/certificates" }} color="bg-yellow-500/10" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="bg-[#141414] border-white/[0.08]">
          <CardHeader><CardTitle className="flex items-center gap-2 text-zinc-100"><Play className="h-5 w-5 text-zinc-400" />{t("dashboard.continueLearning")}</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? <div className="space-y-3">{[1,2,3].map((i) => <Skeleton key={i} className="h-16 w-full bg-white/[0.04] rounded-lg" />)}</div>
            : data.recentCourses?.length > 0 ? (
              <div className="space-y-3">
                {data.recentCourses.map((c: { id: string; title: string; difficulty: string; progress: number; status: string; category: { name: string; color: string } | null; estimatedMinutes: number }) => (
                  <div key={c.id} className="flex items-center gap-4 p-3 rounded-lg bg-white/[0.03] border border-white/[0.06] cursor-pointer hover:bg-white/[0.06] transition-colors" onClick={() => router.push(`/dashboard/courses/${c.id}`)}>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium text-zinc-200 truncate">{c.title}</p>
                        <Badge className={getDifficultyColor(c.difficulty)}>{getDifficultyLabel(c.difficulty)}</Badge>
                      </div>
                      <div className="flex items-center gap-3">
                        <Progress value={c.progress} className="h-1.5 flex-1" />
                        <span className="text-xs text-zinc-500">{c.progress}%</span>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs text-zinc-500">{c.estimatedMinutes}m</p>
                      {c.category && <p className="text-[10px] text-zinc-600">{c.category.name}</p>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <BookOpen className="h-12 w-12 text-zinc-600 mx-auto mb-3" />
                <p className="text-sm text-zinc-500 mb-3">{t("dashboard.noCourses")}</p>
                <Button size="sm" onClick={() => router.push("/dashboard/courses")} className="bg-white/[0.08] hover:bg-white/[0.12] text-zinc-200 border border-white/[0.08]">
                  {t("dashboard.browseCourses")}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="bg-[#141414] border-white/[0.08]">
          <CardHeader><CardTitle className="flex items-center gap-2 text-zinc-100"><Brain className="h-5 w-5 text-zinc-400" />{t("dashboard.recentQuizResults")}</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? <div className="space-y-3">{[1,2,3].map((i) => <Skeleton key={i} className="h-12 w-full bg-white/[0.04] rounded-lg" />)}</div>
            : data.recentQuizzes?.length > 0 ? (
              <div className="space-y-2">
                {data.recentQuizzes.map((q: { id: string; title: string; score: number | null; passed: boolean; createdAt: string }) => (
                  <div key={q.id} className="flex items-center justify-between p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${q.passed ? "bg-emerald-500/10" : "bg-red-500/10"}`}>
                        <Brain className={`h-4 w-4 ${q.passed ? "text-emerald-400" : "text-red-400"}`} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-zinc-200">{q.title}</p>
                        <p className="text-xs text-zinc-500">{formatDistanceToNow(new Date(q.createdAt), { addSuffix: true })}</p>
                      </div>
                    </div>
                    <Badge className={q.passed ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-red-500/10 text-red-400 border border-red-500/20"}>
                      {q.score ?? 0}%
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Brain className="h-12 w-12 text-zinc-600 mx-auto mb-3" />
                <p className="text-sm text-zinc-500">{t("dashboard.noQuizResults")}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [userRole, setUserRole] = useState<string>("");

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setUserRole(d.data?.role?.name || "")).catch(() => {});
  }, []);

  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ["dashboard", "stats"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard/stats");
      if (!res.ok) throw new Error("Failed");
      const d = await res.json();
      return d.data;
    },
  });

  if (!data || isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48 bg-white/[0.04]" />
        <div className="grid gap-4 md:grid-cols-4">{[1,2,3,4].map((i) => <Skeleton key={i} className="h-32 rounded-xl bg-white/[0.04]" />)}</div>
      </div>
    );
  }

  if (data.view === "admin" || userRole === "ADMIN") return <AdminDashboard data={data} isLoading={isLoading} />;
  if (data.view === "manager" || userRole === "MANAGER") return <ManagerDashboard data={data} isLoading={isLoading} />;
  return <UserDashboard data={data} isLoading={isLoading} />;
}
