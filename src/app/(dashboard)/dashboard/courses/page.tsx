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
  BookOpen,
  Loader2,
  Eye,
  Archive,
  RotateCcw,
  Users,
  Check,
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
import { getDifficultyLabel, getDifficultyColor } from "@/lib/difficulty";
import { RichTextEditor } from "@/components/ui/rich-text-editor";

const courseSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  content: z.string().optional(),
  contentType: z.string().optional(),
  difficulty: z.string().optional(),
  videoUrl: z.string().optional().nullable(),
  pdfUrl: z.string().optional().nullable(),
  categoryId: z.string().optional(),
  required: z.boolean().optional(),
  estimatedMinutes: z.number().int().min(1).optional(),
  deadlineDays: z.number().int().min(1).optional().nullable(),
  status: z.string().optional(),
});

type CourseFormData = z.infer<typeof courseSchema>;

interface Course {
  id: string;
  title: string;
  description: string | null;
  contentType: string;
  difficulty: string;
  videoUrl: string | null;
  pdfUrl: string | null;
  status: string;
  required: boolean;
  estimatedMinutes: number;
  deadlineDays: number | null;
  sortOrder: number;
  createdAt: string;
  category: { id: string; name: string; color: string | null } | null;
  _count: { enrollments: number; quizzes: number };
}

interface Category {
  id: string;
  name: string;
  color: string | null;
  _count: { courses: number };
}

interface PaginatedCourses {
  items: Course[];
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

export default function CoursesPage() {
  const queryClient = useQueryClient();
  const [userRole, setUserRole] = useState<string>("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
  const [requireTraining, setRequireTraining] = useState(false);
  const [deadline, setDeadline] = useState("");

  useState(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setUserRole(d.data?.role?.name || "")).catch(() => {});
  });

  const canWrite = userRole === "ADMIN";

