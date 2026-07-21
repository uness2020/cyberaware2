import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { gamificationService } from "@/services/gamification.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const [allBadges, userBadges] = await Promise.all([
      gamificationService.getAllBadges(),
      gamificationService.getUserBadges(user.id),
    ]);

    const earnedIds = new Set(userBadges.map((ub) => ub.badgeId));

    const badges = allBadges.map((b) => ({
      ...b,
      earned: earnedIds.has(b.id),
      earnedAt: userBadges.find((ub) => ub.badgeId === b.id)?.earnedAt || null,
    }));

    return NextResponse.json({ success: true, data: badges });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch badges";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
