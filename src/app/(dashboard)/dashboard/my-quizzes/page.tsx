"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Trophy, Clock, CheckCircle, XCircle, Brain } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { formatDistanceToNow } from "date-fns";

interface Attempt {
  id: string;
  score: number;
  totalPoints: number;
  passed: boolean;
  answers: string;
  createdAt: string;
  quiz: {
    id: string;
    title: string;
    description: string | null;
    passingScore: number;
    course: { id: string; title: string } | null;
  };
}

export default function MyQuizzesPage() {
  const { data: attempts, isLoading } = useQuery<Attempt[]>({
    queryKey: ["my-attempts"],
    queryFn: async () => {
      const res = await fetch("/api/my-attempts");
      if (!res.ok) throw new Error("Failed to fetch attempts");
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

  // Group attempts by quiz
  const quizMap = new Map<string, { quiz: Attempt["quiz"]; attempts: Attempt[] }>();
  attempts?.forEach((a) => {
    const existing = quizMap.get(a.quiz.id);
    if (existing) {
      existing.attempts.push(a);
    } else {
      quizMap.set(a.quiz.id, { quiz: a.quiz, attempts: [a] });
    }
  });

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "My Quizzes" },
        ]}
      />

      <div>
        <h1 className="text-3xl font-bold">My Quizzes</h1>
        <p className="text-muted-foreground">Review your quiz attempts and results</p>
      </div>

      {attempts?.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <Brain className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No quiz attempts yet</h3>
            <p className="text-muted-foreground mb-4">Browse courses and take quizzes to test your knowledge.</p>
            <Link href="/dashboard/quizzes">
              <Button>Browse Quizzes</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {Array.from(quizMap.entries()).map(([quizId, { quiz, attempts: quizAttempts }]) => {
        const bestAttempt = quizAttempts.reduce((best, a) =>
          a.score > best.score ? a : best
        , quizAttempts[0]);

        return (
          <Card key={quizId}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{quiz.title}</CardTitle>
                  <CardDescription>
                    {quiz.course && <span className="mr-2">{quiz.course.title} •</span>}
                    {quizAttempts.length} attempt{quizAttempts.length !== 1 ? "s" : ""} • Passing: {quiz.passingScore}%
                  </CardDescription>
                </div>
                <Badge className={bestAttempt.passed
                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                  : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                }>
                  {bestAttempt.passed ? (
                    <><CheckCircle className="mr-1 h-3 w-3" /> Passed</>
                  ) : (
                    <><XCircle className="mr-1 h-3 w-3" /> Failed</>
                  )}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-sm text-muted-foreground">
                Best score: {bestAttempt.score}/{bestAttempt.totalPoints} ({Math.round((bestAttempt.score / bestAttempt.totalPoints) * 100)}%)
              </div>

              <div className="space-y-2">
                {quizAttempts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map((attempt) => (
                  <div key={attempt.id} className="flex items-center justify-between p-3 border rounded-lg text-sm">
                    <div className="flex items-center gap-3">
                      {attempt.passed ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500" />
                      )}
                      <div>
                        <span className="font-medium">
                          {attempt.score}/{attempt.totalPoints}
                          ({Math.round((attempt.score / attempt.totalPoints) * 100)}%)
                        </span>
                        <span className="text-muted-foreground ml-2">
                          {formatDistanceToNow(new Date(attempt.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                    <Link href={`/dashboard/quizzes/${quiz.id}`}>
                      <Button variant="ghost" size="sm">View</Button>
                    </Link>
                  </div>
                ))}
              </div>

              <Link href={`/dashboard/quizzes/${quiz.id}`}>
                <Button variant="outline" className="w-full">Retake Quiz</Button>
              </Link>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
