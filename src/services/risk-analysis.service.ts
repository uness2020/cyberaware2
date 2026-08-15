import { prisma } from "@/lib/prisma";

export interface UserRisk {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string | null;
  riskScore: number;
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  factors: string[];
  recommendations: string[];
}

export interface TeamRisk {
  teamId: string;
  teamName: string;
  managerName: string;
  memberCount: number;
  avgRiskScore: number;
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  atRiskMembers: number;
  topIssues: string[];
}

export interface RiskAnalysis {
  overallRiskScore: number;
  overallRiskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  totalUsers: number;
  atRiskUsers: number;
  criticalUsers: number;
  teamRisk: { average: number; highest: number; atRiskCount: number; criticalCount: number };
  topRiskFactors: { factor: string; count: number }[];
  userRisks: UserRisk[];
  teamRisks: TeamRisk[];
  recommendations: string[];
}

export type RiskTrend = "RISING" | "STABLE" | "DECLINING";

export interface RiskForecast {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string | null;
  currentScore: number;
  forecastScore: number;
  delta: number;
  trend: RiskTrend;
  confidence: number;
  signals: string[];
}

export interface PredictiveAnalysis {
  generatedAt: string;
  horizonDays: number;
  overallCurrentScore: number;
  overallForecastScore: number;
  overallTrend: RiskTrend;
  risingUsers: RiskForecast[];
  decliningUsers: RiskForecast[];
  topSignals: { signal: string; count: number }[];
  recommendations: string[];
  perUserForecasts: RiskForecast[];
}

function getRiskLevel(score: number): "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" {
  if (score <= 25) return "LOW";
  if (score <= 50) return "MEDIUM";
  if (score <= 75) return "HIGH";
  return "CRITICAL";
}

function classifyTrend(delta: number): RiskTrend {
  if (delta > 5) return "RISING";
  if (delta < -5) return "DECLINING";
  return "STABLE";
}

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score)));
}

function splitWindow(dates: Date[], now: Date) {
  const fortyTwoDaysAgo = new Date(now);
  fortyTwoDaysAgo.setDate(fortyTwoDaysAgo.getDate() - 42);
  const fourteenDaysAgo = new Date(now);
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
  const eightyFourDaysAgo = new Date(now);
  eightyFourDaysAgo.setDate(eightyFourDaysAgo.getDate() - 84);

  const inRange = dates.filter((d) => d >= eightyFourDaysAgo && d <= now);
  const recent = inRange.filter((d) => d >= fourteenDaysAgo);
  const prior = inRange.filter((d) => d < fourteenDaysAgo && d >= fortyTwoDaysAgo);
  const middle = inRange.filter((d) => d < fortyTwoDaysAgo);

  return { recent, prior, middle };
}

function relativeChange(recent: number, prior: number): number {
  if (prior <= 0) return recent > 0 ? 1 : 0;
  return (recent - prior) / prior;
}

interface AttemptEntry {
  createdAt: Date;
  passed: boolean;
}

function splitAttempts(entries: AttemptEntry[], now: Date) {
  const fortyTwoDaysAgo = new Date(now);
  fortyTwoDaysAgo.setDate(fortyTwoDaysAgo.getDate() - 42);
  const fourteenDaysAgo = new Date(now);
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
  const eightyFourDaysAgo = new Date(now);
  eightyFourDaysAgo.setDate(eightyFourDaysAgo.getDate() - 84);

  const inRange = entries.filter((d) => d.createdAt >= eightyFourDaysAgo && d.createdAt <= now);
  const recent = inRange.filter((d) => d.createdAt >= fourteenDaysAgo);
  const prior = inRange.filter((d) => d.createdAt < fourteenDaysAgo && d.createdAt >= fortyTwoDaysAgo);
  const middle = inRange.filter((d) => d.createdAt < fortyTwoDaysAgo);

  return { recent, prior, middle };
}

export class RiskAnalysisService {
  async analyzeTenantRisk(tenantId: string): Promise<RiskAnalysis> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const users = await prisma.user.findMany({
      where: { tenantId, status: "ACTIVE" },
      include: {
        courseEnrollments: {
          include: {
            course: { select: { id: true, title: true, deadlineDays: true, required: true } },
          },
        },
        quizAttempts: {
          select: { score: true, passed: true, createdAt: true },
        },
        userXP: { select: { totalXP: true, lastActiveDate: true } },
      },
    });

    const userRisks: UserRisk[] = [];

