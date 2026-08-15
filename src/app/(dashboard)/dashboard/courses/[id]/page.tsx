"use client";

import { useState, useCallback, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, Users, BookOpen, CheckCircle, Lock, Brain, Video, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { toast } from "sonner";
import { getDifficultyLabel, getDifficultyColor } from "@/lib/difficulty";
import Link from "next/link";

interface ScenarioStep {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

function InteractiveScenario({ content }: { content: string | null }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const steps = useMemo<ScenarioStep[]>(() => {
    if (!content) return [];
    try {
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) return parsed as ScenarioStep[];
    } catch {
      // fall through to default step below
    }
    return [{ question: content, options: ["Continue"], correctIndex: 0, explanation: "" }];
  }, [content]);

  if (steps.length === 0) return null;

  if (finished) {
    return (
      <Card>
        <CardContent className="pt-6 text-center space-y-4">
          <CheckCircle className="h-12 w-12 text-green-500 mx-auto" />
          <h3 className="text-xl font-bold">Scenario Complete!</h3>
          <p className="text-muted-foreground">Score: {score}/{steps.length} ({Math.round((score / steps.length) * 100)}%)</p>
          <Button onClick={() => { setCurrentStep(0); setSelected(null); setShowExplanation(false); setScore(0); setFinished(false); }}>
            Restart Scenario
          </Button>
        </CardContent>
      </Card>
    );
  }

  const step = steps[currentStep];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Step {currentStep + 1} of {steps.length}</CardTitle>
          <Badge variant="outline">Score: {score}</Badge>
        </div>
        <Progress value={((currentStep) / steps.length) * 100} />
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="font-medium text-lg">{step.question}</p>
        <div className="space-y-2">
          {step.options.map((option, i) => (
            <button
              key={i}
              onClick={() => { if (!showExplanation) { setSelected(i); setShowExplanation(true); if (i === step.correctIndex) setScore((s) => s + 1); } }}
              className={`w-full text-left p-3 rounded-lg border transition-colors ${
                showExplanation && i === step.correctIndex
                  ? "border-green-500 bg-green-500/10"
                  : showExplanation && i === selected && i !== step.correctIndex
                  ? "border-destructive bg-destructive/10"
                  : "border-white/[0.08] hover:bg-white/[0.04]"
              }`}
              disabled={showExplanation}
            >
              {option}
            </button>
          ))}
        </div>
        {showExplanation && step.explanation && (
          <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
            <p className="text-sm text-muted-foreground">{step.explanation}</p>
          </div>
        )}
        {showExplanation && (
          <Button onClick={() => {
            setSelected(null);
            setShowExplanation(false);
            if (currentStep + 1 < steps.length) {
              setCurrentStep((s) => s + 1);
            } else {
              setFinished(true);
            }
          }} className="w-full">
            {currentStep + 1 < steps.length ? "Next Step" : "Finish"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

interface CourseDetail {
  id: string;
  title: string;
  description: string | null;
  content: string | null;
  contentType: string;
  difficulty: string;
  status: string;
  required: boolean;
  sortOrder: number;
  thumbnailUrl: string | null;
  videoUrl: string | null;
  pdfUrl: string | null;
  estimatedMinutes: number;
  deadlineDays: number | null;
  createdAt: string;
  category: { id: string; name: string; color: string } | null;
  _count: { enrollments: number; quizzes: number };
  quizzes: { id: string; title: string; status: string; passingScore: number }[];
}

interface Enrollment {
  id: string;
  courseId: string;
  status: string;
  progress: number;
  videoPosition: number;
  startedAt: string;
  lastAccessedAt: string;
  completedAt: string | null;
}

export default function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [courseId, setCourseId] = useState<string>("");
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);

  const resolveParams = useCallback(() => {
    params.then((p) => setCourseId(p.id));
  }, [params]);

  useState(() => { resolveParams(); });

  const { data: course, isLoading } = useQuery<CourseDetail>({
    queryKey: ["course", courseId],
    queryFn: async () => {
      const res = await fetch(`/api/courses/${courseId}`);
      if (!res.ok) throw new Error("Failed to fetch course");
      const data = await res.json();
      return data.data;
    },
    enabled: !!courseId,
  });

  const { data: myCourses } = useQuery({
    queryKey: ["my-courses"],
    queryFn: async () => {
      const res = await fetch("/api/my-courses");
      if (!res.ok) throw new Error("Failed to fetch enrollments");
      const data = await res.json();
      return data.data;
    },
  });

  // Find enrollment for this course
  const myEnrollment = myCourses?.find((e: Enrollment) => e.courseId === courseId);

  const enrollMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/courses/${courseId}/enroll`, { method: "POST" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to enroll");
      }
      return res.json();
    },
    onSuccess: () => {
      toast.success("Enrolled in course!");
      // Refetch to update UI
      window.location.reload();
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  const progressMutation = useMutation({
    mutationFn: async (progress: number) => {
      const res = await fetch(`/api/courses/${courseId}/progress`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ progress }),
      });
      if (!res.ok) throw new Error("Failed to update progress");
      return res.json();
    },
    onSuccess: () => {
      toast.success("Progress updated!");
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold">Course not found</h2>
        <Button variant="link" onClick={() => router.push("/dashboard/courses")} className="mt-4">
          Back to Courses
        </Button>
      </div>
    );
  }

  const statusColors: Record<string, string> = {
    DRAFT: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
    PUBLISHED: "bg-white/[0.06] text-zinc-200 border border-white/[0.08]",
    ARCHIVED: "bg-white/[0.04] text-zinc-400 border border-white/[0.06]",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.push("/dashboard/courses")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <Breadcrumbs
            items={[
              { label: "Dashboard", href: "/dashboard" },
              { label: "Courses", href: "/dashboard/courses" },
              { label: course.title },
            ]}
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <CardTitle className="text-2xl">{course.title}</CardTitle>
              <div className="flex items-center gap-2">
                <Badge className={statusColors[course.status] || ""}>{course.status}</Badge>
                <Badge className={getDifficultyColor(course.difficulty)}>
                  {getDifficultyLabel(course.difficulty)}
                </Badge>
                {course.category && (
                  <Badge variant="outline" style={{ borderColor: course.category.color }}>
                    {course.category.name}
                  </Badge>
                )}
                {course.required && (
                  <Badge variant="destructive">Required</Badge>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              {course.status === "PUBLISHED" && !myEnrollment && (
                <Button onClick={() => enrollMutation.mutate()} disabled={enrollMutation.isPending}>
                  {enrollMutation.isPending ? "Enrolling..." : "Enroll Now"}
                </Button>
              )}
              {course.status === "PUBLISHED" && !course.required && (
                <Button variant="outline" disabled>
                  <Lock className="mr-2 h-4 w-4" />
                  {course.required ? "Required" : "Optional"}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {course.description && (
            <p className="text-muted-foreground">{course.description}</p>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span>{course.estimatedMinutes} min</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span>{course._count.enrollments} enrolled</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Brain className="h-4 w-4 text-muted-foreground" />
              <span>{course._count.quizzes} quizzes</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <BookOpen className="h-4 w-4 text-muted-foreground" />
              <span>{course.contentType}</span>
            </div>
          </div>

          {myEnrollment && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Your Progress</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progress</span>
                    <span>{myEnrollment.progress}%</span>
                  </div>
                  <Progress value={myEnrollment.progress} />
                </div>
                <div className="flex gap-2">
                  {myEnrollment.progress < 100 && (
                    <Button
                      size="sm"
                      onClick={() => progressMutation.mutate(Math.min(100, myEnrollment.progress + 25))}
                    >
                      Update Progress (+25%)
                    </Button>
                  )}
                  {myEnrollment.progress >= 100 && (
                    <Badge className="bg-white/[0.06] text-zinc-200 border border-white/[0.08]">
                      <CheckCircle className="mr-1 h-3 w-3" />
                      Completed
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {course.contentType === "VIDEO" && course.videoUrl && (
            <div>
              <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                <Video className="h-5 w-5" /> Video Content
              </h3>
              <div className="aspect-video rounded-lg overflow-hidden border">
                <video
                  src={course.videoUrl}
                  className="w-full h-full"
                  controls
                  onLoadedMetadata={(e) => {
                    const pos = myEnrollment?.videoPosition || 0;
                    if (pos > 0 && e.currentTarget.duration > pos) {
                      e.currentTarget.currentTime = pos;
                    }
                  }}
                  onTimeUpdate={(e) => {
                    const target = e.currentTarget;
                    if (target.currentTime > 0 && Math.floor(target.currentTime) % 10 === 0) {
                      fetch(`/api/courses/${courseId}/progress`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ videoPosition: target.currentTime }),
                      });
                    }
                  }}
                />
              </div>
            </div>
          )}

          {course.contentType === "INTERACTIVE" && (
            <div>
              <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                <Brain className="h-5 w-5" /> Interactive Scenario
              </h3>
              <InteractiveScenario content={course.content} />
            </div>
          )}

          {course.contentType === "PDF" && course.pdfUrl && (
            <div>
              <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                <FileText className="h-5 w-5" /> PDF Document
              </h3>
              <div className="rounded-lg overflow-hidden border">
                <iframe
                  src={course.pdfUrl}
                  className="w-full h-[800px]"
                />
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                <a href={course.pdfUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-zinc-100">
                  Open PDF in new tab
                </a>
              </p>
            </div>
          )}

          {course.content && (
            <div>
              <h3 className="text-lg font-semibold mb-2">
                {course.contentType === "ARTICLE" ? "Article Content" : "Additional Notes"}
              </h3>
              <div className="prose prose-sm max-w-none text-muted-foreground whitespace-pre-wrap">
                {course.content}
              </div>
            </div>
          )}

          {course.quizzes.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-2">Associated Quizzes</h3>
              <div className="space-y-2">
                {course.quizzes.filter(q => q.status === "PUBLISHED").map((quiz) => (
                  <div key={quiz.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <Link href={`/dashboard/quizzes/${quiz.id}`} className="font-medium hover:underline">
                        {quiz.title}
                      </Link>
                      <p className="text-sm text-muted-foreground">Passing score: {quiz.passingScore}%</p>
                    </div>
                    <Link href={`/dashboard/quizzes/${quiz.id}`}>
                      <Button variant="outline" size="sm">Take Quiz</Button>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Separator />

          <div className="text-sm text-muted-foreground">
            Created {new Date(course.createdAt).toLocaleDateString()}
            {course.deadlineDays && ` • Complete within ${course.deadlineDays} days`}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
