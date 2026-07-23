import { prisma } from "@/lib/prisma";

const LEVEL_THRESHOLDS = [0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500, 5500, 6600, 7800, 9100, 10500, 12000];

function calculateLevel(xp: number): number {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_THRESHOLDS[i]) return i + 1;
  }
  return 1;
}

function getXPForNextLevel(level: number): number {
  return LEVEL_THRESHOLDS[Math.min(level, LEVEL_THRESHOLDS.length - 1)] || 999999;
}

function getXPForCurrentLevel(level: number): number {
  return LEVEL_THRESHOLDS[Math.max(0, level - 1)] || 0;
}

export class GamificationService {
  async awardXP(userId: string, amount: number, reason: string) {
    const userXP = await prisma.userXP.upsert({
      where: { userId },
      update: { totalXP: { increment: amount } },
      create: { userId, totalXP: amount, level: 1 },
    });

    const newLevel = calculateLevel(userXP.totalXP);
    const leveledUp = newLevel > userXP.level;

    if (leveledUp) {
      await prisma.userXP.update({
        where: { userId },
        data: { level: newLevel },
      });
    }

    await this.checkAndAwardBadges(userId);

    await this.updateWeeklyGoalProgress(userId, "xp", amount).catch(() => {});

    return {
      totalXP: userXP.totalXP + amount,
      level: newLevel,
      leveledUp,
      xpToNextLevel: getXPForNextLevel(newLevel) - (userXP.totalXP + amount),
    };
  }

  async getUserXP(userId: string) {
    let userXP = await prisma.userXP.findUnique({ where: { userId } });
    if (!userXP) {
      userXP = await prisma.userXP.create({
        data: { userId, totalXP: 0, level: 1 },
      });
    }
    return {
      ...userXP,
      xpToNextLevel: getXPForNextLevel(userXP.level) - userXP.totalXP,
      xpInCurrentLevel: userXP.totalXP - getXPForCurrentLevel(userXP.level),
      xpForCurrentLevel: getXPForCurrentLevel(userXP.level),
      xpForNextLevel: getXPForNextLevel(userXP.level),
    };
  }

  async getLeaderboard(tenantId: string, limit: number = 20) {
    const users = await prisma.user.findMany({
      where: { tenantId, status: "ACTIVE" },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        avatarUrl: true,
        userXP: true,
      },
      orderBy: { userXP: { totalXP: "desc" } },
      take: limit,
    });

