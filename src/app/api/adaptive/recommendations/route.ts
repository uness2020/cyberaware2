import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { adaptiveService } from "@/services/adaptive.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    const [recommendations, weakTopics] = await Promise.all([
      adaptiveService.getRecommendations(user.id),
      adaptiveService.getWeakTopics(user.id),
    ]);
    return NextResponse.json({ success: true, data: { ...recommendations, ...weakTopics } });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}