    for (const user of users) {
      let score = 0;
      const factors: string[] = [];
      const recommendations: string[] = [];

      if (user.courseEnrollments.length === 0) {
        score += 30;
        factors.push("No course enrollments");
        recommendations.push("Enroll in at least one cybersecurity course");
      }

      let inactiveCount = 0;
      for (const enrollment of user.courseEnrollments) {
        if (enrollment.progress === 0 && enrollment.status === "NOT_STARTED") {
          inactiveCount++;
        }
      }
      if (inactiveCount > 0) {
        const penalty = Math.min(inactiveCount * 20, 40);
        score += penalty;
        factors.push(`${inactiveCount} course(s) not started`);
        recommendations.push("Start progress on enrolled courses");
      }

      let overdueCount = 0;
      for (const enrollment of user.courseEnrollments) {
        if (enrollment.status === "COMPLETED" || !enrollment.course.deadlineDays) continue;
        const deadline = new Date(enrollment.createdAt);
        deadline.setDate(deadline.getDate() + enrollment.course.deadlineDays);
        if (deadline < new Date()) {
          overdueCount++;
        }
      }
      if (overdueCount > 0) {
        const penalty = Math.min(overdueCount * 15, 30);
        score += penalty;
        factors.push(`${overdueCount} overdue course(s)`);
        recommendations.push("Complete overdue courses immediately");
      }

      const failedAttempts = user.quizAttempts.filter((a) => !a.passed).length;
      if (failedAttempts > 0) {
        const penalty = Math.min(failedAttempts * 10, 20);
        score += penalty;
        factors.push(`${failedAttempts} failed quiz attempt(s)`);
        recommendations.push("Review course material before retaking quizzes");
      }

      const requiredCourses = user.courseEnrollments.filter((e) => e.course.required);
      const requiredWithNoAttempts = requiredCourses.filter((e) => {
        return !user.quizAttempts.some(() => true);
      });
      if (requiredCourses.length > 0 && requiredWithNoAttempts.length > 0) {
        score += 15;
        factors.push("Required courses with no quiz attempts");
        recommendations.push("Take quizzes for required courses");
      }

      const lastActive = user.userXP?.lastActiveDate;
      if (!lastActive || lastActive < thirtyDaysAgo) {
        score += 20;
        factors.push("No activity in the last 30 days");
        recommendations.push("Log in regularly to maintain progress");
      }

      if (user.courseEnrollments.length > 0) {
        const completedCount = user.courseEnrollments.filter((e) => e.status === "COMPLETED").length;
        const avgProgress = user.courseEnrollments.reduce((sum, e) => sum + e.progress, 0) / user.courseEnrollments.length;
        if (avgProgress < 50) {
          score += 15;
          factors.push(`Low average progress (${Math.round(avgProgress)}%)`);
          recommendations.push("Increase course engagement and completion rate");
        }
        if (completedCount === 0 && user.courseEnrollments.length >= 2) {
          score += 10;
          factors.push("No courses completed despite multiple enrollments");
          recommendations.push("Focus on completing at least one course");
        }
      }

      score = Math.min(score, 100);

      userRisks.push({
        userId: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        department: user.department,
        riskScore: score,
        riskLevel: getRiskLevel(score),
        factors,
        recommendations,
      });
    }

    userRisks.sort((a, b) => b.riskScore - a.riskScore);

    const teams = await prisma.team.findMany({
      where: { tenantId },
      include: {
        manager: { select: { firstName: true, lastName: true } },
        members: { include: { user: { select: { id: true } } } },
      },
    });

    const teamRisks: TeamRisk[] = [];
    const userRiskMap = new Map(userRisks.map((ur) => [ur.userId, ur]));

    for (const team of teams) {
      const memberRisks = team.members
        .map((m) => userRiskMap.get(m.user.id))
        .filter((r): r is UserRisk => !!r);

      const avgScore = memberRisks.length > 0
        ? Math.round(memberRisks.reduce((sum, r) => sum + r.riskScore, 0) / memberRisks.length)
        : 0;

      const atRisk = memberRisks.filter((r) => r.riskScore > 50).length;

      const allFactors = memberRisks.flatMap((r) => r.factors);
      const factorCounts = new Map<string, number>();
      for (const f of allFactors) {
        factorCounts.set(f, (factorCounts.get(f) || 0) + 1);
      }
      const topIssues = [...factorCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([factor]) => factor);

      teamRisks.push({
        teamId: team.id,
        teamName: team.name,
        managerName: `${team.manager.firstName} ${team.manager.lastName}`,
        memberCount: team.members.length,
        avgRiskScore: avgScore,
        riskLevel: getRiskLevel(avgScore),
        atRiskMembers: atRisk,
        topIssues,
      });
    }

    teamRisks.sort((a, b) => b.avgRiskScore - a.avgRiskScore);

    const overallScore = userRisks.length > 0
      ? Math.round(userRisks.reduce((sum, r) => sum + r.riskScore, 0) / userRisks.length)
      : 0;

