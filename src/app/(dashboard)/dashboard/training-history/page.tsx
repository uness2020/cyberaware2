"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { History, Download, Clock, CheckCircle, ArrowRight, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getDifficultyLabel, getDifficultyColor } from "@/lib/difficulty";

interface TrainingEntry {
  id: string;
  status: string;
  progress: number;
  startedAt: string;
  completedAt: string | null;
  createdAt: string;
  course: {
    id: string;
    title: string;
    difficulty: string;
    estimatedMinutes: number;
    required: boolean;
    deadlineDays: number | null;
    category: { name: string; color: string } | null;
  };
  bestScore: number | null;
}

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  COMPLETED: { label: "Completed", color: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20", icon: <CheckCircle className="h-3 w-3" /> },
  IN_PROGRESS: { label: "In Progress", color: "bg-blue-500/10 text-blue-400 border border-blue-500/20", icon: <Clock className="h-3 w-3" /> },
  NOT_STARTED: { label: "Not Started", color: "bg-white/[0.06] text-zinc-400 border border-white/[0.08]", icon: <ArrowRight className="h-3 w-3" /> },
};

export default function TrainingHistoryPage() {
  const [userName, setUserName] = useState("");

  const { data: entries, isLoading } = useQuery<TrainingEntry[]>({
    queryKey: ["my-courses"],
    queryFn: async () => {
      const res = await fetch("/api/my-courses");
      if (!res.ok) throw new Error("Failed to fetch courses");
      const data = await res.json();
      return data.data;
    },
  });

  const { data: profile } = useQuery<{ firstName: string; lastName: string }>({
    queryKey: ["profile"],
    queryFn: async () => {
      const res = await fetch("/api/profile");
      if (!res.ok) return { firstName: "User", lastName: "" };
      const data = await res.json();
      return data.data;
    },
  });

  const sorted = entries
    ? [...entries].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    : [];

  function computeDeadline(enrollment: TrainingEntry): Date | null {
    if (!enrollment.course.deadlineDays) return null;
    const d = new Date(enrollment.createdAt);
    d.setDate(d.getDate() + enrollment.course.deadlineDays);
    return d;
  }

  function handleExportPDF() {
    const profileName = profile ? `${profile.firstName} ${profile.lastName}` : "User";
    const rows = sorted
      .map((e) => {
        const deadline = computeDeadline(e);
        return `<tr>
          <td style="padding:8px;border-bottom:1px solid #eee">${new Date(e.createdAt).toLocaleDateString()}</td>
          <td style="padding:8px;border-bottom:1px solid #eee">${e.course.title}</td>
          <td style="padding:8px;border-bottom:1px solid #eee">${e.status.replace("_", " ")}</td>
          <td style="padding:8px;border-bottom:1px solid #eee">${e.progress}%</td>
          <td style="padding:8px;border-bottom:1px solid #eee">${e.bestScore !== null ? `${e.bestScore}%` : "-"}</td>
          <td style="padding:8px;border-bottom:1px solid #eee">${deadline ? deadline.toLocaleDateString() : "-"}</td>
        </tr>`;
      })
      .join("");

    const html = `<!DOCTYPE html><html><head><title>Training History - ${profileName}</title>
      <style>body{font-family:Arial,sans-serif;padding:40px;color:#333}h1{margin-bottom:4px}table{width:100%;border-collapse:collapse;margin-top:20px}th{text-align:left;padding:8px;border-bottom:2px solid #333;background:#f5f5f5}</style>
      </head><body>
      <h1>Training History</h1>
      <p>${profileName} | Generated ${new Date().toLocaleDateString()}</p>
      <p>${sorted.length} course(s) enrolled | ${sorted.filter((e) => e.status === "COMPLETED").length} completed</p>
      <table><thead><tr><th>Date</th><th>Course</th><th>Status</th><th>Progress</th><th>Best Score</th><th>Deadline</th></tr></thead><tbody>${rows}</tbody></table>
      </body></html>`;
    const w = window.open("", "_blank");
    if (w) {
      w.document.write(html);
      w.document.close();
      setTimeout(() => w.print(), 500);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-8 w-48" />
        <div className="space-y-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
      </div>
    );
  }

  const completedCount = sorted.filter((e) => e.status === "COMPLETED").length;
  const inProgressCount = sorted.filter((e) => e.status === "IN_PROGRESS").length;

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100 flex items-center gap-2">
            <History className="h-6 w-6" />
            Training History
          </h1>
          <p className="text-zinc-400 text-sm">Your complete learning timeline</p>
        </div>
        <Button variant="outline" onClick={handleExportPDF}>
          <Download className="mr-2 h-4 w-4" />
          Export PDF
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-[#141414] border-white/[0.06]">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-zinc-100">{sorted.length}</p>
            <p className="text-xs text-zinc-400">Total Enrolled</p>
          </CardContent>
        </Card>
        <Card className="bg-[#141414] border-white/[0.06]">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-emerald-400">{completedCount}</p>
            <p className="text-xs text-zinc-400">Completed</p>
          </CardContent>
        </Card>
        <Card className="bg-[#141414] border-white/[0.06]">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-blue-400">{inProgressCount}</p>
            <p className="text-xs text-zinc-400">In Progress</p>
          </CardContent>
        </Card>
      </div>

      {sorted.length === 0 ? (
        <Card className="bg-[#141414] border-white/[0.06]">
          <CardContent className="py-12 text-center">
            <History className="mx-auto h-12 w-12 text-zinc-600 mb-4" />
            <h3 className="text-lg font-medium text-zinc-200 mb-2">No training history</h3>
            <p className="text-zinc-500 mb-4">Enroll in courses to start building your training history.</p>
            <Link href="/dashboard/courses">
              <Button>Browse Courses</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="relative">
          <div className="absolute left-4 top-0 bottom-0 w-px bg-white/[0.08]" />
          <div className="space-y-4">
            {sorted.map((entry) => {
              const deadline = computeDeadline(entry);
              const isOverdue = deadline && deadline < new Date() && entry.status !== "COMPLETED";
              const config = statusConfig[entry.status] || statusConfig.NOT_STARTED;
              return (
                <div key={entry.id} className="relative pl-10">
                  <div className="absolute left-2.5 top-4 w-3 h-3 rounded-full bg-white/[0.08] border-2 border-white/[0.15]" />
                  <Card className="bg-[#141414] border-white/[0.06]">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs text-zinc-500">{new Date(entry.createdAt).toLocaleDateString()}</span>
                            <Badge className={`text-xs ${config.color}`}>
                              <span className="mr-1">{config.icon}</span>
                              {config.label}
                            </Badge>
                            {entry.course.required && (
                              <Badge className="text-xs bg-red-500/10 text-red-400 border border-red-500/20">Obligatoire</Badge>
                            )}
                          </div>
                          <Link href={`/dashboard/courses/${entry.course.id}`} className="hover:underline">
                            <h3 className="font-medium text-zinc-200">{entry.course.title}</h3>
                          </Link>
                          <div className="flex items-center gap-3 mt-1 text-xs text-zinc-500">
                            <span className={getDifficultyColor(entry.course.difficulty)}>
                              {getDifficultyLabel(entry.course.difficulty)}
                            </span>
                            {entry.course.category && (
                              <span style={{ color: entry.course.category.color }}>{entry.course.category.name}</span>
                            )}
                            <span>{entry.course.estimatedMinutes} min</span>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0 ml-4">
                          <p className="text-sm font-medium text-zinc-200">{entry.progress}%</p>
                          {entry.bestScore !== null && (
                            <p className="text-xs text-zinc-500">Best: {entry.bestScore}%</p>
                          )}
                          {isOverdue && (
                            <p className="text-xs text-red-400 flex items-center gap-1 mt-1">
                              <AlertTriangle className="h-3 w-3" />
                              Overdue
                            </p>
                          )}
                          {deadline && !isOverdue && entry.status !== "COMPLETED" && (
                            <p className="text-xs text-zinc-500 mt-1">
                              Due: {deadline.toLocaleDateString()}
                            </p>
                          )}
                          {entry.completedAt && (
                            <p className="text-xs text-emerald-400 mt-1">
                              Completed: {new Date(entry.completedAt).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
