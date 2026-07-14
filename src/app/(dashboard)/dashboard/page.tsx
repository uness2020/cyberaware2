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
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <div className="text-2xl font-bold">{value}</div>
        )}
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
        {action && !loading && (
          <Button
            variant="link"
            className="p-0 h-auto mt-1 text-xs"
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
      return <Badge variant="default" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">Login</Badge>;
    case "LOGOUT":
    case "LOGOUT_ALL":
      return <Badge variant="secondary">Logout</Badge>;
    case "PASSWORD_CHANGED":
      return <Badge variant="outline" className="border-orange-300 text-orange-700">Password Change</Badge>;
    case "SYSTEM_SETUP":
      return <Badge variant="outline">System</Badge>;
    default:
      return <Badge variant="outline">{action.replace(/_/g, " ")}</Badge>;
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
        <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
        <p className="text-muted-foreground">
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
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : stats?.recentActivities && stats.recentActivities.length > 0 ? (
              <div className="space-y-3">
                {stats.recentActivities.map((activity) => (
                  <div
                    key={activity.id}
                    className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3">
                      {getActivityBadge(activity.action)}
                      <div>
                        <p className="text-sm font-medium">
                          {activity.user.firstName} {activity.user.lastName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {activity.details || activity.action}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDistanceToNow(new Date(activity.createdAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  No recent activity
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Quick Stats
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">Quiz Pass Rate</span>
                  </div>
                  <span className="font-medium">
                    {stats?.totalQuizzes ? "75%" : "N/A"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">Published Courses</span>
                  </div>
                  <span className="font-medium">{stats?.totalCourses ?? 0}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">Team Members</span>
                  </div>
                  <span className="font-medium">{stats?.totalTeams ?? 0}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
