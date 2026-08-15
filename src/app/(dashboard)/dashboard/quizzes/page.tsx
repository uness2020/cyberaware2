"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  Brain,
  Loader2,
  Eye,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

const quizSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  passingScore: z.number().int().min(0).max(100).optional(),
  timeLimitMinutes: z.number().int().min(1).optional().nullable(),
  maxAttempts: z.number().int().min(1).optional(),
  randomizeQuestions: z.boolean().optional(),
  courseId: z.string().optional().nullable(),
  status: z.string().optional(),
});

type QuizFormData = z.infer<typeof quizSchema>;

interface Quiz {
  id: string;
  title: string;
  description: string | null;
  passingScore: number;
  timeLimitMinutes: number | null;
  maxAttempts: number;
  randomizeQuestions: boolean;
  status: string;
  createdAt: string;
  course: { id: string; title: string } | null;
  _count: { questions: number; attempts: number };
}

interface Course {
  id: string;
  title: string;
}

interface PaginatedQuizzes {
  items: Quiz[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const statusColors: Record<string, string> = {
  DRAFT: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
  PUBLISHED: "bg-white/[0.06] text-zinc-200 border border-white/[0.08]",
  ARCHIVED: "bg-white/[0.04] text-zinc-400 border border-white/[0.06]",
};

export default function QuizzesPage() {
  const queryClient = useQueryClient();
  const [userRole, setUserRole] = useState<string>("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importQuizId, setImportQuizId] = useState("");
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importResult, setImportResult] = useState<{ imported: number; errors: { row: number; error: string }[]; total: number } | null>(null);
  const [isAIGenOpen, setIsAIGenOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState("");
  const [aiCount, setAiCount] = useState(5);
  const [aiDifficulty, setAiDifficulty] = useState("INTERMEDIATE");
  const [aiCourseId, setAiCourseId] = useState("");
  const [aiResult, setAiResult] = useState<{ questions: { text: string; correctAnswer: string }[]; savedToQuiz: string | null; quizTitle?: string } | null>(null);

  useState(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setUserRole(d.data?.role?.name || "")).catch(() => {});
  });

  const canWrite = userRole === "ADMIN";

  const { data: quizzes, isLoading } = useQuery<PaginatedQuizzes>({
    queryKey: ["quizzes", search, page, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: "10",
        ...(search && { search }),
        ...(statusFilter !== "ALL" && { status: statusFilter }),
      });
      const res = await fetch(`/api/quizzes?${params}`);
      if (!res.ok) throw new Error("Failed to fetch quizzes");
      const data = await res.json();
      return data.data;
    },
  });

  const { data: courses } = useQuery<Course[]>({
    queryKey: ["courses-list"],
    queryFn: async () => {
      const res = await fetch("/api/courses?pageSize=100&status=PUBLISHED");
      if (!res.ok) throw new Error("Failed to fetch courses");
      const data = await res.json();
      return data.data.items;
    },
  });

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<QuizFormData>({
    resolver: zodResolver(quizSchema),
    defaultValues: { passingScore: 70, maxAttempts: 3, randomizeQuestions: false, status: "DRAFT" },
  });

  const { register: registerEdit, handleSubmit: handleEditSubmit, reset: resetEdit, formState: { errors: editErrors } } = useForm<QuizFormData>({
    resolver: zodResolver(quizSchema),
  });

  const createMutation = useMutation({
    mutationFn: async (data: QuizFormData) => {
      const res = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Failed to create quiz");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quizzes"] });
      setIsCreateOpen(false);
      reset();
      toast.success("Quiz created successfully");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (data: QuizFormData) => {
      if (!selectedQuiz) throw new Error("No quiz selected");
      const res = await fetch(`/api/quizzes/${selectedQuiz.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Failed to update quiz");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quizzes"] });
      setIsEditOpen(false);
      setSelectedQuiz(null);
      resetEdit();
      toast.success("Quiz updated successfully");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/quizzes/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Failed to delete quiz");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quizzes"] });
      setIsDeleteOpen(false);
      setSelectedQuiz(null);
      toast.success("Quiz deleted successfully");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const importMutation = useMutation({
    mutationFn: async () => {
      if (!importFile || !importQuizId) throw new Error("Select a quiz and file");
      const formData = new FormData();
      formData.append("file", importFile);
      const res = await fetch(`/api/quizzes/${importQuizId}/questions/import`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Import failed");
      }
      return res.json();
    },
    onSuccess: (data) => {
      setImportResult(data.data);
      queryClient.invalidateQueries({ queryKey: ["quizzes"] });
      toast.success(`Imported ${data.data.imported} questions`);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const aiGenMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/quizzes/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: aiTopic,
          count: aiCount,
          difficulty: aiDifficulty,
          courseId: aiCourseId || undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Generation failed");
      }
      return res.json();
    },
    onSuccess: (data) => {
      setAiResult(data.data);
      queryClient.invalidateQueries({ queryKey: ["quizzes"] });
      toast.success(`Generated ${data.data.count} questions`);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  function openEdit(quiz: Quiz) {
    setSelectedQuiz(quiz);
    resetEdit({
      title: quiz.title,
      description: quiz.description || "",
      passingScore: quiz.passingScore,
      timeLimitMinutes: quiz.timeLimitMinutes,
      maxAttempts: quiz.maxAttempts,
      randomizeQuestions: quiz.randomizeQuestions,
      courseId: quiz.course?.id || "",
      status: quiz.status,
    });
    setIsEditOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Quizzes</h2>
          <p className="text-muted-foreground">Manage quizzes and assessments</p>
        </div>
        {canWrite && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => { setIsImportOpen(true); setImportResult(null); setImportFile(null); setImportQuizId(""); }}>
              <Upload className="mr-2 h-4 w-4" />
              Import CSV
            </Button>
            <Button variant="outline" onClick={() => { setIsAIGenOpen(true); setAiResult(null); setAiTopic(""); }}>
              <Brain className="mr-2 h-4 w-4" />
              Generate with AI
            </Button>
            <Button onClick={() => setIsCreateOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Quiz
            </Button>
          </div>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search quizzes..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={(v) => { if (v) { setStatusFilter(v); setPage(1); } }}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Status</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="PUBLISHED">Published</SelectItem>
                <SelectItem value="ARCHIVED">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quiz</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Questions</TableHead>
                  <TableHead>Pass Score</TableHead>
                  <TableHead>Attempts</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {quizzes?.items.map((quiz) => (
                  <TableRow key={quiz.id}>
                    <TableCell>
                      <Link href={`/dashboard/quizzes/${quiz.id}`} className="hover:underline">
                        <p className="font-medium">{quiz.title}</p>
                        {quiz.description && (
                          <p className="text-sm text-muted-foreground line-clamp-1">{quiz.description}</p>
                        )}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {quiz.course ? (
                        <Badge variant="outline">{quiz.course.title}</Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">-</span>
                      )}
                    </TableCell>
                    <TableCell>{quiz._count.questions}</TableCell>
                    <TableCell>{quiz.passingScore}%</TableCell>
                    <TableCell>{quiz._count.attempts}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[quiz.status] || ""}>{quiz.status}</Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => window.location.href = `/dashboard/quizzes/${quiz.id}`}>
                            <Eye className="mr-2 h-4 w-4" />
                            View
                          </DropdownMenuItem>
                          {canWrite && (
                            <>
                              <DropdownMenuItem onClick={() => openEdit(quiz)}>
                                <Pencil className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => { setSelectedQuiz(quiz); setIsDeleteOpen(true); }}
                                className="text-destructive"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
                {quizzes?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12">
                      <Brain className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                      <p className="text-lg font-medium">No quizzes found</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {search || statusFilter !== "ALL"
                          ? "Try adjusting your filters"
                          : "Create your first quiz to get started"}
                      </p>
                      {!search && statusFilter === "ALL" && canWrite && (
                        <Button className="mt-4" onClick={() => setIsCreateOpen(true)}>
                          <Plus className="mr-2 h-4 w-4" />
                          Add Quiz
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}

          {quizzes && quizzes.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                Showing {(page - 1) * 10 + 1} to {Math.min(page * 10, quizzes.total)} of {quizzes.total}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage(page - 1)} disabled={page === 1}>Previous</Button>
                <Button variant="outline" size="sm" onClick={() => setPage(page + 1)} disabled={page >= quizzes.totalPages}>Next</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Quiz</DialogTitle>
            <DialogDescription>Add a new quiz</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit((data) => createMutation.mutate(data))} className="space-y-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input {...register("title")} placeholder="Quiz title" />
              {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input {...register("description")} placeholder="Optional description" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Passing Score (%)</Label>
                <Input type="number" {...register("passingScore", { valueAsNumber: true })} />
              </div>
              <div className="space-y-2">
                <Label>Max Attempts</Label>
                <Input type="number" {...register("maxAttempts", { valueAsNumber: true })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Time Limit (min)</Label>
                <Input type="number" {...register("timeLimitMinutes", { valueAsNumber: true })} placeholder="No limit" />
              </div>
              <div className="space-y-2">
                <Label>Course</Label>
                <Select onValueChange={(v: string | null) => { if (v) setValue("courseId", v); }}>
                  <SelectTrigger><SelectValue placeholder="Link to course" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {courses?.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select defaultValue="DRAFT" onValueChange={(v) => { if (v) setValue("status", v); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="PUBLISHED">Published</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { setIsCreateOpen(false); reset(); }}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Quiz
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Quiz</DialogTitle>
            <DialogDescription>Update quiz details</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit((data) => updateMutation.mutate(data))} className="space-y-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input {...registerEdit("title")} />
              {editErrors.title && <p className="text-sm text-destructive">{editErrors.title.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input {...registerEdit("description")} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Passing Score (%)</Label>
                <Input type="number" {...registerEdit("passingScore", { valueAsNumber: true })} />
              </div>
              <div className="space-y-2">
                <Label>Max Attempts</Label>
                <Input type="number" {...registerEdit("maxAttempts", { valueAsNumber: true })} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { setIsEditOpen(false); resetEdit(); }}>Cancel</Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Quiz</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{selectedQuiz?.title}&quot;? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsDeleteOpen(false); setSelectedQuiz(null); }}>Cancel</Button>
            <Button variant="destructive" onClick={() => selectedQuiz && deleteMutation.mutate(selectedQuiz.id)} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Import Questions from CSV</DialogTitle>
            <DialogDescription>
              Upload a CSV file with columns: question_text, type, choices (pipe-separated), correct_answer, explanation_text
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Select Quiz</Label>
              <select
                value={importQuizId}
                onChange={(e) => setImportQuizId(e.target.value)}
                className="w-full p-2 rounded-lg border border-white/[0.08] bg-white/[0.02] text-sm"
              >
                <option value="">Choose a quiz...</option>
                {quizzes?.items.map((q) => (
                  <option key={q.id} value={q.id}>{q.title}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>CSV File</Label>
              <Input
                type="file"
                accept=".csv"
                onChange={(e) => setImportFile(e.target.files?.[0] || null)}
              />
            </div>
            {importResult && (
              <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06] space-y-1">
                <p className="text-sm font-medium">Import Complete: {importResult.imported}/{importResult.total} questions imported</p>
                {importResult.errors.length > 0 && (
                  <div className="text-xs text-destructive space-y-1 mt-2">
                    {importResult.errors.map((err, i) => (
                      <p key={i}>Row {err.row}: {err.error}</p>
                    ))}
                  </div>
                )}
              </div>
            )}
            <Button
              onClick={() => importMutation.mutate()}
              disabled={!importQuizId || !importFile || importMutation.isPending}
              className="w-full"
            >
              {importMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Import Questions
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isAIGenOpen} onOpenChange={setIsAIGenOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Generate Questions with AI</DialogTitle>
            <DialogDescription>Generate quiz questions on any cybersecurity topic using AI</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Topic</Label>
              <Input
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="e.g., Phishing awareness, Password security, Network defense..."
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Number of Questions</Label>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={aiCount}
                  onChange={(e) => setAiCount(parseInt(e.target.value) || 5)}
                />
              </div>
              <div className="space-y-2">
                <Label>Difficulty</Label>
                <select
                  value={aiDifficulty}
                  onChange={(e) => setAiDifficulty(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Save to Quiz (optional)</Label>
              <select
                value={aiCourseId}
                onChange={(e) => setAiCourseId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Generate only (preview)</option>
                {courses?.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">If a quiz exists for this course, questions will be added to it automatically</p>
            </div>
            {aiResult && (
              <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06] space-y-2 max-h-60 overflow-y-auto">
                <p className="text-sm font-medium">
                  Generated {aiResult.questions.length} question(s)
                  {aiResult.savedToQuiz && ` → saved to "${aiResult.quizTitle}"`}
                </p>
                {aiResult.questions.map((q: { text: string; correctAnswer: string }, i: number) => (
                  <div key={i} className="text-xs text-muted-foreground space-y-1">
                    <p className="text-zinc-200">{i + 1}. {q.text}</p>
                    <p>Answer: {q.correctAnswer}</p>
                  </div>
                ))}
              </div>
            )}
            <Button
              onClick={() => aiGenMutation.mutate()}
              disabled={!aiTopic || aiGenMutation.isPending}
              className="w-full"
            >
              {aiGenMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Brain className="mr-2 h-4 w-4" />
              )}
              {aiGenMutation.isPending ? "Generating..." : "Generate Questions"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
