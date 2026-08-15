"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, CheckCircle, XCircle, Trophy, RotateCcw, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

interface QuizQuestion {
  id: string;
  text: string;
  type: string;
  options: string;
  correctAnswer?: string;
  explanation?: string;
  points: number;
  sortOrder: number;
}

interface Quiz {
  id: string;
  title: string;
  description: string | null;
  passingScore: number;
  timeLimitMinutes: number | null;
  maxAttempts: number;
  randomizeQuestions: boolean;
  status: string;
  course: { id: string; title: string } | null;
  questions: QuizQuestion[];
  _count: { attempts: number };
}

interface AttemptAnswer {
  questionId: string;
  selectedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
}

interface QuizAttemptResult {
  id: string;
  score: number;
  totalPoints: number;
  passed: boolean;
  answers: string;
  createdAt: string;
  quiz: { title: string; passingScore: number };
}

export default function QuizDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [quizId, setQuizId] = useState<string>("");
  const [taking, setTaking] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuizAttemptResult | null>(null);
  const [showReview, setShowReview] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  const resolveParams = useCallback(() => {
    params.then((p) => setQuizId(p.id));
  }, [params]);

  useState(() => { resolveParams(); });

  const { data: quiz, isLoading } = useQuery<Quiz>({
    queryKey: ["quiz", quizId],
    queryFn: async () => {
      const res = await fetch(`/api/quizzes/${quizId}`);
      if (!res.ok) throw new Error("Failed to fetch quiz");
      const data = await res.json();
      return data.data;
    },
    enabled: !!quizId,
  });

  const shuffledQuestions = useMemo(() => {
    if (!quiz) return [];
    const questions = [...quiz.questions];
    if (quiz.randomizeQuestions) {
      for (let i = questions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [questions[i], questions[j]] = [questions[j], questions[i]];
      }
    }
    return questions.map((q) => {
      if (!quiz.randomizeQuestions) return q;
      const opts = parseOptions(q.options);
      const shuffledOpts = [...opts];
      for (let i = shuffledOpts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledOpts[i], shuffledOpts[j]] = [shuffledOpts[j], shuffledOpts[i]];
      }
      return { ...q, options: JSON.stringify(shuffledOpts) };
    });
  }, [quiz]);

  useEffect(() => {
    if (!taking || !quiz?.timeLimitMinutes || result) return;
    const timeLimit = quiz.timeLimitMinutes;
    const timer = setTimeout(() => {
      setTimeLeft(timeLimit * 60);
      setStartedAt(Date.now());
    }, 0);
    return () => clearTimeout(timer);
  }, [taking, quiz?.timeLimitMinutes, result]);

  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0 || !taking) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev !== null && prev <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev !== null ? prev - 1 : null;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [taking, result]);

  const { data: attempts } = useQuery<Array<{ id: string; score: number; passed: boolean; createdAt: string }>>({
    queryKey: ["quiz-attempts", quizId],
    queryFn: async () => {
      const res = await fetch(`/api/quizzes/${quizId}/attempts`);
      if (!res.ok) return [];
      const data = await res.json();
      return data.data || [];
    },
    enabled: !!quizId && !taking && !result,
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/quizzes/${quizId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, startedAt }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to submit quiz");
      }
      const data = await res.json();
      return data.data as QuizAttemptResult;
    },
    onSuccess: (data) => {
      setResult(data);
      setTaking(false);
      toast.success(data.passed ? "Congratulations! You passed!" : "Quiz completed. Try again!");
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  function parseOptions(options: string): string[] {
    try {
      return JSON.parse(options);
    } catch {
      return [];
    }
  }

  function handleSubmit() {
    if (!quiz) return;
    const unanswered = shuffledQuestions.filter((q) => !answers[q.id]);
    if (unanswered.length > 0) {
      toast.error(`Please answer all questions (${unanswered.length} remaining)`);
      return;
    }
    submitMutation.mutate();
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!quiz) return null;

  if (result) {
    const parsedAnswers: AttemptAnswer[] = (() => {
      try {
        return JSON.parse(result.answers);
      } catch {
        return [];
      }
    })();

    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <Button variant="ghost" onClick={() => { setResult(null); setAnswers({}); }}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Quiz
        </Button>

        <Card>
          <CardHeader className="text-center">
            <div className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center mb-4 ${result.passed ? "bg-white/[0.06]" : "bg-destructive/10"}`}>
              {result.passed ? (
                <CheckCircle className="h-8 w-8 text-zinc-200" />
              ) : (
                <XCircle className="h-8 w-8 text-destructive" />
              )}
            </div>
            <CardTitle className="text-2xl">
              {result.passed ? "You Passed!" : "Not Quite There"}
            </CardTitle>
            <CardDescription>{quiz.title}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 text-center mb-6">
              <div>
                <p className="text-3xl font-bold">{result.score}%</p>
                <p className="text-sm text-muted-foreground">Your Score</p>
              </div>
              <div>
                <p className="text-3xl font-bold">{quiz.passingScore}%</p>
                <p className="text-sm text-muted-foreground">Passing Score</p>
              </div>
              <div>
                <p className="text-3xl font-bold">{quiz.questions.length}</p>
                <p className="text-sm text-muted-foreground">Questions</p>
              </div>
            </div>

            <Separator className="my-6" />

            <div className="space-y-4">
              <h3 className="font-semibold">Review Answers</h3>
              {shuffledQuestions.map((question, idx) => {
                const options = parseOptions(question.options);
                const userAnswer = parsedAnswers.find((a) => a.questionId === question.id);
                return (
                  <Card key={question.id} className="border-l-4 border-l-muted">
                    <CardContent className="pt-4">
                      <p className="font-medium mb-2">
                        {idx + 1}. {question.text}
                      </p>
                      <div className="space-y-2">
                        {options.map((option) => {
                          const isSelected = userAnswer?.selectedAnswer === option;
                                                  const isCorrect = parsedAnswers.find((a) => a.questionId === question.id)?.isCorrect || option === parsedAnswers.find((a) => a.questionId === question.id)?.correctAnswer;
                          return (
                            <div
                              key={option}
                              className={`flex items-center gap-2 p-2 rounded text-sm ${
                                isCorrect
                                  ? "bg-white/[0.04] text-zinc-200"
                                  : isSelected
                                  ? "bg-destructive/5 text-destructive"
                                  : ""
                              }`}
                            >
                              {isCorrect && <CheckCircle className="h-4 w-4 text-zinc-200" />}
                              {isSelected && !isCorrect && <XCircle className="h-4 w-4 text-destructive" />}
                              {option}
                            </div>
                          );
                        })}
                      </div>
                      {question.explanation && (
                        <p className="mt-2 text-sm text-muted-foreground italic">
                          Explanation: {question.explanation}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <div className="flex gap-3 mt-6 justify-center">
              <Button onClick={() => { setResult(null); setAnswers({}); setTimeLeft(null); }}>
                <RotateCcw className="mr-2 h-4 w-4" />
                Retake Quiz
              </Button>
              {quiz.course && (
                <Button variant="outline" onClick={() => router.push(`/dashboard/courses/${quiz.course!.id}`)}>
                  Back to Course
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (taking) {
    const currentQuestion = shuffledQuestions[currentQuestionIndex];
    const isLastQuestion = currentQuestionIndex === shuffledQuestions.length - 1;
    const currentOptions = currentQuestion ? parseOptions(currentQuestion.options) : [];

    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => { setTaking(false); setAnswers({}); setTimeLeft(null); setCurrentQuestionIndex(0); }}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Cancel
          </Button>
          <div className="flex items-center gap-2">
            {timeLeft !== null && (
              <Badge variant={timeLeft <= 60 ? "destructive" : "outline"} className={timeLeft <= 60 ? "" : ""}>
                {timeLeft <= 60 && <AlertTriangle className="mr-1 h-3 w-3" />}
                {timeLeft > 60 && <Clock className="mr-1 h-3 w-3" />}
                {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, "0")}
              </Badge>
            )}
            <Badge>{Object.keys(answers).length}/{shuffledQuestions.length} answered</Badge>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{quiz.title}</CardTitle>
            {quiz.description && <CardDescription>{quiz.description}</CardDescription>}
          </CardHeader>
          <CardContent className="space-y-8">
            <div className="text-sm text-muted-foreground text-center">
              Question {currentQuestionIndex + 1} of {shuffledQuestions.length}
            </div>

            {currentQuestion && (
              <div key={currentQuestion.id} className="space-y-3">
                <p className="font-medium text-lg">
                  {currentQuestionIndex + 1}. {currentQuestion.text}
                </p>
                <RadioGroup
                  value={answers[currentQuestion.id] || ""}
                  onValueChange={(value) => setAnswers((prev) => ({ ...prev, [currentQuestion.id]: value }))}
                >
                  {currentOptions.map((option) => (
                    <div key={option} className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-accent cursor-pointer">
                      <RadioGroupItem value={option} id={`${currentQuestion.id}-${option}`} />
                      <Label htmlFor={`${currentQuestion.id}-${option}`} className="cursor-pointer flex-1">
                        {option}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            )}

            <Button
              onClick={() => {
                if (isLastQuestion) {
                  handleSubmit();
                } else {
                  setCurrentQuestionIndex((prev) => prev + 1);
                }
              }}
              disabled={submitMutation.isPending}
              className="w-full"
              size="lg"
            >
              {submitMutation.isPending ? "Submitting..." : isLastQuestion ? "Submit Quiz" : "Next"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <Button variant="ghost" onClick={() => router.back()}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back
      </Button>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-2xl">{quiz.title}</CardTitle>
              {quiz.description && <CardDescription className="mt-2">{quiz.description}</CardDescription>}
            </div>
            <Badge className={quiz.status === "PUBLISHED" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}>
              {quiz.status}
            </Badge>
            {quiz.randomizeQuestions && <Badge variant="outline">Randomized</Badge>}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <p className="text-2xl font-bold">{quiz.questions.length}</p>
              <p className="text-sm text-muted-foreground">Questions</p>
            </div>
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <p className="text-2xl font-bold">{quiz.passingScore}%</p>
              <p className="text-sm text-muted-foreground">Pass Score</p>
            </div>
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <p className="text-2xl font-bold">{quiz.maxAttempts}</p>
              <p className="text-sm text-muted-foreground">Max Attempts</p>
            </div>
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <p className="text-2xl font-bold">{quiz.timeLimitMinutes || "∞"}</p>
              <p className="text-sm text-muted-foreground">Minutes</p>
            </div>
          </div>

          {quiz.course && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Course:</span>
              <Badge variant="outline">{quiz.course.title}</Badge>
            </div>
          )}

          <Button onClick={() => { setTaking(true); setCurrentQuestionIndex(0); }} size="lg" className="w-full">
            <Trophy className="mr-2 h-4 w-4" />
            Start Quiz
          </Button>
        </CardContent>
      </Card>

      {attempts && attempts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Previous Attempts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {attempts.map((attempt) => (
                <div key={attempt.id} className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="flex items-center gap-3">
                    {attempt.passed ? (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-600" />
                    )}
                    <div>
                      <p className="font-medium">Score: {attempt.score}%</p>
                      <p className="text-sm text-muted-foreground">
                        {formatDistanceToNow(new Date(attempt.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                  <Badge variant={attempt.passed ? "default" : "destructive"}>
                    {attempt.passed ? "Passed" : "Failed"}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