  const { data: courses, isLoading } = useQuery<PaginatedCourses>({
    queryKey: ["courses", search, page, statusFilter, categoryFilter],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: "10",
        ...(search && { search }),
        ...(statusFilter !== "ALL" && { status: statusFilter }),
        ...(categoryFilter !== "ALL" && { categoryId: categoryFilter }),
      });
      const res = await fetch(`/api/courses?${params}`);
      if (!res.ok) throw new Error("Failed to fetch courses");
      const data = await res.json();
      return data.data;
    },
  });

  const { data: categories } = useQuery<Category[]>({
    queryKey: ["categories"],
    queryFn: async () => {
      const res = await fetch("/api/categories");
      if (!res.ok) throw new Error("Failed to fetch categories");
      const data = await res.json();
      return data.data.items;
    },
  });

  const { data: teams } = useQuery<Array<{ id: string; name: string; department: string | null; _count: { members: number } }>>({
    queryKey: ["teams", "all"],
    queryFn: async () => {
      const res = await fetch("/api/teams?pageSize=100");
      if (!res.ok) throw new Error("Failed to fetch teams");
      const data = await res.json();
      return data.data.items;
    },
  });

  const { data: courseAssignments } = useQuery<Array<{ id: string; required: boolean; deadline: string | null; team: { id: string; name: string } }>>({
    queryKey: ["course-teams", selectedCourse?.id],
    queryFn: async () => {
      if (!selectedCourse) return [];
      const res = await fetch(`/api/courses/${selectedCourse.id}/teams`);
      if (!res.ok) return [];
      const data = await res.json();
      return data.data;
    },
    enabled: !!selectedCourse,
  });

  const assignMutation = useMutation({
    mutationFn: async ({ action, teamIds, required, deadline }: { action: "assign" | "unassign"; teamIds: string[]; required: boolean; deadline: string }) => {
      if (!selectedCourse) throw new Error("No course selected");
      const res = await fetch(`/api/courses/${selectedCourse.id}/teams`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, teamIds, required, deadline: deadline || null }),
      });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Failed to update team assignment");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-teams", selectedCourse?.id] });
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      toast.success("Course assignment updated");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  function openAssign(course: Course) {
    setSelectedCourse(course);
    setSelectedTeamIds([]);
    setRequireTraining(false);
    setDeadline("");
    setIsAssignOpen(true);
  }

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CourseFormData>({
    resolver: zodResolver(courseSchema),
    defaultValues: { required: false, estimatedMinutes: 15, status: "DRAFT" },
  });

  const {
    register: registerEdit,
    handleSubmit: handleEditSubmit,
    reset: resetEdit,
    watch: watchEdit,
    setValue: setValueEdit,
    formState: { errors: editErrors },
  } = useForm<CourseFormData>({
    resolver: zodResolver(courseSchema),
  });

  const createMutation = useMutation({
    mutationFn: async (data: CourseFormData) => {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Failed to create course");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      setIsCreateOpen(false);
      reset();
      toast.success("Course created successfully");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (data: CourseFormData) => {
      if (!selectedCourse) throw new Error("No course selected");
      const res = await fetch(`/api/courses/${selectedCourse.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Failed to update course");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      setIsEditOpen(false);
      setSelectedCourse(null);
      resetEdit();
      toast.success("Course updated successfully");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/courses/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Failed to delete course");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      setIsDeleteOpen(false);
      setSelectedCourse(null);
      toast.success("Course deleted successfully");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const archiveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/courses/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ARCHIVED" }),
      });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Failed to archive course");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      toast.success("Course archived");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const restoreMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/courses/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "PUBLISHED" }),
      });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Failed to restore course");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      toast.success("Course restored to Published");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  function onSubmit(data: CourseFormData) {
    createMutation.mutate(data);
  }

  function onEditSubmit(data: CourseFormData) {
    updateMutation.mutate(data);
  }

  function openEdit(course: Course) {
    setSelectedCourse(course);
    resetEdit({
      title: course.title,
      description: course.description || "",
      content: "",
      contentType: course.contentType,
      difficulty: course.difficulty,
      videoUrl: course.videoUrl || "",
      pdfUrl: course.pdfUrl || "",
      categoryId: course.category?.id || "",
      required: course.required,
      estimatedMinutes: course.estimatedMinutes,
      deadlineDays: course.deadlineDays,
      status: course.status,
    });
    setIsEditOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Courses</h2>
          <p className="text-muted-foreground">
            Manage training courses and learning content
          </p>
        </div>
        {canWrite && (
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Course
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search courses..."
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
            <Select value={categoryFilter} onValueChange={(v) => { if (v) { setCategoryFilter(v); setPage(1); } }}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                {categories?.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                ))}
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
                  <TableHead>Course</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Difficulty</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Required</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Enrolled</TableHead>
                  <TableHead className="w-[70px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {courses?.items.map((course) => (
                  <TableRow key={course.id}>
                    <TableCell>
                      <Link href={`/dashboard/courses/${course.id}`} className="hover:underline">
                        <p className="font-medium">{course.title}</p>
                        <p className="text-sm text-muted-foreground line-clamp-1">
                          {course.description || "No description"}
                        </p>
                      </Link>
                    </TableCell>
                    <TableCell>
                      {course.category ? (
                        <Badge variant="outline" style={{ borderColor: course.category.color || undefined }}>
                          {course.category.name}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge className={getDifficultyColor(course.difficulty)}>
                        {getDifficultyLabel(course.difficulty)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={statusColors[course.status] || ""}>
                        {course.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {course.required ? (
                        <Badge variant="destructive">Required</Badge>
                      ) : (
                        <Badge variant="secondary">Optional</Badge>
                      )}
                    </TableCell>
                    <TableCell>{course.estimatedMinutes}m</TableCell>
                    <TableCell>{course._count.enrollments}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => window.location.href = `/dashboard/courses/${course.id}`}>
                            <Eye className="mr-2 h-4 w-4" />
                            View
                          </DropdownMenuItem>
                          {canWrite && (
                            <>
                              <DropdownMenuItem onClick={() => openEdit(course)}>
                                <Pencil className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => openAssign(course)}>
                                <Users className="mr-2 h-4 w-4" />
                                Assign to Teams
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => { setSelectedCourse(course); setIsDeleteOpen(true); }}
                                className="text-destructive"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                              {course.status === "PUBLISHED" && (
                                <DropdownMenuItem onClick={() => archiveMutation.mutate(course.id)}>
                                  <Archive className="mr-2 h-4 w-4" />
                                  Archive
                                </DropdownMenuItem>
                              )}
                              {course.status === "ARCHIVED" && (
                                <DropdownMenuItem onClick={() => restoreMutation.mutate(course.id)}>
                                  <RotateCcw className="mr-2 h-4 w-4" />
                                  Restore
                                </DropdownMenuItem>
                              )}
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
                {courses?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12">
                      <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                      <p className="text-lg font-medium">No courses found</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {search || statusFilter !== "ALL" || categoryFilter !== "ALL"
                          ? "Try adjusting your filters"
                          : "Create your first course to get started"}
                      </p>
                      {!search && statusFilter === "ALL" && categoryFilter === "ALL" && canWrite && (
                        <Button className="mt-4" onClick={() => setIsCreateOpen(true)}>
                          <Plus className="mr-2 h-4 w-4" />
                          Add Course
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}

          {courses && courses.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                Showing {(page - 1) * 10 + 1} to {Math.min(page * 10, courses.total)} of {courses.total}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage(page - 1)} disabled={page === 1}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPage(page + 1)} disabled={page >= courses.totalPages}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Course</DialogTitle>
            <DialogDescription>Add a new training course</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input {...register("title")} placeholder="Course title" />
              {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <textarea className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm" {...register("description")} placeholder="Brief description" />
            </div>
            <div className="space-y-2">
              <Label>Content</Label>
              <RichTextEditor value={watch("content") || ""} onChange={(val) => setValue("content", val)} placeholder="Write your course content here..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Content Type</Label>
                <Select defaultValue="ARTICLE" onValueChange={(v) => { if (v) setValue("contentType", v); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ARTICLE">Article</SelectItem>
                    <SelectItem value="VIDEO">Video</SelectItem>
                    <SelectItem value="PDF">PDF</SelectItem>
                    <SelectItem value="INTERACTIVE">Interactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                                <Select onValueChange={(v: string | null) => { if (v !== null) setValue("categoryId", v); }}>
                  <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    {categories?.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Difficulty Level</Label>
              <Select defaultValue="BEGINNER" onValueChange={(v) => { if (v) setValue("difficulty", v); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="BEGINNER">Beginner</SelectItem>
                  <SelectItem value="INTERMEDIATE">Intermediate</SelectItem>
                  <SelectItem value="ADVANCED">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Video URL (for Video courses)</Label>
              <Input {...register("videoUrl")} placeholder="https://www.youtube.com/embed/..." />
            </div>
            <div className="space-y-2">
              <Label>PDF URL (for PDF courses)</Label>
              <Input {...register("pdfUrl")} placeholder="https://example.com/document.pdf" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Est. Minutes</Label>
                <Input type="number" {...register("estimatedMinutes", { valueAsNumber: true })} />
              </div>
              <div className="space-y-2">
                <Label>Deadline (days)</Label>
                <Input type="number" {...register("deadlineDays", { valueAsNumber: true })} placeholder="Optional" />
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
                Create Course
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Course</DialogTitle>
            <DialogDescription>Update course details</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit(onEditSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input {...registerEdit("title")} />
              {editErrors.title && <p className="text-sm text-destructive">{editErrors.title.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <textarea className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm" {...registerEdit("description")} />
            </div>
            <div className="space-y-2">
              <Label>Content</Label>
              <RichTextEditor value={watchEdit("content") || ""} onChange={(val) => setValueEdit("content", val)} placeholder="Edit course content..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Content Type</Label>
                <Select value={watchEdit("contentType") || "ARTICLE"} onValueChange={(v) => { if (v) setValueEdit("contentType", v); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ARTICLE">Article</SelectItem>
                    <SelectItem value="VIDEO">Video</SelectItem>
                    <SelectItem value="PDF">PDF</SelectItem>
                    <SelectItem value="INTERACTIVE">Interactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={watchEdit("categoryId") || ""} onValueChange={(v: string | null) => { if (v !== null) setValueEdit("categoryId", v); }}>
                  <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {categories?.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Difficulty Level</Label>
              <Select value={watchEdit("difficulty") || "BEGINNER"} onValueChange={(v) => { if (v) setValueEdit("difficulty", v); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="BEGINNER">Beginner</SelectItem>
                  <SelectItem value="INTERMEDIATE">Intermediate</SelectItem>
                  <SelectItem value="ADVANCED">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Video URL (for Video courses)</Label>
              <Input {...registerEdit("videoUrl")} placeholder="https://www.youtube.com/embed/..." />
            </div>
            <div className="space-y-2">
              <Label>PDF URL (for PDF courses)</Label>
              <Input {...registerEdit("pdfUrl")} placeholder="https://example.com/document.pdf" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Est. Minutes</Label>
                <Input type="number" {...registerEdit("estimatedMinutes", { valueAsNumber: true })} />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={watchEdit("status") || "DRAFT"} onValueChange={(v) => { if (v) setValueEdit("status", v); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DRAFT">Draft</SelectItem>
                    <SelectItem value="PUBLISHED">Published</SelectItem>
                    <SelectItem value="ARCHIVED">Archived</SelectItem>
                  </SelectContent>
                </Select>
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
            <DialogTitle>Delete Course</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{selectedCourse?.title}&quot;? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsDeleteOpen(false); setSelectedCourse(null); }}>Cancel</Button>
            <Button variant="destructive" onClick={() => selectedCourse && deleteMutation.mutate(selectedCourse.id)} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isAssignOpen} onOpenChange={setIsAssignOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Assign to Teams</DialogTitle>
            <DialogDescription>
              Assign &quot;{selectedCourse?.title}&quot; to teams. All team members are enrolled immediately.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Teams</Label>
              {teams && teams.length > 0 ? (
                <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] max-h-48 overflow-y-auto">
                  {teams.map((team) => {
                    const isAssigned = courseAssignments?.some((a) => a.team.id === team.id);
                    const isSelected = selectedTeamIds.includes(team.id);
                    return (
                      <div
                        key={team.id}
                        className="flex items-center justify-between px-3 py-2.5 border-b border-white/[0.04] last:border-0 cursor-pointer hover:bg-white/[0.03]"
                        onClick={() => {
                          setSelectedTeamIds((prev) =>
                            isSelected ? prev.filter((id) => id !== team.id) : [...prev, team.id]
                          );
                        }}
                      >
                        <div>
                          <p className="text-sm font-medium">{team.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {team.department || "No department"} · {team._count.members} members
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {isAssigned && <Badge variant="outline" className="text-xs">Assigned</Badge>}
                          <div className={`flex h-5 w-5 items-center justify-center rounded border ${isSelected ? "bg-primary border-primary" : "border-input"}`}>
                            {isSelected && <Check className="h-3.5 w-3.5 text-primary-foreground" />}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No teams available. Create a team first.</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                id="requireTraining"
                type="checkbox"
                className="h-4 w-4 rounded border-input"
                checked={requireTraining}
                onChange={(e) => setRequireTraining(e.target.checked)}
              />
              <Label htmlFor="requireTraining">Mark as required training</Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="deadline">Deadline (optional)</Label>
              <Input
                id="deadline"
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>

            {courseAssignments && courseAssignments.length > 0 && (
              <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                <p className="text-xs font-medium mb-2 text-muted-foreground">Currently assigned to</p>
                <div className="flex flex-wrap gap-2">
                  {courseAssignments.map((a) => (
                    <Badge key={a.id} variant="secondary" className="text-xs">
                      {a.team.name}
                      {a.required ? " · required" : ""}
                      {a.deadline ? ` · due ${new Date(a.deadline).toLocaleDateString()}` : ""}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={assignMutation.isPending || selectedTeamIds.length === 0}
                onClick={() => assignMutation.mutate({ action: "unassign", teamIds: selectedTeamIds, required: requireTraining, deadline })}
              >
                {assignMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Remove from selected
              </Button>
              <Button
                size="sm"
                disabled={assignMutation.isPending || selectedTeamIds.length === 0}
                onClick={() => assignMutation.mutate({ action: "assign", teamIds: selectedTeamIds, required: requireTraining, deadline })}
              >
                {assignMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Assign to selected ({selectedTeamIds.length})
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
