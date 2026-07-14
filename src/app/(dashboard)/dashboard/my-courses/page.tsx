"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { BookOpen, Clock, CheckCircle, ArrowRight } from "lucide-react";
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
  lastAccessedAt: string;
  completedAt: string | null;
  course: {
    id: string;
    title: string;
    description: string | null;
    contentType: string;
    difficulty: string;
    estimatedMinutes: number;
    category: { id: string; name: string; color: string } | null;
    _count: { quizzes: number };
  };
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

  const inProgress = enrollments?.filter((e) => e.status === "IN_PROGRESS") || [];
  const completed = enrollments?.filter((e) => e.status === "COMPLETED") || [];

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
            {inProgress.map((enrollment) => (
              <Card key={enrollment.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{enrollment.course.title}</CardTitle>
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
            ))}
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
                <CardContent>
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
