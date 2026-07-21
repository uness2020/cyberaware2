import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { gamificationService } from "@/services/gamification.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const [xp, badges, dailyChallenges, weeklyGoals, leaderboard, allBadges] = await Promise.all([
      gamificationService.getUserXP(user.id),
      gamificationService.getUserBadges(user.id),
      gamificationService.getDailyChallenges(user.id),
      gamificationService.getWeeklyGoals(user.id),
      gamificationService.getLeaderboard(user.tenantId, 20),
      gamificationService.getAllBadges(),
    ]);

    return NextResponse.json({
      success: true,
      data: { xp, badges, dailyChallenges, weeklyGoals, leaderboard, allBadgesCount: allBadges.length },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch gamification data";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
