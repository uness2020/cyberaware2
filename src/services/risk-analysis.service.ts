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
  topRiskFactors: { factor: string; count: number }[];
  userRisks: UserRisk[];
  teamRisks: TeamRisk[];
  recommendations: string[];
}

function getRiskLevel(score: number): "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" {
  if (score <= 25) return "LOW";
  if (score <= 50) return "MEDIUM";
  if (score <= 75) return "HIGH";
  return "CRITICAL";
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
      topRiskFactors,
      userRisks,
      teamRisks,
      recommendations,
    };
  }
}

export const riskAnalysisService = new RiskAnalysisService();
