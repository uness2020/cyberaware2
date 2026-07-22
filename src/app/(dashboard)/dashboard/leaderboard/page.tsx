"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Trophy,
  Flame,
  Star,
  Award,
  Zap,
  Target,
  Calendar,
  Crown,
  Medal,
  TrendingUp,
  EyeOff,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface GamificationData {
  xp: {
    totalXP: number;
    level: number;
    streak: number;
    xpToNextLevel: number;
    xpInCurrentLevel: number;
    xpForCurrentLevel: number;
    xpForNextLevel: number;
  };
  badges: Array<{
    id: string;
    badgeId: string;
    earnedAt: string;
    badge: {
      id: string;
      name: string;
      description: string | null;
      icon: string;
      color: string;
      xpReward: number;
      category: string;
    };
  }>;
  allBadgesCount: number;
  dailyChallenges: Array<{
    id: string;
    title: string;
    description: string | null;
    xpReward: number;
    target: number;
    userProgress: number;
    completed: boolean;
  }>;
  weeklyGoals: Array<{
    id: string;
    title: string;
    target: number;
    progress: number;
    completed: boolean;
  }>;
  leaderboard: Array<{
    rank: number;
    userId: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
    totalXP: number;
    level: number;
    streak: number;
  }>;
}

function RankIcon({ rank }: { rank: number }) {
  if (rank === 1) return <Crown className="h-5 w-5 text-yellow-400" />;
  if (rank === 2) return <Medal className="h-5 w-5 text-zinc-300" />;
  if (rank === 3) return <Medal className="h-5 w-5 text-amber-600" />;
  return <span className="text-sm text-zinc-500 w-5 text-center">{rank}</span>;
}