    const allFactors = userRisks.flatMap((r) => r.factors);
    const factorCounts = new Map<string, number>();
    for (const f of allFactors) {
      factorCounts.set(f, (factorCounts.get(f) || 0) + 1);
    }
    const topRiskFactors = [...factorCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([factor, count]) => ({ factor, count }));

    const recommendations: string[] = [];
    if (userRisks.filter((r) => r.riskLevel === "CRITICAL").length > 0) {
      recommendations.push("Urgently reach out to critical-risk users with targeted interventions");
    }
    if (topRiskFactors.find((f) => f.factor.includes("overdue"))) {
      recommendations.push("Review and extend deadlines for overdue courses or send reminders");
    }
    if (topRiskFactors.find((f) => f.factor.includes("not started"))) {
      recommendations.push("Send enrollment reminders to users with inactive courses");
    }
    if (topRiskFactors.find((f) => f.factor.includes("No activity"))) {
      recommendations.push("Launch a re-engagement campaign for inactive users");
    }
    if (teamRisks.some((t) => t.atRiskMembers > 0)) {
      recommendations.push("Schedule one-on-one meetings with managers of at-risk teams");
    }
    if (recommendations.length === 0) {
      recommendations.push("Overall risk is low. Continue monitoring engagement metrics.");
    }

