"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { BookOpen, Clock, CheckCircle, ArrowRight, AlertTriangle, Calendar } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { getDifficultyLabel, getDifficultyColor } from "@/lib/difficulty";

interface MyCourse {
  id: string;
  status: string;
  progress: number;
  startedAt: string;
  createdAt: string;
  lastAccessedAt: string;
  completedAt: string | null;
  course: {
    id: string;
    title: string;
    description: string | null;
    contentType: string;
    difficulty: string;
    estimatedMinutes: number;
    required: boolean;
    deadlineDays: number | null;
    category: { id: string; name: string; color: string } | null;
    _count: { quizzes: number };
  };
}

function computeDeadline(enrollmentCreatedAt: string, deadlineDays: number | null): Date | null {
  if (!deadlineDays) return null;
  const created = new Date(enrollmentCreatedAt);
  created.setDate(created.getDate() + deadlineDays);
  return created;
}

function getDeadlineStatus(deadline: Date): "overdue" | "urgent" | "normal" {
  const now = new Date();
  const diff = deadline.getTime() - now.getTime();
  const daysRemaining = diff / (1000 * 60 * 60 * 24);
  if (daysRemaining < 0) return "overdue";
  if (daysRemaining <= 3) return "urgent";
  return "normal";
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function getDaysRemaining(deadline: Date): number {
  const now = new Date();
  return Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function sortByUrgency(a: MyCourse, b: MyCourse): number {
  const deadlineA = computeDeadline(a.createdAt, a.course.deadlineDays);
  const deadlineB = computeDeadline(b.createdAt, b.course.deadlineDays);

  if (deadlineA && deadlineB) {
    const statusA = getDeadlineStatus(deadlineA);
    const statusB = getDeadlineStatus(deadlineB);
    if (statusA === "overdue" && statusB !== "overdue") return -1;
    if (statusA !== "overdue" && statusB === "overdue") return 1;
    if (statusA === "urgent" && statusB === "normal") return -1;
    if (statusA === "normal" && statusB === "urgent") return 1;
    return deadlineA.getTime() - deadlineB.getTime();
  }
  if (deadlineA) return -1;
  if (deadlineB) return 1;
  return a.progress - b.progress;
}

function DeadlineDisplay({ deadline }: { deadline: Date }) {
  const status = getDeadlineStatus(deadline);
  const daysRemaining = getDaysRemaining(deadline);

  if (status === "overdue") {
    return (
      <div className="flex items-center gap-1 text-sm font-semibold text-red-400">
        <AlertTriangle className="h-3.5 w-3.5" />
        OVERDUE
      </div>
    );
  }

  if (status === "urgent") {
    return (
      <div className="flex items-center gap-1 text-sm font-semibold text-red-400">
        <AlertTriangle className="h-3.5 w-3.5" />
        Due: {formatDate(deadline)} ({daysRemaining}d left)
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 text-sm text-amber-400">
      <Calendar className="h-3.5 w-3.5" />
      Due: {formatDate(deadline)}
    </div>
  );
}

export default function MyCoursesPage() {
  const { data: enrollments, isLoading } = useQuery<MyCourse[]>({
    queryKey: ["my-courses"],
    queryFn: async () => {
      const res = await fetch("/api/my-courses");
      if (!res.ok) throw new Error("Failed to fetch courses");
      const data = await res.json();
      return data.data;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  const inProgress = (enrollments?.filter((e) => e.status === "IN_PROGRESS") || []).sort(sortByUrgency);
  const completed = enrollments?.filter((e) => e.status === "COMPLETED") || [];
  const notStarted = enrollments?.filter((e) => e.status === "NOT_STARTED") || [];

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "My Courses" },
        ]}
      />

      <div>
        <h1 className="text-3xl font-bold">My Courses</h1>
        <p className="text-muted-foreground">Track your learning progress</p>
      </div>

      {enrollments?.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No courses yet</h3>
            <p className="text-muted-foreground mb-4">Browse available courses and enroll to start learning.</p>
            <Link href="/dashboard/courses">
              <Button>Browse Courses</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {inProgress.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">In Progress</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {inProgress.map((enrollment) => {
              const deadline = computeDeadline(enrollment.createdAt, enrollment.course.deadlineDays);
              return (
                <Card key={enrollment.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg flex items-center gap-2">
                          {enrollment.course.title}
                          {enrollment.course.required && (
                            <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">
                              Obligatoire
                            </Badge>
                          )}
                        </CardTitle>
                        <CardDescription>{enrollment.course.description}</CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        {enrollment.course.category && (
                          <Badge variant="outline" style={{ borderColor: enrollment.course.category.color }}>
                            {enrollment.course.category.name}
                          </Badge>
                        )}
                        <Badge className={getDifficultyColor(enrollment.course.difficulty)}>
                          {getDifficultyLabel(enrollment.course.difficulty)}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {deadline && <DeadlineDisplay deadline={deadline} />}
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Progress</span>
                        <span>{enrollment.progress}%</span>
                      </div>
                      <Progress value={enrollment.progress} />
                    </div>
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {enrollment.course.estimatedMinutes} min
                      </div>
                      <div className="flex items-center gap-1">
                        <BookOpen className="h-3 w-3" />
                        {enrollment.course._count.quizzes} quizzes
                      </div>
                    </div>
                    <Link href={`/dashboard/courses/${enrollment.course.id}`}>
                      <Button variant="outline" className="w-full">
                        Continue <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {notStarted.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Not Started</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {notStarted.map((enrollment) => {
              const deadline = computeDeadline(enrollment.createdAt, enrollment.course.deadlineDays);
              return (
                <Card key={enrollment.id} className="border-dashed">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg flex items-center gap-2">
                          {enrollment.course.title}
                          {enrollment.course.required && (
                            <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">
                              Obligatoire
                            </Badge>
                          )}
                        </CardTitle>
                        <CardDescription>{enrollment.course.description}</CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        {enrollment.course.category && (
                          <Badge variant="outline" style={{ borderColor: enrollment.course.category.color }}>
                            {enrollment.course.category.name}
                          </Badge>
                        )}
                        <Badge className={getDifficultyColor(enrollment.course.difficulty)}>
                          {getDifficultyLabel(enrollment.course.difficulty)}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {deadline && <DeadlineDisplay deadline={deadline} />}
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {enrollment.course.estimatedMinutes} min
                      </div>
                      <div className="flex items-center gap-1">
                        <BookOpen className="h-3 w-3" />
                        {enrollment.course._count.quizzes} quizzes
                      </div>
                    </div>
                    <Link href={`/dashboard/courses/${enrollment.course.id}`}>
                      <Button className="w-full">
                        Start Course <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {completed.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Completed</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {completed.map((enrollment) => (
              <Card key={enrollment.id} className="opacity-80">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg flex items-center gap-2">
                        {enrollment.course.title}
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      </CardTitle>
                      <CardDescription>{enrollment.course.description}</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {enrollment.course.category && (
                        <Badge variant="outline" style={{ borderColor: enrollment.course.category.color }}>
                          {enrollment.course.category.name}
                        </Badge>
                      )}
                      <Badge className={getDifficultyColor(enrollment.course.difficulty)}>
                        {getDifficultyLabel(enrollment.course.difficulty)}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {enrollment.completedAt && (
                    <div className="flex items-center gap-1 text-sm text-green-400">
                      <CheckCircle className="h-3.5 w-3.5" />
                      Completed {formatDate(new Date(enrollment.completedAt))}
                    </div>
                  )}
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {enrollment.course.estimatedMinutes} min
                    </div>
                    <div className="flex items-center gap-1">
                      <BookOpen className="h-3 w-3" />
                      {enrollment.course._count.quizzes} quizzes
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
