import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { type AIMessage } from "@/lib/ai/provider";
import { resolveProviderForUser } from "@/services/ai.service";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (user.role.name !== "MANAGER" && user.role.name !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Managers only" }, { status: 403 });
    }

    const teams = await prisma.team.findMany({
      where: { managerId: user.id },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                trainingLevel: true,
                courseEnrollments: {
                  include: {
                    course: { select: { id: true, title: true, difficulty: true } },
                  },
                },
                quizAttempts: {
                  select: { score: true, passed: true, createdAt: true },
                  orderBy: { createdAt: "desc" },
                  take: 20,
                },
                userXP: { select: { totalXP: true, level: true, streak: true } },
              },
            },
          },
        },
      },
    });

    if (teams.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          narrative: "You don't have any teams assigned to you yet. Create a team and add members to start tracking their progress.",
          stats: { totalMembers: 0, averageScore: 0, completionRate: 0 },
        },
      });
    }

    const teamData = teams.map((team) => ({
      name: team.name,
      memberCount: team.members.length,
      members: team.members.map((m) => {
        const user = m.user;
        const enrollments = user.courseEnrollments;
        const completed = enrollments.filter((e) => e.status === "COMPLETED").length;
        const inProgress = enrollments.filter((e) => e.status === "IN_PROGRESS").length;
        const avgScore = user.quizAttempts.length > 0
          ? Math.round(user.quizAttempts.reduce((s, a) => s + a.score, 0) / user.quizAttempts.length)
          : 0;
        const passRate = user.quizAttempts.length > 0
          ? Math.round((user.quizAttempts.filter((a) => a.passed).length / user.quizAttempts.length) * 100)
          : 0;
        return {
          name: `${user.firstName} ${user.lastName}`,
          level: user.trainingLevel,
          coursesEnrolled: enrollments.length,
          coursesCompleted: completed,
          coursesInProgress: inProgress,
          averageScore: avgScore,
          passRate,
          xp: user.userXP?.totalXP || 0,
          streak: user.userXP?.streak || 0,
        };
      }),
    }));

    const totalMembers = teams.reduce((s, t) => s + t.members.length, 0);
    const allMembers = teams.flatMap((t) => t.members.map((m) => m.user));
    const avgScore = allMembers.length > 0
      ? Math.round(allMembers.reduce((s, m) => s + (m.quizAttempts.length > 0 ? m.quizAttempts.reduce((as2: number, a: { score: number }) => as2 + a.score, 0) / m.quizAttempts.length : 0), 0) / allMembers.length)
      : 0;
    const totalEnrolled = allMembers.reduce((s, m) => s + m.courseEnrollments.length, 0);
    const totalCompleted = allMembers.reduce((s, m) => s + m.courseEnrollments.filter((e: { status: string }) => e.status === "COMPLETED").length, 0);
    const completionRate = totalEnrolled > 0 ? Math.round((totalCompleted / totalEnrolled) * 100) : 0;

    const systemPrompt: AIMessage = {
      role: "system",
      content: `You are a team performance analyst for a cybersecurity training platform. Analyze the team data and write a concise narrative summary (3-5 paragraphs) for the team manager.

Include:
1. Overall team performance overview
2. Key strengths and high performers
3. Areas of concern (low scores, incomplete courses, inactive members)
4. Specific actionable recommendations
5. Comparison between team members where relevant

Write in a professional but accessible tone. Use specific numbers and percentages. Be direct about issues. Write in English.`,
    };

    const dataPrompt: AIMessage = {
      role: "user",
      content: `Here is the team performance data:

${JSON.stringify(teamData, null, 2)}

Overall stats: ${totalMembers} members across ${teams.length} team(s), average score: ${avgScore}%, completion rate: ${completionRate}%

Please generate a comprehensive team performance narrative.`,
    };

    const provider = await resolveProviderForUser(user.id);
    const response = await provider.chat([systemPrompt, dataPrompt], {
      temperature: 0.7,
      maxTokens: 2048,
    });

    return NextResponse.json({
      success: true,
      data: {
        narrative: response.content,
        stats: {
          totalMembers,
          averageScore: avgScore,
          completionRate,
          totalTeams: teams.length,
        },
        teamBreakdown: teamData,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to generate narrative";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
