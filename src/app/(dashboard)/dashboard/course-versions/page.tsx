"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GitBranch, RotateCcw, Plus, Clock, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface CourseVersion {
  id: string;
  version: number;
  title: string;
  description: string | null;
  content: string | null;
  contentType: string;
  changeLog: string;
  publishedAt: string | null;
  createdAt: string;
}

interface Course {
  id: string;
  title: string;
}

export default function CourseVersionsPage() {
  const queryClient = useQueryClient();
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [changeLog, setChangeLog] = useState("");

  const { data: courses = [] } = useQuery<Course[]>({
    queryKey: ["courses-list"],
    queryFn: async () => {
      const res = await fetch("/api/courses?pageSize=100");
      if (!res.ok) return [];
      const data = await res.json();
      return data.data?.items || [];
    },
  });

  const { data: versions = [], isLoading } = useQuery<CourseVersion[]>({
    queryKey: ["course-versions", selectedCourse],
    queryFn: async () => {
      const res = await fetch(`/api/courses/${selectedCourse}/versions`);
      if (!res.ok) return [];
      const data = await res.json();
      return data.data || [];
    },
    enabled: !!selectedCourse,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/courses/${selectedCourse}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ changeLog }),
      });
      if (!res.ok) throw new Error("Failed to create version");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-versions", selectedCourse] });
      setIsCreateOpen(false);
      setChangeLog("");
      toast.success("Version created");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rollbackMutation = useMutation({
    mutationFn: async (versionId: string) => {
      const res = await fetch(`/api/courses/${selectedCourse}/versions/${versionId}`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed to rollback");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-versions", selectedCourse] });
      toast.success("Rolled back successfully");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Course Version History</h1>
          <p className="text-zinc-400 text-sm">Track changes and roll back to previous versions</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="w-72">
          <Label className="text-zinc-400 text-sm mb-1 block">Select Course</Label>
          <Select value={selectedCourse} onValueChange={(v) => { if (v) setSelectedCourse(v); }}>
            <SelectTrigger>
              <SelectValue placeholder="Choose a course" />
            </SelectTrigger>
            <SelectContent>
              {courses.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {selectedCourse && (
          <Button onClick={() => setIsCreateOpen(true)} className="mt-5">
            <Plus className="h-4 w-4 mr-1" />Create Snapshot
          </Button>
        )}
      </div>

      {selectedCourse && (
        <Card className="bg-[#141414] border-white/[0.06]">
          <CardHeader>
            <CardTitle className="text-zinc-100 flex items-center gap-2">
              <GitBranch className="h-5 w-5" />Version History ({versions.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => <div key={i} className="h-16 bg-white/[0.04] rounded-lg animate-pulse" />)}
              </div>
            ) : versions.length === 0 ? (
              <p className="text-zinc-500 text-sm text-center py-8">No versions yet. Create a snapshot to start tracking changes.</p>
            ) : (
              <ScrollArea className="max-h-[500px]">
                <div className="space-y-3">
                  {versions.map((v, idx) => (
                    <div key={v.id} className="flex items-center gap-4 p-4 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                      <div className="w-10 h-10 rounded-lg bg-white/[0.06] flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-mono text-zinc-300">v{v.version}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-sm font-medium text-zinc-200">{v.title}</p>
                          <Badge variant="outline" className="border-white/[0.08] text-zinc-400 text-[10px]">{v.contentType}</Badge>
                          {v.publishedAt && <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px]">Published</Badge>}
                        </div>
                        <p className="text-xs text-zinc-500">{v.changeLog}</p>
                        <p className="text-[10px] text-zinc-600 mt-1 flex items-center gap-1">
                          <Clock className="h-2.5 w-2.5" />
                          {new Date(v.createdAt).toLocaleString()}
                        </p>
                      </div>
                      {idx > 0 && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-white/[0.08] text-zinc-400 hover:bg-white/[0.04]"
                          onClick={() => rollbackMutation.mutate(v.id)}
                          disabled={rollbackMutation.isPending}
                        >
                          <RotateCcw className="h-3 w-3 mr-1" />Rollback
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Version Snapshot</DialogTitle>
            <DialogDescription>Save the current state of this course as a new version.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Change Log</Label>
              <Input
                value={changeLog}
                onChange={(e) => setChangeLog(e.target.value)}
                placeholder="Describe what changed..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
            <Button onClick={() => createMutation.mutate()} disabled={!changeLog.trim() || createMutation.isPending}>
              {createMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              Create Version
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
