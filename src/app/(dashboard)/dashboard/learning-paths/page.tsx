"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Target, BookOpen, TrendingDown, Lightbulb, Plus, Loader2, Trash2, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

interface Goal { id: string; title: string; description: string | null; progress: number; target: number; status: string; targetDate: string | null }
interface WeakTopic { topic: string; score: number; attempts: number; weakPoints: string[] }
interface WeakCategory { category: string; passRate: number; total: number; passed: number }
interface Recommended { id: string; title: string; difficulty: string; category: { name: string; color: string } | null }
interface Recommendations { recommended: Recommended[]; inProgressCount: number; completedCount: number; weakTopics: WeakTopic[]; weakCategories: WeakCategory[] }
interface PathItem { id: string; course: { id: string; title: string; difficulty: string } }
interface Path { id: string; title: string; description: string | null; difficulty: string; items: PathItem[]; _count: { items: number } }

export default function LearningPathsPage() {
  const queryClient = useQueryClient();
  const [isGoalOpen, setIsGoalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalDesc, setGoalDesc] = useState("");

  const { data: goals = [] } = useQuery<Goal[]>({
    queryKey: ["adaptive-goals"],
    queryFn: async () => { const r = await fetch("/api/adaptive/goals"); const d = await r.json(); return d.data; },
  });

  const { data: recommendations } = useQuery<Recommendations>({
    queryKey: ["adaptive-recommendations"],
    queryFn: async () => { const r = await fetch("/api/adaptive/recommendations"); const d = await r.json(); return d.data; },
  });

  const { data: paths = [] } = useQuery<Path[]>({
    queryKey: ["adaptive-paths"],
    queryFn: async () => { const r = await fetch("/api/adaptive/paths"); const d = await r.json(); return d.data; },
  });

  const createGoalMutation = useMutation({
    mutationFn: async () => { const r = await fetch("/api/adaptive/goals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: goalTitle, description: goalDesc }) }); if (!r.ok) throw new Error("Failed"); return r.json(); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["adaptive-goals"] }); setIsGoalOpen(false); setGoalTitle(""); setGoalDesc(""); toast.success("Goal created"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteGoalMutation = useMutation({
    mutationFn: async (id: string) => { const r = await fetch(`/api/adaptive/goals/${id}`, { method: "DELETE" }); if (!r.ok) throw new Error("Failed"); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["adaptive-goals"] }); toast.success("Goal deleted"); },
  });

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Learning Paths</h1>
          <p className="text-zinc-400 text-sm">Set goals, follow learning paths, and identify areas for improvement</p>
        </div>
      </div>

      <Tabs defaultValue="goals" className="space-y-4">
        <TabsList className="bg-[#141414] border border-white/[0.06]">
          <TabsTrigger value="goals" className="data-[state=active]:bg-white/[0.06]"><Target className="h-4 w-4 mr-2" />Goals</TabsTrigger>
          <TabsTrigger value="paths" className="data-[state=active]:bg-white/[0.06]"><BookOpen className="h-4 w-4 mr-2" />Learning Paths</TabsTrigger>
          <TabsTrigger value="weak" className="data-[state=active]:bg-white/[0.06]"><TrendingDown className="h-4 w-4 mr-2" />Weak Areas</TabsTrigger>
          <TabsTrigger value="recommend" className="data-[state=active]:bg-white/[0.06]"><Lightbulb className="h-4 w-4 mr-2" />Recommendations</TabsTrigger>
        </TabsList>

        <TabsContent value="goals">
          <Card className="bg-[#141414] border-white/[0.06]">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-zinc-100">Learning Goals</CardTitle>
              <Button size="sm" onClick={() => setIsGoalOpen(true)} className="bg-white/[0.06] hover:bg-white/[0.1] text-zinc-200 border border-white/[0.08]">
                <Plus className="h-4 w-4 mr-1" />Add Goal
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {goals.length === 0 && <p className="text-zinc-500 text-sm">No goals yet. Create your first learning goal.</p>}
              {goals.map((g) => (
                <div key={g.id} className="p-4 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-medium text-zinc-200">{g.title}</h4>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={`border-white/[0.08] text-xs ${g.status === "COMPLETED" ? "text-emerald-400 border-emerald-500/20" : "text-zinc-400"}`}>{g.status}</Badge>
                      <button onClick={() => deleteGoalMutation.mutate(g.id)} className="text-zinc-500 hover:text-red-400"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                  {g.description && <p className="text-xs text-zinc-500 mb-2">{g.description}</p>}
                  <Progress value={(g.progress / g.target) * 100} className="h-1.5 bg-white/[0.04]" />
                  <p className="text-xs text-zinc-500 mt-1">{g.progress}/{g.target}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="paths">
          <div className="grid gap-4 md:grid-cols-2">
            {paths.map((p) => (
              <Card key={p.id} className="bg-[#141414] border-white/[0.06]">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-zinc-100 text-lg">{p.title}</CardTitle>
                    <Badge variant="outline" className="border-white/[0.08] text-zinc-400">{p.difficulty}</Badge>
                  </div>
                  {p.description && <p className="text-zinc-400 text-sm">{p.description}</p>}
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {p.items.map((item, idx) => (
                      <div key={item.id} className="flex items-center gap-3 p-2 rounded-lg bg-white/[0.02]">
                        <span className="text-xs text-zinc-500 w-5">{idx + 1}</span>
                        <Link href={`/dashboard/courses/${item.course.id}`} className="text-sm text-zinc-300 hover:text-zinc-100 flex-1">{item.course.title}</Link>
                        <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
                      </div>
                    ))}
                    {p.items.length === 0 && <p className="text-zinc-500 text-sm">No courses in this path yet.</p>}
                  </div>
                </CardContent>
              </Card>
            ))}
            {paths.length === 0 && <p className="text-zinc-500 text-sm col-span-2">No learning paths available.</p>}
          </div>
        </TabsContent>

        <TabsContent value="weak">
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="bg-[#141414] border-white/[0.06]">
              <CardHeader><CardTitle className="text-zinc-100 flex items-center gap-2"><TrendingDown className="h-5 w-5 text-red-400" />Weak Topics</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {recommendations?.weakTopics?.length === 0 && <p className="text-zinc-500 text-sm">No weak topics identified yet.</p>}
                {recommendations?.weakTopics?.map((t) => (
                  <div key={t.topic} className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                    <div className="flex justify-between mb-1"><span className="text-sm text-zinc-200">{t.topic}</span><span className="text-sm text-red-400">{t.score}%</span></div>
                    <Progress value={t.score} className="h-1.5 bg-white/[0.04]" />
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card className="bg-[#141414] border-white/[0.06]">
              <CardHeader><CardTitle className="text-zinc-100">Category Performance</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {recommendations?.weakCategories?.map((c) => (
                  <div key={c.category} className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                    <div className="flex justify-between mb-1"><span className="text-sm text-zinc-200">{c.category}</span><span className="text-sm text-zinc-400">{c.passRate}% pass rate</span></div>
                    <Progress value={c.passRate} className="h-1.5 bg-white/[0.04]" />
                    <p className="text-xs text-zinc-500 mt-1">{c.passed}/{c.total} quizzes passed</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="recommend">
          <Card className="bg-[#141414] border-white/[0.06]">
            <CardHeader><CardTitle className="text-zinc-100 flex items-center gap-2"><Lightbulb className="h-5 w-5 text-yellow-400" />Recommended Courses</CardTitle></CardHeader>
            <CardContent>
              <div className="grid gap-3 md:grid-cols-2">
                {recommendations?.recommended?.map((c) => (
                  <Link key={c.id} href={`/dashboard/courses/${c.id}`} className="p-4 rounded-lg bg-white/[0.02] border border-white/[0.04] hover:bg-white/[0.04] transition-colors">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-medium text-zinc-200">{c.title}</h4>
                      <Badge variant="outline" className="border-white/[0.08] text-zinc-400 text-xs">{c.difficulty}</Badge>
                    </div>
                    {c.category && <p className="text-xs text-zinc-500 mt-1">{c.category.name}</p>}
                  </Link>
                ))}
                {recommendations?.recommended?.length === 0 && <p className="text-zinc-500 text-sm">No recommendations available. Complete more courses to get personalized recommendations.</p>}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={isGoalOpen} onOpenChange={setIsGoalOpen}>
        <DialogContent className="bg-[#141414] border-white/[0.06]">
          <DialogHeader><DialogTitle className="text-zinc-100">Create Learning Goal</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Input placeholder="Goal title" value={goalTitle} onChange={(e) => setGoalTitle(e.target.value)} className="bg-white/[0.04] border-white/[0.08] text-zinc-200" />
            <Textarea placeholder="Description (optional)" value={goalDesc} onChange={(e) => setGoalDesc(e.target.value)} className="bg-white/[0.04] border-white/[0.08] text-zinc-200" />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setIsGoalOpen(false)} className="text-zinc-400">Cancel</Button>
              <Button onClick={() => createGoalMutation.mutate()} disabled={!goalTitle || createGoalMutation.isPending} className="bg-white/[0.08] hover:bg-white/[0.12] text-zinc-200">
                {createGoalMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Create
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
