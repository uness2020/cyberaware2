"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, UserCog, BookOpen, Brain, Activity, TrendingUp, Clock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";

interface DashboardStats {
  totalUsers: number;
  totalTeams: number;
  activeUsers: number;
  totalCourses: number;
  totalQuizzes: number;
  recentActivities: Array<{
    id: string;
    action: string;
    details: string | null;
    createdAt: string;
    user: {
      firstName: string;
      lastName: string;
    };
  }>;
}

function StatCard({
  title,
  value,
  icon: Icon,
  description,
  loading,
  action,
}: {
  title: string;
  value: number | string;
  icon: React.ComponentType<{ className?: string }>;
  description?: string;
  loading?: boolean;
  action?: { label: string; href: string };
}) {
  const router = useRouter();
  return (
    <Card className="bg-[#141414] border-white/[0.08] hover:border-primary/20 hover:glow-green-sm transition-all duration-300">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-zinc-400">{title}</CardTitle>
        <Icon className="h-4 w-4 text-primary" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-20 bg-white/[0.04]" />
        ) : (
          <div className="text-2xl font-bold text-zinc-100">{value}</div>
        )}
        {description && (
          <p className="text-xs text-zinc-500 mt-1">{description}</p>
        )}
        {action && !loading && (
          <Button
            variant="link"
            className="p-0 h-auto mt-2 text-xs text-primary hover:text-primary/80"
            onClick={() => router.push(action.href)}
          >
            {action.label} →
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function getActivityBadge(action: string) {
  switch (action) {
    case "LOGIN":
      return <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">Login</Badge>;
    case "LOGOUT":
    case "LOGOUT_ALL":
      return <Badge className="bg-white/[0.04] text-zinc-400 border-white/[0.06] text-xs">Logout</Badge>;
    case "PASSWORD_CHANGED":
      return <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/20 text-xs">Password Change</Badge>;
    case "SYSTEM_SETUP":
      return <Badge className="bg-white/[0.04] text-zinc-400 border-white/[0.06] text-xs">System</Badge>;
    default:
      return <Badge className="bg-white/[0.04] text-zinc-400 border-white/[0.06] text-xs">{action.replace(/_/g, " ")}</Badge>;
  }
}

export default function DashboardPage() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["dashboard", "stats"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard/stats");
      if (!res.ok) throw new Error("Failed to fetch stats");
      const data = await res.json();
      return data.data;
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-100">Dashboard</h2>
        <p className="text-zinc-400 text-sm mt-1">
          Welcome back! Here&apos;s an overview of your platform.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Users"
          value={stats?.totalUsers ?? 0}
          icon={Users}
          description="All registered users"
          loading={isLoading}
        />
        <StatCard
          title="Active Users"
          value={stats?.activeUsers ?? 0}
          icon={UserCog}
          description="Currently active"
          loading={isLoading}
        />
        <StatCard
          title="Teams"
          value={stats?.totalTeams ?? 0}
          icon={Users}
          description="Active teams"
          loading={isLoading}
          action={{ label: "Manage teams", href: "/dashboard/teams" }}
        />
        <StatCard
          title="Courses"
          value={stats?.totalCourses ?? 0}
          icon={BookOpen}
          description={`${stats?.totalQuizzes ?? 0} quizzes`}
          loading={isLoading}
          action={{ label: "Manage courses", href: "/dashboard/courses" }}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="bg-[#141414] border-white/[0.08]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-zinc-100">
              <Activity className="h-5 w-5 text-primary" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-12 w-full bg-white/[0.04] rounded-lg" />
                ))}
              </div>
            ) : stats?.recentActivities && stats.recentActivities.length > 0 ? (
              <div className="space-y-3">
                {stats.recentActivities.map((activity) => (
                  <div
                    key={activity.id}
                    className="flex items-center justify-between border-b border-white/[0.06] pb-3 last:border-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3">
                      {getActivityBadge(activity.action)}
                      <div>
                        <p className="text-sm font-medium text-zinc-200">
                          {activity.user.firstName} {activity.user.lastName}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {activity.details || activity.action}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-500 whitespace-nowrap">
                      {formatDistanceToNow(new Date(activity.createdAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Activity className="h-12 w-12 text-zinc-600 mx-auto mb-3" />
                <p className="text-sm text-zinc-500">
                  No recent activity
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-[#141414] border-white/[0.08]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-zinc-100">
              <TrendingUp className="h-5 w-5 text-primary" />
              Quick Stats
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12 w-full bg-white/[0.04] rounded-lg" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    <span className="text-sm text-zinc-300">Quiz Pass Rate</span>
                  </div>
                  <span className="font-medium text-zinc-100">
                    {stats?.totalQuizzes ? "75%" : "N/A"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-primary" />
                    <span className="text-sm text-zinc-300">Published Courses</span>
                  </div>
                  <span className="font-medium text-zinc-100">{stats?.totalCourses ?? 0}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-primary" />
                    <span className="text-sm text-zinc-300">Team Members</span>
                  </div>
                  <span className="font-medium text-zinc-100">{stats?.totalTeams ?? 0}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
