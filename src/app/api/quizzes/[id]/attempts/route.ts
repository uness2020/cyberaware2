import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { quizService } from "@/services/quiz.service";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const attempts = await quizService.getAttemptHistory(user.id, id);

    return NextResponse.json({ success: true, data: attempts });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch attempts";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