    return {
      overallRiskScore: overallScore,
      overallRiskLevel: getRiskLevel(overallScore),
      totalUsers: users.length,
      atRiskUsers: userRisks.filter((r) => r.riskScore > 50).length,
      criticalUsers: userRisks.filter((r) => r.riskLevel === "CRITICAL").length,
      teamRisk: {
        average: overallScore,
        highest: userRisks.length > 0 ? userRisks[0].riskScore : 0,
        atRiskCount: userRisks.filter((r) => r.riskScore > 50).length,
        criticalCount: userRisks.filter((r) => r.riskLevel === "CRITICAL").length,
      },
      topRiskFactors,
      userRisks,
      teamRisks,
      recommendations,
    };
  }

  async predictTenantRisk(tenantId: string): Promise<PredictiveAnalysis> {
    const now = new Date();
    const users = await prisma.user.findMany({
      where: { tenantId, status: "ACTIVE" },
      include: { courseEnrollments: true, userXP: { select: { lastActiveDate: true } } },
    });
    const userIds = users.map((u) => u.id);

    const [activities, quizAttempts] = await Promise.all([
      prisma.activity.findMany({
        where: { userId: { in: userIds }, createdAt: { gte: this._daysAgo(now, 84) } },
        select: { userId: true, action: true, createdAt: true },
      }),
      prisma.quizAttempt.findMany({
        where: { userId: { in: userIds }, createdAt: { gte: this._daysAgo(now, 84) } },
        select: { userId: true, score: true, passed: true, createdAt: true },
      }),
    ]);

    const loginActivities = activities.filter((a) => a.action === "LOGIN");
    const attemptsByUser = new Map<string, typeof quizAttempts>();
    for (const attempt of quizAttempts) {
      const list = attemptsByUser.get(attempt.userId) || [];
      list.push(attempt);
      attemptsByUser.set(attempt.userId, list);
    }
    const loginsByUser = new Map<string, Date[]>();
    for (const activity of loginActivities) {
      const list = loginsByUser.get(activity.userId) || [];
      list.push(activity.createdAt);
      loginsByUser.set(activity.userId, list);
    }

    const currentByUser = new Map<string, UserRisk>();
    const current = await this.analyzeTenantRisk(tenantId);
    for (const ur of current.userRisks) currentByUser.set(ur.userId, ur);

    const forecasts: RiskForecast[] = [];

    for (const user of users) {
      const currentRisk = currentByUser.get(user.id);
      const baseScore = currentRisk?.riskScore ?? 0;

      const loginDates = loginsByUser.get(user.id) || [];
      const attemptDates = attemptsByUser.get(user.id) || [];

      const { recent: recentLogins, prior: priorLogins, middle: middleLogins } = splitWindow(loginDates, now);

      const attemptEntries = attemptDates.map((a) => ({ createdAt: a.createdAt, passed: a.passed }));
      const { recent: recentAttempts, prior: priorAttempts, middle: middleAttempts } = splitAttempts(attemptEntries, now);

      const recentFailure = recentAttempts.filter((a) => !a.passed).length;
      const priorFailure = priorAttempts.filter((a) => !a.passed).length;
      const middleFailure = middleAttempts.filter((a) => !a.passed).length;

      let delta = 0;
      const signals: string[] = [];

      const loginActivityRate = recentLogins.length + priorLogins.length + middleLogins.length;
      const recentLoginPerWeek = (recentLogins.length / 2);
      const priorLoginPerWeek = ((priorLogins.length + middleLogins.length) / 8);
      const loginChange = relativeChange(recentLoginPerWeek, priorLoginPerWeek);
      if (loginActivityRate > 0 && loginChange < -0.5) {
        delta += 12;
        signals.push(`Login activity down ${Math.round(Math.abs(loginChange) * 100)}% vs prior weeks`);
      } else if (loginActivityRate > 0 && loginChange > 0.5) {
        delta -= 10;
        signals.push("Login activity increasing");
      }

      const recentAttemptRate = recentAttempts.length / 2;
      const priorAttemptRate = (priorAttempts.length + middleAttempts.length) / 8;
      const attemptChange = relativeChange(recentAttemptRate, priorAttemptRate);

      const recentFailRate = recentAttempts.length > 0 ? recentFailure / recentAttempts.length : 0;
      const priorFailRate = priorAttempts.length + middleAttempts.length > 0
        ? (priorFailure + middleFailure) / (priorAttempts.length + middleAttempts.length)
        : 0;

      if (recentAttempts.length >= 2 && recentFailRate > 0.5 && recentFailRate > priorFailRate + 0.15) {
        delta += 10;
        signals.push("Recent quiz failure rate above 50%");
      }
      if ((attemptsByUser.get(user.id)?.length ?? 0) > 0 && attemptChange < -0.5) {
        delta += 8;
        signals.push("Quiz activity declining sharply");
      }

      const lastActive = user.userXP?.lastActiveDate;
      if (lastActive && (now.getTime() - lastActive.getTime()) > 21 * 24 * 3600 * 1000) {
        delta += 6;
        signals.push("No engagement in over 3 weeks");
      }
      if (recentLogins.length === 0 && loginActivityRate === 0 && (user.courseEnrollments?.length ?? 0) > 0) {
        delta += 8;
        signals.push("Enrolled but no platform activity in last 12 weeks");
      }

      const forecastScore = clampScore(baseScore + delta);
      const trend = classifyTrend(forecastScore - baseScore);
      const confidence = Math.min(
        92,
        Math.round(
          45 +
          Math.min(loginActivityRate, 20) * 1.2 +
          Math.min(attemptDates.length, 20) * 0.8 +
          Math.abs(delta) * 1.5
        )
      );

      forecasts.push({
        userId: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        department: user.department,
        currentScore: baseScore,
        forecastScore,
        delta: forecastScore - baseScore,
        trend,
        confidence,
        signals: signals.slice(0, 3),
      });
    }

    forecasts.sort((a, b) => b.delta - a.delta);

    const risingUsers = forecasts.filter((f) => f.trend === "RISING" && f.signals.length > 0);
    const decliningUsers = forecasts.filter((f) => f.trend === "DECLINING").slice(0, 10);

    const signalCounts = new Map<string, number>();
    for (const f of forecasts) {
      for (const s of f.signals) signalCounts.set(s, (signalCounts.get(s) || 0) + 1);
    }
    const topSignals = [...signalCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([signal, count]) => ({ signal, count }));

    const overallCurrent = forecasts.length > 0
      ? Math.round(forecasts.reduce((s, f) => s + f.currentScore, 0) / forecasts.length)
      : 0;
    const overallForecast = forecasts.length > 0
      ? Math.round(forecasts.reduce((s, f) => s + f.forecastScore, 0) / forecasts.length)
      : 0;
    const overallTrend = classifyTrend(overallForecast - overallCurrent);

    const recommendations: string[] = [];
    if (risingUsers.length > 0) {
      recommendations.push(`${risingUsers.length} user(s) forecast to see rising risk in the next 30 days — schedule interventions before escalation`);
    }
    if (topSignals.some((s) => s.signal.includes("failure rate"))) {
      recommendations.push("Review recently failed quizzes and offer remediation paths");
    }
    if (topSignals.some((s) => s.signal.includes("activity down") || s.signal.includes("weeks"))) {
      recommendations.push("Re-engage at-risk users with targeted reminders and refresher content");
    }
    if (recommendations.length === 0) {
      recommendations.push("Overall risk trend is stable or improving. Continue current training cadence.");
    }

    return {
      generatedAt: now.toISOString(),
      horizonDays: 30,
      overallCurrentScore: overallCurrent,
      overallForecastScore: overallForecast,
      overallTrend,
      risingUsers: risingUsers.slice(0, 10),
      decliningUsers,
      topSignals,
      recommendations,
      perUserForecasts: forecasts,
    };
  }

  private _daysAgo(from: Date, days: number): Date {
    const d = new Date(from);
    d.setDate(d.getDate() - days);
    return d;
  }
}

export const riskAnalysisService = new RiskAnalysisService();