    return users.map((u, index) => ({
      rank: index + 1,
      userId: u.id,
      firstName: u.firstName,
      lastName: u.lastName,
      avatarUrl: u.avatarUrl,
      totalXP: u.userXP?.totalXP || 0,
      level: u.userXP?.level || 1,
      streak: u.userXP?.streak || 0,
    }));
  }

  async getAllBadges() {
    return prisma.badge.findMany({
      orderBy: { xpReward: "asc" },
    });
  }

  async getUserBadges(userId: string) {
    return prisma.userBadge.findMany({
      where: { userId },
      include: { badge: true },
      orderBy: { earnedAt: "desc" },
    });
  }

  async awardBadge(userId: string, badgeId: string) {
    const existing = await prisma.userBadge.findUnique({
      where: { userId_badgeId: { userId, badgeId } },
    });
    if (existing) return existing;

    const badge = await prisma.badge.findUnique({ where: { id: badgeId } });
    if (!badge) throw new Error("Badge not found");

    const userBadge = await prisma.userBadge.create({
      data: { userId, badgeId },
    });

    if (badge.xpReward > 0) {
      await this.awardXP(userId, badge.xpReward, `Badge earned: ${badge.name}`);
    }

    prisma.notification.create({
      data: { userId, title: "Badge Earned!", message: `You earned the "${badge.name}" badge! +${badge.xpReward} XP`, type: "SUCCESS" },
    }).catch(() => {});

    return userBadge;
  }

  async checkAndAwardBadges(userId: string) {
    const badges = await prisma.badge.findMany();
    const earned = await prisma.userBadge.findMany({
      where: { userId },
      select: { badgeId: true },
    });
    const earnedIds = new Set(earned.map((e) => e.badgeId));

    const coursesCompleted = await prisma.courseEnrollment.count({
      where: { userId, status: "COMPLETED" },
    });
    const quizzesPassed = await prisma.quizAttempt.count({
      where: { userId, passed: true },
    });
    const userXP = await prisma.userXP.findUnique({ where: { userId } });
    const chatMessages = await prisma.chatMessage.count({
      where: { conversation: { userId }, role: "user" },
    });

    const newBadges: string[] = [];

    for (const badge of badges) {
      if (earnedIds.has(badge.id)) continue;

      const criteria = badge.criteria ? JSON.parse(badge.criteria) : null;
      if (!criteria) continue;

      let earned = false;
      switch (criteria.type) {
        case "courses_completed":
          earned = coursesCompleted >= criteria.target;
          break;
        case "quizzes_passed":
          earned = quizzesPassed >= criteria.target;
          break;
        case "xp_total":
          earned = (userXP?.totalXP || 0) >= criteria.target;
          break;
        case "level_reached":
          earned = (userXP?.level || 1) >= criteria.target;
          break;
        case "ai_chats":
          earned = chatMessages >= criteria.target;
          break;
      }

      if (earned) {
        await this.awardBadge(userId, badge.id);
        newBadges.push(badge.name);
      }
    }

    return newBadges;
  }

  async getDailyChallenges(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let challenges = await prisma.dailyChallenge.findMany({
      where: { date: { gte: today } },
    });

    if (challenges.length === 0) {
      const templates = [
        { title: "Complete a course lesson", description: "Read through any course content", type: "course_view", target: 1, xpReward: 50 },
        { title: "Pass a quiz", description: "Score 70% or higher on any quiz", type: "quiz_pass", target: 1, xpReward: 75 },
        { title: "Ask the AI assistant", description: "Have a conversation with CyberAware AI", type: "ai_chat", target: 3, xpReward: 30 },
        { title: "Review your courses", description: "Visit 2 different courses", type: "course_view", target: 2, xpReward: 40 },
      ];
      const template = templates[Math.floor(Math.random() * templates.length)];
      challenges = [
        await prisma.dailyChallenge.create({
          data: { ...template, date: today },
        }),
      ];
    }

    const userChallenges = await prisma.userDailyChallenge.findMany({
      where: { userId, challengeId: { in: challenges.map((c) => c.id) } },
    });

    const userChallengeMap = new Map(userChallenges.map((uc) => [uc.challengeId, uc]));

    return challenges.map((c) => ({
      ...c,
      userProgress: userChallengeMap.get(c.id)?.progress || 0,
      completed: userChallengeMap.get(c.id)?.completed || false,
    }));
  }

  async updateChallengeProgress(userId: string, challengeType: string, increment: number = 1) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const challenges = await prisma.dailyChallenge.findMany({
      where: { date: { gte: today }, type: challengeType },
    });

    for (const challenge of challenges) {
      const userChallenge = await prisma.userDailyChallenge.upsert({
        where: { userId_challengeId: { userId, challengeId: challenge.id } },
        update: {
          progress: { increment },
        },
        create: {
          userId,
          challengeId: challenge.id,
          progress: increment,
        },
      });

      if (!userChallenge.completed && userChallenge.progress >= challenge.target) {
        await prisma.userDailyChallenge.update({
          where: { id: userChallenge.id },
          data: { completed: true, completedAt: new Date() },
        });
        await this.awardXP(userId, challenge.xpReward, `Daily challenge: ${challenge.title}`);
      }
    }
  }

  async getWeeklyGoals(userId: string) {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - dayOfWeek);
    weekStart.setHours(0, 0, 0, 0);

    let goals = await prisma.userWeeklyGoal.findMany({
      where: { userId, weekStart },
    });

    if (goals.length === 0) {
      goals = await Promise.all([
        prisma.userWeeklyGoal.create({
          data: { userId, title: "Complete 3 courses", target: 3, weekStart },
        }),
        prisma.userWeeklyGoal.create({
          data: { userId, title: "Pass 2 quizzes", target: 2, weekStart },
        }),
        prisma.userWeeklyGoal.create({
          data: { userId, title: "Earn 200 XP", target: 200, weekStart },
        }),
      ]);
    }

    return goals;
  }

  async updateWeeklyGoalProgress(userId: string, type: "courses" | "quizzes" | "xp", increment: number = 1) {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - dayOfWeek);
    weekStart.setHours(0, 0, 0, 0);

    const titleMap = { courses: "Complete 3 courses", quizzes: "Pass 2 quizzes", xp: "Earn 200 XP" };

    const goal = await prisma.userWeeklyGoal.findFirst({
      where: { userId, weekStart, title: titleMap[type] },
    });

    if (goal && goal.progress < goal.target) {
      await prisma.userWeeklyGoal.update({
        where: { id: goal.id },
        data: { progress: { increment } },
      });
    }
  }

  async updateStreak(userId: string) {
    const userXP = await prisma.userXP.findUnique({ where: { userId } });
    if (!userXP) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const lastActive = userXP.lastActiveDate
      ? new Date(userXP.lastActiveDate)
      : null;
    
    if (lastActive) {
      lastActive.setHours(0, 0, 0, 0);
      const diffDays = Math.floor((today.getTime() - lastActive.getTime()) / (24 * 60 * 60 * 1000));

      if (diffDays === 1) {
        await prisma.userXP.update({
          where: { userId },
          data: { streak: { increment: 1 }, lastActiveDate: today },
        });
      } else if (diffDays > 1) {
        await prisma.userXP.update({
          where: { userId },
          data: { streak: 1, lastActiveDate: today },
        });
      }
    } else {
      await prisma.userXP.update({
        where: { userId },
        data: { streak: 1, lastActiveDate: today },
      });
    }
  }
}

export const gamificationService = new GamificationService();