export default function GamificationPage() {
  const [anonymized, setAnonymized] = useState(false);
  const { data, isLoading } = useQuery<GamificationData>({
    queryKey: ["gamification"],
    queryFn: async () => {
      const res = await fetch("/api/gamification");
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      return data.data;
    },
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-6 p-6">
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="bg-[#141414] border-white/[0.06]">
              <CardContent className="p-6">
                <div className="h-20 bg-white/[0.04] rounded animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const { xp, badges, dailyChallenges, weeklyGoals, leaderboard } = data;
  const xpProgress = xp.xpForNextLevel > xp.xpForCurrentLevel
    ? ((xp.totalXP - xp.xpForCurrentLevel) / (xp.xpForNextLevel - xp.xpForCurrentLevel)) * 100
    : 0;

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Gamification</h1>
          <p className="text-zinc-400 text-sm">Track your progress, earn badges, and climb the leaderboard</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-[#141414] border-white/[0.06]">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-zinc-400 text-sm">Level</p>
                <p className="text-3xl font-bold text-zinc-100">{xp.level}</p>
              </div>
              <div className="h-12 w-12 rounded-xl bg-purple-500/10 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-purple-400" />
              </div>
            </div>
            <div className="mt-3">
              <div className="flex justify-between text-xs text-zinc-500 mb-1">
                <span>{xp.xpInCurrentLevel} XP</span>
                <span>{xp.xpForNextLevel - xp.xpForCurrentLevel} XP</span>
              </div>
              <Progress value={xpProgress} className="h-2 bg-white/[0.04]" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#141414] border-white/[0.06]">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-zinc-400 text-sm">Total XP</p>
                <p className="text-3xl font-bold text-zinc-100">{xp.totalXP.toLocaleString()}</p>
              </div>
              <div className="h-12 w-12 rounded-xl bg-yellow-500/10 flex items-center justify-center">
                <Zap className="h-6 w-6 text-yellow-400" />
              </div>
            </div>
            <p className="mt-3 text-xs text-zinc-500">{xp.xpToNextLevel} XP to next level</p>
          </CardContent>
        </Card>

        <Card className="bg-[#141414] border-white/[0.06]">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-zinc-400 text-sm">Streak</p>
                <p className="text-3xl font-bold text-zinc-100">{xp.streak}</p>
              </div>
              <div className="h-12 w-12 rounded-xl bg-orange-500/10 flex items-center justify-center">
                <Flame className="h-6 w-6 text-orange-400" />
              </div>
            </div>
            <p className="mt-3 text-xs text-zinc-500">consecutive days active</p>
          </CardContent>
        </Card>

        <Card className="bg-[#141414] border-white/[0.06]">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-zinc-400 text-sm">Badges</p>
                <p className="text-3xl font-bold text-zinc-100">
                  {badges.length}
                </p>
              </div>
              <div className="h-12 w-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <Award className="h-6 w-6 text-emerald-400" />
              </div>
            </div>
            <p className="mt-3 text-xs text-zinc-500">badges earned</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="leaderboard" className="space-y-4">
        <TabsList className="bg-[#141414] border border-white/[0.06]">
          <TabsTrigger value="leaderboard" className="data-[state=active]:bg-white/[0.06]">
            <Trophy className="h-4 w-4 mr-2" />
            Leaderboard
          </TabsTrigger>
          <TabsTrigger value="badges" className="data-[state=active]:bg-white/[0.06]">
            <Award className="h-4 w-4 mr-2" />
            Badges
          </TabsTrigger>
          <TabsTrigger value="challenges" className="data-[state=active]:bg-white/[0.06]">
            <Target className="h-4 w-4 mr-2" />
            Challenges
          </TabsTrigger>
        </TabsList>

        <TabsContent value="leaderboard">
          <Card className="bg-[#141414] border-white/[0.06]">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-zinc-100 flex items-center gap-2">
                <Trophy className="h-5 w-5 text-yellow-400" />
                Leaderboard
              </CardTitle>
              <div className="flex items-center gap-2">
                <EyeOff className="h-4 w-4 text-zinc-400" />
                <Label htmlFor="anon-toggle" className="text-xs text-zinc-400">Anonymize</Label>
                <Switch id="anon-toggle" checked={anonymized} onCheckedChange={setAnonymized} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {leaderboard.map((entry) => (
                  <div
                    key={entry.userId}
                    className="flex items-center gap-4 p-3 rounded-lg bg-white/[0.02] border border-white/[0.04]"
                  >
                    <RankIcon rank={entry.rank} />
                    <div className="w-10 h-10 rounded-full bg-white/[0.08] flex items-center justify-center text-zinc-300 text-sm font-medium">
                      {anonymized ? entry.rank : `${entry.firstName[0]}${entry.lastName[0]}`}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-zinc-200 truncate">
                        {anonymized ? `User ${entry.rank}` : `${entry.firstName} ${entry.lastName}`}
                      </p>
                      {!anonymized && <p className="text-xs text-zinc-500">Level {entry.level}</p>}
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-zinc-200">{entry.totalXP.toLocaleString()} XP</p>
                      {!anonymized && entry.streak > 0 && (
                        <p className="text-xs text-orange-400 flex items-center gap-1">
                          <Flame className="h-3 w-3" />
                          {entry.streak}d streak
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="badges">
          <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
            {badges.map((userBadge) => (
              <Card
                key={userBadge.id}
                className="bg-[#141414] border-white/[0.06]"
              >
                <CardContent className="p-6 text-center">
                  <div
                    className="w-16 h-16 rounded-2xl mx-auto mb-3 flex items-center justify-center"
                    style={{ backgroundColor: `${userBadge.badge.color}15` }}
                  >
                    <Award
                      className="h-8 w-8"
                      style={{ color: userBadge.badge.color }}
                    />
                  </div>
                  <h3 className="font-medium text-zinc-200 text-sm mb-1">
                    {userBadge.badge.name}
                  </h3>
                  <p className="text-xs text-zinc-500 mb-2">
                    {userBadge.badge.description || "No description"}
                  </p>
                  <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs">
                    Earned
                  </Badge>
                </CardContent>
              </Card>
            ))}
            {badges.length === 0 && <p className="text-zinc-500 text-sm col-span-4 text-center py-8">No badges earned yet. Start learning to earn your first badge!</p>}
          </div>
        </TabsContent>

        <TabsContent value="challenges">
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="bg-[#141414] border-white/[0.06]">
              <CardHeader>
                <CardTitle className="text-zinc-100 flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-blue-400" />
                  Daily Challenges
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {dailyChallenges.map((challenge) => (
                  <div
                    key={challenge.id}
                    className="p-4 rounded-lg bg-white/[0.02] border border-white/[0.04]"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-medium text-zinc-200">
                        {challenge.title}
                      </h4>
                      <Badge
                        className={
                          challenge.completed
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : "bg-white/[0.06] text-zinc-400 border border-white/[0.08]"
                        }
                      >
                        +{challenge.xpReward} XP
                      </Badge>
                    </div>
                    {challenge.description && (
                      <p className="text-xs text-zinc-500 mb-2">{challenge.description}</p>
                    )}
                    <Progress
                      value={(challenge.userProgress / challenge.target) * 100}
                      className="h-1.5 bg-white/[0.04]"
                    />
                    <p className="text-xs text-zinc-500 mt-1">
                      {challenge.userProgress}/{challenge.target}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="bg-[#141414] border-white/[0.06]">
              <CardHeader>
                <CardTitle className="text-zinc-100 flex items-center gap-2">
                  <Target className="h-5 w-5 text-purple-400" />
                  Weekly Goals
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {weeklyGoals.map((goal) => (
                  <div
                    key={goal.id}
                    className="p-4 rounded-lg bg-white/[0.02] border border-white/[0.04]"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-medium text-zinc-200">{goal.title}</h4>
                      {goal.completed && (
                        <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          Complete
                        </Badge>
                      )}
                    </div>
                    <Progress
                      value={(goal.progress / goal.target) * 100}
                      className="h-1.5 bg-white/[0.04]"
                    />
                    <p className="text-xs text-zinc-500 mt-1">
                      {goal.progress}/{goal.target}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
